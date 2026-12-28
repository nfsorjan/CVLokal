import type { Entry, Section } from "./domain";

export { customLayouts } from "./domain/schema";
export const proficiencyLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export function languageEntry(entry: Entry): Entry {
    const level = entry.details.trim().toUpperCase();
    if (!entry.subtitle && proficiencyLevels.some((value) => value === level)) {
        return { ...entry, subtitle: level, details: "" };
    }
    return entry;
}

export type FieldKey = Exclude<keyof Entry, "id" | "pageBreakBefore" | "englishTitle">;
type Labels = Partial<Record<FieldKey, string>>;
const duration = { start: "Start", end: "End", ongoing: "Ongoing" };
const project = {
    title: "Project name",
    ...duration,
    details: "Contribution and results",
    url: "Project link",
};

export const sectionFields: Record<Section["kind"], Labels> = {
    Profile: { details: "Description" },
    Experience: {
        title: "Job title",
        subtitle: "Employer",
        ...duration,
        details: "Responsibilities and achievements",
        url: "Related link",
    },
    Education: {
        title: "Degree or qualification",
        subtitle: "School or university",
        ...duration,
        details: "Focus and achievements",
    },
    Skills: { title: "Skill" },
    Languages: {
        title: "Language",
        subtitle: "Proficiency",
        details: "Language notes",
    },
    Projects: { ...project, subtitle: "Team or organization" },
    "Commercial projects": { ...project, subtitle: "Client" },
    "Open-source projects": {
        ...project,
        subtitle: "Team or organization",
        url: "Repository link",
    },
    Certifications: {
        title: "Credential name",
        subtitle: "Issuing organization",
        start: "Date issued",
        end: "Valid until",
        url: "Credential link",
        details: "Credential details",
    },
    Awards: {
        title: "Award name",
        subtitle: "Awarding organization",
        start: "Date received",
        details: "Reason for award",
    },
    Publications: {
        title: "Publication title",
        subtitle: "Publisher or journal",
        start: "Publication date",
        details: "Citation or summary",
        url: "Publication link",
    },
    Volunteering: {
        title: "Volunteer role",
        subtitle: "Organization",
        ...duration,
        details: "Contribution and impact",
    },
    "Custom section": {
        title: "Title",
        subtitle: "Subtitle",
        ...duration,
        details: "Description",
        url: "Link",
    },
};

export function textLayout(section: Section) {
    return section.kind === "Custom section" &&
        section.layout &&
        section.layout !== "Detailed entries"
        ? section.layout
        : undefined;
}
