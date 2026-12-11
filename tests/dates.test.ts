import { test, expect } from "vitest";
import { makeResume } from "../src/domain";
import { formatDate } from "../src/preview";

test("formats month precision dates in the document language", () => {
    const resume = makeResume();
    resume.language = "de-AT";
    expect(formatDate("2022-10", resume)).toMatch(/Okt.*2022/);
    expect(formatDate("2022", resume)).toBe("2022");
    resume.design.dateFormat = "original";
    expect(formatDate("2022-10", resume)).toBe("2022-10");
});
