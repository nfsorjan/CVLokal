import { iconMarkup, type Icon } from "./icons";
import { t } from "../locale";

export const escapeHTML = (s: unknown) =>
    String(s ?? "").replace(
        /[&<>"']/g,
        (c) =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
                c
            ]!
    );
export function actionButton(
    action: string,
    icon: Icon,
    label: string,
    cls = "",
    only = false
) {
    return /* HTML */ `
        <button
            type="button"
            class="${cls}"
            data-action="${escapeHTML(action)}"
            title="${escapeHTML(t(label))}"
            aria-label="${escapeHTML(t(label))}"
        >
            ${iconMarkup(icon)}${only ? "" : "<span>" + escapeHTML(t(label)) + "</span>"}
        </button>
    `;
}
