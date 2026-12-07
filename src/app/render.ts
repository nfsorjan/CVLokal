import { setPageTitle } from "../page-title";
import { home } from "../home";
import { t, uiLang } from "../locale";
import { iconMarkup, escapeHTML, requireElement } from "../ui";
import { editor } from "../editor";
import { renderPreview } from "../preview-layout";
import { sectionHeading } from "../preview";
import { shell } from "../workspace";
import { session, selectedSection } from "./session";

export function showSaveStatus(message: string) {
    session.saveStatus = message;
    const indicator = document.getElementById("status");
    if (!indicator) {
        return;
    }
    const label = t(message);
    indicator.title = label;
    indicator.innerHTML =
        iconMarkup(message === "Saved locally" ? "saved" : "disk") +
        "<span>" +
        escapeHTML(label) +
        "</span>";
}

export function updatePageTitle() {
    if (session.showingHome) {
        setPageTitle(t("My CVs"));
        return;
    }
    const section = selectedSection();
    const previewVisible =
        document.body.classList.contains("fullpreview") ||
        (matchMedia("(max-width: 700px)").matches &&
            document.body.classList.contains("mobilepreview"));
    let heading = t("Personal details");
    if (previewVisible) {
        heading = t("Preview");
    } else if (session.designMode) {
        heading = t("Design");
    } else if (section) {
        heading = sectionHeading(section, uiLang());
    }
    setPageTitle(heading, session.resume.title + " (" + session.resume.language + ")");
}

export function renderWorkspace() {
    updatePageTitle();
    if (session.showingHome) {
        requireElement("#app").innerHTML = home(
            session.documents,
            !session.documents.has(session.resume.id)
        );
        return;
    }
    const scroll = document.querySelector(".editpane")?.scrollTop || 0;
    const previous = document.activeElement;
    const focusKey =
        previous instanceof HTMLElement && previous.closest("#app")
            ? [...previous.attributes].find((a) =>
                  ["data-action", "data-option", "data-field"].includes(a.name)
              )
            : undefined;
    requireElement("#app").innerHTML = shell(
        session.resume,
        session.selectedSectionId,
        session.designMode
    );
    requireElement("#editor").innerHTML = editor(
        session.resume,
        session.selectedSectionId,
        session.designMode
    );
    requireElement(".editpane").scrollTop = scroll;
    if (focusKey) {
        document
            .querySelector<HTMLElement>(
                "#app [" + focusKey.name + '="' + CSS.escape(focusKey.value) + '"]'
            )
            ?.focus({ preventScroll: true });
    }
    showSaveStatus(session.saveStatus);
    showNetworkStatus();
    updateHistoryButtons();
    renderPreview(session.resume);
}

export function showNetworkStatus() {
    const indicator = document.getElementById("network");
    if (!indicator) {
        return;
    }
    const label = navigator.onLine ? "" : t("Offline");
    indicator.title = label;
    indicator.innerHTML = label
        ? iconMarkup("offline") + "<span>" + escapeHTML(label) + "</span>"
        : "";
}

export function updateHistoryButtons() {
    for (const [action, disabled] of [
        ["undo", !session.undoStack.length],
        ["redo", !session.redoStack.length],
    ] as const) {
        const button = document.querySelector<HTMLButtonElement>(
            '[data-action="' + action + '"]'
        );
        if (button) {
            button.disabled = disabled;
        }
    }
}
