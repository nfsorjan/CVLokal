import type { Resume } from "./domain";
import { parseBackup } from "./domain";

export class BackupFileError extends Error {}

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
    const json = JSON.stringify({ format: "CVLokal/1", resumes: records });
    const data = encoder.encode(json);
    if (data.length > 12e6) {
        throw Error("Backup exceeds 12 MB");
    }
    parseBackup(json);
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
        throw new BackupFileError("Choose a valid .cvlokal backup file.");
    }
    const key = await derive(password, bytes.slice(8, 24));
    let raw: ArrayBuffer;
    try {
        raw = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: bytes.slice(24, 36), additionalData: magic },
            key,
            bytes.slice(36)
        );
    } catch (error) {
        if (error instanceof DOMException && error.name === "OperationError") {
            throw new BackupFileError(
                "Could not unlock this backup. Check the password and file, then try again."
            );
        }
        throw error;
    }
    try {
        return parseBackup(new TextDecoder().decode(raw));
    } catch {
        throw new BackupFileError(
            "The backup unlocked, but its CV data could not be imported."
        );
    }
}
