import registry from "./model-registry.json";
import { db, type ModelPack } from "./storage";
import type { Language } from "./languages";

export type Pair = keyof typeof registry;
const runtime = "bergamot-0.4.9";
const runtimeFiles = [
    "translator-worker.js",
    "bergamot-translator-worker.js",
    "bergamot-translator-worker.wasm",
];
const root = () => new URL(runtime + "/", document.baseURI);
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
            await cache.delete(new URL(name, root()));
        }
        if (!(await cache.keys()).length) {
            await caches.delete(runtime);
        }
    }
}

async function prepareRuntime(signal: AbortSignal) {
    const cache = await caches.open(runtime);
    for (const name of runtimeFiles) {
        const url = new URL(name, root());
        if (!(await cache.match(url))) {
            const response = await fetch(url, { signal, credentials: "omit" });
            if (!response.ok) {
                throw Error("Engine unavailable");
            }
            await cache.put(url, response);
        }
    }
}

async function loadPack(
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

export async function translateLocally(
    text: string[],
    from: Language,
    to: Language,
    signal: AbortSignal,
    allowDownload: boolean,
    progress: (msg: string) => void
) {
    const pairs = route(from, to);
    const regional = (s: string) =>
        to === "de-CH" ? s.replaceAll("ß", "ss").replaceAll("ẞ", "SS") : s;
    if (!pairs.length) {
        return text.map(regional);
    }
    signal.throwIfAborted();
    await prepareRuntime(signal);
    const packs: ModelPack[] = [];
    for (const pair of pairs) {
        packs.push(await loadPack(pair, signal, allowDownload, progress));
    }
    signal.throwIfAborted();
    const worker = new Worker(new URL("translator-worker.js", root()));
    let serial = 0;
    function call<T>(name: string, ...args: unknown[]): Promise<T> {
        signal.throwIfAborted();
        return new Promise((resolve, reject) => {
            const id = ++serial;
            const cleanup = () => {
                clearTimeout(timer);
                signal.removeEventListener("abort", abort);
                worker.onmessage = null;
                worker.onerror = null;
            };
            const abort = () => {
                cleanup();
                reject(new DOMException("Cancelled", "AbortError"));
            };
            const fail = () => {
                cleanup();
                reject(Error("Translation engine unavailable"));
            };
            const timer = setTimeout(fail, 90000);
            signal.addEventListener("abort", abort, { once: true });
            worker.onerror = fail;
            worker.onmessage = (e) => {
                if (e.data.id !== id) {
                    return;
                }
                cleanup();
                if (e.data.error) {
                    reject(Error("Translation failed"));
                } else {
                    resolve(e.data.result);
                }
            };
            worker.postMessage({ id, name, args });
        });
    }
    try {
        await call("initialize", { cacheSize: 0 });
        const models = pairs.map((p) => ({ from: p.slice(0, 2), to: p.slice(2) }));
        for (const [n, p] of packs.entries()) {
            await call("loadTranslationModel", models[n], {
                model: p.model,
                shortlist: p.lex,
                vocabs: [p.vocab],
            });
        }
        const result: string[] = [];
        for (let n = 0; n < text.length; n += 6) {
            progress(Math.min(n + 6, text.length) + " / " + text.length);
            const batch = text.slice(n, n + 6);
            const output = await call<{ target: { text: string } }[]>("translate", {
                models,
                texts: batch.map((text) => ({
                    text,
                    html: false,
                    qualityScores: false,
                })),
            });
            if (
                output.length !== batch.length ||
                output.some(
                    (x) => typeof x.target.text !== "string" || !x.target.text.trim()
                )
            ) {
                throw Error("Incomplete translation");
            }
            result.push(...output.map((x) => regional(x.target.text)));
        }
        return result;
    } finally {
        worker.terminate();
    }
}
