import {
    assignDocumentNumber,
    refreshResumeTitle,
    usesAutomaticTitle,
} from "./resume-title";
import Dexie, { type Table } from "dexie";
import { schema, type Resume } from "./domain";

export type ModelPack = {
    pair: string;
    model: ArrayBuffer;
    lex: ArrayBuffer;
    vocab: ArrayBuffer;
};
class LocalDB extends Dexie {
    packs!: Table<ModelPack, string>;
    resumes!: Table<Resume, string>;
    constructor() {
        super("CVLokal");
        this.version(1).stores({ resumes: "id,updated" });
        this.version(2).stores({ packs: "pair" });
        this.version(3)
            .stores({ resumes: "id,updated,documentNumber" })
            .upgrade(async (transaction) => {
                const resumes = transaction.table<Resume>("resumes");
                const occupied = new Set<number>();
                const originals = await resumes.toCollection().sortBy("created");
                for (const resume of originals) {
                    if (resume.parent || !usesAutomaticTitle(resume)) {
                        continue;
                    }
                    assignDocumentNumber(resume, occupied);
                    if (!resume.documentNumber) {
                        continue;
                    }
                    occupied.add(resume.documentNumber);
                    refreshResumeTitle(resume);
                    await resumes.put(resume);
                }
            });
    }
}

export const db = new LocalDB();
export async function save(resume: Resume) {
    await db.resumes.put(schema.parse(resume));
}

export async function saveRevision(resume: Resume, previous: string | undefined) {
    await db.transaction("rw", db.resumes, async () => {
        const stored = await db.resumes.get(resume.id);
        if (stored?.updated !== previous) {
            throw Error("This CV changed in another tab. Export a backup.");
        }
        if (stored?.documentNumber) {
            resume.documentNumber = stored.documentNumber;
        } else if (
            !resume.parent &&
            usesAutomaticTitle(resume) &&
            resume.personal.first.trim() &&
            resume.personal.last.trim()
        ) {
            // Reserve inside the write transaction so simultaneous tabs cannot allocate the same number.
            const occupied = await db.resumes.orderBy("documentNumber").uniqueKeys();
            assignDocumentNumber(resume, new Set(occupied.map(Number)));
        }
        refreshResumeTitle(resume);
        await save(resume);
    });
}

export { download, downloadBlob, photoData } from "./files";
