import {
    defaults,
    kinds,
    makeResume,
    newSection,
    templates,
    type Resume,
    type Section,
} from "./domain";
import { languageOf } from "./languages";
import { t, uiLang } from "./locale";
import { preferences } from "./preferences";

export type Layout = {
    template: Resume["design"]["template"];
    sections: Section["kind"][];
};
const initialLayout: Layout = {
    template: defaults.template,
    sections: ["Profile", "Experience", "Education", "Skills", "Languages"],
};

export function preferredLayout(): Layout {
    try {
        const saved = JSON.parse(preferences.getItem("cv-layout") || "null");
        if (
            saved &&
            templates.includes(saved.template) &&
            Array.isArray(saved.sections)
        ) {
            return {
                template: saved.template,
                sections: kinds.filter((kind) => saved.sections.includes(kind)),
            };
        }
    } catch {
        /* Older or invalid preferences use the initial layout. */
    }
    return initialLayout;
}

export function blankDraft() {
    const resume = makeResume();
    const layout = preferredLayout();
    resume.language = languageOf(uiLang());
    resume.title = t("Untitled CV");
    resume.design.template = layout.template;
    resume.sections = layout.sections.map((kind) => newSection(kind));
    return resume;
}
