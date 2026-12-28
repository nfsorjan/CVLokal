import { expect, test } from "@playwright/test";

test("first CV is configured, stays unsaved through reload, and joins the home library on first edit", async ({
    page,
}) => {
    await page.goto("./");
    await expect(page).toHaveTitle("Welcome to CVLokal · CVLokal");
    await page.getByRole("button", { name: "Deutsch", exact: true }).click();
    await expect(page).toHaveTitle("Willkommen bei CVLokal · CVLokal");
    await expect(page.locator("#region")).toHaveValue("de-AT");
    await page.locator("dialog [data-theme-choice=Dark]").click();
    await page.locator("#setup-save").click();
    await expect(page).toHaveTitle("Vorlage auswählen · CVLokal");
    await expect(page.locator("[data-template=Alpine]")).toContainText("Linz");
    await page.locator("[data-template=Engineer]").click();
    await expect(page.locator("#sheetwrap article")).toHaveClass(/engineer/);
    await page.locator("#setup-back").click();
    await page.locator("#setup-save").click();
    await expect(page.locator("[data-template=Engineer]")).toHaveAttribute(
        "aria-pressed",
        "true"
    );
    await page.locator("#setup-next").click();
    const profile = page.locator('input[value="Profile"]');
    await expect(profile).not.toBeChecked();
    await profile.check();
    await page.locator('input[value="Education"]').uncheck();
    await expect(
        page.locator(".sectionlink").filter({ hasText: "Ausbildung" })
    ).toHaveCount(0);
    await page.locator("#setup-next").click();
    await expect(page.locator("#sheetwrap article")).toHaveClass(/engineer/);
    await expect(page.locator('[data-field="p.first"]')).toHaveValue("");
    await page.reload();
    await expect(page.locator("dialog")).not.toBeVisible();
    await expect(
        page.getByRole("button", { name: "Vorheriger Abschnitt" })
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Nächster Abschnitt" }).click();
    await expect(page.locator(".section-top h2")).toHaveText("Kurzprofil");
    await page.getByRole("button", { name: "Vorheriger Abschnitt" }).click();
    await expect(page.locator('[data-field="p.first"]')).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "Dark");
    await expect(page.locator(".sectionlink")).not.toContainText(["Ausbildung"]);
    await page.locator(".sidebtn[data-action=library]").click();
    await expect(page.locator(".cv-card")).toHaveCount(0);
    await page.reload();
    await expect(page.locator(".home-empty")).toBeVisible();
    await page.locator("[data-action=draft]").click();
    await page.locator(".sectionlink").filter({ hasText: "Kurzprofil" }).click();
    const heading = page.locator('[data-field="s.name"]');
    await expect(heading).toHaveValue("");
    await expect(heading).toHaveAttribute("placeholder", "Kurzprofil");
    await heading.fill("Über mich");
    await expect(page).toHaveTitle(/^Über mich ·/);
    await expect(page.locator("#status")).toContainText("Lokal gespeichert");
    await heading.fill("");
    await expect(page.locator(".section-top h2")).toHaveText("Kurzprofil");
    await page.locator("[data-action=settings]").click();
    await page.locator("#region").selectOption("de-CH");
    await expect(page.locator("html")).toHaveAttribute("lang", "de-CH");
    await page.locator("dialog [data-language=cs]").click();
    await expect(page).toHaveTitle("Nastavení · CVLokal");
    await page.locator("[data-option=doclang]").selectOption("cs");
    await page.locator("dialog [data-action=close]").click();
    await expect(heading).toHaveAttribute("placeholder", "Profesní profil");
    await expect(page).toHaveTitle(/^Profesní profil · .* \(cs\) · CVLokal$/);
    await page.locator(".sidebtn[data-action=library]").click();
    await expect(page).toHaveTitle("Moje životopisy · CVLokal");
    await expect(page.locator(".cv-card")).toHaveCount(1);
    await expect(page.locator(".author-credit")).toHaveAttribute(
        "href",
        "https://github.com/nfsorjan"
    );
    await page.locator(".card-open").click();
    await page.locator("[data-action=design]").first().click();
    await expect(page).toHaveTitle(/^Vzhled ·/);
    await expect(page.locator(".sample").first()).toContainText("Jan Novák");
});

test("a mobile draft can visit every default section and return without opening the menu", async ({
    page,
}) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("./");
    await page.locator("#setup-save").click();
    await page.locator("#setup-next").click();
    await page.locator("#setup-next").click();

    const title = page.locator(".section-top h2");
    const previous = page.getByRole("button", { name: "Previous section" });
    const next = page.getByRole("button", { name: "Next section" });
    const sections = [
        "Personal details",
        "Experience",
        "Education",
        "Skills",
        "Languages",
    ];
    await expect(previous).toHaveCount(0);
    for (const section of sections.slice(1)) {
        await next.click();
        await expect(title).toHaveText(section);
    }
    await expect(next).toHaveCount(0);
    for (const section of sections.slice(0, -1).reverse()) {
        await previous.click();
        await expect(title).toHaveText(section);
    }
});

test("selecting every section during setup leaves the Add section picker empty", async ({
    page,
}) => {
    await page.goto("./");
    await page.locator("#setup-save").click();
    await page.locator("#setup-next").click();
    for (const section of await page.getByRole("checkbox").all()) {
        await section.check();
    }
    await page.locator("#setup-next").click();
    await page.getByRole("button", { name: "Add section", exact: true }).click();
    const picker = page.getByRole("dialog", { name: "Add section" });
    await expect(picker).toContainText("All sections have been added.");
    await expect(picker.locator("[data-action^='add:']")).toHaveCount(0);
});
