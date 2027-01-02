import { paginationModes } from "./domain/schema";
import { templates, type Resume } from "./domain";
import { actionButton, escapeHTML, iconMarkup } from "./ui";
import { select, checked } from "./form-controls";
import { templateSample } from "./template-sample";
import { paper } from "./preview";
import { t } from "./locale";

export function designEditor(resume: Resume) {
    const design = resume.design;
    const sample = templateSample(resume.language);
    return /* HTML */ `
        <div class="gallery">
            ${templates
                .map((template) => {
                    sample.design.template = template;
                    return /* HTML */ `
                        <button
                            class="sample ${template === design.template ? "chosen" : ""}"
                            data-action="template:${template}"
                        >
                            <span class="mini" inert>${paper(sample)}</span>
                            <b>
                                ${escapeHTML(template)}
                                ${template === design.template ? iconMarkup("check") : ""}
                            </b>
                        </button>
                    `;
                })
                .join("")}
        </div>
        <hr />
        <div class="fields">
            ${select("Font", "font", ["Lora", "DM Sans", "Georgia"], design.font)}
            ${select("Font size", "size", [9, 10, 11, 12, 13], design.size)}
            ${select("Margins (mm)", "margin", [10, 12, 15, 20, 25], design.margin)}
            ${select("Spacing", "spacing", [1.2, 1.45, 1.6, 1.8], design.spacing)}
            ${select("Paragraph spacing (pt)", "paragraphGap", [0, 3, 6, 9, 12], design.paragraphGap)}
            ${select("Pagination", "pagination", paginationModes, design.pagination ?? "Balanced")}
            ${select("Page size", "page", ["A4", "Letter"], design.page)}
            ${select("Header alignment", "align", ["left", "center"], design.align)}
            ${select("Section spacing", "gap", [6, 12, 18, 22], design.gap)}
            ${select("Date format", "dateFormat", ["written", "numeric", "original"], design.dateFormat)}
            ${select("Date alignment", "dateAlign", ["right", "left"], design.dateAlign)}
            ${design.template === "Nordic" ? select("Columns", "columns", ["one", "two"], design.columns) : ""}
            ${select("Dates", "dates", ["range", "start"], design.dates)}
            <label class="field">
                ${t("Accent color")}
                <input data-field="d.accent" type="color" value="${design.accent}" />
            </label>
        </div>
        ${checked("Page numbers", "d.pageNumbers", design.pageNumbers)}
        ${design.template === "ATS Classic" && resume.language !== "en" ? checked("Include English section headings", "d.bilingualHeadings", design.bilingualHeadings ?? false) : ""}
        ${checked("Profile photo", "d.photo", design.photo)}
        ${checked("Section separators", "d.lines", design.lines)}
        ${actionButton("designreset", "refresh", "Reset", "smallbtn")}
    `;
}
