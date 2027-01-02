import { test, expect, readSavedCVs } from "./workspace-fixture";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";

for (const template of ["Graduate", "Engineer"]) {
    test(`${template} respects reordered sections in the preview and PDF`, async ({
        page,
    }, info) => {
        await page.goto("./#editor");
        await page.getByRole("button", { name: "Design", exact: true }).click();
        await page.locator(`[data-action="template:${template}"]`).click();
        await page.getByRole("button", { name: "Manage sections" }).click();
        const rows = page.getByRole("dialog").locator(".listrow");
        const original = await rows.locator("b").allTextContents();
        await rows.first().getByRole("button", { name: "Move down" }).click();
        const expected = [original[1], original[0], ...original.slice(2)];
        await expect(rows.locator("b")).toHaveText(expected);
        await page.getByRole("button", { name: "Close", exact: true }).click();
        await expect(page.locator("#sheetwrap .cvsection h3")).toHaveText(expected);

        await page.evaluate(() => document.fonts.ready);
        const file = info.outputPath("section-order.pdf");
        await page.pdf({ path: file, preferCSSPageSize: true });
        execFileSync("python", ["tools/check-pdf.py", file, "--headings", ...expected]);
    });
}

test("accessible editing workspace and PDF reading order, Unicode and links", async ({
    page,
}, info) => {
    await page.goto("./#editor");
    await page.getByLabel("First name", { exact: true }).fill("Šárka");
    await page.getByLabel("Last name", { exact: true }).fill("Müller");
    const website = "https://portfolio.example.test/prace";
    await page.getByLabel("Website", { exact: true }).fill(website);
    const github = "github.com/example-designer";
    const linkedin = "https://www.linkedin.com/in/example-designer";
    await page.getByLabel("GitHub", { exact: true }).fill(github);
    await page.getByLabel("LinkedIn", { exact: true }).fill(linkedin);
    await expect(page.locator("#status")).toContainText("Saved locally");
    await page.reload();
    const contacts = page.locator("#sheetwrap .cvcontacts");
    await expect(contacts.getByRole("link", { name: github })).toHaveAttribute(
        "href",
        "https://" + github
    );
    await expect(contacts.getByRole("link", { name: linkedin })).toHaveAttribute(
        "href",
        linkedin
    );
    const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
    expect(
        audit.violations.map((v) => ({
            id: v.id,
            targets: v.nodes.map((n) => n.target),
        }))
    ).toEqual([]);
    await page.locator(".sectionlink").filter({ hasText: "Profile" }).click();
    await page
        .getByRole("textbox", { name: "Description", exact: true })
        .fill(
            (
                "Žluťoučký kůň. A longer paragraph in a fictional profile. ".repeat(7) +
                "\n"
            ).repeat(45)
        );
    await page.evaluate(() => document.fonts.ready);
    const file = info.outputPath("a4.pdf");
    await page.pdf({
        path: file,
        preferCSSPageSize: true,
        printBackground: true,
        displayHeaderFooter: true,
    });
    execFileSync("python", [
        "tools/check-pdf.py",
        file,
        "--website",
        website,
        "https://" + github,
        linkedin,
    ]);
});

test("visual template gallery", async ({ page }) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".gallery")).toHaveScreenshot("template-gallery.png", {
        maxDiffPixelRatio: 0.045,
    });
});

test("delete all removes persistent records", async ({ page }) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Privacy & storage" }).click();
    await page.getByRole("button", { name: "Delete all CVs" }).click();
    await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Delete all CVs" })
        .click();
    await expect(page.locator(".home-empty")).toBeVisible();
    await page.reload();
    await expect(page.locator(".home-empty")).toBeVisible();
    const records = await page.evaluate(readSavedCVs);
    expect(records).toHaveLength(0);
});

test("printing uses the renamed CV title and restores the editor tab", async ({
    page,
}, info) => {
    await page.goto("./#editor");
    const title = "Životopis – Jan Novák";
    await page.getByRole("button", { name: "Rename" }).click();
    await page.locator("#rename input").fill(title);
    await page.locator("#rename button").click();
    await expect(page).toHaveTitle(new RegExp(title));
    const editorTitle = await page.title();
    await page.evaluate(() => {
        window.print = () => {
            window.dispatchEvent(new Event("beforeprint"));
            document.body.dataset.printTitle = document.title;
        };
    });
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByRole("button", { name: /Print \/ Save PDF/ }).click();
    await expect(page.locator("body")).toHaveAttribute("data-print-title", title);
    await expect(page).toHaveTitle(title);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page).toHaveTitle(editorTitle);

    const pdf = info.outputPath("printed.pdf");
    await page.pdf({ path: pdf, preferCSSPageSize: true });
    execFileSync("python", ["tools/check-pdf.py", pdf, "--title", title]);
    await expect(page).toHaveTitle(editorTitle);
});

test("oversized projects repeat their heading and optional page number in print", async ({
    page,
}, info) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Add section", exact: true }).click();
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await page.getByRole("button", { name: "Add entry", exact: true }).click();
    await page.getByLabel("Project name").fill("Project Meridian");
    await page
        .getByLabel("Contribution and results")
        .fill(
            Array.from(
                { length: 100 },
                (_, i) => "Milestone " + (i + 1) + " completed."
            ).join("\n")
        );
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await page.getByLabel("Page numbers", { exact: true }).check();
    await page.getByLabel("Margins (mm)").selectOption("12");
    const file = info.outputPath("numbered.pdf");
    await page.pdf({ path: file, preferCSSPageSize: true, displayHeaderFooter: true });
    execFileSync("python", [
        "tools/check-pdf.py",
        file,
        "--project",
        "Project Meridian",
    ]);
});

test("ATS Classic exports one project and all 30000 characters at every supported font size", async ({
    page,
}, info) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Add section", exact: true }).click();
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await page.getByRole("button", { name: "Add entry", exact: true }).click();
    await page.getByLabel("Project name").fill("Project Meridian");
    await page.getByLabel("Team or organization").fill("Meridian Cooperative");
    await page.getByLabel("Start", { exact: true }).fill("2021");
    await page.getByLabel("End", { exact: true }).fill("2024");
    const text =
        Array.from({ length: 5000 }, (_, i) => "K" + String(i).padStart(4, "0")).join(
            " "
        ) + ".";
    expect(text).toHaveLength(30000);
    await page.getByLabel("Contribution and results").fill(text);
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await page.getByRole("button", { name: "ATS Classic", exact: true }).click();
    for (const size of ["9", "10", "11", "12", "13"]) {
        await page
            .getByRole("combobox", { name: "Font size", exact: true })
            .selectOption(size);
        await page.evaluate(() => document.fonts.ready);
        const file = info.outputPath("ats-" + size + ".pdf");
        await page.pdf({ path: file, preferCSSPageSize: true });
        execFileSync("python", ["tools/check-pdf.py", file, "--ats-stress"]);
    }
});
