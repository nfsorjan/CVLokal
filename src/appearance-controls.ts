import { languageOf, names, flag, type Language } from "./languages";
import { t } from "./locale";
import { iconMarkup } from "./ui";
import { preferences } from "./preferences";

const themeIcons = { Light: "sun", System: "monitor", Dark: "moon" } as const;
export type Theme = keyof typeof themeIcons;
const themes: Theme[] = ["Light", "System", "Dark"];

export function currentTheme(): Theme {
    const saved = preferences.getItem("cv-theme");
    return themes.find((theme) => theme === saved) ?? "System";
}

export function setTheme(theme: string) {
    if (!themes.some((choice) => choice === theme)) {
        return;
    }
    preferences.setItem("cv-theme", theme);
    document.documentElement.dataset.theme = theme;
}

export function themeControl(selected: Theme, language?: string) {
    const buttons = themes.map((theme) => {
        const label = t(theme, language);
        return /* HTML */ `
            <button
                type="button"
                data-theme-choice="${theme}"
                aria-label="${label}"
                title="${label}"
                aria-pressed="${theme === selected}"
            >
                ${iconMarkup(themeIcons[theme])}
                <span>${label}</span>
            </button>
        `;
    });
    return /* HTML */ `
        <div
            class="theme-switch"
            role="group"
            aria-label="${t("Appearance", language)}"
            style="--position:${themes.indexOf(selected)}"
        >
            ${buttons.join("")}
        </div>
    `;
}

export function languageControl(selected: Language) {
    const german = selected.startsWith("de");
    const languages: Language[] = ["en", german ? selected : "de-AT", "cs"];
    const choices = languages.map((language) => {
        const label = language.startsWith("de") ? "Deutsch" : names[language];
        return /* HTML */ `
            <button
                type="button"
                data-language="${language}"
                aria-pressed="${selected === language}"
            >
                ${flag(language)}${label}
            </button>
        `;
    });
    const regions = ["de-AT", "de-DE", "de-CH"].map((region) => {
        const label = names[languageOf(region)].split(" · ")[1];
        return /* HTML */ `
            <option value="${region}" ${region === selected ? "selected" : ""}>
                ${label}
            </option>
        `;
    });
    const regionSelect = /* HTML */ `
        <label class="field region">
            ${t("German region", selected)}
            <select id="region">
                ${regions.join("")}
            </select>
        </label>
    `;
    return /* HTML */ `
        <fieldset class="setup-group">
            <legend>${t("Interface language", selected)}</legend>
            <div class="lang-choices">${choices.join("")}</div>
            ${german ? regionSelect : ""}
        </fieldset>
    `;
}
