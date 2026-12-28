import type { Entry, Section } from "./domain";
import { actionButton, field, escapeHTML } from "./ui";
import {
    sectionFields,
    customLayouts,
    textLayout,
    languageEntry,
    proficiencyLevels,
    type FieldKey,
} from "./section-fields";
import { checked, select } from "./form-controls";
import { t } from "./locale";

const fallbackLabels = sectionFields["Custom section"];
const fieldOrder: FieldKey[] = [
    "title",
    "subtitle",
    "start",
    "end",
    "ongoing",
    "details",
    "url",
];

function entryFields(section: Section, original: Entry, index: number) {
    const prefix = "e." + index + ".";
    const layout = textLayout(section);
    if (layout) {
        return field(
            layout === "Bullet list" ? "Bullet text" : "Paragraph",
            prefix + "details",
            original.details,
            true,
            undefined,
            true
        );
    }
    const entry = section.kind === "Languages" ? languageEntry(original) : original;
    const labels = sectionFields[section.kind];
    return fieldOrder
        .map((key) => {
            // Keep populated fields from older CVs accessible even when new entries omit them.
            const label = labels[key] ?? (entry[key] ? fallbackLabels[key] : undefined);
            if (!label) {
                return "";
            }
            if (key === "ongoing") {
                return checked(label, prefix + key, entry.ongoing);
            }
            const suggestions =
                section.kind === "Languages" && key === "subtitle"
                    ? "language-levels"
                    : "";
            return field(
                label,
                prefix + key,
                entry[key],
                key !== "start" && key !== "end",
                undefined,
                key === "details",
                "",
                suggestions
            );
        })
        .join("");
}

export function sectionEditor(
    section: Section,
    language: string,
    manual: boolean,
    bilingual: boolean
) {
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
        ${manual ? checked("Start section on a new page", "s.pageBreakBefore", !!section.pageBreakBefore) : ""}
        ${section.kind === "Custom section" ? select("Entry layout", "sectionLayout", customLayouts, section.layout ?? "Detailed entries") : ""}
        ${textLayout(section) ? `<p>${t("Each entry uses its description. Switch to detailed entries to see all fields.")}</p>` : ""}
        ${section.kind === "Languages" ? `<datalist id="language-levels">${[...proficiencyLevels, t("Native language", language)].map((level) => `<option value="${escapeHTML(level)}"></option>`).join("")}</datalist>` : ""}
        ${section.entries
            .map(
                (entry, index) => /* HTML */ `
                    <div class="entry">
                        <div class="entryhead">
                            <b>
                                ${escapeHTML(textLayout(section) ? String(index + 1) : entry.title || t(sectionFields[section.kind].title ?? "Description"))}
                            </b>
                            <div>
                                ${actionButton("entryup:" + index, "up", "Move up", "iconbtn", true)}
                                ${actionButton("entrydown:" + index, "lower", "Move down", "iconbtn", true)}
                                ${actionButton("entrydelete:" + index, "trash", "Delete", "iconbtn", true)}
                            </div>
                        </div>
                        <div class="fields">
                            ${entryFields(section, entry, index)}
                            ${bilingual && section.kind === "Experience" ? field("English job title (optional)", "e." + index + ".englishTitle", entry.englishTitle ?? "", true) : ""}
                        </div>
                        ${manual ? checked("Start entry on a new page", "e." + index + ".pageBreakBefore", !!entry.pageBreakBefore) : ""}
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
