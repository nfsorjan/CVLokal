import { fileActions } from "./file-actions";
import { storageActions } from "./storage-actions";
import { sectionActions } from "./section-actions";
import { documentActions } from "./document-actions";
import { workspaceActions } from "./workspace-actions";
import { setTheme } from "../appearance-controls";
import { download } from "../storage";
import { requireElement, notify } from "../ui";
import { scalePreview } from "../preview-layout";
import { session } from "./session";
import { updatePageTitle, showNetworkStatus } from "./render";
import { saveCurrentResume, restoreHistory } from "./edits";

const actions: Record<string, (argument: string) => void | Promise<void>> = {
    ...sectionActions,
    ...documentActions,
    ...fileActions,
    ...workspaceActions,
    ...storageActions,
};
async function onActionClick(event: MouseEvent) {
    const theme = (event.target as HTMLElement).closest<HTMLButtonElement>(
        ".sidebar [data-theme-choice]"
    );
    if (theme) {
        setTheme(theme.dataset.themeChoice!);
        const group = theme.parentElement!;
        group.style.setProperty(
            "--position",
            String([...group.children].indexOf(theme))
        );
        for (const button of group.querySelectorAll("button")) {
            button.setAttribute("aria-pressed", String(button === theme));
        }
        return;
    }
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!button) {
        return;
    }
    if (button instanceof HTMLAnchorElement) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
            return;
        }
        event.preventDefault();
    }
    const [key, arg = ""] = button.dataset.action!.split(":");
    if (!Object.hasOwn(actions, key)) {
        return;
    }
    try {
        await actions[key](arg);
    } catch {
        notify("Operation failed. Export a backup and try again.");
    }
}

function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && !requireElement<HTMLDialogElement>("#modal").open) {
        document.body.classList.remove("fullpreview", "navopen");
        updatePageTitle();
        scalePreview();
    }
    if (
        !session.showingHome &&
        (event.ctrlKey || event.metaKey) &&
        !requireElement<HTMLDialogElement>("#modal").open
    ) {
        if (event.key.toLowerCase() === "z") {
            event.preventDefault();
            restoreHistory(event.shiftKey ? "redo" : "undo");
        }
        if (event.key.toLowerCase() === "s") {
            event.preventDefault();
            if (session.autosave && session.documents.has(session.resume.id)) {
                saveCurrentResume();
            } else if (!session.autosave) {
                download([session.resume], session.resume.title);
            }
        }
    }
}

export function bindWorkspaceControls() {
    document.addEventListener("click", onActionClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", scalePreview);
    window.addEventListener("online", showNetworkStatus);
    window.addEventListener("offline", showNetworkStatus);
}
