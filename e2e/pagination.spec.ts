import { test, expect } from "./workspace-fixture";
import { execFileSync } from "node:child_process";
import { sampleResume } from "../tests/sample-resume";
import { newEntry, newSection, templates } from "../src/domain";

for (const [language, first, last, location, role, employer, summary] of [
    [
        "cs",
        "Jiří",
        "Novák",
        "Praha",
        "Vývojář",
        "Pražské studio",
        "Vyvíjím webové aplikace.",
    ],
    [
        "de-AT",
        "Jörg",
        "Müller",
        "Linz",
        "Entwickler",
        "Linzer Büro",
        "Ich entwickle Webanwendungen.",
    ],
] as const) {
    test(`ATS Classic exports local and bilingual headings in ${language}`, async ({
        page,
    }, info) => {
        const resume = sampleResume();
        resume.language = language;
        resume.design.template = "ATS Classic";
        const phone = language === "cs" ? "+420 777 123 456" : "+43 660 1234567";
        Object.assign(resume.personal, {
            first,
            last,
            location,
            headline: role,
            phone,
            website: "portfolio.example",
        });
        const profile = newSection("Profile");
        profile.entries = [newEntry("", "", "", "", summary)];
        const experience = newSection("Experience");
        experience.entries = [newEntry(role, employer, "2021", "2024", summary)];
        resume.sections = [profile, experience];
        await page.goto("./#home");
        const chosen = page.waitForEvent("filechooser");
        await page.getByRole("button", { name: "Import CV or backup" }).click();
        await (
            await chosen
        ).setFiles({
            name: "ats.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(resume)),
        });
        await page.getByRole("button", { name: "Design", exact: true }).click();
        const toggle = page.getByLabel("Include English section headings");
        for (const bilingual of [false, true]) {
            await toggle.setChecked(bilingual);
            if (bilingual) {
                await page.locator(".sectionlink").nth(2).click();
                await page.getByLabel("English job title (optional)").fill("Developer");
                await page.locator(".sectionlink").first().click();
                await page
                    .getByLabel("Location", { exact: true })
                    .fill(location + (language === "cs" ? ", CZ" : ", AT"));
            }
            await page.evaluate(() => document.fonts.ready);
            const file = info.outputPath(bilingual ? "bilingual.pdf" : "local.pdf");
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
            const text = pages.join("\n");
            expect(text.includes(role + " / Developer")).toBe(bilingual);
            const links: string[] = JSON.parse(
                execFileSync(
                    "python",
                    [
                        "-c",
                        "import json,pymupdf,sys; print(json.dumps([link.get('uri') for page in pymupdf.open(sys.argv[1]) for link in page.get_links()]))",
                        file,
                    ],
                    { encoding: "utf8" }
                )
            );
            expect(links).toContain("tel:" + phone.replaceAll(" ", ""));
            for (const value of [
                first + " " + last,
                phone,
                location,
                summary,
                employer,
                "https://portfolio.example",
            ]) {
                expect(text).toContain(value);
            }
            expect(text.includes("/ SUMMARY")).toBe(bilingual);
            expect(text.includes("/ EXPERIENCE")).toBe(bilingual);
        }
    });
}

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
