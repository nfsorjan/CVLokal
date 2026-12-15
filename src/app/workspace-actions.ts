import { confirmAction } from "../ui/confirmation";
import { defaults, type Resume } from "../domain";
import { appearanceDialog } from "../appearance";
import { t } from "../locale";
import { requireElement, close, notify } from "../ui";
import { settings } from "../dialogs";
import { scalePreview, changeZoom } from "../preview-layout";
import { session } from "./session";
import { updatePageTitle, renderWorkspace } from "./render";
import { generateTranslation } from "./live-translations";
import { restoreHistory, editResume } from "./edits";

function selectPanel(design: boolean) {
    session.designMode = design;
    document.body.classList.remove("mobilepreview");
    renderWorkspace();
}

function showMobilePreview(enabled: boolean) {
    document.body.classList.toggle("mobilepreview", enabled);
    updatePageTitle();
    requestAnimationFrame(scalePreview);
}

export const workspaceActions = {
    close,

    collapse() {
        document.body.classList.toggle(innerWidth <= 900 ? "navopen" : "collapsed");
        requestAnimationFrame(scalePreview);
    },

    section(sectionId: string) {
        session.selectedSectionId = sectionId;
        session.designMode = false;
        document.body.classList.remove("navopen", "mobilepreview");
        renderWorkspace();
        requireElement(".editpane").scrollTop = 0;
    },

    content() {
        selectPanel(false);
    },

    design() {
        selectPanel(true);
    },

    next() {
        const index = session.resume.sections.findIndex(
            (s) => s.id === session.selectedSectionId
        );
        session.selectedSectionId =
            session.resume.sections[index + 1]?.id || "personal";
        renderWorkspace();
        requireElement(".editpane").scrollTop = 0;
    },

    undo() {
        restoreHistory("undo");
    },

    redo() {
        restoreHistory("redo");
    },

    template(template: string) {
        editResume(() => {
            session.resume.design.template = template as Resume["design"]["template"];
        });
    },

    async designreset() {
        if (
            await confirmAction("Reset", t("Restore the default design for this CV?"))
        ) {
            editResume(() => (session.resume.design = { ...defaults }));
        }
    },

    zoomout() {
        changeZoom(-10);
    },

    zoomin() {
        changeZoom(10);
    },

    fullscreen() {
        document.body.classList.toggle("fullpreview");
        updatePageTitle();
        requestAnimationFrame(scalePreview);
    },

    mobileedit() {
        showMobilePreview(false);
    },

    mobilepreview() {
        showMobilePreview(true);
    },

    appearance() {
        appearanceDialog(false, renderWorkspace);
    },

    settings() {
        settings(session.updateAvailable, session.resume.language, renderWorkspace);
    },

    async variant() {
        if (!session.documents.has(session.resume.id)) {
            notify("Edit your draft before translating it.");
            return;
        }
        const { versionManager } = await import("../translation");
        versionManager(session.resume, session.documents, generateTranslation);
    },

    async update() {
        if (
            await confirmAction(
                "Install update",
                t("Reload to install the update? Export any temporary work first."),
                { destructive: false }
            )
        ) {
            await session.pendingSave;
            await session.installUpdate?.(true);
        }
    },
};
