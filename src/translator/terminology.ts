import type { Language } from "../languages";
import type { Resume, TranslationOptions } from "../domain";

export interface TextPart {
    text: string;
    fixed: boolean;
}

const glossary = [
    [
        "participation in backend migrations",
        "podíl na migracích backendu",
        "Mitwirkung an Backend-Migrationen",
    ],
    ["co-founding", "spoluzaložení", "Mitgründung"],
    [
        "school-leaving qualification in information technology",
        "maturita z informačních technologií",
        "Matura mit Schwerpunkt Informationstechnologie",
    ],
    ["Application Engineering", "aplikační inženýrství", "Application Engineering"],
    ["IT graduate", "absolvent oboru informačních technologií", "IT-Absolvent"],
    [
        "Web Developer – freelance project",
        "Web Developer – samostatná zakázka",
        "Webentwickler – freiberufliches Projekt",
    ],
    ["freelance project", "samostatná zakázka", "freiberufliches Projekt"],
    ["private client", "individuální klient", "Auftraggeber"],
    [
        "graduated with honours",
        "odmaturoval s vyznamenáním",
        "Abschluss mit Auszeichnung",
    ],
    ["native speaker", "rodilý mluvčí", "Muttersprache"],
    ["actively learning", "aktivně se učím", "Derzeit im Ausbau"],
    [
        "co-founder and technical contributor",
        "spoluzakladatel a technický přispěvatel",
        "Mitgründer und technischer Mitwirkender",
    ],
    [
        "client web development projects",
        "komerční webové zakázky",
        "Kundenprojekte im Bereich Webentwicklung",
    ],
    [
        "independent international community project",
        "nezávislý mezinárodní komunitní projekt",
        "unabhängiges internationales Community-Projekt",
    ],
    ["software development", "vývoj softwaru", "Softwareentwicklung"],
    [
        "application infrastructure",
        "aplikační infrastruktura",
        "Anwendungsinfrastruktur",
    ],
    ["systems integration", "systémová integrace", "Systemintegration"],
    ["Bachelor of Science", "Bachelor of Science", "Bachelor of Science"],
    ["Master of Science", "Master of Science", "Master of Science"],
] as const;

const technologies = [
    "C++",
    "C#",
    ".NET",
    "ASP.NET Core",
    "Node.js",
    "Vue.js",
    "TypeScript",
    "JavaScript",
    "PostgreSQL",
    "SQL",
    "Python",
    "React",
    "Docker Compose",
    "Docker",
    "Java",
    "Go",
    "Git",
    "GitHub",
    "Spring Boot",
    "Ubuntu Linux",
    "Windows Server",
    "OpenSSL",
    "Ghidra",
    "Linux",
    "Discord",
    "Shoptet",
    "Kubernetes",
    "GitHub Actions",
    "CI/CD",
    "AWS",
    "HTML",
    "CSS",
];

const column = (language: Language) =>
    language === "en" ? 0 : language === "cs" ? 1 : 2;
const literal = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function regionalProse(text: string, target: Language) {
    if (!target.startsWith("de")) {
        return text;
    }
    if (target === "de-CH") {
        text = text.replaceAll("ß", "ss").replaceAll("ẞ", "SS");
    }
    return target === "de-AT"
        ? text.replace(/\bJanuar\b/g, "Jänner")
        : text.replace(/\bJänner\b/g, "Januar");
}

export function cvTerminology(
    resume: Resume,
    target: Language,
    custom: TranslationOptions["terms"] = []
) {
    const terms = new Map<string, string>();
    const add = (key: string, value: string) => {
        if (key.trim()) {
            terms.set(key.toLowerCase(), value);
        }
    };
    for (const row of glossary) {
        add(row[column(resume.language)], row[column(target)]);
    }
    if (resume.language === "cs") {
        add(
            "odmaturovala s vyznamenáním",
            target.startsWith("de")
                ? "Abschluss mit Auszeichnung"
                : "graduated with honours"
        );
        add(
            "komerčních webových zakázek",
            target.startsWith("de")
                ? "Kundenprojekten im Bereich Webentwicklung"
                : "client web development projects"
        );
    }
    const licence = ["driving licence", "řidičský průkaz", "Führerschein"] as const;
    const licenceLabel = target === "de-CH" ? "Führerausweis" : licence[column(target)];
    add(licence[column(resume.language)], licenceLabel);
    if (resume.language.startsWith("de")) {
        add("Führerausweis", licenceLabel);
    }
    for (const name of technologies) {
        add(name, name);
    }

    for (const term of custom) {
        add(term.source, term.target);
    }

    // Empty values mark verbatim spans. Keep the spelling used in the original CV.
    const { first, last, website, email, phone, location } = resume.personal;
    const identities = [
        [first, last].filter(Boolean).join(" "),
        first,
        last,
        website,
        email,
        phone,
        location,
    ];
    for (const section of resume.sections) {
        for (const entry of section.entries) {
            if (
                [
                    "Experience",
                    "Education",
                    "Projects",
                    "Commercial projects",
                    "Open-source projects",
                    "Volunteering",
                    "Certifications",
                    "Awards",
                    "Publications",
                ].includes(section.kind)
            ) {
                if (!terms.has(entry.subtitle.toLowerCase())) {
                    identities.push(entry.subtitle.split(/\s+[–—-]\s+/, 1)[0]);
                }
            }
            if (
                [
                    "Projects",
                    "Commercial projects",
                    "Open-source projects",
                    "Publications",
                    "Certifications",
                    "Awards",
                ].includes(section.kind)
            ) {
                const name = entry.title.split(/\s+[–—-]\s+/, 1)[0];
                if (
                    !terms.has(name.toLowerCase()) &&
                    !/(developer|spoluzakladatel|co-founder|mitgründer|contributor|přispěvatel)/iu.test(
                        name
                    )
                ) {
                    identities.push(name);
                }
            }
            identities.push(entry.url);
        }
    }
    for (const name of identities) {
        add(name, "");
    }
    const words = [...terms.keys()].sort((a, b) => b.length - a.length).map(literal);
    const cambridgeScore = /certifikát Cambridge (\d+) bod(?:ů|y)?/iu;
    const token = new RegExp(
        [
            ...(resume.language === "cs" ? [cambridgeScore.source] : []),
            String.raw`(?:https?://|www\.)[^\s<>"']+|[\w.+-]+@[\w.-]+\.[a-z]{2,}`,
            "(?<![\\p{L}\\p{N}_])(?:" + words.join("|") + ")(?![\\p{L}\\p{N}_])",
            String.raw`(?:[\p{L}\d-]+\.)+[a-z]{2,}(?:/[^\s<>"']*)?`,
            String.raw`[+−-]?\d+(?:[ \u00a0\u202f]\d{3}(?!\d))*(?:[.,:/–-]\d+)*(?:[ \u00a0]?%)?`,
        ].join("|"),
        "giu"
    );
    return (text: string) => {
        const parts: TextPart[] = [];
        let start = 0;
        for (const match of text.matchAll(token)) {
            if (match[0].toLowerCase() === "go" && match[0] !== "Go") {
                continue;
            }
            const index = match.index;
            if (index > start) {
                parts.push({ text: text.slice(start, index), fixed: false });
            }
            // Sentence punctuation after an inline URL belongs to the surrounding prose.
            const value =
                /^(?:https?:\/\/|www\.)/iu.test(match[0]) &&
                !terms.has(match[0].toLowerCase())
                    ? match[0].replace(/[.,;:!?]+$/u, "")
                    : match[0];
            const score = resume.language === "cs" ? cambridgeScore.exec(value) : null;
            const translated =
                score && target !== "cs"
                    ? `Cambridge English – ${score[1]} ${target === "en" ? "points" : "Punkte"}`
                    : terms.get(value.toLowerCase()) || value;
            parts.push({ text: translated, fixed: true });
            start = index + value.length;
        }
        if (start < text.length) {
            parts.push({ text: text.slice(start), fixed: false });
        }
        return parts;
    };
}
