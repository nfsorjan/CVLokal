import { defaults, type Resume, type Entry, type Section } from "./schema";

export function newEntry(
    title = "",
    subtitle = "",
    start = "",
    end = "",
    details = ""
): Entry {
    return {
        id: crypto.randomUUID(),
        title,
        subtitle,
        start,
        end,
        details,
        url: "",
        ongoing: false,
    };
}

export function newSection(kind: Section["kind"], name: string = ""): Section {
    return { id: crypto.randomUUID(), kind, name, visible: true, entries: [] };
}

export const defaultSections: Section["kind"][] = [
    "Experience",
    "Education",
    "Skills",
    "Languages",
];

export function makeResume(
    sections: readonly Section["kind"][] = defaultSections
): Resume {
    const now = new Date().toISOString();
    const resume: Resume = {
        version: 1,
        id: crypto.randomUUID(),
        title: "Untitled CV",
        titleMode: "automatic",
        created: now,
        updated: now,
        language: "en",
        personal: {
            first: "",
            last: "",
            headline: "",
            email: "",
            phone: "",
            location: "",
            website: "",
            github: "",
            linkedin: "",
            availability: "",
            relocation: "",
            photo: "",
        },
        sections: sections.map((kind) => newSection(kind)),
        design: { ...defaults },
    };
    return resume;
}

export function move<T>(items: T[], index: number, delta: number) {
    const target = index + delta;
    if (index >= 0 && target >= 0 && target < items.length) {
        items.splice(target, 0, items.splice(index, 1)[0]);
    }
}
