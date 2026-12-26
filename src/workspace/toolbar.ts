import { translationReviewNotice } from "../document-dialogs";
import { iconMarkup, actionButton, escapeHTML } from "../ui";
import { t } from "../locale";
import { flag, names } from "../languages";
import type { Resume } from "../domain";
import { homeLink } from "./brand";
export function toolbar(resume: Resume, design: boolean) {
    return /* HTML */ `
        <header class="topbar">
            <div class="crumb">
                ${actionButton("collapse", "menu", "Navigation", "iconbtn navtoggle", true)}
                ${homeLink()}
                ${actionButton("library", "folder", "My CVs", "crumbbtn")}${iconMarkup("right")}
                <b>${t("CV editor")}</b>
            </div>
            <div class="topactions">
                <span id="network" aria-live="polite"></span>
                <span id="status" role="status"></span>
                <span class="vline"></span>
                ${actionButton("undo", "undo", "Undo", "iconbtn", true)}
                ${actionButton("redo", "redo", "Redo", "iconbtn", true)}
                <button class="primary" data-action="export">
                    ${iconMarkup("download")}${t("Export")}${iconMarkup("down")}
                </button>
            </div>
        </header>
        <div class="documentbar">
            <div class="docicon">${iconMarkup("file")}</div>
            <div>
                <div class="doctitle">
                    <h1>${escapeHTML(resume.title)}</h1>
                    ${actionButton("rename", "pencil", "Rename", "iconbtn", true)}
                </div>
                <div class="docmeta">
                    <button class="version-link" data-action="variant">
                        ${flag(resume.language)}${names[resume.language]}${iconMarkup("down")}
                    </button>
                    <b>·</b>
                    <span>
                        ${iconMarkup("template")}${escapeHTML(resume.design.template)}
                    </span>
                    <b>·</b>
                    <span>${resume.design.page}</span>
                </div>
                ${translationReviewNotice(resume)}
            </div>
            <div class="tabs">
                ${actionButton("content", "edit", "Edit content", !design ? "active" : "")}
                ${actionButton("design", "palette", "Design", design ? "active" : "")}
            </div>
        </div>
        <div class="mobilemodes">
            ${actionButton("mobileedit", "edit", "Editor")}
            ${actionButton("mobilepreview", "eye", "Preview")}
        </div>
    `;
}
