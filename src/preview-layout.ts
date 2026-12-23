import type { Resume } from "./domain";
import { paper } from "./preview";
import { requireElement } from "./ui";
import { t } from "./locale";

let zoom = 100;
export function renderPreview(resume: Resume) {
    const sheetWrapper = requireElement("#sheetwrap");
    sheetWrapper.innerHTML = paper(resume);
    scalePreview();
    let style = document.getElementById("print-rule");
    if (!style) {
        style = document.createElement("style");
        style.id = "print-rule";
        document.head.append(style);
    }
    const { page, margin, pageNumbers } = resume.design;
    const footer = pageNumbers
        ? '@bottom-center { content: counter(page) " / " counter(pages); font: 9pt sans-serif; }'
        : "";
    style.textContent = `@page { size: ${page}; margin: ${margin}mm; ${footer} }`;
}

export function scalePreview() {
    for (const sample of document.querySelectorAll<HTMLElement>(".mini")) {
        const sheet = sample.querySelector<HTMLElement>(".paper");
        if (sheet) {
            sheet.style.transform =
                "scale(" + sample.clientWidth / sheet.offsetWidth + ")";
        }
    }
    const canvas = document.querySelector(".canvas");
    const sheet = document.querySelector<HTMLElement>("#sheetwrap .paper");
    if (!sheet || !canvas?.clientWidth) {
        return;
    }
    const base = Math.min(
        (canvas.clientWidth - (innerWidth < 740 ? 32 : 48)) / sheet.offsetWidth,
        1.05
    );
    const factor = (base * zoom) / 100;
    const sheetWrapper = requireElement("#sheetwrap");
    sheetWrapper.style.width = sheet.offsetWidth * factor + "px";
    sheetWrapper.style.height = sheet.offsetHeight * factor + "px";
    sheet.style.transform = "scale(" + factor + ")";
    requireElement("#zoomlabel").textContent = zoom + "%";
    requireElement("#pages").textContent =
        sheet.offsetHeight > parseFloat(getComputedStyle(sheet).minHeight) + 3
            ? t("Multiple pages · check print preview")
            : t("Page 1 of 1");
}

export function changeZoom(delta: number) {
    zoom = Math.min(160, Math.max(50, zoom + delta));
    scalePreview();
}

// Measure the rendered entries, so the decision follows font size, column width and paper height.
window.addEventListener("beforeprint", () => {
    const paper = document.querySelector<HTMLElement>(
        '#sheetwrap [data-pagination="Balanced"]'
    );
    if (!paper) {
        return;
    }
    const style = getComputedStyle(paper);
    const height = parseFloat(style.getPropertyValue("--ph"));
    const margin = parseFloat(style.getPropertyValue("--docmargin"));
    const pageHeight = ((height - 2 * margin) * 96) / 25.4;
    for (const entry of paper.querySelectorAll<HTMLElement>(
        ".cventry, .custom-paragraph, .custom-list li"
    )) {
        entry.classList.toggle("allow-split", entry.offsetHeight > pageHeight / 3);
    }
});
