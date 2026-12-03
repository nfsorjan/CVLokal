import { test, expect } from "./workspace-fixture";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
test("accessible editing workspace and PDF reading order, Unicode and links", async ({
    page,
}, info) => {
    await page.goto("./#editor");
    await page.getByLabel("First name", { exact: true }).fill("Šárka");
    await page.getByLabel("Last name", { exact: true }).fill("Müller");
    const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
    expect(
        audit.violations.map((v) => ({
            id: v.id,
            targets: v.nodes.map((n) => n.target),
        })),
    ).toEqual([]);
    await page.locator(".sectionlink").filter({ hasText: "Profile" }).click();
    await page
        .getByRole("textbox", { name: "Description", exact: true })
        .fill(
            (
                "Žluťoučký kůň. A longer paragraph in a fictional profile. ".repeat(7) +
                "\n"
            ).repeat(45),
        );
    await page.evaluate(() => document.fonts.ready);
    const file = info.outputPath("a4.pdf");
    await page.pdf({
        path: file,
        preferCSSPageSize: true,
        printBackground: true,
    });
    execFileSync("python", ["tools/check-pdf.py", file]);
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
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete all CVs" }).click();
    expect(
        await page.evaluate(
            () =>
                new Promise<number>((resolve) => {
                    const open = indexedDB.open("CVLokal");
                    open.onsuccess = () => {
                        const count = open.result
                            .transaction("resumes")
                            .objectStore("resumes")
                            .count();
                        count.onsuccess = () => {
                            resolve(count.result);
                            open.result.close();
                        };
                    };
                }),
        ),
    ).toBe(0);
});
