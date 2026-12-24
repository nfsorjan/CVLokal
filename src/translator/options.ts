import type { TranslationOptions } from "../domain";
import { names, type Language } from "../languages";
import { t } from "../locale";
import { escapeHTML } from "../ui";

export function optionsPanel(language: Language, options?: TranslationOptions) {
    const glossary =
        options?.terms.map((term) => term.source + " = " + term.target).join("\n") ??
        "";
    return /* HTML */ `
        <fieldset
            class="setup-group translation-options"
            data-options="${language}"
            hidden
        >
            <legend>${names[language]}</legend>
            <label class="field">
                <span>${t("Translation mode")}</span>
                <select name="mode-${language}">
                    <option value="fast">${t("Fast")}</option>
                    <option
                        value="thorough"
                        ${options?.mode === "thorough" ? "selected" : ""}
                    >
                        ${t("Thorough")}
                    </option>
                </select>
            </label>
            <p>
                ${t("Thorough compares more possible translations. Both modes use the same local language pack.")}
            </p>
            <details>
                <summary>${t("Custom terminology")}</summary>
                <label class="field">
                    <span>
                        ${t("One source term = preferred translation per line")}
                    </span>
                    <textarea
                        name="terms-${language}"
                        rows="4"
                        maxlength="24500"
                        placeholder="Docker Compose = Docker Compose"
                    >
${escapeHTML(glossary)}</textarea>
                </label>
            </details>
        </fieldset>
    `;
}

export function readOptions(
    form: HTMLFormElement,
    language: Language
): TranslationOptions {
    const mode = form.querySelector<HTMLSelectElement>(
        `[name="mode-${language}"]`
    )!.value;
    const input = form.querySelector<HTMLTextAreaElement>(
        `[name="terms-${language}"]`
    )!;
    const terms = new Map<string, { source: string; target: string }>();
    for (const [index, line] of input.value.split("\n").entries()) {
        if (!line.trim()) {
            continue;
        }
        const [source, target, extra] = line.split("=").map((value) => value.trim());
        if (
            !source ||
            !target ||
            extra !== undefined ||
            source.length > 120 ||
            target.length > 120 ||
            terms.has(source.toLowerCase()) ||
            terms.size >= 100
        ) {
            input.closest("details")!.open = true;
            input.focus();
            throw new Error(
                names[language] +
                    " · " +
                    t("Check glossary line") +
                    " " +
                    (index + 1) +
                    ". " +
                    t("Use up to 100 unique terms, with 1–120 characters on each side.")
            );
        }
        terms.set(source.toLowerCase(), { source, target });
    }
    return {
        mode: mode === "thorough" ? "thorough" : "fast",
        terms: [...terms.values()],
    };
}
