import { addSectionDialog } from "../document-dialogs";
import { t } from "../locale";
import { newEntry, newSection, move, type Section } from "../domain";
import { requireElement, close, notify } from "../ui";
import { manage } from "../dialogs";
import { sectionHeading } from "../preview";
import { session, selectedSection } from "./session";
import { editResume } from "./edits";

function moveSection(index: string, direction: number) {
    editResume(() => move(session.resume.sections, Number(index), direction));
    manage(session.resume);
}

function moveEntry(index: string, direction: number) {
    const section = selectedSection();
    if (section) {
        editResume(() => move(section.entries, Number(index), direction));
    }
}

function deleteSection(id: string) {
    const fromManager = Boolean(id);
    const section = session.resume.sections.find(
        (item) => item.id === (id || session.selectedSectionId)
    );
    if (!section) {
        return;
    }
    const label = sectionHeading(section, session.resume.language);
    if (!confirm(t("Delete section") + " “" + label + "”?")) {
        return;
    }
    editResume(() => {
        session.resume.sections = session.resume.sections.filter(
            (item) => item.id !== section.id
        );
        if (session.selectedSectionId === section.id) {
            session.selectedSectionId = "personal";
        }
    });
    if (fromManager) {
        manage(session.resume);
        requireElement<HTMLButtonElement>(
            "#modal button[data-action^='sectiondelete:'], #modal button[data-action='addsection']"
        ).focus();
    }
}

export const sectionActions = {
    addsection: addSectionDialog,

    add(kind: string) {
        if (session.resume.sections.length >= 60) {
            return;
        }
        const section = newSection(kind as Section["kind"]);
        editResume(() => {
            session.resume.sections.push(section);
            session.selectedSectionId = section.id;
            session.designMode = false;
        });
        close();
    },

    manage() {
        manage(session.resume);
    },

    sup(index: string) {
        moveSection(index, -1);
    },

    sdown(index: string) {
        moveSection(index, 1);
    },

    entryadd() {
        const section = selectedSection();
        if (!section) {
            return;
        }
        if (section.entries.length >= 200) {
            notify("Maximum of 200 entries per section");
            return;
        }
        editResume(() => section.entries.push(newEntry()));
    },

    entryup(index: string) {
        moveEntry(index, -1);
    },

    entrydown(index: string) {
        moveEntry(index, 1);
    },

    entrydelete(index: string) {
        const section = selectedSection();
        if (!section) {
            return;
        }
        if (confirm(t("Delete") + "?")) {
            editResume(() => section.entries.splice(Number(index), 1));
        }
    },

    sectionreset() {
        const section = selectedSection();
        if (!section) {
            return;
        }
        if (confirm(t("Reset") + "?")) {
            editResume(() => (section.entries = []));
        }
    },

    sectiondelete: deleteSection,
};
