import { relocationChoices, relocationMode } from "./relocation";
import { type Resume, type Section, templates, makeResume } from "./domain";
import { btn, field, h, i, kindIcon } from "./ui";
import { paper } from "./preview";
import { t } from "./locale";
export function select(
  label: string,
  key: string,
  values: readonly (string | number)[],
  current: string | number,
) {
  return /* HTML */ `<label class="field"
    ><span>${h(t(label))}</span>
    <select data-option="${key}">
      ${values.map((v) => /* HTML */ `<option value="${h(v)}" ${v === current ? "selected" : ""}>${h(t(String(v)))}</option>`).join("")}
    </select></label
  >`;
}
function checked(label: string, key: string, value: boolean) {
  return /* HTML */ `<label class="tick"
    ><input
      type="checkbox"
      data-field="${key}"
      ${value ? "checked" : ""}
    />${h(t(label))}</label
  >`;
}
const sub = (title: string) => /* HTML */ `<h3 class="sub">${h(t(title))}</h3>`;
export function personalEditor(r: Resume) {
  const p = r.personal;
  return /* HTML */ `<div class="photo-row">
      <div class="avatar">
        ${p.photo ? '<img alt="" src="' + h(p.photo) + '">' : h((p.first[0] || "") + (p.last[0] || "")) || i("user")}
      </div>
      <div class="photo-label">
        <b>${t("Profile photo")}</b
        ><small>${t("Optional")} · JPG, PNG, WebP</small>
      </div>
      ${btn("upload", "upload", "Upload photo", "smallbtn")}${p.photo ? btn("removephoto", "x", "Delete", "iconbtn", true) : ""}
    </div>
    <div class="fields">
      ${field("First name", "p.first", p.first)}${field("Last name", "p.last", p.last)}${field("Professional title", "p.headline", p.headline, true)}
    </div>
    <hr />
    ${sub("Contact information")}
    <div class="fields">
      ${field("Email address", "p.email", p.email, true, "mail")}${field("Phone number", "p.phone", p.phone, true, "phone")}${field("Location", "p.location", p.location, true, "pin")}${field("Website", "p.website", p.website, true, "web")}
    </div>
    <details class="workprefs">
      <summary>${i("work")} ${t("Work preferences")}</summary>
      <p>
        ${t("Choose which availability and location details appear on your CV.")}
      </p>
      <div class="fields">
        ${field("Available to start", "p.availability", p.availability, true)}
        <label class="field wide"
          >${t("Would you move for a job?")}<select
            data-option="relocationMode"
          >
            ${Object.entries(relocationChoices)
              .map(
                ([v, label]) =>
                  /* HTML */ `<option
                    value="${v}"
                    ${relocationMode(p) === v ? "selected" : ""}
                  >
                    ${t(label)}
                  </option>`,
              )
              .join("")}
          </select></label
        >
        ${relocationMode(p) === "places" ? field("Cities or regions", "p.relocation", p.relocation, true) : relocationMode(p) === "custom" ? field("Relocation note", "p.relocation", p.relocation, true) : ""}
      </div>
    </details>`;
}
export function sectionEditor(s: Section) {
  return /* HTML */ `<div class="fields">
      ${field("Section heading", "s.name", s.name, true)}
    </div>
    ${checked("Show in CV", "s.visible", s.visible)}${s.entries
      .map(
        (e, idx) =>
          /* HTML */ `<div class="entry">
            <div class="entryhead">
              <b>${h(e.title || t("Description"))}</b>
              <div>
                ${btn("entryup:" + idx, "up", "Move up", "iconbtn", true)}${btn("entrydown:" + idx, "lower", "Move down", "iconbtn", true)}${btn("entrydelete:" + idx, "trash", "Delete", "iconbtn", true)}
              </div>
            </div>
            <div class="fields">
              ${s.kind !== "Profile" ? field("Title", "e." + idx + ".title", e.title, true) + field("Organization or subtitle", "e." + idx + ".subtitle", e.subtitle, true) : ""}${!["Skills", "Languages", "Profile"].includes(s.kind) ? field("Start", "e." + idx + ".start", e.start) + field("End", "e." + idx + ".end", e.end) + checked("Ongoing", "e." + idx + ".ongoing", e.ongoing) : ""}${field("Description", "e." + idx + ".details", e.details, true, undefined, true)}${s.kind !== "Profile" ? field("Link", "e." + idx + ".url", e.url, true) : ""}
            </div>
          </div>`,
      )
      .join("")}${btn("entryadd", "plus", "Add entry", "softbtn")}
    <hr />
    <div class="actions">
      ${btn("sectionreset", "refresh", "Reset", "smallbtn")}${btn("sectiondelete", "trash", "Delete", "smallbtn")}
    </div>`;
}
export function designEditor(r: Resume) {
  const d = r.design;
  const ex = makeResume(true);
  return /* HTML */ `<div class="gallery">
      ${templates
        .map((k) => {
          ex.design.template = k;
          return /* HTML */ `<button
            class="sample ${k === d.template ? "chosen" : ""}"
            data-action="template:${k}"
          >
            <span class="mini" inert>${paper(ex)}</span
            ><b>${h(k)} ${k === d.template ? i("check") : ""}</b>
          </button>`;
        })
        .join("")}
    </div>
    <hr />
    <div class="fields">
      ${select("Font", "font", ["Lora", "DM Sans", "Georgia"], d.font)}${select("Font size", "size", [9, 10, 11, 12, 13], d.size)}${select("Margins", "margin", [10, 15, 20, 25], d.margin)}${select("Spacing", "spacing", [1.2, 1.45, 1.6, 1.8], d.spacing)}${select("Page size", "page", ["A4", "Letter"], d.page)}${select("Header alignment", "align", ["left", "center"], d.align)}${select("Section spacing", "gap", [6, 12, 18, 22], d.gap)}${select("Date format", "dateFormat", ["written", "numeric", "original"], d.dateFormat)}${select("Date alignment", "dateAlign", ["right", "left"], d.dateAlign)}${d.template === "Nordic" ? select("Columns", "columns", ["one", "two"], d.columns) : ""}${select("Dates", "dates", ["range", "start"], d.dates)}<label
        class="field"
        >${t("Accent color")}<input
          data-field="d.accent"
          type="color"
          value="${d.accent}"
      /></label>
    </div>
    ${checked("Profile photo", "d.photo", d.photo)}${checked("Section separators", "d.lines", d.lines)}${btn("designreset", "refresh", "Reset", "smallbtn")}`;
}
export function editor(r: Resume, selected: string, design: boolean) {
  const s = r.sections.find((x) => x.id === selected);
  const name = design ? "Design" : s ? s.name : "Personal details";
  return /* HTML */ `<div class="section-top">
      <div class="section-symbol">
        ${i(design ? "palette" : s ? kindIcon(s.kind) : "user")}
      </div>
      <div>
        <h2>${h(t(name))}</h2>
        <p>
          ${t(design ? "Choose a template and customize your document." : s ? "Edit the content shown in this section." : "Your name, professional title, and contact information.")}
        </p>
      </div>
    </div>
    ${design ? designEditor(r) : s ? sectionEditor(s) : personalEditor(r)}${!design && r.sections.length ? '<div class="nextrow">' + btn("next", "next", "Next section", "nextbtn") + "</div>" : ""}`;
}
