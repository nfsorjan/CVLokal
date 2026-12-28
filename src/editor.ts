import type { Resume } from "./domain";
import { personalEditor } from "./personal-editor";
import { designEditor } from "./design-editor";
import { sectionEditor } from "./section-editor";
import { sectionHeading } from "./preview";
import { actionButton, escapeHTML, iconMarkup, kindIcon, type Icon } from "./ui";
import { t } from "./locale";

export function editor(resume: Resume, selected: string, design: boolean) {
    const section = resume.sections.find((section) => section.id === selected);
    let title: string;
    let description: string;
    let icon: Icon;
    let content: string;

    if (design) {
        title = t("Design");
        description = t("Choose a template and customize your document.");
        icon = "palette";
        content = designEditor(resume);
    } else if (section) {
        title = sectionHeading(section, resume.language);
        description =
            section.kind === "Profile"
                ? t(
                      "Summarize your experience and what you bring to this role in two or three sentences."
                  )
                : "";
        icon = kindIcon(section.kind);
        content = sectionEditor(
            section,
            resume.language,
            resume.design.pagination === "Manual",
            resume.design.template === "ATS Classic" &&
                resume.language !== "en" &&
                !!resume.design.bilingualHeadings
        );
    } else {
        title = t("Personal details");
        description = t("Your name, professional title, and contact information.");
        icon = "user";
        content = personalEditor(resume);
    }

    const panels = ["personal", ...resume.sections.map((item) => item.id)];
    const index = panels.indexOf(section?.id ?? "personal");
    const previous = panels[index - 1];
    const next = panels[index + 1];
    const navigation =
        design || panels.length === 1
            ? ""
            : `<div class="nextrow">
        ${previous ? actionButton("section:" + previous, "previous", "Previous section", "nextbtn previous") : ""}
        ${next ? actionButton("section:" + next, "next", "Next section", "nextbtn") : ""}
    </div>`;
    return /* HTML */ `
        <div class="section-top">
            <div class="section-symbol">${iconMarkup(icon)}</div>
            <div>
                <h2>${escapeHTML(title)}</h2>
                ${description ? `<p>${escapeHTML(description)}</p>` : ""}
            </div>
        </div>
        ${content} ${navigation}
    `;
}
