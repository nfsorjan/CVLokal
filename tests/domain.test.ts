import { sampleResume } from "./sample-resume";
import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import {
    makeResume,
    schema,
    parseBackup,
    move,
    safeURL,
    templates,
} from "../src/domain";
import { db, save } from "../src/storage";

test("versioned backup preserves content and stable IDs", () => {
    const resume = sampleResume();
    expect(
        parseBackup(JSON.stringify({ format: "CVLokal/1", resumes: [resume] }))
    ).toEqual([resume]);
    expect(
        parseBackup(JSON.stringify({ ...resume, version: 0, design: undefined }))[0]
            .design
    ).toEqual(resume.design);
    expect(() => parseBackup(JSON.stringify({ ...resume, version: 2 }))).toThrow();
});

test("constrains imported photos, layouts and URLs", () => {
    const resume = makeResume();
    expect(
        schema.safeParse({
            ...resume,
            personal: { ...resume.personal, photo: "https://example.com/photo" },
        }).success
    ).toBe(false);
    expect(
        schema.safeParse({ ...resume, design: { ...resume.design, size: 900 } }).success
    ).toBe(false);
    expect(safeURL("javascript:alert(1)")).toBe("");
    expect(safeURL("example.com")).toBe("https://example.com/");
});

test("all template preferences preserve section data and ordering", () => {
    const resume = sampleResume();
    const original = structuredClone(resume.sections);
    for (const template of templates) {
        resume.design.template = template;
        expect(schema.parse(resume).sections).toEqual(original);
    }
    move(resume.sections, 1, -1);
    expect(resume.sections[0].id).toBe(original[1].id);
    move(resume.sections, 0, -1);
    expect(resume.sections[0].id).toBe(original[1].id);
});

test("local copies can be edited and removed independently", async () => {
    const resume = sampleResume();
    await save(resume);
    const clone = { ...resume, id: crypto.randomUUID(), title: "Another CV" };
    await save(clone);
    await db.resumes.delete(resume.id);
    expect(await db.resumes.get(clone.id)).toEqual(clone);
    expect(await db.resumes.get(resume.id)).toBeUndefined();
});

test("legacy German backups default to Austria and preserve old relocation notes", () => {
    const cv = makeResume();
    cv.personal.relocation = "Vienna from October";
    const imported = parseBackup(JSON.stringify({ ...cv, language: "de" }))[0];
    expect(imported.language).toBe("de-AT");
    expect(imported.personal.relocation).toBe(cv.personal.relocation);
});
