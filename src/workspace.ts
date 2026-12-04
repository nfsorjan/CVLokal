import { authorCredit } from "./home";
import { sectionHeading } from "./preview";
import { languageOf, names, flag } from "./languages";
import { currentTheme, themeControl } from "./appearance-controls";
import { uiLang } from "./locale";
import { type Resume } from "./domain";
import { iconMarkup, actionButton, escapeHTML, kindIcon } from "./ui";
import { t } from "./locale";

export function shell(resume: Resume, selected: string, design: boolean) {
    const homeLink = /* HTML */ `
        <a
            class="brand-home"
            data-action="library"
            href="#home"
            aria-label="${t("My CVs")}"
        >
            <img src="${import.meta.env.BASE_URL}logo.svg" alt="" />
            <b class="brand-wordmark">CVLokal</b>
        </a>
    `;
    const sectionCounter = design
        ? t("Template")
        : t("Section") +
          " " +
          (selected === "personal"
              ? 1
              : resume.sections.findIndex((section) => section.id === selected) + 2) +
          " / " +
          (resume.sections.length + 1);
    const sectionLink = (
        key: string,
        icon: Parameters<typeof iconMarkup>[0],
        label: string
    ) => /* HTML */ `
        <button
            data-action="section:${key}"
            ${selected === key && !design ? 'aria-current="step"' : ""}
            class="sectionlink ${selected === key && !design ? "current" : ""}"
        >
            ${iconMarkup(icon)}
            <span>${escapeHTML(label)}</span>
            ${selected === key && !design ? '<b class="navdot"></b>' : ""}
        </button>
    `;
    return /* HTML */ `
        <aside class="sidebar">
            <div class="brand">
                ${homeLink}
                ${actionButton("collapse", "collapse", "Collapse navigation", "iconbtn", true)}
            </div>
            <div class="sidebody">
                <div class="eyebrow">${t("Workspace")}</div>
                ${actionButton("library", "folder", "My CVs", "sidebtn")}
                ${actionButton("variant", "language", "Language versions", "sidebtn")}
                <div class="sidediv"></div>
                <div class="sidehead">
                    <div class="eyebrow">${t("CV sections")}</div>
                    ${actionButton("manage", "sliders", "Manage sections", "iconbtn", true)}
                </div>
                <nav>
                    ${sectionLink("personal", "user", t("Personal details"))}
                    ${resume.sections.map((section) => sectionLink(section.id, kindIcon(section.kind), sectionHeading(section, resume.language))).join("")}
                </nav>
                ${actionButton("addsection", "plus", "Add section", "addsection")}
            </div>
            <div class="sidefoot">
                ${actionButton("settings", "settings", "Settings", "sidebtn")}
                ${actionButton("privacy", "shield", "Privacy & storage", "sidebtn")}
                <div class="side-preferences">
                    <button data-action="appearance" class="side-language">
                        ${flag(languageOf(uiLang()))}${names[languageOf(uiLang())]}${iconMarkup("down")}
                    </button>
                    ${themeControl(currentTheme())}
                </div>
                <div class="localcard">
                    <span class="localicon">${iconMarkup("lock")}</span>
                    <div>
                        <b>${t("Local workspace")}</b>
                        <small>${t("Your data stays on this device.")}</small>
                    </div>
                </div>
                ${authorCredit()}
            </div>
        </aside>
        <main>
            <header class="topbar">
                <div class="crumb">
                    ${actionButton("collapse", "menu", "Navigation", "iconbtn navtoggle", true)}
                    ${homeLink}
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
            <div class="workarea">
                <section class="editpane" aria-label="Editor">
                    <div class="panelcap">
                        <span class="eyebrow">
                            ${t(design ? "Design" : "Content editor")}
                        </span>
                        <span class="step">${sectionCounter}</span>
                    </div>
                    <div class="editcard" id="editor"></div>
                </section>
                <section class="previewpane">
                    <div class="previewbar">
                        <div class="previewtitle">
                            <span class="live-dot"></span>
                            ${t("Live preview")}
                        </div>
                        <div class="zoomtools">
                            ${actionButton("zoomout", "minus", "Zoom out", "iconbtn", true)}
                            <span id="zoomlabel"></span>
                            ${actionButton("zoomin", "plus", "Zoom in", "iconbtn", true)}
                            <span class="vline"></span>
                            ${actionButton("fullscreen", "expand", "Fullscreen preview", "iconbtn", true)}
                        </div>
                    </div>
                    <div class="canvas">
                        <div class="sheetwrap" id="sheetwrap"></div>
                        <div class="paperfoot">
                            <span>${iconMarkup("file")} ${resume.design.page}</span>
                            <span id="pages"></span>
                        </div>
                    </div>
                    <div class="previewfoot">
                        <span>
                            ${iconMarkup("template")} ${t("Template")}
                            <b>${escapeHTML(resume.design.template)}</b>
                        </span>
                        ${actionButton("design", "sliders", "Customize", "textbtn")}
                    </div>
                </section>
            </div>
        </main>
    `;
}
