import { authorCredit } from "../home";
import { sectionHeading } from "../preview";
import { languageOf, names, flag } from "../languages";
import { currentTheme, themeControl } from "../appearance-controls";
import { type Resume } from "../domain";
import { iconMarkup, actionButton, escapeHTML, kindIcon } from "../ui";
import { t, uiLang } from "../locale";
import { homeLink } from "./brand";
export function sidebar(resume: Resume, selected: string, design: boolean) {
    const sectionLink = (
        key: string,
        icon: Parameters<typeof iconMarkup>[0],
        label: string
    ) => /* HTML */ `
        <button
            data-action="section:${key}"
            ${selected === key && !design ? 'aria-current="step"' : ""}
            class="sectionlink ${selected === key && !design ? "current" : ""}"
        >
            ${iconMarkup(icon)}
            <span>${escapeHTML(label)}</span>
            ${selected === key && !design ? '<b class="navdot"></b>' : ""}
        </button>
    `;
    const sectionLinks = resume.sections
        .map((section) =>
            sectionLink(
                section.id,
                kindIcon(section.kind),
                sectionHeading(section, resume.language)
            )
        )
        .join("");
    return /* HTML */ `
        <aside class="sidebar">
            <div class="brand">
                ${homeLink()}
                ${actionButton("collapse", "collapse", "Collapse navigation", "iconbtn", true)}
            </div>
            <div class="sidebody">
                <div class="eyebrow">${t("Workspace")}</div>
                ${actionButton("library", "folder", "My CVs", "sidebtn")}
                ${actionButton("variant", "language", "Language versions", "sidebtn")}
                <div class="sidediv"></div>
                <div class="sidehead">
                    <div class="eyebrow">${t("CV sections")}</div>
                    ${actionButton("manage", "sliders", "Manage sections", "iconbtn", true)}
                </div>
                <nav>
                    ${sectionLink("personal", "user", t("Personal details"))}
                    ${sectionLinks}
                </nav>
                ${actionButton("addsection", "plus", "Add section", "addsection")}
            </div>
            <div class="sidefoot">
                ${actionButton("settings", "settings", "Settings", "sidebtn")}
                ${actionButton("privacy", "shield", "Privacy & storage", "sidebtn")}
                <div class="side-preferences">
                    <button data-action="appearance" class="side-language">
                        ${flag(languageOf(uiLang()))}${names[languageOf(uiLang())]}${iconMarkup("down")}
                    </button>
                    ${themeControl(currentTheme())}
                </div>
                <div class="localcard">
                    <span class="localicon">${iconMarkup("lock")}</span>
                    <div>
                        <b>${t("Local workspace")}</b>
                        <small>${t("Your data stays on this device.")}</small>
                    </div>
                </div>
                ${authorCredit()}
            </div>
        </aside>
    `;
}
