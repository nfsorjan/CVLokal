import registry from "../model-registry.json";
import { db, type ModelPack } from "../storage";
import type { Language } from "../languages";

export type Pair = keyof typeof registry;
const runtime = "bergamot-0.4.9";
const runtimeFiles = [
    "translator-worker.js",
    "bergamot-translator-worker.js",
    "bergamot-translator-worker.wasm",
];
export const runtimeRoot = () => new URL(runtime + "/", document.baseURI);
export function route(from: Language, to: Language): Pair[] {
    const a = from.slice(0, 2);
    const b = to.slice(0, 2);
    if (a === b) {
        return [];
    }
    return a === "en" || b === "en"
        ? [(a + b) as Pair]
        : [(a + "en") as Pair, ("en" + b) as Pair];
}

export async function estimate(pairs: Pair[]) {
    const keys = await db.packs.toCollection().primaryKeys();
    const missing = [...new Set(pairs)].filter((p) => !keys.includes(p));
    return missing.reduce(
        (sum, p) => sum + Object.values(registry[p]).reduce((n, f) => n + f.bytes, 0),
        0
    );
}

export async function removeModels() {
    await db.packs.clear();
    if (await caches.has(runtime)) {
        const cache = await caches.open(runtime);
        for (const name of runtimeFiles) {
            await cache.delete(new URL(name, runtimeRoot()));
        }
        if (!(await cache.keys()).length) {
            await caches.delete(runtime);
        }
    }
}

export async function prepareRuntime(signal: AbortSignal) {
    const cache = await caches.open(runtime);
    for (const name of runtimeFiles) {
        const url = new URL(name, runtimeRoot());
        if (!(await cache.match(url))) {
            const response = await fetch(url, { signal, credentials: "omit" });
            if (!response.ok) {
                throw Error("Engine unavailable");
            }
            await cache.put(url, response);
        }
    }
}

export async function loadPack(
    pair: Pair,
    signal: AbortSignal,
    allowDownload: boolean,
    progress: (msg: string) => void
) {
    const existing = await db.packs.get(pair);
    if (existing) {
        return existing;
    }
    if (!allowDownload) {
        throw Error("Language pack required");
    }
    const files = registry[pair];
    const pack: ModelPack = {
        pair,
        model: new ArrayBuffer(0),
        vocab: new ArrayBuffer(0),
        lex: new ArrayBuffer(0),
    };
    for (const key of ["vocab", "lex", "model"] as const) {
        const file = files[key];
        progress(
            pair.toUpperCase() +
                " · " +
                key +
                " · " +
                (file.bytes / 1e6).toFixed(1) +
                " MB"
        );
        const res = await fetch(file.url, {
            signal,
            credentials: "omit",
            referrerPolicy: "no-referrer",
            redirect: "error",
        });
        if (!res.ok) {
            throw Error("Language pack unavailable");
        }
        const bytes = await res.arrayBuffer();
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        if (
            bytes.byteLength !== file.bytes ||
            Array.from(new Uint8Array(digest), (n) =>
                n.toString(16).padStart(2, "0")
            ).join("") !== file.sha256
        ) {
            throw Error("Invalid language pack");
        }
        pack[key] = bytes;
    }
    signal.throwIfAborted();
    await db.packs.put(pack);
    return pack;
}
