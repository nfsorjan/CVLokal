import { readFile } from "node:fs/promises";
import { expect, readSavedCVs, test } from "./workspace-fixture";

test("encrypted backup can be retried, reviewed and restored after clearing the library", async ({
    page,
}) => {
    await page.goto("./#editor");
    const [original] = await page.evaluate(readSavedCVs);
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const password = "Local CVs for Žaneta";
    await button("Privacy & storage").click();
    await button("Create encrypted backup").click();
    await page.getByLabel("Backup password").fill(password);
    await page.getByLabel("Confirm password").fill(password + "x");
    await button("Download backup").click();
    await expect(page.locator("#backup-form [role=alert]")).toContainText(
        "passwords do not match"
    );
    await page.getByLabel("Confirm password").fill(password);
    const downloadEvent = page.waitForEvent("download");
    await button("Download backup").click();
    const download = await downloadEvent;
    const backup = {
        name: download.suggestedFilename(),
        buffer: await readFile((await download.path())!),
        mimeType: "application/octet-stream",
    };

    await button("Privacy & storage").click();
    await button("Delete all CVs").click();
    await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Delete all CVs" })
        .click();
    await expect(page.locator(".home-empty")).toBeVisible();

    await button("Privacy & storage").click();
    await button("Restore encrypted backup").click();
    await page.getByLabel("Backup file (.cvlokal)").setInputFiles(backup);
    await page.getByLabel("Backup password").fill(password + "x");
    await button("Unlock backup").click();
    await expect(page.locator("#backup-form [role=alert]")).toContainText(
        "Could not unlock"
    );
    await page.getByLabel("Backup password").fill(password);
    await button("Unlock backup").click();
    await expect(page.locator(".restore-list")).toContainText(original.title);
    expect(await page.evaluate(readSavedCVs)).toHaveLength(0);
    await button("Restore CVs").click();
    await expect(page.getByRole("heading", { name: "Backup restored" })).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("status")).toContainText("1");
    await page.getByRole("dialog").getByRole("button", { name: "My CVs" }).click();
    await page.reload();
    const restored = await page.evaluate(readSavedCVs);
    expect(restored).toHaveLength(1);
    expect(restored[0].id).not.toBe(original.id);
    expect(restored[0].personal).toEqual(original.personal);
    expect(restored[0].sections).toEqual(original.sections);
});
