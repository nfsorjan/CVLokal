let pageTitle = "CVLokal";
let printTitle: string | undefined;

export function setPageTitle(...parts: string[]) {
    pageTitle = [...parts, "CVLokal"].join(" · ");
    refreshTabTitle();
}

export function refreshTabTitle() {
    if (printTitle !== undefined) {
        document.title = printTitle;
        return;
    }
    const dialogHeading = document.querySelector("dialog[open] #dialog-title");
    document.title = dialogHeading?.textContent
        ? dialogHeading.textContent + " · CVLokal"
        : pageTitle;
}

// Browsers use the page title as the suggested PDF filename. Keep the override
// active while the native print dialog is open, including asynchronous close events.
export function bindPrintTitle(getTitle: () => string | undefined) {
    window.addEventListener("beforeprint", () => {
        printTitle = getTitle();
        refreshTabTitle();
    });
    window.addEventListener("afterprint", endPrint);
}

function endPrint() {
    printTitle = undefined;
    refreshTabTitle();
}

export async function printResume(title: string) {
    await document.fonts.ready;
    printTitle = title;
    refreshTabTitle();
    try {
        window.print();
    } catch (error) {
        endPrint();
        throw error;
    }
}
