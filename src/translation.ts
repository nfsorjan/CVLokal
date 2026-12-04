import type { Resume } from "./domain";
import { flag, locales, names, type Language } from "./languages";
import { family } from "./versions";
import { estimate, route } from "./local-engine";
import { modal, requireElement, escapeHTML, actionButton } from "./ui";
import { t } from "./locale";

export type Generate = (
    source: Resume,
    target: Language,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void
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
    function row(v: Resume, isSource: boolean) {
        return /* HTML */ `
            <div class="listrow">
                ${flag(v.language)}
                <button class="itemtitle" data-action="open:${v.id}">
                    <b>${names[v.language]}</b>
                    <small>
                        ${t(isSource ? "Original" : !v.liveTranslation ? "Manually edited" : v.sourceUpdated !== source.updated ? "Update available" : "Live version")}
                    </small>
                </button>
                ${isSource ? "" : actionButton("delete:" + v.id, "trash", "Delete", "iconbtn", true)}
            </div>
        `;
    }
    const dialogMarkup = /* HTML */ `
        <p>${escapeHTML(source.title)}</p>
        ${row(source, true)} ${versions.map((x) => row(x, false)).join("")}
        <form id="generate-versions">
            <fieldset class="setup-group">
                <legend>${t("Translate this CV into")}</legend>
                <div class="target-list">
                    ${locales
                        .filter((l) => l !== source.language)
                        .map(
                            (l) => /* HTML */ `
                                <label>
                                    <input type="checkbox" value="${l}" />
                                    ${flag(l)}${names[l]}
                                </label>
                            `
                        )
                        .join("")}
                </div>
            </fieldset>
            <p>
                ${t("Translations run on this device. Editing a translated CV pauses its live updates.")}
            </p>
            <p id="pack-size" aria-live="polite"></p>
            <div class="actions">
                <button id="generate" class="primary" disabled>
                    ${t("Generate versions")}
                </button>
                ${actionButton("close", "x", "Close", "smallbtn")}
            </div>
            <output id="translation-status" role="status"></output>
        </form>
    `;
    modal("Language versions", dialogMarkup);
    const form = requireElement<HTMLFormElement>("#generate-versions");
    const choices = () =>
        Array.from(
            form.querySelectorAll<HTMLInputElement>("input:checked"),
            (x) => x.value as Language
        );
    const submit = requireElement<HTMLButtonElement>("#generate");
    const packSize = requireElement("#pack-size");
    let ticket = 0;
    form.onchange = async () => {
        const revision = ++ticket;
        submit.disabled = true;
        const targets = choices();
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
        if (
            targets.some((l) =>
                versions.some((v) => v.language === l && !v.liveTranslation)
            ) &&
            !confirm(t("Replace the manually edited version with a new translation?"))
        ) {
            return;
        }
        submit.disabled = true;
        form.querySelectorAll("input").forEach((x) => (x.disabled = true));
        const status = requireElement("#translation-status");
        try {
            for (const lang of targets) {
                status.textContent = names[lang];
                await generate(
                    source,
                    lang,
                    controller.signal,
                    true,
                    (msg) => (status.textContent = names[lang] + " · " + msg)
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
                form.querySelectorAll("input").forEach((x) => (x.disabled = false));
            }
        }
    };
}
