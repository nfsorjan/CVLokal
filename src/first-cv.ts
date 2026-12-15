import { kinds, templates, newSection, type Resume, type Section } from "./domain";
import { languageOf } from "./languages";
import { t, uiLang } from "./locale";
import { preferences } from "./preferences";
import { paper } from "./preview";
import { templateSample } from "./template-sample";
import { requireElement, iconMarkup, modal, close, kindIcon } from "./ui";
import { blankDraft, type Layout } from "./draft-layout";
export { blankDraft } from "./draft-layout";

export function chooseFirstCV(
    layout: Layout,
    onPreview: (draft: Resume) => void,
    onFinish: (draft: Resume) => void,
    onBack: (layout: Layout) => void
) {
    const draft = blankDraft(layout);
    const sections = new Set(layout.sections);
    function currentLayout(): Layout {
        return {
            template: draft.design.template,
            sections: kinds.filter((kind) => sections.has(kind)),
        };
    }
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const preventCancel = (event: Event) => event.preventDefault();
    dialog.addEventListener("cancel", preventCancel);
    function release() {
        dialog.removeEventListener("cancel", preventCancel);
    }

    function templateStep() {
        const example = templateSample(languageOf(uiLang()));
        const tiles = templates.map((name) => {
            example.design.template = name;
            return /* HTML */ `
                <button
                    type="button"
                    class="layout-tile"
                    data-template="${name}"
                    aria-pressed="${draft.design.template === name}"
                >
                    <span class="layout-preview" inert>${paper(example)}</span>
                    <strong>${name}</strong>
                </button>
            `;
        });
        step("Choose your template", 2, tiles.join(""), "layout-tiles", "Continue");
        for (const tile of dialog.querySelectorAll<HTMLButtonElement>(
            "[data-template]"
        )) {
            tile.onclick = () => {
                draft.design.template = tile.dataset.template as Layout["template"];
                onPreview(draft);
                for (const choice of dialog.querySelectorAll("[data-template]")) {
                    choice.setAttribute("aria-pressed", String(choice === tile));
                }
            };
        }
        requireElement("#setup-back").onclick = () => {
            release();
            onBack(currentLayout());
        };
        requireElement("#setup-next").onclick = sectionsStep;
    }

    function sectionsStep() {
        const choices = kinds.map(
            (kind) => /* HTML */ `
                <label class="section-choice">
                    <input
                        type="checkbox"
                        value="${kind}"
                        ${sections.has(kind) ? "checked" : ""}
                    />
                    ${iconMarkup(kindIcon(kind))}
                    <span>${t(kind)}</span>
                </label>
            `
        );
        step(
            "Choose your sections",
            3,
            choices.join(""),
            "section-grid",
            "Start editing"
        );
        dialog.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
            input.onchange = () => {
                const kind = input.value as Section["kind"];
                if (input.checked) {
                    sections.add(kind);
                } else {
                    sections.delete(kind);
                }
                draft.sections = currentLayout().sections.map(
                    (kind) =>
                        draft.sections.find((section) => section.kind === kind) ??
                        newSection(kind)
                );
                onPreview(draft);
            };
        });
        requireElement("#setup-back").onclick = templateStep;
        requireElement("#setup-next").onclick = () => {
            release();
            preferences.setItem("cv-layout", JSON.stringify(currentLayout()));
            close();
            onFinish(draft);
        };
    }

    function step(
        title: string,
        index: number,
        content: string,
        container: string,
        next: string
    ) {
        const dialogMarkup = /* HTML */ `
            <div class="setup-caption">
                <span>${t("Your first CV")}</span>
                <b>${index} / 3</b>
            </div>
            <p>${t("You can change these later in the editor.")}</p>
            <div class="${container}">${content}</div>
            <div class="wizard-actions">
                <button id="setup-back" class="smallbtn">${t("Back")}</button>
                <button id="setup-next" class="primary">
                    ${t(next)} ${iconMarkup("next")}
                </button>
            </div>
        `;
        modal(title, dialogMarkup);
        dialog.querySelector("[data-action=close]")?.remove();
        requireElement("#dialog-title").tabIndex = -1;
        requireElement("#dialog-title").focus();
    }
    onPreview(draft);
    templateStep();
}
