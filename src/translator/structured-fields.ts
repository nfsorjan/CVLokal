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
