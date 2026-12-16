import { availability, localizedChoice } from "./translator/structured-fields";
import { relocationLine } from "./relocation";
import { type Resume, type Section, safeURL } from "./domain";
import { escapeHTML, iconMarkup, type Icon } from "./ui";
import { t } from "./locale";

export function formatDate(value: string, resume: Resume) {
    const parts = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
    if (!parts || resume.design.dateFormat === "original") {
        return value;
    }
    return new Intl.DateTimeFormat(resume.language, {
        year: "numeric",
        month: resume.design.dateFormat === "written" ? "short" : "2-digit",
        timeZone: "UTC",
    }).format(new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, 1)));
}

export function sectionHeading(section: Section, language: string) {
    return !section.name || section.name === section.kind
        ? t(section.kind, language)
        : section.name;
}

function renderEntry(entry: Section["entries"][number], resume: Resume) {
    const end = entry.ongoing
        ? t("Present", resume.language)
        : formatDate(entry.end, resume);
    const dates = [
        formatDate(entry.start, resume),
        resume.design.dates === "start" ? "" : end,
    ]
        .filter(Boolean)
        .join(" – ");
    const url = safeURL(entry.url);
    const link = url ? `<a href="${escapeHTML(url)}">${escapeHTML(entry.url)}</a>` : "";
    const details = entry.details ? `<p>${escapeHTML(entry.details)}</p>` : "";
    return /* HTML */ `
        <div class="cventry ${entry.details.length > 800 ? "long-entry" : ""}">
            <div class="cvrow">
                <strong>${escapeHTML(entry.title)}</strong>
                <small>${escapeHTML(dates)}</small>
            </div>
            <div class="employer">${escapeHTML(entry.subtitle)}</div>
            ${details} ${link}
        </div>
    `;
}

function sectionHTML(section: Section, resume: Resume) {
    const rows = section.entries.filter(
        (entry) => entry.title || entry.details || entry.subtitle
    );
    if (!section.visible || !rows.length) {
        return "";
    }
    const content =
        section.kind === "Skills"
            ? '<div class="skills">' +
              rows.map((entry) => `<span>${escapeHTML(entry.title)}</span>`).join("") +
              "</div>"
            : rows.map((entry) => renderEntry(entry, resume)).join("");
    return /* HTML */ `
        <section class="cvsection">
            <h3>${escapeHTML(sectionHeading(section, resume.language))}</h3>
            ${content}
        </section>
    `;
}

export function paper(resume: Resume) {
    const personal = resume.personal;
    const design = resume.design;
    const contact = (icon: Icon, value: string, url = "") =>
        value
            ? /* HTML */ `
                  <span>
                      ${iconMarkup(icon)}${url ? '<a href="' + escapeHTML(url) + '">' + escapeHTML(value) + "</a>" : escapeHTML(value)}
                  </span>
              `
            : "";
    const sections = [...resume.sections];
    if (design.template === "Graduate" || design.template === "Engineer") {
        const first = design.template === "Graduate" ? "Education" : "Skills";
        sections.sort((a, b) => Number(b.kind === first) - Number(a.kind === first));
    }
    const paperStyle = [
        `--accent:${design.accent}`,
        `--docfont:'${design.font}'`,
        `--docsize:${design.size}pt`,
        `--leading:${design.spacing}`,
        `--docmargin:${design.margin}mm`,
        `--gap:${design.gap}pt`,
        `--align:${design.align}`,
        `--pw:${design.page === "A4" ? "210mm" : "8.5in"}`,
        `--ph:${design.page === "A4" ? "297mm" : "11in"}`,
    ].join(";");
    return /* HTML */ `
        <article
            lang="${resume.language}"
            class="paper dates-${design.dateAlign} cols-${design.columns} ${design.template.toLowerCase().replace(" ", "-")} ${design.lines ? "" : "nolines"}"
            style="${paperStyle}"
        >
            <header class="cvhead">
                ${design.photo && personal.photo ? '<img class="cvphoto" src="' + escapeHTML(personal.photo) + '" alt="">' : ""}
                <h2>
                    ${escapeHTML([personal.first, personal.last].filter(Boolean).join(" ") || t("Personal details", resume.language))}
                </h2>
                <div class="cvrole">${escapeHTML(personal.headline)}</div>
                <div class="cvcontacts">
                    ${contact("mail", personal.email, personal.email ? "mailto:" + encodeURIComponent(personal.email) : "")}
                    ${contact("phone", personal.phone)}
                    ${contact("pin", personal.location)}
                    ${contact("web", personal.website, safeURL(personal.website))}
                </div>
            </header>
            <div class="cvbody">
                ${[
                    localizedChoice(
                        personal.availability,
                        availability,
                        resume.language
                    ) ?? personal.availability,
                    relocationLine(personal, resume.language),
                ]
                    .filter(Boolean)
                    .map((x) => "<p>" + escapeHTML(x) + "</p>")
                    .join("")}
                ${sections.map((section) => sectionHTML(section, resume)).join("")}
            </div>
        </article>
    `;
}
