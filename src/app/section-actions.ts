import { confirmAction } from "../ui/confirmation";
import { addSectionDialog, availableSections } from "../document-dialogs";
import { t } from "../locale";
import { newEntry, newSection, move } from "../domain";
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

async function deleteSection(id: string) {
    const fromManager = Boolean(id);
    const section = session.resume.sections.find(
        (item) => item.id === (id || session.selectedSectionId)
    );
    if (!section) {
        return;
    }
    const label = sectionHeading(section, session.resume.language);
    const accepted = await confirmAction(
        "Delete section",
        t("Remove this section and its entries?"),
        { subject: label }
    );
    if (!accepted) {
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
    addsection() {
        addSectionDialog(session.resume);
    },

    add(kind: string) {
        const available = availableSections(session.resume).find(
            (choice) => choice === kind
        );
        if (!available || session.resume.sections.length >= 60) {
            return;
        }
        const section = newSection(available);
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

    async entrydelete(index: string) {
        const section = selectedSection();
        if (!section) {
            return;
        }
        if (await confirmAction("Delete", t("Remove this entry from your CV?"))) {
            editResume(() => section.entries.splice(Number(index), 1));
        }
    },

    async sectionreset() {
        const section = selectedSection();
        if (!section) {
            return;
        }
        if (await confirmAction("Reset", t("Remove all entries from this section?"))) {
            editResume(() => (section.entries = []));
        }
    },

    sectiondelete: deleteSection,
};
