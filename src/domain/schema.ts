import { singleListMarker } from "./list-markers";
import { locales, languageOf } from "../languages";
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
const entry = z.object({
    pageBreakBefore: z.boolean().optional(),
    id,
    title: short,
    englishTitle: short.optional(),
    subtitle: short,
    start: short,
    end: short,
    ongoing: z.boolean(),
    details: long,
    url: short,
});

export const customLayouts = ["Detailed entries", "Paragraphs", "Bullet list"] as const;

const section = z.object({
    pageBreakBefore: z.boolean().optional(),
    layout: z.enum(customLayouts).optional(),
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
    github: short.default(""),
    linkedin: short.default(""),
    availability: short,
    relocation: short,
    relocationMode: z.enum(["omit", "open", "places", "local", "custom"]).optional(),
    photo: z
        .string()
        .max(900000)
        .regex(/^(?:data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+)?$/),
});

export const paginationModes = [
    "Compact",
    "Balanced",
    "Keep entries together",
    "Manual",
] as const;

export const defaults = {
    template: "Alpine",
    accent: "#51458c",
    font: "Lora",
    size: 10,
    spacing: 1.45,
    margin: 15,
    pagination: "Balanced",
    pageNumbers: false,
    page: "A4",
    align: "left",
    dates: "range",
    photo: true,
    lines: true,
    gap: 12,
    paragraphGap: 3,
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
    pagination: z.enum(paginationModes).default("Balanced"),
    pageNumbers: z.boolean().default(false),
    bilingualHeadings: z.boolean().optional(),
    margin: z.number().min(10).max(25),
    page: z.enum(["A4", "Letter"]),
    align: z.enum(["left", "center"]),
    dates: z.enum(["range", "start"]),
    photo: z.boolean(),
    lines: z.boolean(),
    gap: z.number().min(6).max(22),
    paragraphGap: z.number().min(0).max(12).default(defaults.paragraphGap),
    dateFormat: z.enum(["written", "numeric", "original"]).default("written"),
    dateAlign: z.enum(["left", "right"]).default("right"),
    columns: z.enum(["one", "two"]).default("one"),
});

export const schema = z
    .object({
        version: z.literal(1),
        id,
        title: short,
        titleMode: z.enum(["automatic", "manual"]).optional(),
        documentNumber: z
            .number()
            .int()
            .positive()
            .max(Number.MAX_SAFE_INTEGER)
            .optional(),
        created: z.iso.datetime(),
        updated: z.iso.datetime(),
        language: z.enum([...locales, "de"]).transform(languageOf),
        parent: id.optional(),
        liveTranslation: z.boolean().optional(),
        translationOptions: z
            .object({
                mode: z.enum(["fast", "thorough"]),
                terms: z
                    .array(
                        z.object({
                            source: z.string().trim().min(1).max(120),
                            target: z.string().trim().min(1).max(120),
                        })
                    )
                    .max(100),
            })
            .optional(),
        sourceUpdated: z.iso.datetime().optional(),
        personal,
        sections: z.array(section).max(60),
        design,
    })
    .transform((resume) => {
        if (resume.parent && resume.liveTranslation) {
            for (const section of resume.sections) {
                for (const entry of section.entries) {
                    entry.details = singleListMarker(entry.details);
                }
            }
        }
        return resume;
    });

export type Resume = z.infer<typeof schema>;
export type Section = Resume["sections"][number];
export type Entry = Section["entries"][number];
