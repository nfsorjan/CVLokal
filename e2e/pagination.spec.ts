import { test, expect } from "./workspace-fixture";
import { execFileSync } from "node:child_process";
import { sampleResume } from "../tests/sample-resume";
import { newEntry, newSection, templates } from "../src/domain";

test("print strategies use the remaining space and respect a manual entry break", async ({
    page,
}, info) => {
    const resume = sampleResume();
    resume.language = "de-AT";
    const profile = newSection("Profile");
    profile.entries = [
        newEntry("", "", "", "", Array(23).fill("Earlier experience").join("\n")),
    ];
    const projects = newSection("Projects");
    projects.entries = [
        newEntry("Short project"),
        newEntry(
            "Project Meridian",
            "",
            "",
            "",
            Array.from({ length: 30 }, (_, index) => "Milestone " + (index + 1)).join(
                "\n"
            )
        ),
    ];
    resume.sections = [profile, projects];
    await page.goto("./#home");
    const chosen = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Import CV or backup" }).click();
    await (
        await chosen
    ).setFiles({
        name: "layout.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(resume)),
    });
    await page.getByRole("button", { name: "Design", exact: true }).click();
    for (const mode of ["Compact", "Balanced", "Keep entries together", "Manual"]) {
        await page.getByLabel("Pagination").selectOption(mode);
        if (mode === "Manual") {
            await page.locator(".sectionlink").filter({ hasText: "Projekte" }).click();
            await page.getByLabel("Start entry on a new page").last().check();
        }
        const file = info.outputPath(mode + ".pdf");
        await page.pdf({ path: file, preferCSSPageSize: true });
        const pages: string[] = JSON.parse(
            execFileSync(
                "python",
                [
                    "-c",
                    "import json,pymupdf,sys; print(json.dumps([p.get_text() for p in pymupdf.open(sys.argv[1])]))",
                    file,
                ],
                { encoding: "utf8" }
            )
        );
        expect(pages).toHaveLength(2);
        if (mode !== "Keep entries together") {
            expect(pages[0]).toContain("Short project");
        }
        expect(pages[1]).toContain("Project Meridian");
        expect(pages[1]).toContain("Milestone 30");
        expect(pages[0]).not.toContain("(Fortsetzung)");
        expect(pages[1].includes("(Fortsetzung)")).toBe(
            ["Compact", "Balanced"].includes(mode)
        );
        expect(pages[0].includes("Milestone 1")).toBe(
            ["Compact", "Balanced"].includes(mode)
        );
    }
});

test("all six templates export a searchable CV after disconnecting", async ({
    page,
    context,
}, info) => {
    await page.goto("./#editor");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await page.getByLabel("First name", { exact: true }).fill("Renata");
    await page.getByRole("button", { name: "Design", exact: true }).click();
    for (const template of templates) {
        await page.getByRole("button", { name: template, exact: true }).click();
        const file = info.outputPath(template + ".pdf");
        await page.pdf({ path: file, preferCSSPageSize: true });
        const text = execFileSync(
            "python",
            [
                "-c",
                "import pymupdf,sys; print('ok' if 'Renata Morgan' in pymupdf.open(sys.argv[1])[0].get_text() else 'missing')",
                file,
            ],
            { encoding: "utf8" }
        );
        expect(text.trim()).toBe("ok");
    }
});
