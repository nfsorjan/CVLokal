export const locales = ["en", "de-AT", "de-DE", "de-CH", "cs"] as const;
export type Language = (typeof locales)[number];
export function languageOf(code: string | null | undefined): Language {
    if (code === "de-CH" || code === "de-DE") {
        return code;
    }
    if (code?.toLowerCase().startsWith("de")) {
        return "de-AT";
    }
    return code?.startsWith("cs") ? "cs" : "en";
}

export const names: Record<Language, string> = {
    en: "English",
    cs: "Čeština",
    "de-AT": "Deutsch · Österreich",
    "de-DE": "Deutsch · Deutschland",
    "de-CH": "Deutsch · Schweiz",
};

const drawings: Record<Language, string> = {
    en: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#bb3045" d="M10 0h4v16h-4zM0 6h24v4H0z"/>',
    cs: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#c93546" d="M0 8h24v8H0z"/><path fill="#254579" d="m0 0 12 8-12 8z"/>',
    "de-AT":
        '<path fill="#c93649" d="M0 0h24v16H0z"/><path fill="white" d="M0 5.3h24v5.4H0z"/>',
    "de-DE":
        '<path fill="#272935" d="M0 0h24v6H0z"/><path fill="#c93649" d="M0 5.3h24v6H0z"/><path fill="#efb840" d="M0 10.7h24V16H0z"/>',
    "de-CH":
        '<path fill="#ce3449" d="M0 0h24v16H0z"/><path fill="#fff" d="M10.5 2h3v12h-3zM6 6.5h12v3H6z"/>',
};

export const flag = (language: Language) => /* HTML */ `
    <svg class="flag" aria-hidden="true" viewBox="0 0 24 16">${drawings[language]}</svg>
`;
export const options = (current: Language) =>
    locales
        .map(
            (lang) => /* HTML */ `
                <option value="${lang}" ${lang === current ? "selected" : ""}>
                    ${names[lang]}
                </option>
            `
        )
        .join("");
