let pageTitle = "CVLokal";

export function setPageTitle(...parts: string[]) {
    pageTitle = [...parts, "CVLokal"].join(" · ");
    refreshTabTitle();
}

export function refreshTabTitle() {
    const dialogHeading = document.querySelector("dialog[open] #dialog-title");
    document.title = dialogHeading?.textContent
        ? dialogHeading.textContent + " · CVLokal"
        : pageTitle;
}
