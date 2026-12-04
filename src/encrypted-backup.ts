import type { Resume } from "./domain";
import { parseBackup } from "./domain";
import { modal, requireElement, close } from "./ui";
import { t } from "./locale";

const encoder = new TextEncoder();
const magic = encoder.encode("CVLOKAL1");
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
    const input = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
        input,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

export async function seal(records: Resume[], password: string) {
    const data = encoder.encode(
        JSON.stringify({ format: "CVLokal/1", resumes: records })
    );
    if (data.length > 12e6) {
        throw Error("Backup exceeds 12 MB");
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await derive(password, salt);
    const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: magic },
        key,
        data
    );
    return new Blob([magic, salt, iv, encrypted], {
        type: "application/octet-stream",
    });
}

export async function unseal(data: ArrayBuffer, password: string) {
    const bytes = new Uint8Array(data);
    if (
        bytes.length < 52 ||
        bytes.length > 12e6 + 52 ||
        !magic.every((b, n) => bytes[n] === b)
    ) {
        throw Error("Invalid encrypted backup");
    }
    const key = await derive(password, bytes.slice(8, 24));
    const raw = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(24, 36), additionalData: magic },
        key,
        bytes.slice(36)
    );
    return parseBackup(new TextDecoder().decode(raw));
}

export function passwordDialog(
    create: boolean,
    run: (password: string) => Promise<void>
) {
    const passwordHint = create
        ? `<p>${t("Use at least 12 characters. Keep this password for recovery.")}</p>`
        : "";
    const dialogMarkup = /* HTML */ `
        <form id="password-form">
            <label class="field">
                ${t("Backup password")}
                <input
                    type="password"
                    autocomplete="${create ? "new-password" : "current-password"}"
                    required
                    ${create ? 'minlength="12"' : ""}
                />
            </label>
            ${passwordHint}
            <p role="alert"></p>
            <button class="primary">${t("Continue")}</button>
        </form>
    `;
    modal("Encrypted backup", dialogMarkup);
    const form = requireElement<HTMLFormElement>("#password-form");
    form.onsubmit = async (e) => {
        e.preventDefault();
        const button = form.querySelector("button")!;
        button.disabled = true;
        try {
            await run(form.querySelector("input")!.value);
            form.reset();
            close();
        } catch {
            form.querySelector("[role=alert]")!.textContent = t(
                "Check the password and backup file."
            );
        } finally {
            button.disabled = false;
        }
    };
}
