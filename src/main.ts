import { appearanceDialog, setTheme } from "./appearance";
import { languageOf, type Language } from "./languages";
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
import { i, btn, h, $, modal, close, notify, kindIcon, fieldIssue } from "./ui";
import { library, settings, privacy, manage } from "./dialogs";
import { editor } from "./editor";
import { paper } from "./preview";
import { shell } from "./workspace";
let r = makeResume(true),
  selected = "personal",
  design = false,
  zoom = 100,
  offline = false,
  autosave = preferences.getItem("cv-autosave") !== "off",
  status = "Temporary session";
let records = new Map<string, Resume>(),
  undo: Resume[] = [],
  redo: Resume[] = [],
  lastField = "",
  updateSW: (reload?: boolean) => Promise<void>,
  updateAvailable = false;
let queue = Promise.resolve(),
  revision = 0;
const savedRevisions = new Map<string, string>();
const section = () => r.sections.find((s) => s.id === selected)!;
const setStatus = (s: string) => {
  status = s;
  if ($("#status"))
    $("#status").innerHTML =
      i(s === "Saved locally" ? "saved" : "disk") + h(t(s));
};
function persist() {
  r.updated = new Date().toISOString();
  records.set(r.id, r);
  scheduleTranslations(r);
  const version = ++revision;
  if (!autosave) {
    setStatus("Temporary session");
    return;
  }
  const snapshot = structuredClone(r);
  setStatus("Saving…");
  queue = queue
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
  const next = await generateVersion(
    source,
    target,
    old,
    signal,
    download,
    progress,
  );
  await queue;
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
  if (r.id === next.id) {
    r = next;
    draw();
  }
}
function remember(key = "") {
  if (!key || key !== lastField) {
    undo.push(structuredClone(r));
    if (undo.length > 60) undo.shift();
  }
  if (r.parent) r.liveTranslation = false;
  lastField = key;
  redo = [];
}
function openResume(next: Resume, shouldSave = true) {
  r = next;
  document.body.classList.remove("navopen", "mobilepreview");
  if (autosave) preferences.setItem("cv-active", r.id);
  selected = "personal";
  design = false;
  undo = [];
  redo = [];
  lastField = "";
  if (shouldSave) persist();
  else scheduleTranslations(r);
  draw();
  close();
}
function history(back: boolean) {
  const from = back ? undo : redo,
    to = back ? redo : undo;
  const snap = from.pop();
  if (!snap) return;
  to.push(structuredClone(r));
  r = snap;
  if (selected !== "personal" && !section()) selected = "personal";
  lastField = "";
  persist();
  draw();
}
function draw() {
  const scroll = $(".editpane")?.scrollTop || 0;
  const previous = document.activeElement;
  const focusKey =
    previous instanceof HTMLElement && previous.closest("#app")
      ? [...previous.attributes].find((a) =>
          ["data-action", "data-option", "data-field"].includes(a.name),
        )
      : undefined;
  $("#app").innerHTML = shell(r, selected, design);
  $("#editor").innerHTML = editor(r, selected, design);
  $(".editpane").scrollTop = scroll;
  if (focusKey)
    document
      .querySelector<HTMLElement>(
        "#app [" + focusKey.name + '="' + CSS.escape(focusKey.value) + '"]',
      )
      ?.focus({ preventScroll: true });
  setStatus(status);
  networkStatus();
  syncUndo();
  preview();
}
function networkStatus() {
  if ($("#network"))
    $("#network").textContent = navigator.onLine ? "" : t("Offline");
}
window.addEventListener("online", networkStatus);
window.addEventListener("offline", networkStatus);
function syncUndo() {
  for (const [action, disabled] of [
    ["undo", !undo.length],
    ["redo", !redo.length],
  ] as const) {
    const b = $<HTMLButtonElement>('[data-action="' + action + '"]');
    if (b) b.disabled = disabled;
  }
}
function preview() {
  const w = $("#sheetwrap");
  w.innerHTML = paper(r);
  scale();
  let style = $("#print-rule");
  if (!style) {
    style = document.createElement("style");
    style.id = "print-rule";
    document.head.append(style);
  }
  style.textContent =
    "@page{size:" + r.design.page + ";margin:" + r.design.margin + "mm}";
}
function scale() {
  for (const sample of document.querySelectorAll<HTMLElement>(".mini")) {
    const sheet = sample.querySelector<HTMLElement>(".paper");
    if (sheet)
      sheet.style.transform =
        "scale(" + sample.clientWidth / sheet.offsetWidth + ")";
  }
  const c = $(".canvas"),
    p = $<HTMLElement>("#sheetwrap .paper");
  if (!p || !c.clientWidth) return;
  const base = Math.min(
    (c.clientWidth - (innerWidth < 740 ? 32 : 48)) / p.offsetWidth,
    1.05,
  );
  const factor = (base * zoom) / 100;
  const w = $("#sheetwrap");
  w.style.width = p.offsetWidth * factor + "px";
  w.style.height = p.offsetHeight * factor + "px";
  p.style.transform = "scale(" + factor + ")";
  $("#zoomlabel").textContent = zoom + "%";
  $("#pages").textContent =
    p.offsetHeight > parseFloat(getComputedStyle(p).minHeight) + 3
      ? t("Multiple pages · check print preview")
      : t("Page 1 of 1");
}
function toggleAutosave(enabled: boolean) {
  autosave = enabled;
  preferences.setItem("cv-autosave", enabled ? "on" : "off");
  if (enabled) persist();
  else {
    revision++;
    setStatus("Temporary session");
  }
}
function pick(accept: string, fn: (file: File) => Promise<void>) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.onchange = async () => {
    try {
      if (input.files?.[0]) await fn(input.files[0]);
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
function change(fn: () => void) {
  remember();
  fn();
  persist();
  draw();
}
async function importRecords(imported: Resume[]) {
  const ids = new Map(imported.map((x) => [x.id, crypto.randomUUID()]));
  for (const x of imported) {
    x.id = ids.get(x.id)!;
    if (x.parent) x.parent = ids.get(x.parent) || x.parent;
  }
  await queue;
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
      document.body.classList.toggle(
        innerWidth <= 900 ? "navopen" : "collapsed",
      );
      requestAnimationFrame(scale);
      break;
    case "section":
      selected = arg;
      design = false;
      document.body.classList.remove("navopen", "mobilepreview");
      draw();
      $(".editpane").scrollTop = 0;
      break;
    case "content":
    case "design":
      design = key === "design";
      document.body.classList.remove("mobilepreview");
      draw();
      break;
    case "next": {
      const idx = r.sections.findIndex((s) => s.id === selected);
      selected = r.sections[idx + 1]?.id || "personal";
      draw();
      $(".editpane").scrollTop = 0;
      break;
    }
    case "undo":
    case "redo":
      history(key === "undo");
      break;
    case "library":
      library(records);
      break;
    case "new":
    case "example":
      {
        const next = makeResume(key === "example");
        if (key === "new") {
          next.language = languageOf(uiLang());
          next.title = t("Untitled CV");
        }
        openResume(next);
      }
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
        await queue;
        await db.resumes.delete(arg);
        records.delete(arg);
        if (arg === r.id) {
          const first = [...records.values()][0];
          openResume(first || makeResume(), !first);
        }
        library(records);
      }
      break;
    case "rename":
      modal(
        "Rename",
        /* HTML */ `<form id="rename">
          <label class="field"
            >${t("Title")}<input
              name="title"
              value="${h(r.title)}"
              maxlength="500"
              required
          /></label>
          <button class="primary">${t("Save")}</button>
        </form>`,
      );
      $("#rename").onsubmit = (e) => {
        e.preventDefault();
        const title = String(
          new FormData(e.target as HTMLFormElement).get("title"),
        ).trim();
        if (title) {
          change(() => (r.title = title));
          close();
        }
      };
      break;
    case "export":
      modal(
        "Export",
        /* HTML */ `<p>${t("Choose a format for your CV.")}</p>
          <button class="option" data-action="print">
            ${i("print")}<span
              ><b>${t("Print / Save PDF")}</b
              ><small>${t("Open the browser print dialog.")}</small></span
            >${i("right")}
          </button>
          <button class="option" data-action="json">
            ${i("json")}<span
              ><b>${t("Export JSON")}</b
              ><small>${t("Download an editable backup.")}</small></span
            >${i("right")}
          </button>`,
      );
      break;
    case "print":
      close();
      await document.fonts.ready;
      window.print();
      break;
    case "json":
      download([r], r.title);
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
          const { passwordDialog, unseal } = await import("./encrypted-backup");
          passwordDialog(false, async (password) =>
            importRecords(await unseal(await f.arrayBuffer(), password)),
          );
        } else await importRecords(parseBackup(await f.text()));
      });
      break;
    case "upload":
      pick("image/jpeg,image/png,image/webp", async (f) => {
        const img = await photoData(f);
        change(() => (r.personal.photo = img));
      });
      break;
    case "removephoto":
      if (confirm(t("Delete") + "?")) change(() => (r.personal.photo = ""));
      break;
    case "addsection":
      modal(
        "Add section",
        /* HTML */ `<div class="sectionchoices">
          ${kinds.map((k) => btn("add:" + k, kindIcon(k), k, "smallbtn")).join("")}
        </div>`,
      );
      break;
    case "add": {
      if (r.sections.length >= 60) return;
      const s = newSection(arg as Section["kind"]);
      change(() => {
        r.sections.push(s);
        selected = s.id;
        design = false;
      });
      close();
      break;
    }
    case "manage":
      manage(r);
      break;
    case "sup":
    case "sdown":
      change(() => move(r.sections, Number(arg), key === "sup" ? -1 : 1));
      manage(r);
      break;
    case "entryadd":
      if (section().entries.length >= 200) {
        notify("Maximum of 200 entries per section");
        break;
      }
      change(() => section().entries.push(newEntry()));
      break;
    case "entryup":
    case "entrydown":
      change(() =>
        move(section().entries, Number(arg), key === "entryup" ? -1 : 1),
      );
      break;
    case "entrydelete":
      if (confirm(t("Delete") + "?"))
        change(() => section().entries.splice(Number(arg), 1));
      break;
    case "sectionreset":
      if (confirm(t("Reset") + "?")) change(() => (section().entries = []));
      break;
    case "sectiondelete":
      if (confirm(t("Delete") + "?"))
        change(() => {
          r.sections = r.sections.filter((s) => s.id !== selected);
          selected = "personal";
        });
      break;
    case "template":
      change(() => (r.design.template = arg as Resume["design"]["template"]));
      break;
    case "designreset":
      if (confirm(t("Reset") + "?")) change(() => (r.design = { ...defaults }));
      break;
    case "zoomout":
    case "zoomin":
      zoom = Math.min(160, Math.max(50, zoom + (key === "zoomin" ? 10 : -10)));
      scale();
      break;
    case "fullscreen":
      document.body.classList.toggle("fullpreview");
      requestAnimationFrame(scale);
      break;
    case "mobileedit":
    case "mobilepreview":
      document.body.classList.toggle("mobilepreview", key === "mobilepreview");
      requestAnimationFrame(scale);
      break;
    case "appearance":
      appearanceDialog(false, draw);
      break;
    case "settings":
      settings(updateAvailable, r.language);
      break;
    case "privacy":
      privacy(records, offline, autosave, toggleAutosave);
      break;
    case "variant": {
      const { versionManager } = await import("./translation");
      versionManager(r, records, generate);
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
        await queue;
        await db.resumes.clear();
        preferences.removeItem("cv-active");
        savedRevisions.clear();
        records = new Map();
        autosave = false;
        preferences.setItem("cv-autosave", "off");
        openResume(makeResume());
        notify("Local CV data deleted");
      }
      break;
    case "update":
      if (
        confirm(
          t("Reload to install the update? Export any temporary work first."),
        )
      ) {
        await queue;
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
  if (group === "p") Object.assign(r.personal, { [n]: value });
  if (group === "s") Object.assign(section(), { [n]: value });
  if (group === "e")
    Object.assign(section().entries[Number(n)], { [prop]: value });
  if (group === "d") Object.assign(r.design, { [n]: value });
  persist();
  syncUndo();
  preview();
  if (group === "p" && !r.personal.photo && $(".avatar"))
    $(".avatar").textContent =
      (r.personal.first[0] || "") + (r.personal.last[0] || "");
  if (group === "s" && n === "name") {
    $(".section-top h2").textContent = String(value);
    $(".sectionlink.current span").textContent = String(value);
  }
});
document.addEventListener("focusout", () => (lastField = ""));
document.addEventListener("change", async (e) => {
  const el = e.target as HTMLSelectElement,
    k = el.dataset.option;
  if (!k) return;
  if (k === "relocationMode") {
    change(() => {
      r.personal.relocationMode =
        el.value as Resume["personal"]["relocationMode"];
    });
    const details = document.querySelector<HTMLDetailsElement>(".workprefs");
    if (details) details.open = true;
    document
      .querySelector<HTMLElement>('[data-option="relocationMode"]')
      ?.focus();
    return;
  }
  if (k === "doclang") {
    change(() => (r.language = el.value as Resume["language"]));
    settings(updateAvailable, r.language);
  } else
    change(() =>
      Object.assign(r.design, {
        [k]:
          typeof r.design[k as keyof Resume["design"]] === "number"
            ? Number(el.value)
            : el.value,
      }),
    );
});
window.addEventListener("resize", scale);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.body.classList.remove("fullpreview", "navopen");
    scale();
  }
  if ((e.ctrlKey || e.metaKey) && !$<HTMLDialogElement>("#modal").open) {
    if (e.key.toLowerCase() === "z") {
      e.preventDefault();
      history(!e.shiftKey);
    }
    if (e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (autosave) persist();
      else download([r], r.title);
    }
  }
});
async function start() {
  await initLocale();
  document.documentElement.lang = uiLang();
  document.documentElement.dataset.theme =
    preferences.getItem("cv-theme") || "System";
  try {
    const all = (await db.resumes.orderBy("updated").toArray()).map((x) =>
      schema.parse(x),
    );
    records = new Map(all.map((x) => [x.id, x]));
    all.forEach((x) => savedRevisions.set(x.id, x.updated));
    if (all.length) {
      r =
        records.get(preferences.getItem("cv-active") || "") ||
        all[all.length - 1];
      status = autosave ? "Saved locally" : "Temporary session";
    } else persist();
  } catch {
    autosave = false;
    status = "Storage unavailable · export a backup";
  }
  records.set(r.id, r);
  draw();
  scheduleTranslations(r);
  if (!preferences.getItem("cv-onboarded")) appearanceDialog(true, draw);
  new ResizeObserver(scale).observe($("main"));
  document.fonts.ready.then(scale);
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
