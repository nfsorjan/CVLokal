import { test, expect } from "@playwright/test";
test("first visit sets Austrian German and theme, then switches to Swiss German and Czech", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#setup-save")).toBeVisible();
  await page.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(page.locator("#region")).toHaveValue("de-AT");
  await page.locator("dialog [data-theme-choice=Dark]").click();
  await page.locator("#setup-save").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de-AT");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "Dark");
  await page.reload();
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.locator(".side-language").click();
  await page.locator("#region").selectOption("de-CH");
  await page.locator("#setup-save").click();
  await expect(page.locator(".side-language")).toContainText("Schweiz");
  await page.locator(".side-language").click();
  await page.locator("dialog [data-language=cs]").click();
  await page.locator("#setup-save").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "cs");
  await page.locator(".sidebtn[data-action=library]").click();
  await page.locator("[data-action=new]").click();
  await expect(page.locator("#sheetwrap article")).toHaveAttribute(
    "lang",
    "cs",
  );
  await page.locator(".sidebar [data-theme-choice=Light]").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "Light");
});
