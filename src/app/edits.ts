import type { Resume } from "../domain";
import {
    assignDocumentNumber,
    occupiedNumbers,
    refreshResumeTitle,
} from "../resume-title";
import { preferences } from "../preferences";
import { saveRevision } from "../storage";
import { session, selectedSection } from "./session";
import { showSaveStatus, renderWorkspace, updatePageTitle } from "./render";
import { scheduleTranslations } from "./live-translations";

let revision = 0;

function updateTitle() {
    const previous = session.resume.title;
    refreshResumeTitle(session.resume);
    if (session.resume.title !== previous) {
        const heading = document.querySelector(".doctitle h1");
        if (heading) {
            heading.textContent = session.resume.title;
        }
        updatePageTitle();
    }
}

async function persistSnapshot(snapshot: Resume) {
    await saveRevision(snapshot, session.savedRevisions.get(snapshot.id));
    session.savedRevisions.set(snapshot.id, snapshot.updated);
    const current = session.documents.get(snapshot.id);
    if (!current) {
        return;
    }

    // The database can choose a different number if another tab saved first.
    if (snapshot.documentNumber && snapshot.documentNumber !== current.documentNumber) {
        current.documentNumber = snapshot.documentNumber;
        if (current === session.resume) {
            updateTitle();
        } else {
            refreshResumeTitle(current);
        }
        if (session.showingHome) {
            renderWorkspace();
        }
    }
    if (current.updated === snapshot.updated) {
        scheduleTranslations(current);
    }
}

export function saveCurrentResume() {
    if (!session.resume.documentNumber) {
        assignDocumentNumber(
            session.resume,
            occupiedNumbers(session.documents.values(), session.resume.id)
        );
    }
    updateTitle();
    const nextRevision = Math.max(Date.now(), Date.parse(session.resume.updated) + 1);
    session.resume.updated = new Date(nextRevision).toISOString();
    session.documents.set(session.resume.id, session.resume);
    if (!session.showingHome) {
        window.history.replaceState(null, "", "#editor");
    }
    if (session.autosave) {
        preferences.setItem("cv-active", session.resume.id);
    }
    const version = ++revision;
    if (!session.autosave) {
        scheduleTranslations(session.resume);
        showSaveStatus("Temporary session");
        return;
    }
    const snapshot = structuredClone(session.resume);
    showSaveStatus("Saving…");
    session.pendingSave = session.pendingSave
        .then(() => persistSnapshot(snapshot))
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
