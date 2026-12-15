import { confirmAction } from "../ui/confirmation";
import { blankDraft } from "../first-cv";
import { preferences } from "../preferences";
import { t } from "../locale";
import { db } from "../storage";
import { notify } from "../ui";
import { privacy } from "../dialogs";
import { session } from "./session";
import { cancelLiveTranslations } from "./live-translations";
import { toggleAutosave } from "./edits";
import { openResume, showHome } from "./navigation";

function showPrivacySettings() {
    return privacy(
        session.documents,
        session.offlineReady,
        session.autosave,
        toggleAutosave
    );
}

export const storageActions = {
    privacy: showPrivacySettings,
    async "remove-packs"() {
        if (
            await confirmAction(
                "Remove language packs",
                t("You will need to download the packs again to translate offline.")
            )
        ) {
            cancelLiveTranslations();
            const { removeModels } = await import("../local-engine");
            await removeModels();
            await showPrivacySettings();
        }
    },

    async clearcache() {
        if (
            await confirmAction(
                "Remove offline files",
                t("The app will need an internet connection the next time it opens.")
            )
        ) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
                for (const key of await caches.keys()) {
                    if (key === "workbox-precache-v2-" + reg.scope) {
                        await caches.delete(key);
                    }
                }
                await reg.unregister();
                session.offlineReady = false;
                await showPrivacySettings();
                notify("Offline files removed");
            }
        }
    },

    async wipe() {
        if (
            await confirmAction(
                "Delete all CVs",
                t(
                    "This deletes every saved CV on this device. Export a backup first if you want to keep them."
                )
            )
        ) {
            await session.pendingSave;
            cancelLiveTranslations();
            await db.resumes.clear();
            preferences.removeItem("cv-active");
            session.savedRevisions.clear();
            session.documents = new Map();
            session.autosave = false;
            preferences.setItem("cv-autosave", "off");
            openResume(blankDraft());
            showHome();
            notify("Local CV data deleted");
        }
    },
};
