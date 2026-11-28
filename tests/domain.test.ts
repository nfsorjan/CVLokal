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
import { libreProvider } from "../src/translation";
test("versioned backup preserves content and stable IDs", () => {
  const r = makeResume(true);
  expect(
    parseBackup(JSON.stringify({ format: "CVLokal/1", resumes: [r] })),
  ).toEqual([r]);
  expect(
    parseBackup(JSON.stringify({ ...r, version: 0, design: undefined }))[0]
      .design,
  ).toEqual(r.design);
  expect(() => parseBackup(JSON.stringify({ ...r, version: 2 }))).toThrow();
});
test("constrains imported photos, layouts and URLs", () => {
  const r = makeResume();
  expect(
    schema.safeParse({
      ...r,
      personal: { ...r.personal, photo: "https://example.com/photo" },
    }).success,
  ).toBe(false);
  expect(
    schema.safeParse({ ...r, design: { ...r.design, size: 900 } }).success,
  ).toBe(false);
  expect(safeURL("javascript:alert(1)")).toBe("");
  expect(safeURL("example.com")).toBe("https://example.com/");
});
test("all template preferences preserve section data and ordering", () => {
  const r = makeResume(true);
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
  const r = makeResume(true);
  await save(r);
  const clone = { ...r, id: crypto.randomUUID(), title: "Another CV" };
  await save(clone);
  await db.resumes.delete(r.id);
  expect(await db.resumes.get(clone.id)).toEqual(clone);
  expect(await db.resumes.get(r.id)).toBeUndefined();
});
test("translation requires an explicitly addressed HTTPS or loopback provider", () => {
  expect(() => libreProvider("http://example.org")).toThrow();
  expect(() => libreProvider("http://localhost:5000/translate")).not.toThrow();
});
