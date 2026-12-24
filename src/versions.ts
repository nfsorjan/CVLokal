import type { TranslationOptions } from "./domain";
import { languageEntry, proficiencyLevels } from "./section-fields";
import { t } from "./locale";
import {
    availability,
    localizedChoice,
    localizedRegions,
    localizedLanguage,
    currentDateLabel,
} from "./translator/structured-fields";
import { usesAutomaticTitle, refreshResumeTitle } from "./resume-title";
import { schema, type Resume } from "./domain";
import { type Language, names } from "./languages";
import { translateLocally } from "./local-engine";

export function family(resume: Resume, all: ReadonlyMap<string, Resume>) {
    const seen = new Set<string>();
    let source = resume;
    while (source.parent && all.has(source.parent) && !seen.has(source.parent)) {
        seen.add(source.id);
        source = all.get(source.parent)!;
    }
    return {
        source,
        versions: [...all.values()].filter((x) => x.parent === source.id),
    };
}

function translatableFields(copy: Resume, target: Language) {
    const fields: { value: string; set: (v: string) => void }[] = [];
    function add<T extends object, K extends keyof T>(object: T, key: K) {
        const value = object[key];
        if (typeof value === "string" && value.trim()) {
            fields.push({ value, set: (v) => Object.assign(object, { [key]: v }) });
        }
    }
    function addDescriptor(
        entry: Resume["sections"][number]["entries"][number],
        key: "title" | "subtitle"
    ) {
        const match = /^(.*?\s+[–—-]\s+)(.+)$/u.exec(entry[key]);
        if (match) {
            fields.push({
                value: match[2],
                set: (translated) => {
                    entry[key] = match[1] + translated;
                },
            });
        }
    }
    add(copy.personal, "headline");
    const start = localizedChoice(copy.personal.availability, availability, target);
    if (start) {
        copy.personal.availability = start;
    } else {
        add(copy.personal, "availability");
    }
    if (copy.personal.relocationMode === "places") {
        copy.personal.relocation = localizedRegions(copy.personal.relocation, target);
    }
    if (!copy.personal.relocationMode || copy.personal.relocationMode === "custom") {
        add(copy.personal, "relocation");
    }
    for (const section of copy.sections) {
        if (section.name === t(section.kind, copy.language)) {
            section.name = section.kind;
        } else if (section.name !== section.kind) {
            add(section, "name");
        }
        for (const entry of section.entries) {
            const project = [
                "Projects",
                "Commercial projects",
                "Open-source projects",
            ].includes(section.kind);
            const namedTitle =
                project ||
                ["Awards", "Certifications", "Publications"].includes(section.kind);
            entry.end = currentDateLabel(entry.end, target);

            // Older CVs sometimes store a role in the project name field.
            const roleTitle =
                /(?:spoluzakladatel|co-founder|mitgründer|developer|vývojář|entwickler|maintainer|přispěvatel|contributor)/iu.test(
                    entry.title
                );
            if (section.kind === "Languages") {
                Object.assign(entry, languageEntry(entry));
                const language = localizedLanguage(entry.title, target);
                if (language) {
                    entry.title = language;
                } else {
                    add(entry, "title");
                }
                const native = localizedChoice(
                    entry.subtitle,
                    ["Native language"],
                    target
                );
                if (native) {
                    entry.subtitle = native;
                } else if (
                    !proficiencyLevels.some((level) => level === entry.subtitle)
                ) {
                    add(entry, "subtitle");
                }
            } else {
                if (!namedTitle || (project && roleTitle)) {
                    add(entry, "title");
                } else {
                    addDescriptor(entry, "title");
                }

                if (
                    ["Skills", "Custom section", "Profile"].includes(section.kind) ||
                    /^(private client|individuální klient|Privatkunde|Auftraggeber|Einzelkunde)$/iu.test(
                        entry.subtitle
                    )
                ) {
                    add(entry, "subtitle");
                } else {
                    addDescriptor(entry, "subtitle");
                }
            }
            add(entry, "details");
        }
    }
    return fields;
}

export async function generateVersion(
    source: Resume,
    target: Language,
    previous: Resume | undefined,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void,
    options: TranslationOptions = previous?.translationOptions ?? {
        mode: "fast",
        terms: [],
    }
) {
    const copy = structuredClone(source);
    const fields = translatableFields(copy, target);
    const unique = [...new Set(fields.map((field) => field.value))];
    const result = await translateLocally(
        unique,
        source,
        target,
        signal,
        download,
        progress,
        options
    );
    const byText = new Map(unique.map((v, n) => [v, result[n]]));
    fields.forEach((field) => field.set(byText.get(field.value)!));
    const now = new Date().toISOString();
    Object.assign(copy, {
        id: previous?.id ?? crypto.randomUUID(),
        parent: source.id,
        language: target,
        sourceUpdated: source.updated,
        liveTranslation: true,
        translationOptions: options,

        created: previous?.created ?? now,
        updated: now,
    });
    if (previous?.titleMode === "manual") {
        copy.titleMode = "manual";
        copy.title = previous.title;
    } else if (usesAutomaticTitle(source)) {
        refreshResumeTitle(copy);
    } else {
        delete copy.titleMode;
        copy.title = source.title.slice(0, 460) + " · " + names[target];
    }
    return schema.parse(copy);
}
