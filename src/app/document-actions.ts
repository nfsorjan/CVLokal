import { confirmAction } from "../ui/confirmation";
import { usesAutomaticTitle } from "../resume-title";
import { renameDialog } from "../document-dialogs";
import { blankDraft } from "../first-cv";
import { t } from "../locale";
import { db } from "../storage";
import { session } from "./session";
import { editResume } from "./edits";
import { openResume, showHome } from "./navigation";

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
        delete copy.documentNumber;
        if (!usesAutomaticTitle(copy)) {
            copy.title = copy.title.slice(0, 493) + " (copy)";
        }
        copy.created = new Date().toISOString();
        openResume(copy, { save: true });
    },

    async delete(documentId: string) {
        const document = session.documents.get(documentId);
        if (!document) {
            return;
        }
        if (
            await confirmAction("Delete", t("Delete this CV from this device?"), {
                subject: document.title,
            })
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
                session.resume.titleMode = "manual";
                session.resume.title = title;
            })
        );
    },
};
