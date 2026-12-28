import {
    Award,
    HandHeart,
    GitFork,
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
    ArrowLeft,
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

const icons = {
    award: Award,
    volunteer: HandHeart,
    repository: GitFork,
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
    previous: ArrowLeft,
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
        Certifications: "shield",
        Awards: "award",
        Publications: "book",
        Volunteering: "volunteer",
        "Commercial projects": "work",
        "Open-source projects": "repository",
        "Custom section": "edit",
    })[k] as Icon) || "layers";
function svgAttributes(attributes: Record<string, string | number | undefined>) {
    return Object.entries(attributes)
        .map(([name, value]) => `${name}="${value}"`)
        .join(" ");
}

export function iconMarkup(key: Icon) {
    const shapes = icons[key].map(
        ([tag, attributes]) => `<${tag} ${svgAttributes(attributes)}/>`
    );
    return /* HTML */ `
        <svg
            class="icon"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            ${shapes.join("")}
        </svg>
    `;
}
