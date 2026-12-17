import { customLayouts, languageEntry } from "../section-fields";
import { type Resume } from "../domain";
import { requireElement, fieldIssue } from "../ui";
import { settings } from "../dialogs";
import { renderPreview } from "../preview-layout";
import { sectionHeading } from "../preview";
import { session, selectedSection } from "./session";
import { updatePageTitle, renderWorkspace, updateHistoryButtons } from "./render";
import { saveCurrentResume, recordUndoPoint, editResume } from "./edits";

function onFieldInput(event: Event) {
    const control = event.target as HTMLInputElement;
    const key = control.dataset.field;
    if (!key) {
        return;
    }
    const [group, fieldName, entryField] = key.split(".");
    const value = control.type === "checkbox" ? control.checked : control.value;
    const hint = document.getElementById("hint-" + key);
    if (hint && typeof value === "string") {
        const error = fieldIssue(key, value);
        control.setAttribute("aria-invalid", String(Boolean(error)));
        hint.textContent = error;
        hint.hidden = !error;
    }
    const section = selectedSection();
    if ((group === "s" || group === "e") && !section) {
        return;
    }
    recordUndoPoint(key);
    if (group === "p") {
        Object.assign(session.resume.personal, { [fieldName]: value });
    }
    if (group === "s" && section) {
        Object.assign(section, { [fieldName]: value });
    }
    if (group === "e" && section) {
        const entry = section.entries[Number(fieldName)];
        if (section.kind === "Languages") {
            Object.assign(entry, languageEntry(entry));
        }
        Object.assign(entry, { [entryField]: value });
    }
    if (group === "d") {
        Object.assign(session.resume.design, { [fieldName]: value });
    }
    saveCurrentResume();
    updateHistoryButtons();
    renderPreview(session.resume);
    const avatar = document.querySelector(".avatar");
    if (group === "p" && !session.resume.personal.photo && avatar) {
        avatar.textContent =
            (session.resume.personal.first[0] || "") +
            (session.resume.personal.last[0] || "");
    }
    if (group === "s" && section && fieldName === "name") {
        const heading = sectionHeading(section, session.resume.language);
        requireElement(".section-top h2").textContent = heading;
        requireElement(".sectionlink.current span").textContent = heading;
        updatePageTitle();
    }
}

function onOptionChange(event: Event) {
    const control = event.target as HTMLSelectElement;
    const option = control.dataset.option;
    if (!option) {
        return;
    }
    if (option === "sectionLayout") {
        const section = selectedSection();
        const layout = customLayouts.find((value) => value === control.value);
        if (section?.kind === "Custom section" && layout) {
            editResume(() => {
                section.layout = layout;
            });
            document
                .querySelector<HTMLElement>('[data-option="sectionLayout"]')
                ?.focus();
        }
        return;
    }
    if (option === "relocationMode") {
        editResume(() => {
            session.resume.personal.relocationMode =
                control.value as Resume["personal"]["relocationMode"];
        });
        const details = document.querySelector<HTMLDetailsElement>(".workprefs");
        if (details) {
            details.open = true;
        }
        document.querySelector<HTMLElement>('[data-option="relocationMode"]')?.focus();
        return;
    }
    if (option === "doclang") {
        editResume(
            () => (session.resume.language = control.value as Resume["language"])
        );
        settings(session.updateAvailable, session.resume.language, renderWorkspace);
    } else {
        editResume(() =>
            Object.assign(session.resume.design, {
                [option]:
                    typeof session.resume.design[option as keyof Resume["design"]] ===
                    "number"
                        ? Number(control.value)
                        : control.value,
            })
        );
    }
}

export function bindEditorFields() {
    document.addEventListener("input", onFieldInput);
    document.addEventListener("change", onOptionChange);
    document.addEventListener("focusout", () => {
        session.lastEditedField = "";
    });
}
