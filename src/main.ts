import "./styles.scss";
import { refreshTabTitle, bindPrintTitle } from "./page-title";
import { appearanceDialog } from "./appearance";
import { chooseFirstCV } from "./first-cv";
import { blankDraft, preferredLayout } from "./draft-layout";
import type { Resume } from "./domain";
import { preferences } from "./preferences";
import { registerSW } from "virtual:pwa-register";
import { initLocale, t, uiLang } from "./locale";
import { requireElement } from "./ui";
import { scalePreview } from "./preview-layout";
import { session } from "./app/session";
import { updatePageTitle, renderWorkspace } from "./app/render";
import { scheduleTranslations } from "./app/live-translations";
import { openResume } from "./app/navigation";
import { bindEditorFields } from "./app/editor-fields";
import { bindWorkspaceControls } from "./app/controls";
import { restoreLibrary } from "./app/library";

function applyWorkspacePreferences() {
    document.documentElement.lang = uiLang();
    document.documentElement.dataset.theme =
        preferences.getItem("cv-theme") || "System";
}

function bindBrowserEvents() {
    bindWorkspaceControls();
    bindEditorFields();
    bindPrintTitle(() =>
        session.showingHome ? undefined : session.resume.title || t("Untitled CV")
    );
    requireElement("#modal").addEventListener("close", refreshTabTitle);
    matchMedia("(max-width: 700px)").addEventListener("change", updatePageTitle);
    new ResizeObserver(scalePreview).observe(requireElement("#app"));
    document.fonts.ready.then(scalePreview);
}

function previewFirstCV(draft: Resume) {
    session.resume = draft;
    document.body.classList.add("mobilepreview");
    renderWorkspace();
}

function startOnboarding(layout = preferredLayout()) {
    appearanceDialog(true, () =>
        chooseFirstCV(layout, previewFirstCV, openResume, startOnboarding)
    );
}

function enableOfflineMode() {
    session.installUpdate = registerSW({
        onOfflineReady() {
            session.offlineReady = true;
        },
        onNeedRefresh() {
            session.updateAvailable = true;
        },
    });
    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready.then(() => {
            session.offlineReady = true;
        });
    }
}

async function start() {
    await initLocale();
    applyWorkspacePreferences();

    const firstVisit = !preferences.getItem("cv-layout");
    session.resume = blankDraft();
    await restoreLibrary(firstVisit);
    const editorRequested = ["#editor", "#draft"].includes(location.hash);
    session.showingHome = !firstVisit && !editorRequested;
    bindBrowserEvents();
    renderWorkspace();
    scheduleTranslations(session.resume);

    if (firstVisit) {
        startOnboarding();
    }
    enableOfflineMode();
}

void start();
