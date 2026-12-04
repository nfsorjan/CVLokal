import { refreshTabTitle } from "./page-title";
import { safeURL } from "./domain";
import {
    Sun,
    Moon,
    UserRound,
    AlignLeft,
    BriefcaseBusiness,
    GraduationCap,
    Shapes,
    Languages,
    FolderOpen,
    ShieldCheck,
    Settings2,
    Plus,
    ChevronRight,
    ChevronDown,
    PanelLeftClose,
    Menu,
    FileText,
    Download,
    Undo2,
    Redo2,
    Check,
    LayoutTemplate,
    SlidersHorizontal,
    Eye,
    Maximize2,
    Minus,
    Upload,
    MapPin,
    Mail,
    Phone,
    Globe,
    LockKeyhole,
    Pencil,
    LayoutGrid,
    X,
    ArrowRight,
    ArrowUp,
    ArrowDown,
    Trash2,
    Copy,
    FileJson,
    Printer,
    Save,
    Monitor,
    Palette,
    ListOrdered,
    Ellipsis,
    Layers,
    BookOpen,
    SquarePen,
    RefreshCw,
    WifiOff,
    HardDrive,
    CheckCheck,
    ContactRound,
} from "lucide";
import { t } from "./locale";

const icons = {
    sun: Sun,
    moon: Moon,
    user: UserRound,
    profile: AlignLeft,
    work: BriefcaseBusiness,
    education: GraduationCap,
    skills: Shapes,
    language: Languages,
    folder: FolderOpen,
    shield: ShieldCheck,
    settings: Settings2,
    plus: Plus,
    right: ChevronRight,
    down: ChevronDown,
    collapse: PanelLeftClose,
    menu: Menu,
    file: FileText,
    download: Download,
    undo: Undo2,
    redo: Redo2,
    check: Check,
    template: LayoutTemplate,
    sliders: SlidersHorizontal,
    eye: Eye,
    expand: Maximize2,
    minus: Minus,
    upload: Upload,
    pin: MapPin,
    mail: Mail,
    phone: Phone,
    web: Globe,
    lock: LockKeyhole,
    pencil: Pencil,
    grid: LayoutGrid,
    x: X,
    next: ArrowRight,
    up: ArrowUp,
    lower: ArrowDown,
    trash: Trash2,
    copy: Copy,
    json: FileJson,
    print: Printer,
    save: Save,
    monitor: Monitor,
    palette: Palette,
    order: ListOrdered,
    more: Ellipsis,
    layers: Layers,
    book: BookOpen,
    edit: SquarePen,
    refresh: RefreshCw,
    offline: WifiOff,
    disk: HardDrive,
    saved: CheckCheck,
    contact: ContactRound,
};

export type Icon = keyof typeof icons;
export const kindIcon = (k: string): Icon =>
    (({
        Profile: "profile",
        Experience: "work",
        Education: "education",
        Skills: "skills",
        Languages: "language",
        Projects: "folder",
    })[k] as Icon) || "layers";
export function iconMarkup(key: Icon) {
    return (
        '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        icons[key]
            .map(
                ([tag, attr]) =>
                    "<" +
                    tag +
                    " " +
                    Object.entries(attr)
                        .map(([k, v]) => k + '="' + v + '"')
                        .join(" ") +
                    "/>"
            )
            .join("") +
        "</svg>"
    );
}

export const escapeHTML = (s: unknown) =>
    String(s ?? "").replace(
        /[&<>"']/g,
        (c) =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
                c
            ]!
    );
export function actionButton(
    action: string,
    icon: Icon,
    label: string,
    cls = "",
    only = false
) {
    return /* HTML */ `
        <button
            type="button"
            class="${cls}"
            data-action="${escapeHTML(action)}"
            title="${escapeHTML(t(label))}"
            aria-label="${escapeHTML(t(label))}"
        >
            ${iconMarkup(icon)}${only ? "" : "<span>" + escapeHTML(t(label)) + "</span>"}
        </button>
    `;
}

export function fieldIssue(key: string, value: string) {
    if (!value) {
        return "";
    }
    if ((key === "p.website" || key.endsWith(".url")) && !safeURL(value)) {
        return t("Use a valid HTTP or HTTPS address.");
    }
    if (key === "p.email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return t("Check the email address.");
    }
    return "";
}

export function field(
    label: string,
    key: string,
    value: string,
    wide = false,
    icon?: Icon,
    area = false,
    hint = ""
) {
    const error = fieldIssue(key, value);
    const placeholder =
        hint ||
        (key === "p.availability"
            ? t("For example, from September")
            : key === "p.relocation"
              ? t("For example, Vienna or Graz")
              : "");
    const control = area
        ? /* HTML */ `
              <textarea data-field="${key}" maxlength="30000">
${escapeHTML(value)}</textarea>
          `
        : /* HTML */ `
              <input
                  data-field="${key}"
                  placeholder="${escapeHTML(placeholder)}"
                  aria-invalid="${Boolean(error)}"
                  aria-describedby="hint-${key}"
                  maxlength="500"
                  value="${escapeHTML(value)}"
                  class="${icon ? "withicon" : ""}"
              />
          `;
    return /* HTML */ `
        <label class="field ${wide ? "wide" : ""}">
            <span>${escapeHTML(t(label))}</span>
            <span class="inputwrap">${icon ? iconMarkup(icon) : ""}${control}</span>
            <small class="field-error" id="hint-${key}" ${error ? "" : "hidden"}>
                ${escapeHTML(error)}
            </small>
        </label>
    `;
}

export function requireElement<T extends HTMLElement = HTMLElement>(
    selector: string
): T {
    const element = document.querySelector<T>(selector);
    if (!element) {
        throw new Error("Missing UI element: " + selector);
    }
    return element;
}

let toastTimer = 0;

export function notify(message: string) {
    const toast = requireElement("#toast");
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const container = dialog.open ? dialog : document.body;
    container.append(toast);
    toast.textContent = t(message);
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3500);
}

export function modal(title: string, html: string, language?: string) {
    const dialog = requireElement<HTMLDialogElement>("#modal");
    const toast = requireElement("#toast");
    if (dialog.contains(toast)) {
        document.body.append(toast);
    }
    dialog.setAttribute("aria-labelledby", "dialog-title");
    dialog.innerHTML = /* HTML */ `
        <div class="modalhead">
            <h2 id="dialog-title">${escapeHTML(t(title, language))}</h2>
            ${actionButton("close", "x", "Close", "iconbtn", true)}
        </div>
        <div class="modalbody">${html}</div>
    `;
    if (!dialog.open) {
        dialog.showModal();
    }
    refreshTabTitle();
}

export const close = () => {
    const toast = requireElement("#toast");
    document.body.append(toast);
    requireElement<HTMLDialogElement>("#modal").close();
};
