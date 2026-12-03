import { visibleDocuments } from "./legacy-library";
import { appearanceDialog } from "./appearance";
import { setTheme } from "./appearance-controls";
import { home } from "./home";
import { blankDraft, chooseFirstCV } from "./first-cv";
import { type Language } from "./languages";
import { preferences } from "./preferences";
import "./styles.scss";
import { registerSW } from "virtual:pwa-register";
import { initLocale, t, uiLang } from "./locale";
import {
    makeResume,
    schema,
    newEntry,
    newSection,
    kinds,
    parseBackup,
    move,
    defaults,
    type Resume,
    type Section,
} from "./domain";
import { db, saveRevision, photoData, download, downloadBlob } from "./storage";
import {
    iconMarkup,
    actionButton,
    escapeHTML,
    queryElement,
    modal,
    close,
    notify,
    kindIcon,
    fieldIssue,
} from "./ui";
import { settings, privacy, manage } from "./dialogs";
import { editor } from "./editor";
import { renderPreview, scalePreview, changeZoom } from "./preview-layout";
import { sectionHeading } from "./preview";
import { shell } from "./workspace";

let showingHome = false;
let activeResume = makeResume();
let selected = "personal";
let design = false;
let offline = false;
let autosave = preferences.getItem("cv-autosave") !== "off";
let status = "Unsaved draft";

let records = new Map<string, Resume>();
let undo: Resume[] = [];
let redo: Resume[] = [];
let lastEditedField = "";

let updateSW: (reload?: boolean) => Promise<void>;
let updateAvailable = false;
let pendingSave = Promise.resolve();
let revision = 0;
const savedRevisions = new Map<string, string>();
const selectedSection = () => activeResume.sections.find((s) => s.id === selected)!;
const setStatus = (s: string) => {
    status = s;
    if (queryElement("#status"))
        queryElement("#status").innerHTML =
            iconMarkup(s === "Saved locally" ? "saved" : "disk") + escapeHTML(t(s));
};
function saveEdit() {
    activeResume.updated = new Date().toISOString();
    records.set(activeResume.id, activeResume);
    if (!showingHome) window.history.replaceState(null, "", "#editor");
    if (autosave) preferences.setItem("cv-active", activeResume.id);
    scheduleTranslations(activeResume);
    const version = ++revision;
    if (!autosave) {
        setStatus("Temporary session");
        return;
    }
    const snapshot = structuredClone(activeResume);
    setStatus("Saving…");
    pendingSave = pendingSave
        .then(async () => {
            await saveRevision(snapshot, savedRevisions.get(snapshot.id));
            savedRevisions.set(snapshot.id, snapshot.updated);
        })
        .then(() => {
            if (version === revision) setStatus("Saved locally");
        })
        .catch(() => {
            if (version === revision) setStatus("Save failed · export a backup");
        });
}

const pendingUpdates = new Map<string, AbortController>();
function scheduleTranslations(source: Resume) {
    pendingUpdates.get(source.id)?.abort();
    const live = [...records.values()].filter(
        (v) =>
            v.parent === source.id &&
            v.liveTranslation &&
            v.language !== source.language &&
            v.sourceUpdated !== source.updated,
    );
    if (!live.length) return;
    const controller = new AbortController();
    pendingUpdates.set(source.id, controller);
    const timer = window.setTimeout(async () => {
        try {
            for (const v of live)
                if (records.get(v.id)?.liveTranslation)
                    await generate(
                        source,
                        v.language,
                        controller.signal,
                        false,
                        () => {},
                    );
        } catch {
            if (!controller.signal.aborted)
                notify("Live update paused. Open Language versions to retry.");
        } finally {
            if (pendingUpdates.get(source.id) === controller)
                pendingUpdates.delete(source.id);
        }
    }, 1400);
    controller.signal.addEventListener("abort", () => clearTimeout(timer), {
        once: true,
    });
}

async function generate(
    original: Resume,
    target: Language,
    signal: AbortSignal,
    download: boolean,
    progress: (msg: string) => void,
) {
    if (download) pendingUpdates.get(original.id)?.abort();
    const source = structuredClone(original);
    const old = [...records.values()].find(
        (x) => x.parent === source.id && x.language === target,
    );
    const previous = old?.updated;
    const { generateVersion } = await import("./versions");
    const next = await generateVersion(source, target, old, signal, download, progress);
    await pendingSave;
    signal.throwIfAborted();
    const valid = () =>
        records.get(source.id)?.updated === source.updated &&
        [...records.values()].find(
            (x) => x.parent === source.id && x.language === target,
        )?.updated === previous;
    if (!valid()) throw Error("Source or translation changed.");
    if (autosave) {
        await db.transaction("rw", db.resumes, async () => {
            const sourceOnDisk = await db.resumes.get(source.id);
            const targetOnDisk = await db.resumes
                .filter((x) => x.parent === source.id && x.language === target)
                .first();
            if (
                sourceOnDisk?.updated !== source.updated ||
                targetOnDisk?.updated !== previous ||
                !valid()
            )
                throw Error("Source or translation changed.");
            signal.throwIfAborted();
            await db.resumes.put(next);
        });
        savedRevisions.set(next.id, next.updated);
    }
    records.set(next.id, next);
    if (activeResume.id === next.id) {
        activeResume = next;
        renderWorkspace();
    }
}

function remember(key = "") {
    if (!key || key !== lastEditedField) {
        undo.push(structuredClone(activeResume));
        if (undo.length > 60) undo.shift();
    }
    if (activeResume.parent) activeResume.liveTranslation = false;
    lastEditedField = key;
    redo = [];
}

function openResume(next: Resume, shouldSave = true) {
    activeResume = next;
    document.body.classList.remove("navopen", "mobilepreview");
    showingHome = false;
    window.history.replaceState(
        null,
        "",
        records.has(activeResume.id) || shouldSave ? "#editor" : "#draft",
    );
    if (autosave && records.has(activeResume.id))
        preferences.setItem("cv-active", activeResume.id);
    status = records.has(activeResume.id)
        ? autosave
            ? "Saved locally"
            : "Temporary session"
        : "Unsaved draft";
    selected = "personal";
    design = false;
    undo = [];
    redo = [];
    lastEditedField = "";
    if (shouldSave) saveEdit();
    else scheduleTranslations(activeResume);
    renderWorkspace();
    close();
}

function history(back: boolean) {
    const from = back ? undo : redo,
        to = back ? redo : undo;
    const snap = from.pop();
    if (!snap) return;
    to.push(structuredClone(activeResume));
    activeResume = snap;
    if (selected !== "personal" && !selectedSection()) selected = "personal";
    lastEditedField = "";
    saveEdit();
    renderWorkspace();
}

function showHome() {
    showingHome = true;
    window.history.replaceState(null, "", "#home");
    document.body.classList.remove("navopen", "mobilepreview", "fullpreview");
    close();
    renderWorkspace();
    queryElement(".home h1").tabIndex = -1;
    queryElement(".home h1").focus();
}

function renderWorkspace() {
    if (showingHome) {
        queryElement("#app").innerHTML = home(records, !records.has(activeResume.id));
        return;
    }
    const scroll = queryElement(".editpane")?.scrollTop || 0;
    const previous = document.activeElement;
    const focusKey =
        previous instanceof HTMLElement && previous.closest("#app")
            ? [...previous.attributes].find((a) =>
                  ["data-action", "data-option", "data-field"].includes(a.name),
              )
            : undefined;
    queryElement("#app").innerHTML = shell(activeResume, selected, design);
    queryElement("#editor").innerHTML = editor(activeResume, selected, design);
    queryElement(".editpane").scrollTop = scroll;
    if (focusKey)
        document
            .querySelector<HTMLElement>(
                "#app [" + focusKey.name + '="' + CSS.escape(focusKey.value) + '"]',
            )
            ?.focus({ preventScroll: true });
    setStatus(status);
    networkStatus();
    syncUndo();
    renderPreview(activeResume);
}

function networkStatus() {
    if (queryElement("#network"))
        queryElement("#network").textContent = navigator.onLine ? "" : t("Offline");
}
window.addEventListener("online", networkStatus);
window.addEventListener("offline", networkStatus);
function syncUndo() {
    for (const [action, disabled] of [
        ["undo", !undo.length],
        ["redo", !redo.length],
    ] as const) {
        const b = queryElement<HTMLButtonElement>('[data-action="' + action + '"]');
        if (b) b.disabled = disabled;
    }
}

function toggleAutosave(enabled: boolean) {
    autosave = enabled;
    preferences.setItem("cv-autosave", enabled ? "on" : "off");
    if (enabled && records.has(activeResume.id)) saveEdit();
    else if (enabled) setStatus("Unsaved draft");
    else {
        revision++;
        setStatus("Temporary session");
    }
}

function pick(accept: string, applyChange: (file: File) => Promise<void>) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = async () => {
        try {
            if (input.files?.[0]) await applyChange(input.files[0]);
        } catch (e) {
            notify(
                e instanceof Error && e.message.length < 120
                    ? e.message
                    : "Invalid file. Check its format and size.",
            );
        }
    };
    input.click();
}

function change(applyChange: () => void) {
    remember();
    applyChange();
    saveEdit();
    renderWorkspace();
}

async function importRecords(imported: Resume[]) {
    const ids = new Map(imported.map((x) => [x.id, crypto.randomUUID()]));
    for (const x of imported) {
        x.id = ids.get(x.id)!;
        if (x.parent) x.parent = ids.get(x.parent) || x.parent;
    }
    await pendingSave;
    if (autosave) {
        await db.transaction("rw", db.resumes, () => db.resumes.bulkAdd(imported));
        imported.forEach((x) => savedRevisions.set(x.id, x.updated));
    }
    imported.forEach((x) => records.set(x.id, x));
    openResume(imported[0], false);
    notify("Import complete");
}

async function action(key: string, arg: string) {
    switch (key) {
        case "close":
            close();
            break;
        case "collapse":
            document.body.classList.toggle(innerWidth <= 900 ? "navopen" : "collapsed");
            requestAnimationFrame(scalePreview);
            break;
        case "section":
            selected = arg;
            design = false;
            document.body.classList.remove("navopen", "mobilepreview");
            renderWorkspace();
            queryElement(".editpane").scrollTop = 0;
            break;
        case "content":
        case "design":
            design = key === "design";
            document.body.classList.remove("mobilepreview");
            renderWorkspace();
            break;
        case "next": {
            const idx = activeResume.sections.findIndex((s) => s.id === selected);
            selected = activeResume.sections[idx + 1]?.id || "personal";
            renderWorkspace();
            queryElement(".editpane").scrollTop = 0;
            break;
        }
        case "undo":
        case "redo":
            history(key === "undo");
            break;
        case "library":
            showHome();
            break;
        case "draft":
            openResume(activeResume, false);
            break;
        case "new":
            openResume(blankDraft(), false);
            break;
        case "open": {
            const target = records.get(arg);
            if (target) openResume(target, false);
            break;
        }
        case "duplicate": {
            const copy = structuredClone(records.get(arg)!);
            delete copy.parent;
            delete copy.sourceUpdated;
            delete copy.liveTranslation;
            copy.id = crypto.randomUUID();
            copy.title = copy.title.slice(0, 493) + " (copy)";
            copy.created = new Date().toISOString();
            openResume(copy);
            break;
        }
        case "delete":
            if (confirm(t("Delete") + " “" + records.get(arg)?.title + "”?")) {
                await pendingSave;
                await db.resumes.delete(arg);
                records.delete(arg);
                if (arg === activeResume.id) {
                    const first = [...records.values()][0];
                    openResume(first || blankDraft(), false);
                }
                showHome();
            }
            break;
        case "rename":
            modal(
                "Rename",
                /* HTML */ `
                    <form id="rename">
                        <label class="field">
                            ${t("Title")}
                            <input
                                name="title"
                                value="${escapeHTML(activeResume.title)}"
                                maxlength="500"
                                required
                            />
                        </label>
                        <button class="primary">${t("Save")}</button>
                    </form>
                `,
            );
            queryElement("#rename").onsubmit = (e) => {
                e.preventDefault();
                const title = String(
                    new FormData(e.target as HTMLFormElement).get("title"),
                ).trim();
                if (title) {
                    change(() => (activeResume.title = title));
                    close();
                }
            };
            break;
        case "export":
            modal(
                "Export",
                /* HTML */ `
                    <p>${t("Choose a format for your CV.")}</p>
                    <button class="option" data-action="print">
                        ${iconMarkup("print")}
                        <span>
                            <b>${t("Print / Save PDF")}</b>
                            <small>${t("Open the browser print dialog.")}</small>
                        </span>
                        ${iconMarkup("right")}
                    </button>
                    <button class="option" data-action="json">
                        ${iconMarkup("json")}
                        <span>
                            <b>${t("Export JSON")}</b>
                            <small>${t("Download an editable backup.")}</small>
                        </span>
                        ${iconMarkup("right")}
                    </button>
                `,
            );
            break;
        case "print":
            close();
            await document.fonts.ready;
            window.print();
            break;
        case "json":
            download([activeResume], activeResume.title);
            close();
            break;
        case "backup":
            download([...records.values()], "CVLokal-backup");
            break;
        case "encrypt": {
            const { passwordDialog, seal } = await import("./encrypted-backup");
            passwordDialog(true, async (password) =>
                downloadBlob(
                    await seal([...records.values()], password),
                    "CVLokal-backup.cvlokal",
                ),
            );
            break;
        }
        case "import":
            pick(".json,.cvlokal,application/json", async (f) => {
                if (f.size > 12e6 + 52) throw Error("File exceeds 12 MB");
                if (f.name.endsWith(".cvlokal")) {
                    const { passwordDialog, unseal } =
                        await import("./encrypted-backup");
                    passwordDialog(false, async (password) =>
                        importRecords(await unseal(await f.arrayBuffer(), password)),
                    );
                } else await importRecords(parseBackup(await f.text()));
            });
            break;
        case "upload":
            pick("image/jpeg,image/png,image/webp", async (f) => {
                const img = await photoData(f);
                change(() => (activeResume.personal.photo = img));
            });
            break;
        case "removephoto":
            if (confirm(t("Delete") + "?"))
                change(() => (activeResume.personal.photo = ""));
            break;
        case "addsection":
            modal(
                "Add section",
                /* HTML */ `
                    <div class="sectionchoices">
                        ${kinds.map((k) => actionButton("add:" + k, kindIcon(k), k, "smallbtn")).join("")}
                    </div>
                `,
            );
            break;
        case "add": {
            if (activeResume.sections.length >= 60) return;
            const s = newSection(arg as Section["kind"]);
            change(() => {
                activeResume.sections.push(s);
                selected = s.id;
                design = false;
            });
            close();
            break;
        }
        case "manage":
            manage(activeResume);
            break;
        case "sup":
        case "sdown":
            change(() =>
                move(activeResume.sections, Number(arg), key === "sup" ? -1 : 1),
            );
            manage(activeResume);
            break;
        case "entryadd":
            if (selectedSection().entries.length >= 200) {
                notify("Maximum of 200 entries per section");
                break;
            }
            change(() => selectedSection().entries.push(newEntry()));
            break;
        case "entryup":
        case "entrydown":
            change(() =>
                move(
                    selectedSection().entries,
                    Number(arg),
                    key === "entryup" ? -1 : 1,
                ),
            );
            break;
        case "entrydelete":
            if (confirm(t("Delete") + "?"))
                change(() => selectedSection().entries.splice(Number(arg), 1));
            break;
        case "sectionreset":
            if (confirm(t("Reset") + "?"))
                change(() => (selectedSection().entries = []));
            break;
        case "sectiondelete":
            if (confirm(t("Delete") + "?"))
                change(() => {
                    activeResume.sections = activeResume.sections.filter(
                        (s) => s.id !== selected,
                    );
                    selected = "personal";
                });
            break;
        case "template":
            change(
                () =>
                    (activeResume.design.template =
                        arg as Resume["design"]["template"]),
            );
            break;
        case "designreset":
            if (confirm(t("Reset") + "?"))
                change(() => (activeResume.design = { ...defaults }));
            break;
        case "zoomout":
        case "zoomin":
            changeZoom(key === "zoomin" ? 10 : -10);
            break;
        case "fullscreen":
            document.body.classList.toggle("fullpreview");
            requestAnimationFrame(scalePreview);
            break;
        case "mobileedit":
        case "mobilepreview":
            document.body.classList.toggle("mobilepreview", key === "mobilepreview");
            requestAnimationFrame(scalePreview);
            break;
        case "appearance":
            appearanceDialog(false, renderWorkspace);
            break;
        case "settings":
            settings(updateAvailable, activeResume.language, renderWorkspace);
            break;
        case "privacy":
            privacy(records, offline, autosave, toggleAutosave);
            break;
        case "variant": {
            if (!records.has(activeResume.id)) {
                notify("Edit your draft before translating it.");
                break;
            }
            const { versionManager } = await import("./translation");
            versionManager(activeResume, records, generate);
            break;
        }
        case "remove-packs":
            if (confirm(t("Remove language packs") + "?")) {
                for (const pending of pendingUpdates.values()) pending.abort();
                await (await import("./local-engine")).removeModels();
                await privacy(records, offline, autosave, toggleAutosave);
            }
            break;
        case "clearcache":
            if (confirm(t("Remove offline files") + "?")) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) {
                    for (const key of await caches.keys())
                        if (key === "workbox-precache-v2-" + reg.scope)
                            await caches.delete(key);
                    await reg.unregister();
                    offline = false;
                    privacy(records, offline, autosave, toggleAutosave);
                    notify("Offline files removed");
                }
            }
            break;
        case "wipe":
            if (confirm(t("Delete all CVs") + "?")) {
                await pendingSave;
                await db.resumes.clear();
                preferences.removeItem("cv-active");
                savedRevisions.clear();
                records = new Map();
                autosave = false;
                preferences.setItem("cv-autosave", "off");
                openResume(blankDraft(), false);
                showHome();
                notify("Local CV data deleted");
            }
            break;
        case "update":
            if (
                confirm(
                    t("Reload to install the update? Export any temporary work first."),
                )
            ) {
                await pendingSave;
                await updateSW(true);
            }
            break;
    }
}
document.addEventListener("click", (e) => {
    const theme = (e.target as HTMLElement).closest<HTMLButtonElement>(
        ".sidebar [data-theme-choice]",
    );
    if (theme) {
        setTheme(theme.dataset.themeChoice!);
        const group = theme.parentElement!;
        group.style.setProperty(
            "--position",
            String([...group.children].indexOf(theme)),
        );
        for (const b of group.querySelectorAll("button"))
            b.setAttribute("aria-pressed", String(b === theme));
        return;
    }
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!b) return;
    const [key, arg = ""] = b.dataset.action!.split(":");
    void action(key, arg).catch(() =>
        notify("Operation failed. Export a backup and try again."),
    );
});
document.addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement,
        key = el.dataset.field;
    if (!key) return;
    const [group, n, prop] = key.split(".");
    const value = el.type === "checkbox" ? el.checked : el.value;
    const hint = document.getElementById("hint-" + key);
    if (hint && typeof value === "string") {
        const error = fieldIssue(key, value);
        el.setAttribute("aria-invalid", String(Boolean(error)));
        hint.textContent = error;
        hint.hidden = !error;
    }
    remember(key);
    if (group === "p") Object.assign(activeResume.personal, { [n]: value });
    if (group === "s") Object.assign(selectedSection(), { [n]: value });
    if (group === "e")
        Object.assign(selectedSection().entries[Number(n)], { [prop]: value });
    if (group === "d") Object.assign(activeResume.design, { [n]: value });
    saveEdit();
    syncUndo();
    renderPreview(activeResume);
    if (group === "p" && !activeResume.personal.photo && queryElement(".avatar"))
        queryElement(".avatar").textContent =
            (activeResume.personal.first[0] || "") +
            (activeResume.personal.last[0] || "");
    if (group === "s" && n === "name") {
        queryElement(".section-top h2").textContent = sectionHeading(
            selectedSection(),
            activeResume.language,
        );
        queryElement(".sectionlink.current span").textContent = sectionHeading(
            selectedSection(),
            activeResume.language,
        );
    }
});
document.addEventListener("focusout", () => (lastEditedField = ""));
document.addEventListener("change", async (e) => {
    const el = e.target as HTMLSelectElement,
        k = el.dataset.option;
    if (!k) return;
    if (k === "relocationMode") {
        change(() => {
            activeResume.personal.relocationMode =
                el.value as Resume["personal"]["relocationMode"];
        });
        const details = document.querySelector<HTMLDetailsElement>(".workprefs");
        if (details) details.open = true;
        document.querySelector<HTMLElement>('[data-option="relocationMode"]')?.focus();
        return;
    }
    if (k === "doclang") {
        change(() => (activeResume.language = el.value as Resume["language"]));
        settings(updateAvailable, activeResume.language, renderWorkspace);
    } else
        change(() =>
            Object.assign(activeResume.design, {
                [k]:
                    typeof activeResume.design[k as keyof Resume["design"]] === "number"
                        ? Number(el.value)
                        : el.value,
            }),
        );
});
window.addEventListener("resize", scalePreview);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        document.body.classList.remove("fullpreview", "navopen");
        scalePreview();
    }
    if (
        !showingHome &&
        (e.ctrlKey || e.metaKey) &&
        !queryElement<HTMLDialogElement>("#modal").open
    ) {
        if (e.key.toLowerCase() === "z") {
            e.preventDefault();
            history(!e.shiftKey);
        }
        if (e.key.toLowerCase() === "s") {
            e.preventDefault();
            if (autosave && records.has(activeResume.id)) saveEdit();
            else if (!autosave) download([activeResume], activeResume.title);
        }
    }
});
async function start() {
    await initLocale();
    document.documentElement.lang = uiLang();
    document.documentElement.dataset.theme =
        preferences.getItem("cv-theme") || "System";
    const firstVisit = !preferences.getItem("cv-layout");
    activeResume = blankDraft();
    try {
        const stored = await db.resumes.orderBy("updated").toArray();
        const all = await visibleDocuments(
            stored.map((record) => schema.parse(record)),
        );
        records = new Map(all.map((x) => [x.id, x]));
        all.forEach((x) => savedRevisions.set(x.id, x.updated));
        if (!firstVisit && all.length && location.hash !== "#draft") {
            activeResume =
                records.get(preferences.getItem("cv-active") || "") ||
                all[all.length - 1];
            status = autosave ? "Saved locally" : "Temporary session";
        }
    } catch {
        autosave = false;
        status = "Storage unavailable · export a backup";
    }
    showingHome = !firstVisit && !["#editor", "#draft"].includes(location.hash);
    renderWorkspace();
    scheduleTranslations(activeResume);
    function onboarding() {
        appearanceDialog(true, () =>
            chooseFirstCV((draft) => openResume(draft, false), onboarding),
        );
    }
    if (firstVisit) onboarding();
    new ResizeObserver(scalePreview).observe(queryElement("#app"));
    document.fonts.ready.then(scalePreview);
    updateSW = registerSW({
        onOfflineReady() {
            offline = true;
        },
        onNeedRefresh() {
            updateAvailable = true;
        },
    });
    if ("serviceWorker" in navigator)
        navigator.serviceWorker.ready.then(() => (offline = true));
}
void start();
