import { t } from "../locale";
import { escapeHTML } from "./markup";

export function confirmAction(
    action: string,
    description: string,
    { subject, destructive = true }: { subject?: string; destructive?: boolean } = {}
): Promise<boolean> {
    const dialog = document.createElement("dialog");
    dialog.className = "confirmation";
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-labelledby", "confirmation-heading");
    dialog.setAttribute(
        "aria-describedby",
        subject ? "confirmation-subject confirmation-message" : "confirmation-message"
    );

    const label = escapeHTML(t(action));
    dialog.innerHTML = /* HTML */ `
        <form method="dialog">
            <header class="modalhead">
                <h2 id="confirmation-heading">${label}</h2>
            </header>
            <div class="modalbody">
                ${subject ? `<p id="confirmation-subject"><strong>${escapeHTML(subject)}</strong></p>` : ""}
                <p id="confirmation-message">${escapeHTML(description)}</p>
                <div class="confirmation-actions">
                    <button class="smallbtn" value="cancel" autofocus>
                        ${t("Cancel")}
                    </button>
                    <button
                        class="primary ${destructive ? "destructive" : ""}"
                        value="confirm"
                    >
                        ${label}
                    </button>
                </div>
            </div>
        </form>
    `;

    return new Promise((resolve) => {
        dialog.addEventListener(
            "close",
            () => {
                const accepted = dialog.returnValue === "confirm";
                dialog.remove();
                resolve(accepted);
            },
            { once: true }
        );
        // Let the browser handle Escape and focus, without firing editor shortcuts.
        dialog.addEventListener("keydown", (event) => event.stopPropagation());
        document.body.append(dialog);
        dialog.showModal();
    });
}
