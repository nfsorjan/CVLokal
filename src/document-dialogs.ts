import { kinds, type Resume } from "./domain";
import { t } from "./locale";
import {
    actionButton,
    close,
    escapeHTML,
    iconMarkup,
    kindIcon,
    modal,
    requireElement,
} from "./ui";

export function renameDialog(currentTitle: string, onSave: (title: string) => void) {
    const dialogMarkup = /* HTML */ `
        <form id="rename">
            <label class="field">
                ${t("Title")}
                <input
                    name="title"
                    value="${escapeHTML(currentTitle)}"
                    maxlength="500"
                    required
                />
            </label>
            <button class="primary">${t("Save")}</button>
        </form>
    `;
    modal("Rename", dialogMarkup);
    requireElement("#rename").onsubmit = (e) => {
        e.preventDefault();
        const title = String(
            new FormData(e.target as HTMLFormElement).get("title")
        ).trim();
        if (title) {
            onSave(title);
            close();
        }
    };
}

export function translationReviewNotice(resume: Resume) {
    return resume.parent
        ? `<p class="translation-review">${t("Automatic translation. Review the wording, qualifications and numbers before sending this CV.")}</p>`
        : "";
}

export function exportDialog(resume: Resume) {
    const dialogMarkup = /* HTML */ `
        <p>${t("Choose a format for your CV.")}</p>
        ${translationReviewNotice(resume)}
        <button class="option" data-action="print">
            ${iconMarkup("print")}
            <span>
                <b>${t("Print / Save PDF")}</b>
                <small>${t("Open the browser print dialog.")}</small>
            </span>
            ${iconMarkup("right")}
        </button>
        <button class="option" data-action="json">
            ${iconMarkup("json")}
            <span>
                <b>${t("Export JSON")}</b>
                <small>${t("Download an editable backup.")}</small>
            </span>
            ${iconMarkup("right")}
        </button>
    `;
    modal("Export", dialogMarkup);
}

export function availableSections(resume: Resume) {
    const existing = new Set(resume.sections.map((section) => section.kind));
    return kinds.filter((kind) => !existing.has(kind));
}

export function addSectionDialog(resume: Resume) {
    const choices = availableSections(resume).map((kind) =>
        actionButton("add:" + kind, kindIcon(kind), kind, "smallbtn")
    );
    const content = choices.length
        ? `<div class="sectionchoices">${choices.join("")}</div>`
        : `<p>${t("All sections have been added.")}</p>`;
    modal("Add section", content);
}
