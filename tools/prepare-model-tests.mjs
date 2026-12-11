import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
const dir = process.env.CV_MODEL_DIR || ".cache/test-models";
await mkdir(dir, { recursive: true });
const registry = JSON.parse(
    await readFile(new URL("../src/model-registry.json", import.meta.url), "utf8")
);
async function prepareFixture(pair, part, file) {
    const destination = path.join(dir, pair + "-" + part + ".bin");
    const valid = (bytes) =>
        bytes.length === file.bytes &&
        createHash("sha256").update(bytes).digest("hex") === file.sha256;
    try {
        if (valid(await readFile(destination))) {
            return;
        }
    } catch (e) {
        if (e.code !== "ENOENT") {
            throw e;
        }
    }
    const res = await fetch(file.url, { signal: AbortSignal.timeout(90000) });
    if (!res.ok) {
        throw Error("Model fixture unavailable: " + pair);
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!valid(bytes)) {
        throw Error("Unexpected model fixture: " + pair);
    }
    await writeFile(destination, bytes);
}

for (const [pair, parts] of Object.entries(registry)) {
    for (const [part, file] of Object.entries(parts)) {
        await prepareFixture(pair, part, file);
    }
}
