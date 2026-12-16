import type { Resume } from "../domain";
import { BackupFileError, seal, unseal } from "../encrypted-backup";
import { downloadBlob } from "../files";
import { t } from "../locale";
import { actionButton, close, escapeHTML, modal, notify, requireElement } from "../ui";
import { importRecords } from "./import-records";
import { showHome } from "./navigation";
import { session } from "./session";

function passwordField(label: string, name: string, create = false) {
    return /* HTML */ `
        <label class="field">
            <span>${t(label)}</span>
            <input
                type="password"
                name="${name}"
                required
                autocomplete="${create ? "new-password" : "current-password"}"
                ${create ? 'minlength="12"' : ""}
            />
        </label>
    `;
}

function bindSubmit(
    run: (form: HTMLFormElement, active: () => boolean) => Promise<void>,
    fallback: string
) {
    const form = requireElement<HTMLFormElement>("#backup-form");
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    const feedback = form.querySelector<HTMLElement>('[role="alert"]')!;
    const active = () => dialog.open && form.isConnected;
    dialog.addEventListener("close", () => form.reset(), { once: true });

    form.onsubmit = async (event) => {
        event.preventDefault();
        if (submit.disabled) {
            return;
        }
        submit.disabled = true;
        feedback.textContent = "";
        try {
            await run(form, active);
        } catch (error) {
            if (active()) {
                const key = error instanceof BackupFileError ? error.message : fallback;
                feedback.textContent = t(key);
            }
        } finally {
            submit.disabled = false;
        }
    };
}

export function createBackupDialog() {
    const records = [...session.documents.values()];
    if (!records.length) {
        notify("Add a CV before creating a backup.");
        return;
    }
    modal(
        "Create encrypted backup",
        /* HTML */ `
            <form id="backup-form">
                ${passwordField("Backup password", "password", true)}
                ${passwordField("Confirm password", "repeat", true)}
                <p>
                    ${t("Use at least 12 characters. Keep this password for recovery.")}
                </p>
                <p role="alert"></p>
                <button type="submit" class="primary">${t("Download backup")}</button>
            </form>
        `
    );
    bindSubmit(async (form, active) => {
        const fields = new FormData(form);
        const password = String(fields.get("password"));
        if (password !== fields.get("repeat")) {
            throw new BackupFileError("The passwords do not match.");
        }
        const backup = await seal(records, password);
        if (!active()) {
            return;
        }
        form.reset();
        downloadBlob(backup, "CVLokal-backup.cvlokal");
        close();
        notify("Backup download started.");
    }, "Could not create a restorable backup. Check your CV data and backup size.");
}

export function restoreBackupDialog(selected?: File) {
    const fileField = selected
        ? `<p><strong>${escapeHTML(selected.name)}</strong></p>`
        : /* HTML */ `
              <label class="field">
                  ${t("Backup file (.cvlokal)")}
                  <input name="file" type="file" accept=".cvlokal" required />
              </label>
          `;
    modal(
        "Restore encrypted backup",
        /* HTML */ `
            <form id="backup-form">
                ${fileField} ${passwordField("Backup password", "password")}
                <p role="alert"></p>
                <button type="submit" class="primary">${t("Unlock backup")}</button>
            </form>
        `
    );

    bindSubmit(async (form, active) => {
        const fields = new FormData(form);
        const file = selected ?? fields.get("file");
        if (!(file instanceof File)) {
            throw new BackupFileError("Choose a valid .cvlokal backup file.");
        }
        if (file.size > 12e6 + 52) {
            throw new BackupFileError("File exceeds 12 MB");
        }
        const bytes = await file.arrayBuffer();
        const records = await unseal(bytes, String(fields.get("password")));
        if (!active()) {
            return;
        }
        form.reset();
        reviewBackup(file.name, records);
    }, "Could not open this backup on this device.");
}

function reviewBackup(filename: string, records: Resume[]) {
    const titles = records
        .map((record) => `<li>${escapeHTML(record.title)}</li>`)
        .join("");
    modal(
        "Review backup",
        /* HTML */ `
            <p><strong>${escapeHTML(filename)}</strong></p>
            <p>${t("CVs in this backup")} · ${records.length}</p>
            <ul class="restore-list">
                ${titles}
            </ul>
            <p>
                ${t("Restore adds these CVs to My CVs as new copies on this device.")}
            </p>
            <form id="backup-form">
                <p role="alert"></p>
                <div class="actions">
                    ${actionButton("close", "x", "Cancel", "smallbtn")}
                    <button type="submit" class="primary">${t("Restore CVs")}</button>
                </div>
            </form>
        `
    );
    bindSubmit(async (form) => {
        // Once confirmed, keep the transaction and its result in the same dialog.
        const dialog = requireElement<HTMLDialogElement>("#modal");
        const cancel = (event: Event) => event.preventDefault();
        dialog.addEventListener("cancel", cancel);
        const dismiss = [
            ...dialog.querySelectorAll<HTMLButtonElement>('[data-action="close"]'),
        ];
        dismiss.forEach((button) => (button.disabled = true));
        try {
            await importRecords(records, true);
        } finally {
            dialog.removeEventListener("cancel", cancel);
            dismiss.forEach((button) => (button.disabled = false));
        }
        form.reset();
        showHome();
        modal(
            "Backup restored",
            /* HTML */ `
                <p role="status">
                    ${t("CVs saved to this device")} · ${records.length}
                </p>
                ${actionButton("close", "folder", "My CVs", "primary")}
            `
        );
    }, "Could not save the restored CVs. Check browser storage and try again.");
}
