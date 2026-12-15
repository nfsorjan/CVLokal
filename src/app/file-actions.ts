import { confirmAction } from "../ui/confirmation";
import { nameImportedResumes, occupiedNumbers } from "../resume-title";
import { exportDialog } from "../document-dialogs";
import { printResume } from "../page-title";
import { t } from "../locale";
import { parseBackup, type Resume } from "../domain";
import { db, photoData, download, downloadBlob } from "../storage";
import { close, notify } from "../ui";
import { session } from "./session";
import { editResume } from "./edits";
import { openResume } from "./navigation";

function chooseFile(accept: string, applyChange: (file: File) => Promise<void>) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = async () => {
        try {
            if (input.files?.[0]) {
                await applyChange(input.files[0]);
            }
        } catch (e) {
            notify(
                e instanceof Error && e.message.length < 120
                    ? e.message
                    : "Invalid file. Check its format and size."
            );
        }
    };
    input.click();
}

async function importRecords(imported: Resume[]) {
    const ids = new Map(imported.map((resume) => [resume.id, crypto.randomUUID()]));
    for (const resume of imported) {
        resume.id = ids.get(resume.id)!;
        if (resume.parent) {
            resume.parent = ids.get(resume.parent) || resume.parent;
        }
    }
    await session.pendingSave;
    if (session.autosave) {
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
    openResume(imported[0]);
    notify("Import complete");
}

export const fileActions = {
    export: exportDialog,

    async print() {
        close();
        await printResume(session.resume.title || t("Untitled CV"));
    },

    json() {
        download([session.resume], session.resume.title);
        close();
    },

    backup() {
        download([...session.documents.values()], "CVLokal-backup");
    },

    async encrypt() {
        const { passwordDialog, seal } = await import("../encrypted-backup");
        passwordDialog(true, async (password) =>
            downloadBlob(
                await seal([...session.documents.values()], password),
                "CVLokal-backup.cvlokal"
            )
        );
    },

    import() {
        chooseFile(".json,.cvlokal,application/json", async (file) => {
            if (file.size > 12e6 + 52) {
                throw Error("File exceeds 12 MB");
            }
            if (file.name.endsWith(".cvlokal")) {
                const { passwordDialog, unseal } = await import("../encrypted-backup");
                passwordDialog(false, async (password) =>
                    importRecords(await unseal(await file.arrayBuffer(), password))
                );
            } else {
                await importRecords(parseBackup(await file.text()));
            }
        });
    },

    upload() {
        chooseFile("image/jpeg,image/png,image/webp", async (file) => {
            const photo = await photoData(file);
            editResume(() => (session.resume.personal.photo = photo));
        });
    },

    async removephoto() {
        if (await confirmAction("Delete", t("Delete this photo?"))) {
            editResume(() => (session.resume.personal.photo = ""));
        }
    },
};
