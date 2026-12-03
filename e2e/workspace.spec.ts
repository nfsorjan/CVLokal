import { test, expect } from "./workspace-fixture";
import { readFile, readdir } from "node:fs/promises";
test("edits, templates, local saves, backups and offline reload under the repository path", async ({
    page,
    context,
}) => {
    const assets = new Set(
        (await readdir("dist", { recursive: true })).map(
            (file) => "/CVLokal/" + file.replaceAll("\\", "/"),
        ),
    );
    assets.add("/CVLokal/");
    const unexpected: string[] = [];
    context.on("request", (req) => {
        if (req.url().startsWith("edge://") || req.url().startsWith("chrome://"))
            return;
        const url = new URL(req.url());
        if (
            !assets.has(url.pathname) ||
            [...url.searchParams.keys()].some((k) => k !== "__WB_REVISION__") ||
            !req.url().startsWith("http://127.0.0.1:4173/CVLokal/") ||
            req.method() !== "GET" ||
            req.url().includes("Nov%C3%A1")
        )
            unexpected.push(req.method() + " " + req.url());
    });
    await page.goto("./#editor");
    await page.getByLabel("First name", { exact: true }).fill("Nová");
    await expect(page.locator("#sheetwrap h2")).toHaveText("Nová Morgan");
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await page.getByRole("button", { name: "ATS Classic", exact: true }).click();
    await expect(page.locator("#sheetwrap .ats-classic")).toBeVisible();
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: /Export JSON/ }).click();
    const bytes = await readFile((await (await dl).path())!);
    expect(JSON.parse(bytes.toString()).resumes[0].personal.first).toBe("Nová");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Nová");
    await page.locator(".sidebtn[data-action=library]").click();
    const pick = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Import JSON" }).click();
    await (
        await pick
    ).setFiles({ name: "cv.json", mimeType: "application/json", buffer: bytes });
    await expect(page.locator("dialog")).not.toBeVisible();
    await expect(page.locator("#sheetwrap h2")).toHaveText("Nová Morgan");
    expect(unexpected).toEqual([]);
});
test("creates a blank CV, manages sections and switches interface language", async ({
    page,
}) => {
    await page.goto("./#editor");
    await page.locator(".sidebtn[data-action=library]").click();
    await page.getByRole("button", { name: "New CV", exact: true }).click();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("");
    await page.getByRole("button", { name: "Add section", exact: true }).click();
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await page.getByRole("button", { name: "Add entry", exact: true }).click();
    await page.getByLabel("Title", { exact: true }).fill("Meine Website");
    await expect(page.locator("#sheetwrap")).toContainText("Meine Website");
    await page.getByRole("button", { name: "Manage sections" }).click();
    await page.locator(".listrow").last().getByLabel("Move up").click();
    await expect(page.locator(".listrow").nth(4)).toContainText("Projects");
    await page.getByLabel("Close", { exact: true }).click();
    await page.locator(".side-language").click();
    await page.locator('[data-language="cs"]').click();
    await page.locator("#setup-save").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "cs");
    await expect(page.locator("#sheetwrap")).toContainText("Meine Website");
});
test("temporary changes stay in memory and invalid imports preserve the CV", async ({
    page,
}) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Privacy & storage" }).click();
    await page.getByLabel("Autosave").uncheck();
    await page.getByLabel("Close", { exact: true }).click();
    await page.getByLabel("First name", { exact: true }).fill("Temporary");
    await page.reload();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Alex");
    await page.locator(".sidebtn[data-action=library]").click();
    const pick = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Import JSON" }).click();
    await (
        await pick
    ).setFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from("{}"),
    });
    await expect(page.locator("#toast")).toHaveClass("show");
    await page.locator(".itemtitle").first().click();
    await expect(page.locator("#sheetwrap h2")).toHaveText("Alex Morgan");
});
test("mobile editor and preview fit the viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(page.locator("#sheetwrap h2")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
