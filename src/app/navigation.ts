import { preferences } from "../preferences";
import { type Resume } from "../domain";
import { requireElement, close } from "../ui";
import { session } from "./session";
import { renderWorkspace } from "./render";
import { scheduleTranslations } from "./live-translations";
import { saveCurrentResume } from "./edits";

export function openResume(next: Resume, { save = false } = {}) {
    session.resume = next;
    document.body.classList.remove("navopen", "mobilepreview");
    session.showingHome = false;
    window.history.replaceState(
        null,
        "",
        session.documents.has(session.resume.id) || save ? "#editor" : "#draft"
    );
    if (session.autosave && session.documents.has(session.resume.id)) {
        preferences.setItem("cv-active", session.resume.id);
    }
    session.saveStatus = session.documents.has(session.resume.id)
        ? session.autosave
            ? "Saved locally"
            : "Temporary session"
        : "Unsaved draft";
    session.selectedSectionId = "personal";
    session.designMode = false;
    session.undoStack = [];
    session.redoStack = [];
    session.lastEditedField = "";
    if (save) {
        saveCurrentResume();
    } else {
        scheduleTranslations(session.resume);
    }
    renderWorkspace();
    close();
}

export function showHome() {
    session.showingHome = true;
    window.history.replaceState(null, "", "#home");
    document.body.classList.remove("navopen", "mobilepreview", "fullpreview");
    close();
    renderWorkspace();
    requireElement(".home h1").tabIndex = -1;
    requireElement(".home h1").focus();
}
