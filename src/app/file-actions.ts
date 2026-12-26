import { confirmAction } from "../ui/confirmation";
import { importRecords } from "./import-records";
import { exportDialog } from "../document-dialogs";
import { printResume } from "../page-title";
import { t } from "../locale";
import { parseBackup } from "../domain";
import { photoData, download } from "../storage";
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

export const fileActions = {
    export: () => exportDialog(session.resume),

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
        const { createBackupDialog } = await import("./backup-dialogs");
        createBackupDialog();
    },

    async restore() {
        const { restoreBackupDialog } = await import("./backup-dialogs");
        restoreBackupDialog();
    },

    import() {
        chooseFile(".json,.cvlokal,application/json", async (file) => {
            if (file.size > 12e6 + 52) {
                throw Error(t("File exceeds 12 MB"));
            }
            const header = await file.slice(0, 8).text();
            if (file.name.toLowerCase().endsWith(".cvlokal") || header === "CVLOKAL1") {
                const { restoreBackupDialog } = await import("./backup-dialogs");
                restoreBackupDialog(file);
                return;
            }
            const imported = await importRecords(
                parseBackup(await file.text()),
                session.autosave
            );
            openResume(imported[0]);
            notify("Import complete");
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
