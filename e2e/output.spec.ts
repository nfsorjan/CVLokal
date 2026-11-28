import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
test("accessible editing workspace and PDF reading order, Unicode and links", async ({
  page,
}, info) => {
  await page.goto("./");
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
  await page.goto("./");
  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".gallery")).toHaveScreenshot(
    "template-gallery.png",
    { maxDiffPixelRatio: 0.045 },
  );
});
test("translation requires approval and preserves original fields", async ({
  page,
}) => {
  let sent: Record<string, unknown> | null = null;
  await page.route("https://translate.example/translate", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { translatedText: ["Produktdesigner"] } });
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Language variants" }).click();
  await page.locator('[data-send="0"]').check();
  await page.locator("summary").filter({ hasText: "LibreTranslate" }).click();
  await page.locator("#endpoint").fill("https://translate.example/translate");
  page.once("dialog", (d) => d.dismiss());
  await page.locator("#send").click();
  expect(sent).toBeNull();
  page.once("dialog", (d) => d.accept());
  await page.locator("#send").click();
  await expect(page.locator('[data-trans="0"]')).toHaveValue("Produktdesigner");
  expect(sent).toEqual({
    q: ["Product Designer"],
    source: "en",
    target: "de",
    format: "text",
  });
  await page.locator("#apply").click();
  await expect(page.locator("#sheetwrap .cvrole")).toHaveText(
    "Produktdesigner",
  );
  await page.locator(".sidebtn[data-action=library]").click();
  await page
    .locator(".itemtitle")
    .filter({ hasText: "Product Designer CV" })
    .last()
    .click();
  await expect(page.locator("#sheetwrap .cvrole")).toHaveText(
    "Product Designer",
  );
});
test("delete all removes persistent records", async ({ page }) => {
  await page.goto("./");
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
