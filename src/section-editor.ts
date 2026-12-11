import type { Entry, Section } from "./domain";
import { actionButton, field, escapeHTML } from "./ui";
import { checked } from "./form-controls";
import { t } from "./locale";

function entryFields(kind: Section["kind"], entry: Entry, index: number) {
    const prefix = "e." + index + ".";
    const fields: string[] = [];
    if (kind !== "Profile") {
        fields.push(field("Title", prefix + "title", entry.title, true));
        fields.push(
            field("Organization or subtitle", prefix + "subtitle", entry.subtitle, true)
        );
    }
    if (!["Skills", "Languages", "Profile"].includes(kind)) {
        fields.push(field("Start", prefix + "start", entry.start));
        fields.push(field("End", prefix + "end", entry.end));
        fields.push(checked("Ongoing", prefix + "ongoing", entry.ongoing));
    }
    fields.push(
        field("Description", prefix + "details", entry.details, true, undefined, true)
    );
    if (kind !== "Profile") {
        fields.push(field("Link", prefix + "url", entry.url, true));
    }
    return fields.join("");
}

export function sectionEditor(section: Section, language: string) {
    const headingField = field(
        "Section heading",
        "s.name",
        section.name === section.kind ? "" : section.name,
        true,
        undefined,
        false,
        t(section.kind, language)
    );
    return /* HTML */ `
        <div class="fields">${headingField}</div>
        ${checked("Show in CV", "s.visible", section.visible)}
        ${section.entries
            .map(
                (entry, index) => /* HTML */ `
                    <div class="entry">
                        <div class="entryhead">
                            <b>${escapeHTML(entry.title || t("Description"))}</b>
                            <div>
                                ${actionButton("entryup:" + index, "up", "Move up", "iconbtn", true)}
                                ${actionButton("entrydown:" + index, "lower", "Move down", "iconbtn", true)}
                                ${actionButton("entrydelete:" + index, "trash", "Delete", "iconbtn", true)}
                            </div>
                        </div>
                        <div class="fields">
                            ${entryFields(section.kind, entry, index)}
                        </div>
                    </div>
                `
            )
            .join("")}
        ${actionButton("entryadd", "plus", "Add entry", "softbtn")}
        <hr />
        <div class="actions">
            ${actionButton("sectionreset", "refresh", "Reset", "smallbtn")}
            ${actionButton("sectiondelete", "trash", "Delete section", "smallbtn")}
        </div>
    `;
}
