import { kinds } from "./domain";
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

export function exportDialog() {
    const dialogMarkup = /* HTML */ `
        <p>${t("Choose a format for your CV.")}</p>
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

export function addSectionDialog() {
    const dialogMarkup = /* HTML */ `
        <div class="sectionchoices">
            ${kinds.map((k) => actionButton("add:" + k, kindIcon(k), k, "smallbtn")).join("")}
        </div>
    `;
    modal("Add section", dialogMarkup);
}
