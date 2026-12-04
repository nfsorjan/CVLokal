import german from "./locales/de.json";
import czech from "./locales/cs.json";
import { languageOf } from "./languages";
import { preferences } from "./preferences";
import i18next from "i18next";

const english = Object.fromEntries(Object.keys(german).map((key) => [key, key]));
const swissGerman = Object.fromEntries(
    Object.entries(german).map(([key, text]) => [key, text.replaceAll("ß", "ss")])
);

export async function initLocale() {
    await i18next.init({
        lng: languageOf(
            preferences.getItem("cv-ui") || navigator.language.split("-")[0]
        ),
        fallbackLng: "en",
        keySeparator: false,
        resources: {
            en: { translation: english },
            de: { translation: german },
            "de-CH": { translation: swissGerman },
            cs: { translation: czech },
        },
        interpolation: { escapeValue: false },
    });
}

export const t = (key: string, lang?: string) => String(i18next.t(key, { lng: lang }));
export async function setLocale(lang: string) {
    await i18next.changeLanguage(lang);
    preferences.setItem("cv-ui", lang);
    document.documentElement.lang = lang;
}

export const uiLang = () => i18next.language;
