import {
    currentTheme,
    languageControl,
    setTheme,
    themeControl,
    type Theme,
} from "./appearance-controls";
import { languageOf } from "./languages";
import { setLocale, t, uiLang } from "./locale";
import { queryElement, close, iconMarkup, modal } from "./ui";

export function appearanceDialog(firstVisit: boolean, onSave: () => void) {
    let language = languageOf(uiLang());
    let theme = currentTheme();
    const dialog = queryElement<HTMLDialogElement>("#modal");
    const preventCancel = (event: Event) => event.preventDefault();

    function render() {
        const title = firstVisit ? "Welcome to CVLokal" : "Workspace preferences";
        const step = firstVisit ? "<b>1 / 3</b>" : "";
        modal(
            title,
            /* HTML */ `
                <div class="setup-caption">
                    <span>${t("Workspace", language)}</span>
                    ${step}
                </div>
                <p>
                    ${t("Choose the language and appearance of your workspace.", language)}
                </p>
                ${languageControl(language)}
                <fieldset class="setup-group">
                    <legend>${t("Appearance", language)}</legend>
                    ${themeControl(theme, language)}
                </fieldset>
                <div class="wizard-actions">
                    <button type="button" class="primary" id="setup-save">
                        ${t(firstVisit ? "Continue" : "Save", language)}
                        ${iconMarkup("next")}
                    </button>
                </div>
            `,
        );
        queryElement("#dialog-title").textContent = t(title, language);
        if (firstVisit) dialog.querySelector("[data-action=close]")?.remove();
        for (const button of dialog.querySelectorAll<HTMLButtonElement>(
            "[data-language]",
        )) {
            button.onclick = () => {
                language = languageOf(button.dataset.language);
                render();
                dialog
                    .querySelector<HTMLButtonElement>(
                        "[data-language][aria-pressed=true]",
                    )
                    ?.focus();
            };
        }
        const region = dialog.querySelector<HTMLSelectElement>("#region");
        if (region)
            region.onchange = () => {
                language = languageOf(region.value);
                render();
                queryElement("#region").focus();
            };
        for (const button of dialog.querySelectorAll<HTMLButtonElement>(
            "[data-theme-choice]",
        )) {
            button.onclick = () => {
                theme = button.dataset.themeChoice as Theme;
                document.documentElement.dataset.theme = theme;
                render();
                dialog
                    .querySelector<HTMLButtonElement>(
                        "[data-theme-choice][aria-pressed=true]",
                    )
                    ?.focus();
            };
        }
        queryElement("#setup-save").onclick = async () => {
            await setLocale(language);
            setTheme(theme);
            dialog.removeEventListener("cancel", preventCancel);
            if (!firstVisit) close();
            onSave();
        };
    }

    if (firstVisit) dialog.addEventListener("cancel", preventCancel);
    else
        dialog.addEventListener(
            "close",
            () => {
                document.documentElement.dataset.theme = currentTheme();
            },
            { once: true },
        );
    render();
}
