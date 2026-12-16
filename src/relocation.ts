import { localizedRegions } from "./translator/structured-fields";
import type { Resume } from "./domain";
import { t } from "./locale";

export const relocationChoices = {
    omit: "Leave off my CV",
    open: "Open to relocation",
    places: "Open to specific locations",
    local: "Local opportunities only",
    custom: "Use my own wording",
};
type Personal = Resume["personal"];
export const relocationMode = (p: Personal) =>
    p.relocationMode ?? (p.relocation ? "custom" : "omit");
export function relocationLine(p: Personal, language: Resume["language"]) {
    switch (relocationMode(p)) {
        case "places":
            return p.relocation
                ? t("Open to relocation to", language) +
                      " " +
                      localizedRegions(p.relocation, language)
                : "";
        case "custom":
            return p.relocation;
        case "open":
            return t("Open to relocation", language);
        case "local":
            return t("Local opportunities only", language);
        default:
            return "";
    }
}
