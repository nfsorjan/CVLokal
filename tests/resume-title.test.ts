import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { makeResume, parseBackup } from "../src/domain";
import { nameImportedResumes, refreshResumeTitle } from "../src/resume-title";
import { saveRevision } from "../src/storage";
import { generateVersion } from "../src/versions";

function namedResume() {
    const resume = makeResume();
    resume.personal.first = "Jan";
    resume.personal.last = "Novák";
    return resume;
}

test("simultaneous originals reserve different numbers and keep them on edits", async () => {
    const first = namedResume();
    const second = namedResume();
    await Promise.all([
        saveRevision(first, undefined),
        saveRevision(second, undefined),
    ]);
    expect(new Set([first.title, second.title])).toEqual(
        new Set(["Jan Novák - 1 - EN", "Jan Novák - 2 - EN"])
    );
    const number = first.documentNumber;
    first.personal.last = "Novotný";
    await saveRevision(first, first.updated);
    expect(first.title).toBe(`Jan Novotný - ${number} - EN`);
});

test("imported originals and translations share a free number; custom titles survive a backup", () => {
    const original = namedResume();
    original.documentNumber = 1;
    const translation = {
        ...original,
        id: crypto.randomUUID(),
        parent: original.id,
        language: "cs" as const,
    };
    nameImportedResumes([translation, original], new Set([1]));
    expect(original.title).toBe("Jan Novák - 2 - EN");
    expect(translation.title).toBe("Jan Novák - 2 - CS");
    original.titleMode = "manual";
    original.title = "My application";
    const [restored] = parseBackup(JSON.stringify(original));
    restored.language = "de-CH";
    refreshResumeTitle(restored);
    expect(restored.title).toBe("My application");
});

test("regional translations use the original number and preserve an explicit rename on regeneration", async () => {
    const original = namedResume();
    original.language = "de-AT";
    original.documentNumber = 4;
    refreshResumeTitle(original);
    const translate = (previous?: typeof original) =>
        generateVersion(
            original,
            "de-CH",
            previous,
            new AbortController().signal,
            false,
            () => {}
        );
    const translated = await translate();
    expect(translated.title).toBe("Jan Novák - 4 - DE-CH");
    translated.titleMode = "manual";
    translated.title = "Bern";
    expect((await translate(translated)).title).toBe("Bern");
});
