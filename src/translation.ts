import { readOptions } from "./translator/options";
import type { TranslationOptions } from "./domain";
import { confirmAction } from "./ui/confirmation";
import { versionList } from "./translator/version-list";
import type { Resume } from "./domain";
import { names, type Language } from "./languages";
import { family } from "./versions";
import { estimate, route } from "./local-engine";
import { modal, requireElement } from "./ui";
import { t } from "./locale";

export type Generate = (
    source: Resume,
    target: Language,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void,
    options: TranslationOptions
) => Promise<void>;
export function versionManager(
    current: Resume,
    all: ReadonlyMap<string, Resume>,
    generate: Generate
) {
    const { source, versions } = family(current, all);
    const controller = new AbortController();
    const dialog = requireElement<HTMLDialogElement>("#modal");
    dialog.addEventListener("close", () => controller.abort(), { once: true });
    modal("Language versions", versionList(source, versions));
    const form = requireElement<HTMLFormElement>("#generate-versions");
    const choices = () =>
        Array.from(
            form.querySelectorAll<HTMLInputElement>("input:checked"),
            (x) => x.value as Language
        );
    const submit = requireElement<HTMLButtonElement>("#generate");
    const packSize = requireElement("#pack-size");
    let ticket = 0;
    form.onchange = async (event) => {
        if (
            !(event.target instanceof HTMLInputElement) ||
            event.target.type !== "checkbox"
        ) {
            return;
        }
        const revision = ++ticket;
        submit.disabled = true;
        const targets = choices();
        for (const panel of form.querySelectorAll<HTMLFieldSetElement>(
            "[data-options]"
        )) {
            panel.hidden = !targets.includes(panel.dataset.options as Language);
        }
        try {
            const bytes = await estimate(
                targets.flatMap((l) => route(source.language, l))
            );
            if (revision !== ticket || controller.signal.aborted) {
                return;
            }
            packSize.textContent = !targets.length
                ? ""
                : bytes
                  ? t("Language download") +
                    " · " +
                    (bytes / 1e6).toFixed(1) +
                    " MB + " +
                    t("engine up to 5.3 MB")
                  : t("Ready on this device");
            submit.textContent = t(bytes ? "Download & generate" : "Generate versions");
            submit.disabled = !targets.length;
        } catch {
            if (revision !== ticket || controller.signal.aborted) {
                return;
            }
            packSize.textContent = t("Language storage is unavailable.");
        }
    };
    form.onsubmit = async (e) => {
        e.preventDefault();
        const targets = choices();
        if (!targets.length) {
            return;
        }
        const selected = new Map<Language, TranslationOptions>();
        const status = requireElement("#translation-status");
        try {
            for (const language of targets) {
                selected.set(language, readOptions(form, language));
            }
        } catch (error) {
            status.textContent =
                error instanceof Error ? error.message : t("Check glossary line");
            return;
        }
        if (
            targets.some((l) =>
                versions.some((v) => v.language === l && !v.liveTranslation)
            ) &&
            !(await confirmAction(
                "Replace translation",
                t("Replace the manually edited version with a new translation?")
            ))
        ) {
            return;
        }
        submit.disabled = true;
        form.querySelectorAll<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >("input, select, textarea").forEach((x) => (x.disabled = true));
        try {
            for (const lang of targets) {
                status.textContent = names[lang];
                await generate(
                    source,
                    lang,
                    controller.signal,
                    true,
                    (msg) => (status.textContent = names[lang] + " · " + msg),
                    selected.get(lang)!
                );
            }
            if (!controller.signal.aborted) {
                versionManager(source, all, generate);
                requireElement("#translation-status").textContent = t(
                    "Versions ready. Review the translations before exporting."
                );
            }
        } catch {
            if (!controller.signal.aborted) {
                status.textContent = t(
                    "Translation could not finish. Check the language download and try again."
                );
                submit.disabled = false;
                form.querySelectorAll<
                    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
                >("input, select, textarea").forEach((x) => (x.disabled = false));
            }
        }
    };
}
