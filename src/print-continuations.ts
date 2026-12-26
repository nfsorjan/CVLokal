// Measure page-sized columns before printing. The first table keeps its ordinary
// heading. The second starts on a fresh page and repeats its labelled header
// natively for any further pages.
import { t } from "./locale";

export function markContinuations(paper: HTMLElement, pageHeight: number) {
    const probe = paper.cloneNode(true) as HTMLElement;
    probe.setAttribute("aria-hidden", "true");
    probe.inert = true;
    probe.classList.add("print-probe");
    Object.assign(probe.style, {
        position: "absolute",
        left: "-100000px",
        top: "0",
        visibility: "hidden",
        transform: "none",
        width: "calc(var(--pw) - 2 * var(--docmargin))",
        height: pageHeight + "px",
        minHeight: "0",
        columnCount: "1",
        columnGap: "0",
        columnFill: "auto",
        overflow: "visible",
    });
    document.body.append(probe);
    try {
        const bounds = probe.getBoundingClientRect();
        const column = (x: number) =>
            Math.floor((x - bounds.left + 0.5) / bounds.width);
        const originals = paper.querySelectorAll<HTMLTableElement>(".entry-table");
        const tables = probe.querySelectorAll<HTMLTableElement>(".entry-table");
        tables.forEach((table, index) => {
            const rows = [...table.tBodies[0].rows];
            if (!table.tHead || !rows.length) {
                return;
            }
            const initial = rows[0].getClientRects()[0];
            if (!initial) {
                return;
            }
            const first = column(initial.left);
            for (const [rowIndex, row] of rows.entries()) {
                const rects = [...row.getClientRects()];
                if (rects.length && column(rects[0].left) > first) {
                    splitTable(originals[index], rowIndex, 0, paper.lang);
                    break;
                }
                // A single paragraph may itself span several pages.
                if (rects.some((rect) => column(rect.left) > first)) {
                    const text = row.cells[0].firstChild;
                    if (!(text instanceof Text)) {
                        continue;
                    }
                    const range = document.createRange();
                    let low = 0;
                    let high = text.length;
                    while (low < high) {
                        const mid = Math.floor((low + high) / 2);
                        range.setStart(text, mid);
                        range.setEnd(text, mid + 1);
                        const rect = range.getClientRects()[0];
                        if (rect && column(rect.left) > first) {
                            high = mid;
                        } else {
                            low = mid + 1;
                        }
                    }
                    if (low < text.length) {
                        splitTable(originals[index], rowIndex, low, paper.lang);
                        break;
                    }
                }
            }
        });
    } finally {
        probe.remove();
    }
}

function splitTable(
    table: HTMLTableElement,
    index: number,
    offset: number,
    language: string
) {
    const body = table.tBodies[0];
    const next = table.cloneNode(false) as HTMLTableElement;
    next.classList.add("continued-entry");
    const header = table.tHead!.cloneNode(true) as HTMLTableSectionElement;
    const label = document.createElement("em");
    label.className = "continuation-label";
    label.textContent = " (" + t("continued", language) + ")";
    if (!table.closest(".ats-classic")) {
        header.querySelector("strong")!.append(label);
        next.append(header);
    }
    const rest = next.createTBody();
    if (offset) {
        const row = body.rows[index];
        const text = row.cells[0].textContent ?? "";
        const tail = row.cloneNode(true) as HTMLTableRowElement;
        tail.cells[0].textContent = text.slice(offset);
        row.cells[0].textContent = text.slice(0, offset);
        rest.append(tail);
        index++;
    }
    while (body.rows[index]) {
        rest.append(body.rows[index]);
    }
    table.after(next);
}
