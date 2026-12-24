import { optionsPanel } from "./options";
import type { Resume } from "../domain";
import { names, flag, locales } from "../languages";
import { t } from "../locale";
import { escapeHTML, actionButton } from "../ui";

function versionLabel(version: Resume, source: Resume) {
    if (version.id === source.id) {
        return "Original";
    }
    if (!version.liveTranslation) {
        return "Manually edited";
    }
    return version.sourceUpdated === source.updated
        ? "Live version"
        : "Update available";
}

function versionRow(version: Resume, source: Resume) {
    const isSource = version.id === source.id;
    const label = versionLabel(version, source);
    return /* HTML */ `
        <div class="listrow">
            ${flag(version.language)}
            <button class="itemtitle" data-action="open:${version.id}">
                <b>${names[version.language]}</b>
                <small>${t(label)}</small>
            </button>
            ${isSource ? "" : actionButton("delete:" + version.id, "trash", "Delete", "iconbtn", true)}
        </div>
    `;
}

export function versionList(source: Resume, versions: Resume[]) {
    return /* HTML */ `
        <p>${escapeHTML(source.title)}</p>
        ${versionRow(source, source)}
        ${versions.map((version) => versionRow(version, source)).join("")}
        <form id="generate-versions">
            <fieldset class="setup-group">
                <legend>${t("Translate this CV into")}</legend>
                <div class="target-list">
                    ${locales
                        .filter((l) => l !== source.language)
                        .map(
                            (l) => /* HTML */ `
                                <label>
                                    <input type="checkbox" value="${l}" />
                                    ${flag(l)}${names[l]}
                                </label>
                            `
                        )
                        .join("")}
                </div>
            </fieldset>
            ${locales
                .filter((language) => language !== source.language)
                .map((language) =>
                    optionsPanel(
                        language,
                        versions.find((version) => version.language === language)
                            ?.translationOptions
                    )
                )
                .join("")}
            <p>
                ${t("Translations run on this device. Editing a translated CV pauses its live updates.")}
            </p>
            <p id="pack-size" aria-live="polite"></p>
            <div class="actions">
                <button id="generate" class="primary" disabled>
                    ${t("Generate versions")}
                </button>
                ${actionButton("close", "x", "Close", "smallbtn")}
            </div>
            <output id="translation-status" role="status"></output>
        </form>
    `;
}
