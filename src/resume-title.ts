import type { Resume } from "./domain";
import czech from "./locales/cs.json";
import german from "./locales/de.json";

const untitled = {
    en: "Untitled CV",
    cs: czech["Untitled CV"],
    de: german["Untitled CV"],
};

export function usesAutomaticTitle(resume: Resume) {
    if (resume.titleMode) {
        return resume.titleMode === "automatic";
    }
    // Existing backups have no title mode. Only adopt a known default title.
    return Object.values(untitled).includes(resume.title);
}

export function refreshResumeTitle(resume: Resume) {
    if (!usesAutomaticTitle(resume)) {
        return;
    }
    resume.titleMode = "automatic";
    const first = resume.personal.first.trim();
    const last = resume.personal.last.trim();
    const language = resume.language;
    if (!first || !last || !resume.documentNumber) {
        resume.title =
            language === "cs"
                ? untitled.cs
                : language === "en"
                  ? untitled.en
                  : untitled.de;
        return;
    }
    const suffix = ` - ${resume.documentNumber} - ${language.toUpperCase()}`;
    const name = `${first} ${last}`;
    resume.title = name.slice(0, 500 - suffix.length).trimEnd() + suffix;
}

export function assignDocumentNumber(resume: Resume, occupied: Set<number>) {
    if (resume.parent || !usesAutomaticTitle(resume)) {
        return;
    }
    if (!resume.personal.first.trim() || !resume.personal.last.trim()) {
        return;
    }
    resume.documentNumber = availableNumber(resume.documentNumber, occupied);
}

function availableNumber(preferred: number | undefined, occupied: Set<number>) {
    if (preferred && !occupied.has(preferred)) {
        return preferred;
    }
    let next = 1;
    for (const number of occupied) {
        next = Math.max(next, number + 1);
    }
    if (!Number.isSafeInteger(next)) {
        next = 1;
        while (occupied.has(next)) {
            next++;
        }
    }
    return next;
}

export function nameImportedResumes(records: Resume[], occupied: Set<number>) {
    const originals = new Map<string, Resume>();
    for (const resume of records) {
        if (resume.parent) {
            continue;
        }
        originals.set(resume.id, resume);
        if (resume.documentNumber) {
            resume.documentNumber = availableNumber(resume.documentNumber, occupied);
        } else {
            assignDocumentNumber(resume, occupied);
        }
        if (resume.documentNumber) {
            occupied.add(resume.documentNumber);
        }
        refreshResumeTitle(resume);
    }
    for (const resume of records) {
        if (!resume.parent) {
            continue;
        }
        const original = originals.get(resume.parent);
        if (original?.documentNumber) {
            resume.documentNumber = original.documentNumber;
        }
        refreshResumeTitle(resume);
    }
}

export function occupiedNumbers(records: Iterable<Resume>, exceptId?: string) {
    const numbers = new Set<number>();
    for (const record of records) {
        if (record.id !== exceptId && record.documentNumber) {
            numbers.add(record.documentNumber);
        }
    }
    return numbers;
}
