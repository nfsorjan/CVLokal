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
        if (confirm(t("Remove language packs") + "?")) {
            cancelLiveTranslations();
            const { removeModels } = await import("../local-engine");
            await removeModels();
            await showPrivacySettings();
        }
    },

    async clearcache() {
        if (confirm(t("Remove offline files") + "?")) {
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
        if (confirm(t("Delete all CVs") + "?")) {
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
