import { test, expect, readSavedCVs } from "./workspace-fixture";
import { readFile } from "node:fs/promises";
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
