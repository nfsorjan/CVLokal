import { languageEntry, proficiencyLevels } from "./section-fields";
import { t } from "./locale";
import {
    availability,
    localizedChoice,
    localizedRegions,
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
            if (section.kind === "Languages") {
                Object.assign(entry, languageEntry(entry));
            }
            add(entry, "details");
            if (
                section.kind === "Experience" &&
                /^(private client|individuální klient|Privatkunde)$/iu.test(
                    entry.subtitle
                )
            ) {
                add(entry, "subtitle");
            }
            if (
                [
                    "Experience",
                    "Education",
                    "Volunteering",
                    "Skills",
                    "Languages",
                    "Custom section",
                ].includes(section.kind)
            ) {
                add(entry, "title");
            }
            const native =
                section.kind === "Languages" &&
                localizedChoice(entry.subtitle, ["Native language"], target);
            if (native) {
                entry.subtitle = native;
            } else if (
                !(
                    section.kind === "Languages" &&
                    proficiencyLevels.some((level) => level === entry.subtitle)
                ) &&
                ![
                    "Experience",
                    "Education",
                    "Volunteering",
                    "Commercial projects",
                    "Open-source projects",
                    "Projects",
                    "Publications",
                    "Certifications",
                    "Awards",
                ].includes(section.kind)
            ) {
                add(entry, "subtitle");
            }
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
    progress: (msg: string) => void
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
        progress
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
