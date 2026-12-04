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
    const r = sampleResume();
    expect(parseBackup(JSON.stringify({ format: "CVLokal/1", resumes: [r] }))).toEqual([
        r,
    ]);
    expect(
        parseBackup(JSON.stringify({ ...r, version: 0, design: undefined }))[0].design
    ).toEqual(r.design);
    expect(() => parseBackup(JSON.stringify({ ...r, version: 2 }))).toThrow();
});

test("constrains imported photos, layouts and URLs", () => {
    const r = makeResume();
    expect(
        schema.safeParse({
            ...r,
            personal: { ...r.personal, photo: "https://example.com/photo" },
        }).success
    ).toBe(false);
    expect(schema.safeParse({ ...r, design: { ...r.design, size: 900 } }).success).toBe(
        false
    );
    expect(safeURL("javascript:alert(1)")).toBe("");
    expect(safeURL("example.com")).toBe("https://example.com/");
});

test("all template preferences preserve section data and ordering", () => {
    const r = sampleResume();
    const original = structuredClone(r.sections);
    for (const template of templates) {
        r.design.template = template;
        expect(schema.parse(r).sections).toEqual(original);
    }
    move(r.sections, 1, -1);
    expect(r.sections[0].id).toBe(original[1].id);
    move(r.sections, 0, -1);
    expect(r.sections[0].id).toBe(original[1].id);
});

test("local copies can be edited and removed independently", async () => {
    const r = sampleResume();
    await save(r);
    const clone = { ...r, id: crypto.randomUUID(), title: "Another CV" };
    await save(clone);
    await db.resumes.delete(r.id);
    expect(await db.resumes.get(clone.id)).toEqual(clone);
    expect(await db.resumes.get(r.id)).toBeUndefined();
});

test("legacy German backups default to Austria and preserve old relocation notes", () => {
    const cv = makeResume();
    cv.personal.relocation = "Vienna from October";
    const imported = parseBackup(JSON.stringify({ ...cv, language: "de" }))[0];
    expect(imported.language).toBe("de-AT");
    expect(imported.personal.relocation).toBe(cv.personal.relocation);
});
