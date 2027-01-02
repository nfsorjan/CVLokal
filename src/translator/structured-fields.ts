import { t } from "../locale";
import type { Language } from "../languages";

export const availability = ["Available immediately", "Available by arrangement"];
export const regions = [
    "Upper Austria",
    "Lower Austria",
    "Vienna",
    "Styria",
    "Carinthia",
    "Tyrol",
    "Salzburg",
    "Burgenland",
    "Vorarlberg",
    "South Bohemia",
    "Prague",
    "Bavaria",
    "Zurich",
];

const aliases: Record<string, string> = {
    ihned: "Available immediately",
    immediately: "Available immediately",
    sofort: "Available immediately",
    "nástup ihned": "Available immediately",
    "nástup je možný ihned": "Available immediately",
    "nach vereinbarung": "Available by arrangement",
    "dle dohody": "Available by arrangement",
};

export function localizedChoice(value: string, choices: string[], language: Language) {
    const input = value.trim().toLowerCase();
    if (!input) {
        return;
    }
    const key = choices.find(
        (choice) =>
            choice === aliases[input] ||
            [choice, t(choice, "cs"), t(choice, "de")].some(
                (label) => label.toLowerCase() === input
            )
    );
    if (key) {
        return t(key, language);
    }
}

export function localizedRegions(value: string, language: Language) {
    return value
        .split(/([,;])/)
        .map((place) => {
            const label = localizedChoice(place, regions, language);
            return label ? place.replace(place.trim(), () => label) : place;
        })
        .join("");
}

const cvLanguages = [
    "English",
    "German",
    "Czech",
    "Slovak",
    "French",
    "Spanish",
    "Polish",
    "Russian",
    "Italian",
    "Ukrainian",
    "Dutch",
    "Portuguese",
];
export function localizedLanguage(value: string, target: Language) {
    return localizedChoice(value, cvLanguages, target);
}

export function currentDateLabel(value: string, language: Language) {
    return /^(současnost|dosud|present|current|heute|gegenwart|bis heute)$/iu.test(
        value.trim()
    )
        ? t("Present", language)
        : value;
}

// After Czech “do”, a destination takes the genitive. Leave unknown names as typed.
const czechDestinations: Record<string, string> = {
    "Horní Rakousko": "Horního Rakouska",
    "Dolní Rakousko": "Dolního Rakouska",
    Vídeň: "Vídně",
    Štýrsko: "Štýrska",
    Korutany: "Korutan",
    Tyrolsko: "Tyrolska",
    Salcbursko: "Salcburska",
    Burgenland: "Burgenlandu",
    Vorarlbersko: "Vorarlberska",
    "Jižní Čechy": "jižních Čech",
    Praha: "Prahy",
    Bavorsko: "Bavorska",
    Curych: "Curychu",
};
export function relocationDestination(value: string, language: Language) {
    const places = localizedRegions(value, language);
    if (language === "cs") {
        const destination = czechDestinations[places.trim()];
        if (typeof destination === "string") {
            return "Ochota přestěhovat se do " + destination;
        }
    }
    return t("Open to relocation to", language) + " " + places;
}
