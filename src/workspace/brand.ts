import { t } from "../locale";
export function homeLink() {
    return /* HTML */ `
        <a
            class="brand-home"
            data-action="library"
            href="#home"
            aria-label="${t("My CVs")}"
        >
            <img src="${import.meta.env.BASE_URL}logo.svg" alt="" />
            <b class="brand-wordmark">CVLokal</b>
        </a>
    `;
}
