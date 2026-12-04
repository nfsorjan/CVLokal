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

export async function generateVersion(
    source: Resume,
    target: Language,
    previous: Resume | undefined,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void
) {
    const copy = structuredClone(source);
    const fields: { value: string; set: (v: string) => void }[] = [];
    function add<T extends object, K extends keyof T>(object: T, key: K) {
        const value = object[key];
        if (typeof value === "string" && value.trim()) {
            fields.push({ value, set: (v) => Object.assign(object, { [key]: v }) });
        }
    }
    add(copy.personal, "headline");
    add(copy.personal, "availability");
    if (!copy.personal.relocationMode || copy.personal.relocationMode === "custom") {
        add(copy.personal, "relocation");
    }
    for (const section of copy.sections) {
        if (section.name !== section.kind) {
            add(section, "name");
        }
        for (const entry of section.entries) {
            add(entry, "details");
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
            if (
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
    const unique = [...new Set(fields.map((f) => f.value))];
    const result = await translateLocally(
        unique,
        source.language,
        target,
        signal,
        download,
        progress
    );
    const byText = new Map(unique.map((v, n) => [v, result[n]]));
    fields.forEach((f) => f.set(byText.get(f.value)!));
    const now = new Date().toISOString();
    Object.assign(copy, {
        id: previous?.id ?? crypto.randomUUID(),
        parent: source.id,
        language: target,
        sourceUpdated: source.updated,
        liveTranslation: true,
        title: source.title.slice(0, 460) + " · " + names[target],
        created: previous?.created ?? now,
        updated: now,
    });
    return schema.parse(copy);
}
