import { db } from "./storage";

import type { Resume } from "./domain";
import { t } from "./locale";
import { btn, h, i, modal, $, kindIcon } from "./ui";
import { options } from "./languages";
export function library(records: ReadonlyMap<string, Resume>) {
  modal(
    "My CVs",
    /* HTML */ `<div class="actions">
        ${btn("new", "plus", "New CV", "primary")}${btn("example", "file", "Example CV", "smallbtn")}${btn("import", "upload", "Import JSON", "smallbtn")}
      </div>
      ${[...records.values()]
        .sort((a, b) => b.updated.localeCompare(a.updated))
        .map(
          (x) =>
            /* HTML */ `<div class="listrow">
              <span class="listicon">${i("file")}</span>
              <button class="itemtitle" data-action="open:${x.id}">
                ${h(x.title)}<small
                  >${x.design.template} ·
                  ${x.language.toUpperCase()}${x.parent && records.get(x.parent)?.updated !== x.sourceUpdated ? " · " + t("Review translation") : ""}</small
                ></button
              >${btn("duplicate:" + x.id, "copy", "Duplicate", "iconbtn", true)}${btn("delete:" + x.id, "trash", "Delete", "iconbtn", true)}
            </div>`,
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
    /* HTML */ `<div class="fields">
        <label class="field"
          >${t("Resume language")}<select data-option="doclang">
            ${options(language)}
          </select></label
        >
      </div>
      ${btn("appearance", "monitor", "Workspace preferences", "smallbtn")}
      <hr />
      ${btn("variant", "language", "Language versions", "smallbtn")}${updateAvailable ? btn("update", "refresh", "Install update", "smallbtn") : ""}`,
  );
}
export async function privacy(
  records: ReadonlyMap<string, Resume>,
  offline: boolean,
  autosave: boolean,
  toggle: (enabled: boolean) => void,
) {
  const installed = await db.packs
    .toCollection()
    .primaryKeys()
    .catch(() => []);
  const bytes = new Blob([JSON.stringify([...records.values()])]).size;
  modal(
    "Privacy & storage",
    /* HTML */ `<div class="privacybanner">
        ${i("shield")} ${t("Local workspace")}
      </div>
      <p>
        ${t("Browser storage can be cleared. Keep a JSON backup of your work.")}
      </p>
      <label class="tick"
        ><input
          id="autosave"
          type="checkbox"
          ${autosave ? "checked" : ""}
        />${t("Autosave")}</label
      >
      <dl>
        <dt>${t("Offline access")}</dt>
        <dd>${t(offline ? "Offline ready" : "Preparing offline access")}</dd>
        <dt>${t("CV data")}</dt>
        <dd>${Math.ceil(bytes / 1024)} KB</dd>
        <dt>${t("Translation models")}</dt>
        <dd>
          ${installed.length ? installed.map((p) => h(p.slice(0, 2) + " → " + p.slice(2))).join(", ") : "0"}
        </dd>
        <dt>${t("External services")}</dt>
        <dd>${t("Off by default")}</dd>
      </dl>
      <div class="actions">
        ${installed.length ? btn("remove-packs", "trash", "Remove language packs", "smallbtn") : ""}${btn("backup", "download", "Export all CVs", "smallbtn")}${btn("encrypt", "lock", "Encrypted backup", "smallbtn")}${btn("wipe", "trash", "Delete all CVs", "smallbtn")}${offline ? btn("clearcache", "disk", "Remove offline files", "smallbtn") : ""}
      </div>`,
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
          /* HTML */ `<div class="listrow">
            ${i(kindIcon(s.kind))}<b class="grow">${h(s.name)}</b
            >${btn("sup:" + n, "up", "Move up", "iconbtn", true)}${btn("sdown:" + n, "lower", "Move down", "iconbtn", true)}
          </div>`,
      )
      .join("") + btn("addsection", "plus", "Add section", "softbtn"),
  );
}
