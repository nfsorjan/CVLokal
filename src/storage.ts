import Dexie, { type Table } from "dexie";
import { schema, type Resume } from "./domain";

export type ModelPack = {
    pair: string;
    model: ArrayBuffer;
    lex: ArrayBuffer;
    vocab: ArrayBuffer;
};
class LocalDB extends Dexie {
    packs!: Table<ModelPack, string>;
    resumes!: Table<Resume, string>;
    constructor() {
        super("CVLokal");
        this.version(1).stores({ resumes: "id,updated" });
        this.version(2).stores({ packs: "pair" });
    }
}

export const db = new LocalDB();
export async function save(resume: Resume) {
    await db.resumes.put(schema.parse(resume));
}

export async function saveRevision(resume: Resume, previous: string | undefined) {
    await db.transaction("rw", db.resumes, async () => {
        const stored = await db.resumes.get(resume.id);
        if (stored?.updated !== previous) {
            throw Error("This CV changed in another tab. Export a backup.");
        }
        await save(resume);
    });
}

export function download(records: Resume[], title: string) {
    downloadBlob(
        new Blob([JSON.stringify({ format: "CVLokal/1", resumes: records }, null, 2)], {
            type: "application/json",
        }),
        title + ".json"
    );
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function photoData(file: File) {
    if (
        file.size > 8e6 ||
        !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
        throw Error("Choose a JPG, PNG or WebP under 8 MB");
    }
    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, bitmap.width * ratio);
    canvas.height = Math.max(1, bitmap.height * ratio);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.85);
}
