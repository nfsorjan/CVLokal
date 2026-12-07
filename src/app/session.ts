import { preferences } from "../preferences";
import { registerSW } from "virtual:pwa-register";
import { makeResume, type Resume } from "../domain";

export const session = {
    resume: makeResume(),
    selectedSectionId: "personal",
    designMode: false,
    showingHome: false,
    documents: new Map<string, Resume>(),
    undoStack: [] as Resume[],
    redoStack: [] as Resume[],
    lastEditedField: "",
    autosave: preferences.getItem("cv-autosave") !== "off",
    saveStatus: "Unsaved draft",
    savedRevisions: new Map<string, string>(),
    pendingSave: Promise.resolve(),
    offlineReady: false,
    updateAvailable: false,
    installUpdate: undefined as ReturnType<typeof registerSW> | undefined,
};

export function selectedSection() {
    return session.resume.sections.find(
        (section) => section.id === session.selectedSectionId
    );
}
