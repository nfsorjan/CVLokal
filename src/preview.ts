import { relocationLine } from "./relocation";
import { type Resume, type Section, safeURL } from "./domain";
import { h, i, type Icon } from "./ui";
import { t } from "./locale";
export function formatDate(value: string, r: Resume) {
  const parts = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!parts || r.design.dateFormat === "original") return value;
  return new Intl.DateTimeFormat(r.language, {
    year: "numeric",
    month: r.design.dateFormat === "written" ? "short" : "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, 1)));
}
function sectionHTML(s: Section, r: Resume) {
  const rows = s.entries.filter((e) => e.title || e.details || e.subtitle);
  if (!s.visible || !rows.length) return "";
  const name = s.name === s.kind ? t(s.name, r.language) : s.name;
  return /* HTML */ `<section class="cvsection">
    <h3>${h(name)}</h3>
    ${
      s.kind === "Skills"
        ? '<div class="skills">' +
          rows.map((e) => "<span>" + h(e.title) + "</span>").join("") +
          "</div>"
        : rows
            .map((e) => {
              const dates = [
                formatDate(e.start, r),
                r.design.dates === "start"
                  ? ""
                  : e.ongoing
                    ? t("Present", r.language)
                    : formatDate(e.end, r),
              ]
                .filter(Boolean)
                .join(" – ");
              return /* HTML */ `<div
                class="cventry ${e.details.length > 800 ? "long-entry" : ""}"
              >
                <div class="cvrow">
                  <strong>${h(e.title)}</strong><small>${h(dates)}</small>
                </div>
                <div class="employer">${h(e.subtitle)}</div>
                ${e.details ? "<p>" + h(e.details) + "</p>" : ""}${safeURL(e.url) ? '<a href="' + h(safeURL(e.url)) + '">' + h(e.url) + "</a>" : ""}
              </div>`;
            })
            .join("")
    }
  </section>`;
}
export function paper(r: Resume) {
  const p = r.personal,
    d = r.design;
  const contact = (icon: Icon, value: string, url = "") =>
    value
      ? /* HTML */ `<span
          >${i(icon)}${url ? '<a href="' + h(url) + '">' + h(value) + "</a>" : h(value)}</span
        >`
      : "";
  const sections = [...r.sections];
  if (d.template === "Graduate" || d.template === "Engineer") {
    const first = d.template === "Graduate" ? "Education" : "Skills";
    sections.sort(
      (a, b) => Number(b.kind === first) - Number(a.kind === first),
    );
  }
  return /* HTML */ `<article
    lang="${r.language}"
    class="paper dates-${d.dateAlign} cols-${d.columns} ${d.template.toLowerCase().replace(" ", "-")} ${d.lines ? "" : "nolines"}"
    style="--accent:${d.accent};--docfont:'${d.font}';--docsize:${d.size}pt;--leading:${d.spacing};--docmargin:${d.margin}mm;--gap:${d.gap}pt;--align:${d.align};--pw:${d.page === "A4" ? "210mm" : "8.5in"};--ph:${d.page === "A4" ? "297mm" : "11in"}"
  >
    <header class="cvhead">
      ${d.photo && p.photo ? '<img class="cvphoto" src="' + h(p.photo) + '" alt="">' : ""}
      <h2>
        ${h([p.first, p.last].filter(Boolean).join(" ") || t("Personal details", r.language))}
      </h2>
      <div class="cvrole">${h(p.headline)}</div>
      <div class="cvcontacts">
        ${contact("mail", p.email, p.email ? "mailto:" + encodeURIComponent(p.email) : "")}${contact("phone", p.phone)}${contact("pin", p.location)}${contact("web", p.website, safeURL(p.website))}
      </div>
    </header>
    <div class="cvbody">
      ${[p.availability, relocationLine(p, r.language)]
        .filter(Boolean)
        .map((x) => "<p>" + h(x) + "</p>")
        .join("")}${sections.map((s) => sectionHTML(s, r)).join("")}
    </div>
  </article>`;
}
