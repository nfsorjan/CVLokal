import { safeURL } from "../domain";
import { escapeHTML } from "./markup";
import { iconMarkup, type Icon } from "./icons";
import { t } from "../locale";

export function fieldIssue(key: string, value: string) {
    if (!value) {
        return "";
    }
    const urlField =
        ["p.website", "p.github", "p.linkedin"].includes(key) || key.endsWith(".url");
    if (urlField && !safeURL(value)) {
        return t("Use a valid HTTP or HTTPS address.");
    }
    if (key === "p.email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return t("Check the email address.");
    }
    return "";
}

export function field(
    label: string,
    key: string,
    value: string,
    wide = false,
    icon?: Icon,
    area = false,
    hint = "",
    suggestions = ""
) {
    const error = fieldIssue(key, value);
    const placeholder =
        hint ||
        (key === "p.availability"
            ? t("For example, from September")
            : key === "p.relocation"
              ? t("For example, Vienna or Graz")
              : "");
    const list =
        suggestions ||
        (key === "p.availability"
            ? "availability-options"
            : label === "Cities or regions"
              ? "region-options"
              : "");
    const control = area
        ? /* HTML */ `
              <textarea
                  aria-labelledby="label-${key}"
                  data-field="${key}"
                  maxlength="30000"
              >
${escapeHTML(value)}</textarea>
          `
        : /* HTML */ `
              <input
                  aria-labelledby="label-${key}"
                  data-field="${key}"
                  ${list ? `list="${escapeHTML(list)}"` : ""}
                  placeholder="${escapeHTML(placeholder)}"
                  aria-invalid="${Boolean(error)}"
                  aria-describedby="hint-${key}"
                  maxlength="500"
                  value="${escapeHTML(value)}"
                  class="${icon ? "withicon" : ""}"
              />
          `;
    return /* HTML */ `
        <label class="field ${wide ? "wide" : ""}">
            <span id="label-${key}">${escapeHTML(t(label))}</span>
            <span class="inputwrap">${icon ? iconMarkup(icon) : ""}${control}</span>
            <small class="field-error" id="hint-${key}" ${error ? "" : "hidden"}>
                ${escapeHTML(error)}
            </small>
        </label>
    `;
}
