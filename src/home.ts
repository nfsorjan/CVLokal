import type { Resume } from "./domain";
import { flag, names } from "./languages";
import { t, uiLang } from "./locale";
import { actionButton, escapeHTML, iconMarkup } from "./ui";

export function authorCredit() {
    return /* HTML */ `
        <a
            class="author-credit"
            href="https://github.com/nfsorjan"
            target="_blank"
            rel="noopener noreferrer"
        >
            <span class="credit-heart" aria-hidden="true">♥</span>
            <span>
                ${t("Made with love by")}
                <b>@nfsorjan</b>
            </span>
        </a>
    `;
}

function documentCard(resume: Resume) {
    const { id, title, language, personal, design, updated } = resume;
    const date = new Intl.DateTimeFormat(uiLang(), { dateStyle: "medium" }).format(
        new Date(updated)
    );
    const owner = [personal.first, personal.last].filter(Boolean).join(" ");
    return /* HTML */ `
        <article class="cv-card" style="--card-accent:${design.accent}">
            <button class="itemtitle card-open" data-action="open:${id}">
                <span class="card-metadata">
                    ${iconMarkup("file")}${escapeHTML(design.template)}
                </span>
                <strong>${escapeHTML(title)}</strong>
                <span>${escapeHTML(owner)}</span>
                <small>${flag(language)}${names[language]}</small>
            </button>
            <footer>
                <time datetime="${updated}">${date}</time>
                ${actionButton("duplicate:" + id, "copy", "Duplicate", "iconbtn", true)}
                ${actionButton("delete:" + id, "trash", "Delete", "iconbtn", true)}
            </footer>
        </article>
    `;
}

export function home(records: ReadonlyMap<string, Resume>, hasDraft: boolean) {
    const documents = [...records.values()].sort((first, second) =>
        second.updated.localeCompare(first.updated)
    );
    const empty = /* HTML */ `
        <div class="home-empty">
            <span class="empty-icon">${iconMarkup("folder")}</span>
            <h2>${t("No saved CVs yet")}</h2>
            <p>${t("Your draft appears here after your first edit.")}</p>
        </div>
    `;
    return /* HTML */ `
        <main class="home">
            <header class="home-header">
                <div class="home-brand">
                    <img src="${import.meta.env.BASE_URL}logo.svg" alt="" />
                    CVLokal
                </div>
                ${actionButton("appearance", "settings", "Workspace preferences", "smallbtn")}
            </header>
            <section class="home-content">
                <div class="home-title">
                    <div>
                        <p class="eyebrow">${t("Local workspace")}</p>
                        <h1>${t("My CVs")}</h1>
                    </div>
                    <div class="actions">
                        ${actionButton("import", "upload", "Import CV or backup", "smallbtn")}
                        ${actionButton("new", "plus", "New CV", "primary")}
                    </div>
                </div>
                ${documents.length ? '<div class="cv-grid">' + documents.map(documentCard).join("") + "</div>" : empty}
                ${hasDraft ? actionButton("draft", "pencil", "Open draft", "softbtn") : ""}
            </section>
            <footer class="home-footer">
                ${actionButton("privacy", "shield", "Privacy & storage", "smallbtn")}${authorCredit()}
            </footer>
        </main>
    `;
}
