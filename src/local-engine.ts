import type { Language } from "./languages";
import type { ModelPack } from "./storage";
import {
    loadPack,
    prepareRuntime,
    route,
    runtimeRoot,
} from "./translator/language-packs";
import { workerClient } from "./translator/worker";
export { route, estimate, removeModels, type Pair } from "./translator/language-packs";

export async function translateLocally(
    text: string[],
    from: Language,
    to: Language,
    signal: AbortSignal,
    allowDownload: boolean,
    progress: (msg: string) => void
) {
    const pairs = route(from, to);
    const applyRegionalSpelling = (text: string) =>
        to === "de-CH" ? text.replaceAll("ß", "ss").replaceAll("ẞ", "SS") : text;
    if (!pairs.length) {
        return text.map(applyRegionalSpelling);
    }
    signal.throwIfAborted();
    await prepareRuntime(signal);
    const packs: ModelPack[] = [];
    for (const pair of pairs) {
        packs.push(await loadPack(pair, signal, allowDownload, progress));
    }
    signal.throwIfAborted();
    const worker = new Worker(new URL("translator-worker.js", runtimeRoot()));
    const call = workerClient(worker, signal);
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
            result.push(...output.map((x) => applyRegionalSpelling(x.target.text)));
        }
        return result;
    } finally {
        worker.terminate();
    }
}
