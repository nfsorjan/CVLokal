import { test, expect } from "./workspace-fixture";
import { execFileSync } from "node:child_process";

test("duplicate, undo and redo keep the original document independent", async ({
    page,
}) => {
    await page.goto("./#editor");
    await page.locator(".sidebtn[data-action=library]").click();
    await page.getByLabel("Duplicate", { exact: true }).click();
    await page.getByLabel("First name", { exact: true }).fill("Marta");
    await page.getByLabel("Undo", { exact: true }).click();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Alex");
    await page.getByLabel("Redo", { exact: true }).click();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Marta");
    await page.locator(".sidebtn[data-action=library]").click();
    await page.locator(".itemtitle").last().click();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Alex");
});

test("concurrent changes preserve the newer stored revision", async ({
    context,
    page,
}) => {
    await page.goto("./#editor");
    await expect(page.locator("#status")).toContainText("Saved locally");
    const other = await context.newPage();
    await other.goto("./#editor");
    await expect(other.getByLabel("First name", { exact: true })).toHaveValue("Alex");
    await page.getByLabel("First name", { exact: true }).fill("Marta");
    await expect(page.locator("#status")).toContainText("Saved locally");
    await other.getByLabel("First name", { exact: true }).fill("Elena");
    await expect(other.locator("#status")).toContainText("Save failed");
    await page.reload();
    await expect(page.getByLabel("First name", { exact: true })).toHaveValue("Marta");
    await expect(other.getByLabel("First name", { exact: true })).toHaveValue("Elena");
});

test("prints US Letter with long names and selectable text", async ({ page }, info) => {
    await page.goto("./#editor");
    const name = "Alexandra-Margarethe";
    await page.getByLabel("First name", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Design", exact: true }).click();
    await page.getByLabel("Page size").selectOption("Letter");
    await page.getByLabel("Font size").selectOption("13");
    await page.evaluate(() => document.fonts.ready);
    const file = info.outputPath("letter.pdf");
    await page.pdf({
        path: file,
        preferCSSPageSize: true,
        printBackground: true,
    });
    execFileSync("python", ["tools/check-pdf.py", file, "--letter-name", name]);
});

test("Manage sections deletes the chosen section and Undo restores its entries", async ({
    page,
}) => {
    await page.goto("./#editor");
    await page.getByRole("button", { name: "Experience", exact: true }).click();
    await page.getByRole("button", { name: "Manage sections" }).click();
    const remove = page.getByRole("button", {
        name: "Delete section · Experience",
        exact: true,
    });
    const confirmation = page.getByRole("alertdialog");
    await remove.click();
    await expect(confirmation).toContainText("Experience");
    await expect(confirmation.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(remove).toBeFocused();
    await expect(remove).toBeVisible();
    await remove.click();
    await confirmation
        .getByRole("button", { name: "Delete section", exact: true })
        .click();
    await expect(remove).toHaveCount(0);
    await expect(page.locator("#modal")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Add section" }).click();
    const picker = page.getByRole("dialog", { name: "Add section" });
    await expect(
        picker.getByRole("button", { name: "Experience", exact: true })
    ).toBeVisible();
    await expect(
        picker.getByRole("button", { name: "Skills", exact: true })
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.locator(".section-top h2")).toHaveText("Personal details");
    await expect(page.locator("#sheetwrap")).not.toContainText(
        "Senior Product Designer"
    );
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.locator("#sheetwrap")).toContainText("Senior Product Designer");
    await page.getByRole("button", { name: "Manage sections" }).click();
    await expect(remove).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Add section" }).click();
    await expect(
        picker.getByRole("button", { name: "Experience", exact: true })
    ).toHaveCount(0);
});

test("a draft is named after both names are entered, stays editable, and respects a manual rename", async ({
    page,
}) => {
    await page.goto("./#home");
    await page.getByRole("button", { name: "New CV", exact: true }).click();
    const heading = page.locator(".doctitle h1");
    await page.getByLabel("First name", { exact: true }).fill("Jan");
    await expect(heading).toHaveText("Untitled CV");
    await page.getByLabel("Last name", { exact: true }).fill("Novák");
    await expect(heading).toHaveText("Jan Novák - 1 - EN");
    await expect(page).toHaveTitle(/Jan Novák - 1 - EN/);
    await page.getByLabel("Last name", { exact: true }).press("End");
    await page.getByLabel("Last name", { exact: true }).press("a");
    await expect(heading).toHaveText("Jan Nováka - 1 - EN");
    await page.locator(".sidebtn[data-action=library]").click();
    await page
        .locator(".cv-card")
        .filter({ hasText: "Jan Nováka - 1 - EN" })
        .getByLabel("Duplicate")
        .click();
    await expect(heading).toHaveText("Jan Nováka - 2 - EN");
    await page.getByRole("button", { name: "Rename", exact: true }).click();
    await page.locator("#rename input").fill("Prague application");
    await page.locator("#rename button").click();
    await page.getByLabel("Last name", { exact: true }).fill("Novák");
    await expect(page.locator("#status")).toContainText("Saved locally");
    await page.reload();
    await expect(heading).toHaveText("Prague application");
});
