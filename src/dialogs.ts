import { db } from "./storage";

import type { Resume } from "./domain";
import {
    currentTheme,
    languageControl,
    setTheme,
    themeControl,
} from "./appearance-controls";
import { sectionHeading } from "./preview";
import { t, setLocale, uiLang } from "./locale";
import {
    actionButton,
    escapeHTML,
    iconMarkup,
    modal,
    requireElement,
    kindIcon,
    type Icon,
} from "./ui";
import { options, languageOf } from "./languages";

function settingsLink(action: string, icon: Icon, label: string, description: string) {
    return /* HTML */ `
        <button class="settings-link" data-action="${action}">
            <span class="settings-icon">${iconMarkup(icon)}</span>
            <span>
                <strong>${t(label)}</strong>
                <small>${t(description)}</small>
            </span>
            ${iconMarkup("right")}
        </button>
    `;
}

export function settings(
    updateAvailable: boolean,
    language: Resume["language"],
    refresh: () => void
) {
    const workspaceLanguage = languageOf(uiLang());
    const dialogMarkup = /* HTML */ `
        <section class="settings-group">
            <h3>${iconMarkup("monitor")}${t("Workspace")}</h3>
            ${languageControl(workspaceLanguage)}
            <fieldset class="setup-group">
                <legend>${t("Appearance")}</legend>
                ${themeControl(currentTheme())}
            </fieldset>
        </section>
        <section class="settings-group">
            <h3>${iconMarkup("file")}${t("This CV")}</h3>
            <label class="field">
                ${t("Resume language")}
                <select data-option="doclang">
                    ${options(language)}
                </select>
            </label>
            ${settingsLink("variant", "language", "Language versions", "Manage translations of this document.")}
        </section>
        ${settingsLink("privacy", "shield", "Privacy & storage", "Storage, backups and offline files.")}
        ${updateAvailable ? actionButton("update", "refresh", "Install update", "smallbtn") : ""}
    `;
    modal("Settings", dialogMarkup);
    const dialog = requireElement<HTMLDialogElement>("#modal");
    async function applyLanguage(value: string) {
        await setLocale(languageOf(value));
        refresh();
        settings(updateAvailable, language, refresh);
    }
    for (const button of dialog.querySelectorAll<HTMLButtonElement>(
        "[data-language]"
    )) {
        button.onclick = () => applyLanguage(button.dataset.language!);
    }
    const region = dialog.querySelector<HTMLSelectElement>("#region");
    if (region) {
        region.onchange = () => applyLanguage(region.value);
    }
    for (const button of dialog.querySelectorAll<HTMLButtonElement>(
        "[data-theme-choice]"
    )) {
        button.onclick = () => {
            setTheme(button.dataset.themeChoice!);
            refresh();
            settings(updateAvailable, language, refresh);
            dialog
                .querySelector<HTMLButtonElement>(
                    "[data-theme-choice][aria-pressed=true]"
                )
                ?.focus();
        };
    }
}

export async function privacy(
    records: ReadonlyMap<string, Resume>,
    offline: boolean,
    autosave: boolean,
    toggle: (enabled: boolean) => void
) {
    const installed = await db.packs
        .toCollection()
        .primaryKeys()
        .catch(() => []);
    const bytes = new Blob([JSON.stringify([...records.values()])]).size;
    const dialogMarkup = /* HTML */ `
        <div class="privacybanner">${iconMarkup("shield")} ${t("Local workspace")}</div>
        <p>${t("Browser storage can be cleared. Keep a JSON backup of your work.")}</p>
        <label class="tick">
            <input id="autosave" type="checkbox" ${autosave ? "checked" : ""} />
            ${t("Autosave")}
        </label>
        <dl>
            <dt>${t("Offline access")}</dt>
            <dd>${t(offline ? "Offline ready" : "Preparing offline access")}</dd>
            <dt>${t("CV data")}</dt>
            <dd>${Math.ceil(bytes / 1024)} KB</dd>
            <dt>${t("Translation models")}</dt>
            <dd>
                ${installed.length ? installed.map((p) => escapeHTML(p.slice(0, 2) + " → " + p.slice(2))).join(", ") : "0"}
            </dd>
            <dt>${t("External services")}</dt>
            <dd>${t("Off by default")}</dd>
        </dl>
        <div class="actions">
            ${installed.length ? actionButton("remove-packs", "trash", "Remove language packs", "smallbtn") : ""}
            ${actionButton("backup", "download", "Export all CVs", "smallbtn")}
            ${actionButton("encrypt", "lock", "Create encrypted backup", "smallbtn")}
            ${actionButton("restore", "upload", "Restore encrypted backup", "smallbtn")}
            ${actionButton("wipe", "trash", "Delete all CVs", "smallbtn")}
            ${offline ? actionButton("clearcache", "disk", "Remove offline files", "smallbtn") : ""}
        </div>
    `;
    modal("Privacy & storage", dialogMarkup);
    requireElement("#autosave").onchange = (e) =>
        toggle((e.target as HTMLInputElement).checked);
}

export function manage(resume: Resume) {
    const rows = resume.sections.map((section, index) => {
        const heading = sectionHeading(section, resume.language);
        const deleteLabel = escapeHTML(t("Delete section") + " · " + heading);
        return /* HTML */ `
            <div class="listrow">
                ${iconMarkup(kindIcon(section.kind))}
                <b class="grow">${escapeHTML(heading)}</b>
                ${actionButton("sup:" + index, "up", "Move up", "iconbtn", true)}
                ${actionButton("sdown:" + index, "lower", "Move down", "iconbtn", true)}
                <button
                    type="button"
                    class="iconbtn"
                    data-action="sectiondelete:${section.id}"
                    aria-label="${deleteLabel}"
                    title="${deleteLabel}"
                >
                    ${iconMarkup("trash")}
                </button>
            </div>
        `;
    });
    const addButton = actionButton("addsection", "plus", "Add section", "softbtn");
    modal("Manage sections", rows.join("") + addButton);
}
