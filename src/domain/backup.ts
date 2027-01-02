import { z } from "zod";
import { schema, defaults, type Resume } from "./schema";
import { safeURL } from "./url";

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
                          design: {
                              ...defaults,
                              ...(resume.design as object),
                          },
                      }
                    : resume
            )
        );
    for (const record of imported) {
        const urls = [
            record.personal.website,
            record.personal.github,
            record.personal.linkedin,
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
