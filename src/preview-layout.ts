import { markContinuations } from "./print-continuations";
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
    const footer = pageNumbers ? 'counter(page) " / " counter(pages)' : '""';
    // Give text extractors an explicit page boundary before the first content line.
    const runningLabel =
        resume.design.template === "ATS Classic"
            ? `"(${t("continued", resume.language)})"`
            : '""';
    // Explicit margin boxes replace the browser's title, URL, date and page count.
    // Engines without margin boxes get the same inset inside each page fragment.
    if ("CSSMarginRule" in window) {
        style.textContent = `@page {
            size: ${page}; margin: ${margin}mm;
            @top-left { content: ${runningLabel}; font: italic 9pt Arial; }
            @bottom-center { content: ${footer}; font: 9pt sans-serif; }
        }
        @page :first { @top-left { content: ""; } }`;
    } else {
        style.textContent = `@page { size: ${page}; margin: 0; }
            @media print { #sheetwrap > .paper {
                padding: ${margin}mm; box-decoration-break: clone;
                -webkit-box-decoration-break: clone;
            } }`;
    }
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
let restorePreview: (() => void) | undefined;
window.addEventListener("beforeprint", () => {
    restorePreview?.();
    const original = document.querySelector<HTMLElement>("#sheetwrap .paper");
    if (!original) {
        return;
    }
    const paper = original.cloneNode(true) as HTMLElement;
    original.replaceWith(paper);
    restorePreview = () => {
        paper.replaceWith(original);
        restorePreview = undefined;
    };
    const style = getComputedStyle(paper);
    const height = parseFloat(style.getPropertyValue("--ph"));
    const margin = parseFloat(style.getPropertyValue("--docmargin"));
    const pageHeight = ((height - 2 * margin) * 96) / 25.4;
    if (paper.dataset.pagination === "Balanced") {
        for (const entry of paper.querySelectorAll<HTMLElement>(
            ".cventry, .custom-paragraph, .custom-list li"
        )) {
            entry.classList.toggle("allow-split", entry.offsetHeight > pageHeight / 3);
        }
    }
    markContinuations(paper, pageHeight);
});
window.addEventListener("afterprint", () => restorePreview?.());
