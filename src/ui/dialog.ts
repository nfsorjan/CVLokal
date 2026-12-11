import { refreshTabTitle } from "../page-title";
import { actionButton, escapeHTML } from "./markup";
import { t } from "../locale";

export function requireElement<T extends HTMLElement = HTMLElement>(
    selector: string
): T {
    const element = document.querySelector<T>(selector);
    if (!element) {
        throw new Error("Missing UI element: " + selector);
    }
    return element;
}

let toastTimer = 0;

export function notify(message: string) {
    const toast = requireElement("#toast");
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const container = dialog.open ? dialog : document.body;
    container.append(toast);
    toast.textContent = t(message);
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3500);
}

export function modal(title: string, html: string, language?: string) {
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const toast = requireElement("#toast");
    if (dialog.contains(toast)) {
        document.body.append(toast);
    }
    dialog.setAttribute("aria-labelledby", "dialog-title");
    dialog.innerHTML = /* HTML */ `
        <div class="modalhead">
            <h2 id="dialog-title">${escapeHTML(t(title, language))}</h2>
            ${actionButton("close", "x", "Close", "iconbtn", true)}
        </div>
        <div class="modalbody">${html}</div>
    `;
    if (!dialog.open) {
        dialog.showModal();
    }
    refreshTabTitle();
}

export const close = () => {
    const toast = requireElement("#toast");
    document.body.append(toast);
    requireElement<HTMLDialogElement>("#modal").close();
};
