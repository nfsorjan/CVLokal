import { availability, regions } from "./translator/structured-fields";
import { relocationChoices, relocationMode } from "./relocation";
import type { Resume } from "./domain";
import { actionButton, field, escapeHTML, iconMarkup } from "./ui";
import { t } from "./locale";

const sub = (title: string) => /* HTML */ `
    <h3 class="sub">${escapeHTML(t(title))}</h3>
`;
export function personalEditor(resume: Resume) {
    const personal = resume.personal;
    const avatar = personal.photo
        ? '<img alt="" src="' + escapeHTML(personal.photo) + '">'
        : escapeHTML((personal.first[0] || "") + (personal.last[0] || "")) ||
          iconMarkup("user");
    const relocationDetails =
        relocationMode(personal) === "places"
            ? field("Cities or regions", "p.relocation", personal.relocation, true)
            : relocationMode(personal) === "custom"
              ? field("Relocation note", "p.relocation", personal.relocation, true)
              : "";
    return /* HTML */ `
        <div class="photo-row">
            <div class="avatar">${avatar}</div>
            <div class="photo-label">
                <b>${t("Profile photo")}</b>
                <small>${t("Optional")} · JPG, PNG, WebP</small>
            </div>
            ${actionButton("upload", "upload", "Upload photo", "smallbtn")}
            ${personal.photo ? actionButton("removephoto", "x", "Delete", "iconbtn", true) : ""}
        </div>
        <div class="fields">
            ${field("First name", "p.first", personal.first)}
            ${field("Last name", "p.last", personal.last)}
            ${field("Professional title", "p.headline", personal.headline, true)}
        </div>
        <hr />
        ${sub("Contact information")}
        <div class="fields">
            ${field("Email address", "p.email", personal.email, true, "mail")}
            ${field("Phone number", "p.phone", personal.phone, true, "phone")}
            ${field("Location", "p.location", personal.location, true, "pin", false, resume.design.template === "ATS Classic" ? t("City, country code (e.g. Linz, AT)") : "")}
            ${field("Website", "p.website", personal.website, true, "web")}
            ${field("GitHub", "p.github", personal.github, true, "repository", false, "github.com/jan-novak")}
            ${field("LinkedIn", "p.linkedin", personal.linkedin, true, "work", false, "linkedin.com/in/jan-novak")}
        </div>
        <details class="workprefs">
            <summary>${iconMarkup("work")} ${t("Work preferences")}</summary>
            <p>
                ${t("Choose which availability and location details appear on your CV.")}
            </p>
            <div class="fields">
                ${field("Available to start", "p.availability", personal.availability, true)}
                <label class="field wide">
                    ${t("Would you move for a job?")}
                    <select data-option="relocationMode">
                        ${Object.entries(relocationChoices)
                            .map(
                                ([v, label]) => /* HTML */ `
                                    <option
                                        value="${v}"
                                        ${relocationMode(personal) === v ? "selected" : ""}
                                    >
                                        ${t(label)}
                                    </option>
                                `
                            )
                            .join("")}
                    </select>
                </label>
                ${relocationDetails}
                <datalist id="availability-options">
                    ${availability.map((key) => `<option value="${escapeHTML(t(key, resume.language))}"></option>`).join("")}
                </datalist>
                <datalist id="region-options">
                    ${regions.map((key) => `<option value="${escapeHTML(t(key, resume.language))}"></option>`).join("")}
                </datalist>
            </div>
        </details>
    `;
}
