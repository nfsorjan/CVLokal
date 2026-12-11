import type { Resume } from "./domain";
import { t } from "./locale";
import { iconMarkup, actionButton, escapeHTML } from "./ui";
import { sidebar } from "./workspace/sidebar";
import { toolbar } from "./workspace/toolbar";

export function shell(resume: Resume, selected: string, design: boolean) {
    const sectionIndex = resume.sections.findIndex(
        (section) => section.id === selected
    );
    const position = sectionIndex + 2; // Personal details precede the optional sections.
    const total = resume.sections.length + 1;
    const sectionCounter = design
        ? t("Template")
        : `${t("Section")} ${position} / ${total}`;
    return /* HTML */ `
        ${sidebar(resume, selected, design)}
        <main>
            ${toolbar(resume, design)}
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
