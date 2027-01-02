import { sampleResume } from "../tests/sample-resume";
import { newEntry, newSection } from "../src/domain";
import { test, expect, readSavedCVs } from "./workspace-fixture";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import registry from "../src/model-registry.json" with { type: "json" };
async function serveTestPacks(page: import("@playwright/test").Page) {
    const directory = process.env.CV_MODEL_DIR || ".cache/test-models";
    const requests: string[] = [];
    await page.route("https://bergamot.s3.amazonaws.com/**", async (route) => {
        const req = route.request();
        expect(req.method()).toBe("GET");
        expect(req.postData()).toBeNull();
        for (const [pair, parts] of Object.entries(registry)) {
            for (const [key, file] of Object.entries(parts)) {
                if (file.url === req.url()) {
                    requests.push(pair);
                    await route.fulfill({
                        contentType: "application/octet-stream",
                        body: await readFile(
                            path.join(directory, pair + "-" + key + ".bin")
                        ),
                    });
                    return;
                }
            }
        }
        throw Error("Unexpected language-pack URL");
    });
    return requests;
}

test("real language packs generate, sync and protect edited CVs offline", async ({
    page,
    context,
}) => {
    test.setTimeout(180000);
    const requests = await serveTestPacks(page);
    await page.goto("./#editor");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    const versions = page.locator(".sidebtn[data-action=variant]");
    await versions.click();
    await page.locator('input[value="de-AT"]').check();
    await page.locator('input[value="cs"]').check();
    await expect(page.locator("#generate")).toHaveText("Download & generate");
    expect(requests).toEqual([]);
    await page.locator("#generate").click();
    await expect(page.locator("#translation-status")).toContainText("Versions ready", {
        timeout: 90000,
    });
    expect(new Set(requests)).toEqual(new Set(["ende", "encs"]));
    await page.locator("dialog .itemtitle").filter({ hasText: "Österreich" }).click();
    await expect(page.locator("#sheetwrap article")).toHaveAttribute("lang", "de-AT");
    await expect(page.locator("#sheetwrap .cvrole")).not.toHaveText("Product Designer");
    await expect(page.locator("#sheetwrap")).toContainText("Forma Studio");
    await context.setOffline(true);
    const downloadsBeforeSwitch = requests.length;
    await versions.click();
    await page.locator('input[value="de-AT"]').check();
    const settings = page.locator('[data-options="de-AT"]');
    await settings.getByLabel("Translation mode").selectOption("thorough");
    await settings.getByText("Custom terminology").click();
    const glossary = settings.getByRole("textbox");
    await glossary.fill("Product Designer");
    await page.locator("#generate").click();
    await expect(page.locator("#translation-status")).toContainText(
        "Check glossary line"
    );
    await glossary.fill("Product Designer = Fachkraft für Produktdesign");
    await page.locator("#generate").click();
    await expect(page.locator("#translation-status")).toContainText("Versions ready", {
        timeout: 30000,
    });
    await page.locator("dialog .itemtitle").filter({ hasText: "Österreich" }).click();
    await expect(page.locator("#sheetwrap .cvrole")).toHaveText(
        "Fachkraft für Produktdesign"
    );
    expect(requests.length).toBe(downloadsBeforeSwitch);
    await versions.click();
    await page.locator("dialog .itemtitle").filter({ hasText: "Original" }).click();
    await page.getByLabel("First name", { exact: true }).fill("Marta");
    await expect
        .poll(
            async () => {
                const records = await page.evaluate(readSavedCVs);
                return records.filter((record) => record.personal.first === "Marta")
                    .length;
            },
            { timeout: 60000 }
        )
        .toBe(3);
    const stored = await page.evaluate(readSavedCVs);
    const german = stored.find((record) => record.language === "de-AT")!;
    expect(german.translationOptions?.mode).toBe("thorough");
    expect(german.personal.headline).toBe("Fachkraft für Produktdesign");
    expect(
        stored.find((record) => record.language === "cs")?.translationOptions?.mode
    ).toBe("fast");
    await versions.click();
    await page.locator("dialog .itemtitle").filter({ hasText: "Čeština" }).click();
    await page
        .getByLabel("Professional title", { exact: true })
        .fill("Moje vlastní znění");
    await versions.click();
    await expect(
        page.locator("dialog .itemtitle").filter({ hasText: "Čeština" })
    ).toContainText("Manually edited");
    await page.locator("dialog .itemtitle").filter({ hasText: "Original" }).click();
    await page
        .getByLabel("Professional title", { exact: true })
        .fill("Software engineer");
    await versions.click();
    await page.locator("dialog .itemtitle").filter({ hasText: "Čeština" }).click();
    await expect(page.getByLabel("Professional title", { exact: true })).toHaveValue(
        "Moje vlastní znění"
    );
});

const maintenanceSamples = {
    cs: "Po migraci jsem zkrátil dobu obnovy z 12 hodin na 3 hodiny. Použil jsem Docker Compose.",
    en: "After the migration, I reduced recovery time from 12 hours to 3 hours. I used Docker Compose.",
    "de-AT":
        "Nach der Migration habe ich die Wiederherstellungszeit von 12 Stunden auf 3 Stunden verkürzt. Ich habe Docker Compose verwendet.",
} as const;

for (const [source, prose] of Object.entries(maintenanceSamples)) {
    for (const target of Object.keys(maintenanceSamples).filter(
        (key) => key !== source
    )) {
        test(`recovery time and tooling survive ${source} to ${target}`, async ({
            page,
        }, info) => {
            await serveTestPacks(page);
            await page.goto("./#editor");
            await page.locator("[data-action=settings]").click();
            await page.locator("[data-option=doclang]").selectOption(source);
            await page.locator("dialog [data-action=close]").first().click();
            await page.getByLabel("Professional title", { exact: true }).fill(prose);
            await page.locator(".sidebtn[data-action=variant]").click();
            await page.locator(`input[value="${target}"]`).check();
            await page
                .locator(`[data-options="${target}"]`)
                .getByLabel("Translation mode")
                .selectOption("thorough");
            await page.locator("#generate").click();
            await expect(page.locator("#translation-status")).toContainText(
                "Versions ready",
                { timeout: 30000 }
            );
            await page.locator("dialog .itemtitle").last().click();
            const result =
                (await page.locator("#sheetwrap .cvrole").textContent()) ?? "";
            await writeFile(info.outputPath("translation.txt"), result);
            expect(result.toLowerCase()).not.toBe(prose.toLowerCase());
            expect(result).toMatch(/\b12\b.*\b3\b/s);
            expect(result).toMatch(/Docker Compose/i);
            expect(result).not.toContain("CVLTERM");
        });
    }
}

test("relocation choices control the printed text", async ({ page }) => {
    await page.goto("./#editor");
    await page.locator(".workprefs summary").click();
    const menu = page.getByLabel("Would you move for a job?");
    await menu.selectOption("places");
    await page.getByLabel("Cities or regions").fill("Vienna or Graz");
    await expect(page.locator("#sheetwrap")).toContainText(
        "Open to relocation to Vienna or Graz"
    );
    await menu.selectOption("omit");
    await expect(page.locator("#sheetwrap")).not.toContainText("Vienna or Graz");
});

for (const [source, target, headline, expectedTerm] of [
    [
        "cs",
        "de-CH",
        "Absolvent oboru informačních technologií. Od roku 2023 vyvíjím aplikace v TypeScript.",
        "IT-Absolvent",
    ],
    [
        "de-DE",
        "cs",
        "Softwareentwicklung. Seit 2023 entwickle ich Anwendungen mit TypeScript.",
        "vývoj softwaru",
    ],
    [
        "en",
        "de-AT",
        "Systems integration. Since 2023 I have built services with TypeScript.",
        "Systemintegration",
    ],
] as const) {
    test(
        "translates a " + source + " original into " + target + " with CV terminology",
        async ({ page }) => {
            await serveTestPacks(page);
            await page.goto("./#editor");
            await page.locator(".sidebtn[data-action=library]").click();
            await page.locator("[data-action=new]").click();
            await page.locator("[data-action=settings]").click();
            await page.locator("[data-option=doclang]").selectOption(source);
            await page.locator("dialog [data-action=close]").first().click();
            await page.getByLabel("Professional title", { exact: true }).fill(headline);
            if (source === "cs") {
                await page.locator(".workprefs summary").click();
                await page
                    .getByLabel("Available to start")
                    .fill("Nástup je možný ihned");
                await page
                    .getByLabel("Would you move for a job?")
                    .selectOption("places");
                await page.getByLabel("Cities or regions").fill("Horní Rakousko");
            }
            await page.locator(".sidebtn[data-action=variant]").click();
            await page.locator('input[value="' + target + '"]').check();
            await page.locator("#generate").click();
            await expect(page.locator("#translation-status")).toContainText(
                "Versions ready",
                { timeout: 30000 }
            );
            await page.locator("dialog .itemtitle").last().click();
            await expect(page.locator("#sheetwrap article")).toHaveAttribute(
                "lang",
                target
            );
            await expect(page.locator("#sheetwrap .cvrole")).not.toHaveText(headline);
            const role = page.locator("#sheetwrap .cvrole");
            for (const term of [expectedTerm, "2023", "TypeScript"]) {
                await expect(role).toContainText(term);
            }
            await expect(role).not.toContainText("CVLTERM");
            if (source === "cs") {
                await expect(page.locator("#sheetwrap")).toContainText(
                    "Ab sofort verfügbar"
                );
                await expect(page.locator("#sheetwrap")).toContainText(
                    "Oberösterreich"
                );
            }
        }
    );
}

test("a Czech CV exports German labels, roles and technology names", async ({
    page,
}) => {
    await serveTestPacks(page);
    const source = sampleResume();
    source.language = "cs";
    const projects = newSection("Projects");
    projects.entries = [
        newEntry(
            "Spoluzakladatel a technický přispěvatel",
            "Meridian – nezávislý mezinárodní komunitní projekt",
            "2023",
            "současnost",
            "Spoluzaložení a dlouhodobý rozvoj projektu. Podíl na migracích backendu mezi technologiemi Go a Java/Spring Boot. Technologie: Docker Compose, Java a Spring Boot."
        ),
    ];
    const clients = newSection("Commercial projects");
    clients.entries = [
        newEntry("Web Developer – samostatná zakázka", "Individuální klient"),
    ];
    const languages = newSection("Languages");
    languages.entries = [
        newEntry("English", "C1", "", "", "Aktivně se učím"),
        newEntry("English", "C1", "", "", "Certifikát Cambridge 193 bodů"),
        newEntry("Čeština", "C2", "", "", "Rodilý mluvčí"),
    ];
    const education = newSection("Education");
    education.entries = [
        newEntry(
            "Maturita z Informačních Technologií",
            "Test Institut",
            "",
            "",
            "Odmaturoval s vyznamenáním"
        ),
    ];
    source.sections = [projects, clients, languages, education];
    source.personal.relocationMode = "places";
    source.personal.relocation = "Horní Rakousko";
    source.personal.headline =
        "Realizace komerčních webových zakázek. Zajímám se o aplikační inženýrství.";
    await page.goto("./#home");
    const chosen = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Import CV or backup" }).click();
    await (
        await chosen
    ).setFiles({
        name: "test.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(source)),
    });
    await expect(page.locator("#sheetwrap")).toContainText(
        "Ochota přestěhovat se do Horního Rakouska"
    );
    await page.locator(".sidebtn[data-action=variant]").click();
    await page.locator('input[value="de-AT"]').check();
    await page
        .locator('[data-options="de-AT"]')
        .getByLabel("Translation mode")
        .selectOption("thorough");
    await page.locator("#generate").click();
    await expect(page.locator("#translation-status")).toContainText("Versions ready", {
        timeout: 30000,
    });
    await page.locator("dialog .itemtitle").last().click();
    const paper = page.locator("#sheetwrap");
    for (const phrase of [
        "Docker Compose",
        "Java",
        "Spring Boot",
        "Mitgründer und technischer Mitwirkender",
        "Meridian – unabhängiges internationales Community-Projekt",
        "Auftraggeber",
        "Webentwickler – freiberufliches Projekt",
        "2023 – heute",
        "Englisch · C1",
        "Derzeit im Ausbau",
        "Muttersprache",
        "Abschluss mit Auszeichnung",
        "Umzugsbereit nach Oberösterreich",
        "Kundenprojekten im Bereich Webentwicklung",
        "Mitwirkung an Backend-Migrationen",
        "Mitgründung",
        "Matura mit Schwerpunkt Informationstechnologie",
        "Application Engineering",
        "Cambridge English – 193 Punkte",
    ]) {
        await expect(paper).toContainText(phrase);
    }
    await expect(page.locator(".documentbar .translation-review")).toContainText(
        "Review the wording"
    );
    await expect(paper).not.toContainText("Automatic translation");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("Review the wording");
    await expect(paper).not.toContainText(/Migräne|gemeinsame Fokussierung|\. \./);
});
