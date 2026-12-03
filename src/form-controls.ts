import { escapeHTML } from "./ui";
import { t } from "./locale";

export function select(
    label: string,
    key: string,
    values: readonly (string | number)[],
    current: string | number,
) {
    return /* HTML */ `
        <label class="field">
            <span>${escapeHTML(t(label))}</span>
            <select data-option="${key}">
                ${values
                    .map(
                        (v) => /* HTML */ `
                            <option
                                value="${escapeHTML(v)}"
                                ${v === current ? "selected" : ""}
                            >
                                ${escapeHTML(t(String(v)))}
                            </option>
                        `,
                    )
                    .join("")}
            </select>
        </label>
    `;
}

export function checked(label: string, key: string, value: boolean) {
    return /* HTML */ `
        <label class="tick">
            <input type="checkbox" data-field="${key}" ${value ? "checked" : ""} />
            ${escapeHTML(t(label))}
        </label>
    `;
}
