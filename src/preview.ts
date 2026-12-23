import { languageEntry, textLayout } from "./section-fields";
import {
    availability,
    localizedChoice,
    currentDateLabel,
} from "./translator/structured-fields";
import { relocationLine } from "./relocation";
import { type Resume, type Section, safeURL } from "./domain";
import { escapeHTML, iconMarkup, type Icon } from "./ui";
import { t } from "./locale";

export function formatDate(value: string, resume: Resume) {
    const parts = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
    if (!parts || resume.design.dateFormat === "original") {
        return currentDateLabel(value, resume.language);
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
    const heading = `<div class="cvrow"><strong>${escapeHTML(entry.title)}</strong><small>${escapeHTML(dates)}</small></div>
        <div class="employer">${escapeHTML(entry.subtitle)}</div>`;
    if (entry.details && (entry.title || entry.subtitle)) {
        // The print engine repeats the table header when an entry is taller than a page.
        const paragraphs = entry.details
            .split(/\r?\n/)
            .map(
                (line) =>
                    `<tr><td class="entry-line">${escapeHTML(line) || "<br>"}</td></tr>`
            )
            .join("");
        return `<table role="presentation" class="cventry entry-table ${entry.pageBreakBefore ? "page-break" : ""}"><thead><tr><td>${heading}</td></tr></thead>
            <tbody>${paragraphs}${link ? `<tr><td>${link}</td></tr>` : ""}</tbody></table>`;
    }
    const details = entry.details ? `<p>${escapeHTML(entry.details)}</p>` : "";
    return `<div class="cventry ${entry.pageBreakBefore ? "page-break" : ""}">${heading}${details}${link}</div>`;
}

function sectionHTML(section: Section, resume: Resume) {
    if (!section.visible) {
        return "";
    }
    const layout = textLayout(section);
    const rows = section.entries.filter((entry) =>
        layout
            ? entry.details.trim()
            : entry.title ||
              entry.subtitle ||
              entry.details ||
              entry.url ||
              entry.start ||
              entry.end ||
              entry.ongoing
    );
    if (!rows.length) {
        return "";
    }

    let content: string;
    if (layout === "Bullet list") {
        content = `<ul class="custom-list">${rows.map((entry) => `<li class="${entry.pageBreakBefore ? "page-break" : ""}">${escapeHTML(entry.details)}</li>`).join("")}</ul>`;
    } else if (layout === "Paragraphs") {
        content = rows
            .map(
                (entry) =>
                    `<p class="custom-paragraph ${entry.pageBreakBefore ? "page-break" : ""}">${escapeHTML(entry.details)}</p>`
            )
            .join("");
    } else if (
        section.kind === "Skills" &&
        !(
            resume.design.pagination === "Manual" &&
            rows.some((entry) => entry.pageBreakBefore)
        ) &&
        rows.every(
            (entry) =>
                !entry.subtitle &&
                !entry.details &&
                !entry.url &&
                !entry.start &&
                !entry.end &&
                !entry.ongoing
        )
    ) {
        content = `<div class="skills">${rows.map((entry) => `<span>${escapeHTML(entry.title)}</span>`).join("")}</div>`;
    } else {
        content = rows
            .map((original) => {
                if (section.kind !== "Languages") {
                    return renderEntry(original, resume);
                }
                const entry = languageEntry(original);
                const label = [entry.title, entry.subtitle].filter(Boolean).join(" · ");
                return renderEntry({ ...entry, title: label, subtitle: "" }, resume);
            })
            .join("");
    }
    return /* HTML */ `
        <section
            class="cvsection ${section.pageBreakBefore || rows[0].pageBreakBefore ? "page-break" : ""}"
        >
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
            data-pagination="${design.pagination ?? "Keep entries together"}"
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
