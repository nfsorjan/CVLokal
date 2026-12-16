import type { Resume } from "../domain";
import { nameImportedResumes, occupiedNumbers } from "../resume-title";
import { db } from "../storage";
import { session } from "./session";

export async function importRecords(records: Resume[], persist: boolean) {
    const imported = structuredClone(records);
    const ids = new Map(imported.map((resume) => [resume.id, crypto.randomUUID()]));
    for (const resume of imported) {
        resume.id = ids.get(resume.id)!;
        if (resume.parent) {
            resume.parent = ids.get(resume.parent) || resume.parent;
        }
    }
    await session.pendingSave;
    if (persist) {
        await db.transaction("rw", db.resumes, async () => {
            const numbers = await db.resumes.orderBy("documentNumber").uniqueKeys();
            nameImportedResumes(imported, new Set(numbers.map(Number)));
            await db.resumes.bulkAdd(imported);
        });
        imported.forEach((resume) =>
            session.savedRevisions.set(resume.id, resume.updated)
        );
    } else {
        nameImportedResumes(imported, occupiedNumbers(session.documents.values()));
    }
    imported.forEach((resume) => session.documents.set(resume.id, resume));
    return imported;
}
