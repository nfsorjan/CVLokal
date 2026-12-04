import { sampleResume } from "./sample-resume";
import { test, expect } from "vitest";
import { makeResume } from "../src/domain";
import { seal, unseal } from "../src/encrypted-backup";
import { formatDate } from "../src/preview";

test("encrypted backups restore the original records and authenticate the password", async () => {
    const r = sampleResume();
    const data = await (await seal([r], "sample long test password")).arrayBuffer();
    expect(await unseal(data, "sample long test password")).toEqual([r]);
    await expect(unseal(data, "another password")).rejects.toThrow();
});

test("formats month precision dates in the document language", () => {
    const r = makeResume();
    r.language = "de-AT";
    expect(formatDate("2022-10", r)).toMatch(/Okt.*2022/);
    expect(formatDate("2022", r)).toBe("2022");
    r.design.dateFormat = "original";
    expect(formatDate("2022-10", r)).toBe("2022-10");
});
