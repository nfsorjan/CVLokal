import { test, expect, readSavedCVs } from "./workspace-fixture";
import { sampleResume } from "../tests/sample-resume";

test("a legacy language level is editable and skill entries only ask for the skill", async ({
    page,
}) => {
    await page.goto("./#home");
    const resume = sampleResume();
    const [german] = resume.sections.find(
        (section) => section.kind === "Languages"
    )!.entries;
    Object.assign(german, { title: "Deutsch", subtitle: "", details: "C1" });
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Import CV or backup" }).click();
    await (
        await chooser
    ).setFiles({
        name: "existing.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(resume)),
    });
    await page.locator(".sectionlink").filter({ hasText: "Languages" }).click();
    const entry = page.locator(".entry").first();
    await expect(entry.getByLabel("Proficiency")).toHaveValue("C1");
    await expect(entry.getByLabel("Language notes")).toHaveValue("");
    await entry.getByLabel("Proficiency").fill("B2");
    await entry.getByLabel("Language notes").fill("Used daily at work");
    await expect(page.locator("#sheetwrap")).toContainText("Deutsch · B2");
    await expect(page.locator("#sheetwrap")).toContainText("Used daily at work");
    await page.locator(".sectionlink").filter({ hasText: "Skills" }).click();
    await page.getByRole("button", { name: "Add entry", exact: true }).click();
    const skill = page.locator(".entry").last();
    await expect(skill.getByRole("textbox")).toHaveCount(1);
    await skill.getByLabel("Skill", { exact: true }).fill("Docker");
    await expect(page.locator("#sheetwrap")).toContainText("Docker");
});

test("custom layouts persist and preserve details when switching formats", async ({
    page,
}) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Add section", exact: true }).click();
    await page.getByRole("button", { name: "Custom section", exact: true }).click();
    await page.getByRole("button", { name: "Add entry", exact: true }).click();
    await page.getByLabel("Title", { exact: true }).fill("Community");
    await page.getByLabel("Description", { exact: true }).fill("Mentored apprentices");
    await page.getByLabel("Entry layout").selectOption("Bullet list");
    await expect(page.locator("#sheetwrap li")).toHaveText("Mentored apprentices");
    await page.getByLabel("Bullet text").fill("Mentored three apprentices");
    await expect
        .poll(
            async () => (await page.evaluate(readSavedCVs))[0].sections.at(-1)?.layout
        )
        .toBe("Bullet list");
    await page.reload();
    await page.locator(".sectionlink").filter({ hasText: "Custom section" }).click();
    await page.getByLabel("Entry layout").selectOption("Paragraphs");
    await expect(page.locator("#sheetwrap .custom-paragraph")).toHaveText(
        "Mentored three apprentices"
    );
    await page.getByLabel("Entry layout").selectOption("Detailed entries");
    await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Community");
    await expect(page.getByLabel("Description", { exact: true })).toHaveValue(
        "Mentored three apprentices"
    );
});
