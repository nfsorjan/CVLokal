import type { TranslationOptions } from "../domain";
import { type Language } from "../languages";
import { type Resume } from "../domain";
import { db } from "../storage";
import { notify } from "../ui";
import { session } from "./session";
import { renderWorkspace } from "./render";

const pendingUpdates = new Map<string, AbortController>();
export function scheduleTranslations(source: Resume) {
    pendingUpdates.get(source.id)?.abort();
    pendingUpdates.delete(source.id);
    const live = [...session.documents.values()].filter(
        (version) =>
            version.parent === source.id &&
            version.liveTranslation &&
            version.language !== source.language &&
            version.sourceUpdated !== source.updated
    );
    if (!live.length) {
        return;
    }
    const controller = new AbortController();
    pendingUpdates.set(source.id, controller);
    const timer = window.setTimeout(async () => {
        try {
            for (const version of live) {
                if (session.documents.get(version.id)?.liveTranslation) {
                    await generateTranslation(
                        source,
                        version.language,
                        controller.signal,
                        false,
                        () => {}
                    );
                }
            }
        } catch {
            if (!controller.signal.aborted) {
                notify("Live update paused. Open Language versions to retry.");
            }
        } finally {
            if (pendingUpdates.get(source.id) === controller) {
                pendingUpdates.delete(source.id);
            }
        }
    }, 1400);
    controller.signal.addEventListener("abort", () => clearTimeout(timer), {
        once: true,
    });
}

export async function generateTranslation(
    original: Resume,
    target: Language,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void,
    options?: TranslationOptions
) {
    if (download) {
        pendingUpdates.get(original.id)?.abort();
    }
    const source = structuredClone(original);
    const existingVersion = [...session.documents.values()].find(
        (x) => x.parent === source.id && x.language === target
    );
    const previous = existingVersion?.updated;
    const { generateVersion } = await import("../versions");
    const next = await generateVersion(
        source,
        target,
        existingVersion,
        signal,
        download,
        progress,
        options
    );
    await session.pendingSave;
    signal.throwIfAborted();
    const revisionsMatch = () =>
        session.documents.get(source.id)?.updated === source.updated &&
        [...session.documents.values()].find(
            (x) => x.parent === source.id && x.language === target
        )?.updated === previous;
    if (!revisionsMatch()) {
        throw Error("Source or translation changed.");
    }
    if (session.autosave) {
        await db.transaction("rw", db.resumes, async () => {
            const sourceOnDisk = await db.resumes.get(source.id);
            const targetOnDisk = await db.resumes
                .filter((x) => x.parent === source.id && x.language === target)
                .first();
            if (
                sourceOnDisk?.updated !== source.updated ||
                targetOnDisk?.updated !== previous ||
                !revisionsMatch()
            ) {
                throw Error("Source or translation changed.");
            }
            signal.throwIfAborted();
            await db.resumes.put(next);
        });
        session.savedRevisions.set(next.id, next.updated);
    }
    session.documents.set(next.id, next);
    if (session.resume.id === next.id) {
        session.resume = next;
        renderWorkspace();
    }
}

export function cancelLiveTranslations() {
    for (const controller of pendingUpdates.values()) {
        controller.abort();
    }
    pendingUpdates.clear();
}
