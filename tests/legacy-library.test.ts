import { expect, test } from "vitest";
import { visibleDocuments } from "../src/legacy-library";
import { preferences } from "../src/preferences";
import { sampleResume } from "./sample-resume";

test("the old factory example stays hidden across upgrades while edits and linked translations remain accessible", async () => {
    const example = sampleResume();
    const edited = structuredClone(example);
    edited.sections[0].entries[0].details = "My personal profile";
    expect(await visibleDocuments([edited])).toEqual([edited]);
    const translated = { ...example, id: crypto.randomUUID(), parent: example.id };
    expect(await visibleDocuments([example, translated])).toEqual([
        example,
        translated,
    ]);
    expect(await visibleDocuments([example])).toEqual([]);
    preferences.setItem("cv-layout", "{}");
    expect(await visibleDocuments([example])).toEqual([]);
    edited.updated = new Date(Date.parse(example.updated) + 1).toISOString();
    expect(await visibleDocuments([edited])).toEqual([edited]);
});
