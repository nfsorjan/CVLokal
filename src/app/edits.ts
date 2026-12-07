import { preferences } from "../preferences";
import { saveRevision } from "../storage";
import { session, selectedSection } from "./session";
import { showSaveStatus, renderWorkspace } from "./render";
import { scheduleTranslations } from "./live-translations";

let revision = 0;

export function saveCurrentResume() {
    session.resume.updated = new Date().toISOString();
    session.documents.set(session.resume.id, session.resume);
    if (!session.showingHome) {
        window.history.replaceState(null, "", "#editor");
    }
    if (session.autosave) {
        preferences.setItem("cv-active", session.resume.id);
    }
    scheduleTranslations(session.resume);
    const version = ++revision;
    if (!session.autosave) {
        showSaveStatus("Temporary session");
        return;
    }
    const snapshot = structuredClone(session.resume);
    showSaveStatus("Saving…");
    session.pendingSave = session.pendingSave
        .then(async () => {
            await saveRevision(snapshot, session.savedRevisions.get(snapshot.id));
            session.savedRevisions.set(snapshot.id, snapshot.updated);
        })
        .then(() => {
            if (version === revision && session.resume.id === snapshot.id) {
                showSaveStatus("Saved locally");
            }
        })
        .catch(() => {
            if (version === revision && session.resume.id === snapshot.id) {
                showSaveStatus("Save failed · export a backup");
            }
        });
}

export function recordUndoPoint(key = "") {
    if (!key || key !== session.lastEditedField) {
        session.undoStack.push(structuredClone(session.resume));
        if (session.undoStack.length > 60) {
            session.undoStack.shift();
        }
    }
    if (session.resume.parent) {
        session.resume.liveTranslation = false;
    }
    session.lastEditedField = key;
    session.redoStack = [];
}

export function restoreHistory(direction: "undo" | "redo") {
    const from = direction === "undo" ? session.undoStack : session.redoStack;
    const to = direction === "undo" ? session.redoStack : session.undoStack;
    const snap = from.pop();
    if (!snap) {
        return;
    }
    to.push(structuredClone(session.resume));
    session.resume = snap;
    if (session.selectedSectionId !== "personal" && !selectedSection()) {
        session.selectedSectionId = "personal";
    }
    session.lastEditedField = "";
    saveCurrentResume();
    renderWorkspace();
}

export function toggleAutosave(enabled: boolean) {
    session.autosave = enabled;
    preferences.setItem("cv-autosave", enabled ? "on" : "off");
    if (enabled && session.documents.has(session.resume.id)) {
        saveCurrentResume();
    } else if (enabled) {
        showSaveStatus("Unsaved draft");
    } else {
        revision++;
        showSaveStatus("Temporary session");
    }
}

export function editResume(applyChange: () => void) {
    recordUndoPoint();
    applyChange();
    saveCurrentResume();
    renderWorkspace();
}
