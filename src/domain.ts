import { locales, languageOf } from "./languages";
import { z } from "zod";

export const templates = [
    "Alpine",
    "Engineer",
    "ATS Classic",
    "Nordic",
    "Executive",
    "Graduate",
] as const;
export const kinds = [
    "Profile",
    "Experience",
    "Education",
    "Skills",
    "Projects",
    "Languages",
    "Certifications",
    "Awards",
    "Publications",
    "Volunteering",
    "Commercial projects",
    "Open-source projects",
    "Custom section",
] as const;
const short = z.string().max(500);
const long = z.string().max(30000);
const id = z.uuid();
export function safeURL(value: string) {
    if (!value) {
        return "";
    }
    try {
        const url = new URL(value.includes(":") ? value : "https://" + value);
        return ["https:", "http:"].includes(url.protocol) &&
            !!url.hostname &&
            !/\s/.test(value) &&
            !url.username &&
            !url.password
            ? url.href
            : "";
    } catch {
        return "";
    }
}

const entry = z.object({
    id,
    title: short,
    subtitle: short,
    start: short,
    end: short,
    ongoing: z.boolean(),
    details: long,
    url: short,
});

const section = z.object({
    id,
    kind: z.enum(kinds),
    name: short,
    visible: z.boolean(),
    entries: z.array(entry).max(200),
});

const personal = z.object({
    first: short,
    last: short,
    headline: short,
    email: short,
    phone: short,
    location: short,
    website: short,
    availability: short,
    relocation: short,
    relocationMode: z.enum(["omit", "open", "places", "local", "custom"]).optional(),
    photo: z
        .string()
        .max(900000)
        .regex(/^(?:data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+)?$/),
});

export const defaults = {
    template: "Alpine",
    accent: "#51458c",
    font: "Lora",
    size: 10,
    spacing: 1.45,
    margin: 15,
    page: "A4",
    align: "left",
    dates: "range",
    photo: true,
    lines: true,
    gap: 12,
    dateFormat: "written",
    dateAlign: "right",
    columns: "one",
} as const;
const design = z.object({
    template: z.enum(templates),
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    font: z.enum(["Lora", "DM Sans", "Georgia"]),
    size: z.number().min(9).max(13),
    spacing: z.number().min(1.2).max(1.8),
    margin: z.number().min(10).max(25),
    page: z.enum(["A4", "Letter"]),
    align: z.enum(["left", "center"]),
    dates: z.enum(["range", "start"]),
    photo: z.boolean(),
    lines: z.boolean(),
    gap: z.number().min(6).max(22),
    dateFormat: z.enum(["written", "numeric", "original"]).default("written"),
    dateAlign: z.enum(["left", "right"]).default("right"),
    columns: z.enum(["one", "two"]).default("one"),
});

export const schema = z.object({
    version: z.literal(1),
    id,
    title: short,
    created: z.iso.datetime(),
    updated: z.iso.datetime(),
    language: z.enum([...locales, "de"]).transform(languageOf),
    parent: id.optional(),
    liveTranslation: z.boolean().optional(),
    sourceUpdated: z.iso.datetime().optional(),
    personal,
    sections: z.array(section).max(60),
    design,
});

export type Resume = z.infer<typeof schema>;
export type Section = Resume["sections"][number];
export type Entry = Section["entries"][number];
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

export function makeResume(): Resume {
    const now = new Date().toISOString();
    const resume: Resume = {
        version: 1,
        id: crypto.randomUUID(),
        title: "Untitled CV",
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
            availability: "",
            relocation: "",
            photo: "",
        },
        sections: ["Profile", "Experience", "Education", "Skills", "Languages"].map(
            (k) => newSection(k as Section["kind"])
        ),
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

export function parseBackup(raw: string): Resume[] {
    if (new Blob([raw]).size > 12e6) {
        throw Error("File exceeds 12 MB");
    }
    const data = JSON.parse(raw);
    const list =
        Array.isArray(data.resumes) && data.format === "CVLokal/1"
            ? data.resumes
            : [data];
    const imported = z
        .array(schema)
        .min(1)
        .max(200)
        .parse(
            list.map((resume: Record<string, unknown>) =>
                resume.version === 0
                    ? {
                          ...resume,
                          version: 1,
                          design: { ...defaults, ...(resume.design as object) },
                      }
                    : resume
            )
        );
    for (const record of imported) {
        const urls = [
            record.personal.website,
            ...record.sections.flatMap((s) => s.entries.map((e) => e.url)),
        ];
        if (urls.some((url) => url && !safeURL(url))) {
            throw Error("Use valid HTTP or HTTPS links.");
        }
        const ids = record.sections.flatMap((s) => [
            s.id,
            ...s.entries.map((e) => e.id),
        ]);
        if (new Set(ids).size !== ids.length) {
            throw Error("Duplicate section or entry identifier.");
        }
    }
    if (new Set(imported.map((resume) => resume.id)).size !== imported.length) {
        throw Error("Duplicate CV identifier.");
    }
    return imported;
}
