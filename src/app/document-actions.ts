import { renameDialog, exportDialog } from "../document-dialogs";
import { printResume } from "../page-title";
import { blankDraft } from "../first-cv";
import { t } from "../locale";
import { parseBackup, type Resume } from "../domain";
import { db, photoData, download, downloadBlob } from "../storage";
import { close, notify } from "../ui";
import { session } from "./session";
import { editResume } from "./edits";
import { openResume, showHome } from "./navigation";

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
        await db.transaction("rw", db.resumes, () => db.resumes.bulkAdd(imported));
        imported.forEach((resume) =>
            session.savedRevisions.set(resume.id, resume.updated)
        );
    }
    imported.forEach((resume) => session.documents.set(resume.id, resume));
    openResume(imported[0]);
    notify("Import complete");
}

export const documentActions = {
    library: showHome,

    draft() {
        openResume(session.resume);
    },

    new() {
        openResume(blankDraft());
    },

    open(documentId: string) {
        const target = session.documents.get(documentId);
        if (target) {
            openResume(target);
        }
    },

    duplicate(documentId: string) {
        const copy = structuredClone(session.documents.get(documentId)!);
        delete copy.parent;
        delete copy.sourceUpdated;
        delete copy.liveTranslation;
        copy.id = crypto.randomUUID();
        copy.title = copy.title.slice(0, 493) + " (copy)";
        copy.created = new Date().toISOString();
        openResume(copy, { save: true });
    },

    async delete(documentId: string) {
        if (
            confirm(
                t("Delete") + " “" + session.documents.get(documentId)?.title + "”?"
            )
        ) {
            await session.pendingSave;
            await db.resumes.delete(documentId);
            session.documents.delete(documentId);
            if (documentId === session.resume.id) {
                const first = [...session.documents.values()][0];
                openResume(first || blankDraft());
            }
            showHome();
        }
    },

    rename() {
        renameDialog(session.resume.title, (title) =>
            editResume(() => {
                session.resume.title = title;
            })
        );
    },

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

    removephoto() {
        if (confirm(t("Delete") + "?")) {
            editResume(() => (session.resume.personal.photo = ""));
        }
    },
};
