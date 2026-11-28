import { preferences } from "./preferences";
import type { Resume } from "./domain";
import { t, uiLang } from "./locale";
import { btn, h, i, modal, $, kindIcon } from "./ui";
import { select } from "./editor";
export function library(records: ReadonlyMap<string, Resume>) {
  modal(
    "My CVs",
    `<div class="actions">${btn("new", "plus", "New CV", "primary")}${btn("example", "file", "Example CV", "smallbtn")}${btn("import", "upload", "Import JSON", "smallbtn")}</div>${[
      ...records.values(),
    ]
      .sort((a, b) => b.updated.localeCompare(a.updated))
      .map(
        (x) =>
          `<div class="listrow"><span class="listicon">${i("file")}</span>
      <button class="itemtitle" data-action="open:${x.id}">${h(x.title)}<small>${x.design.template} · ${x.language.toUpperCase()}${x.parent && records.get(x.parent)?.updated !== x.sourceUpdated ? " · " + t("Review translation") : ""}</small></button>${btn("duplicate:" + x.id, "copy", "Duplicate", "iconbtn", true)}${btn("delete:" + x.id, "trash", "Delete", "iconbtn", true)}</div>`,
      )
      .join("")}`,
  );
}
export function settings(
  updateAvailable: boolean,
  language: Resume["language"],
) {
  modal(
    "Settings",
    `<div class="fields">${select("Interface language", "ui", ["en", "de", "cs"], uiLang())}${select("Resume language", "doclang", ["en", "de", "cs"], language)}${select("Appearance", "theme", ["System", "Light", "Dark"], preferences.getItem("cv-theme") || "System")}</div>
      <hr>${btn("variant", "language", "Language variants", "smallbtn")}${updateAvailable ? btn("update", "refresh", "Install update", "smallbtn") : ""}`,
  );
}
export function privacy(
  records: ReadonlyMap<string, Resume>,
  offline: boolean,
  autosave: boolean,
  toggle: (enabled: boolean) => void,
) {
  const bytes = new Blob([JSON.stringify([...records.values()])]).size;
  modal(
    "Privacy & storage",
    `<div class="privacybanner">${i("shield")} ${t("Local workspace")}</div>
      <p>${t("Browser storage can be cleared. Keep a JSON backup of your work.")}</p>
      <label class="tick"><input id="autosave" type="checkbox" ${autosave ? "checked" : ""}>${t("Autosave")}</label><dl>
      <dt>${t("Offline access")}</dt><dd>${t(offline ? "Offline ready" : "Preparing offline access")}</dd>
      <dt>${t("CV data")}</dt><dd>${Math.ceil(bytes / 1024)} KB</dd>
      <dt>${t("Translation models")}</dt><dd>0</dd>
      <dt>${t("External services")}</dt><dd>${t("Off by default")}</dd></dl>
      <div class="actions">${btn("backup", "download", "Export all CVs", "smallbtn")}${btn("encrypt", "lock", "Encrypted backup", "smallbtn")}${btn("wipe", "trash", "Delete all CVs", "smallbtn")}${offline ? btn("clearcache", "disk", "Remove offline files", "smallbtn") : ""}</div>`,
  );
  $("#autosave").onchange = (e) =>
    toggle((e.target as HTMLInputElement).checked);
}
export function manage(r: Resume) {
  modal(
    "Manage sections",
    r.sections
      .map(
        (s, n) =>
          `<div class="listrow">${i(kindIcon(s.kind))}<b class="grow">${h(s.name)}</b>${btn("sup:" + n, "up", "Move up", "iconbtn", true)}${btn("sdown:" + n, "lower", "Move down", "iconbtn", true)}</div>`,
      )
      .join("") + btn("addsection", "plus", "Add section", "softbtn"),
  );
}
