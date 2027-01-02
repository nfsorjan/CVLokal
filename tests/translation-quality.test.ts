import { schema } from "../src/domain";
import { translateWithTerms } from "../src/translator/protected-prose";
import { beforeAll, expect, test } from "vitest";
import { sampleResume } from "./sample-resume";
import { initLocale } from "../src/locale";
import { cvTerminology } from "../src/translator/terminology";
import {
    availability,
    localizedChoice,
    localizedRegions,
    relocationDestination,
} from "../src/translator/structured-fields";

beforeAll(initLocale);

test.each([
    ["cs", "Nástup možný ihned · Ochota přestěhovat se do Horního Rakouska"],
    ["de-AT", "Ab sofort verfügbar · Umzugsbereit nach Oberösterreich"],
] as const)("work preferences use concise CV wording in %s", (language, expected) => {
    const start = localizedChoice("Nástup je možný ihned", availability, language);
    const relocation = relocationDestination("Upper Austria", language);
    expect([start, relocation].join(" · ")).toBe(expected);
});

test("recognized availability and regions use the CV locale, including older Czech free text", () => {
    expect(localizedChoice("Nástup je možný ihned", availability, "de-AT")).toBe(
        "Ab sofort verfügbar"
    );
    expect(localizedRegions("Horní Rakousko, Praha; Linz", "de-AT")).toBe(
        "Oberösterreich, Prag; Linz"
    );
    expect(localizedRegions("Oberösterreich", "en")).toBe("Upper Austria");
    expect(
        localizedChoice("After my current project", availability, "cs")
    ).toBeUndefined();
});

test.each([
    ["de-AT", "Jänner", "große"],
    ["de-DE", "Januar", "große"],
    ["de-CH", "Januar", "grosse"],
] as const)(
    "regional prose keeps names, employers, credentials and links intact in %s",
    async (locale, month, adjective) => {
        const resume = sampleResume();
        resume.language = "de-DE";
        resume.personal.last = "Groß";
        resume.sections.find(
            (section) => section.kind === "Experience"
        )!.entries[0].subtitle = "Weiß GmbH";
        const source =
            "Groß betreut seit Januar 2023 große Projekte für Weiß GmbH. Bachelor of Science, C++, https://weiß.example/jobs.";
        const fields = [cvTerminology(resume, locale)(source)];
        const [result] = await translateWithTerms(
            fields,
            locale,
            async (sentences) => sentences
        );
        expect(result).toBe(
            `Groß betreut seit ${month} 2023 ${adjective} Projekte für Weiß GmbH. Bachelor of Science, C++, https://weiß.example/jobs.`
        );
    }
);

test("a dropped placeholder retries the prose without losing the number or technology", async () => {
    const fields = [
        cvTerminology(sampleResume(), "cs")("Delivered 12 projects using .NET"),
    ];
    const [result] = await translateWithTerms(fields, "cs", async (items) =>
        items.map((text) => {
            if (text.includes("CVLTERM")) {
                return "Projekty";
            }
            return text === "Delivered" ? "Dodáno" : "projektů s využitím";
        })
    );
    expect(result).toBe("Dodáno 12 projektů s využitím .NET");
});

test("a Swiss driving licence label can be translated back into Czech", async () => {
    const resume = sampleResume();
    resume.language = "cs";
    const [swiss] = await translateWithTerms(
        [cvTerminology(resume, "de-CH")("řidičský průkaz")],
        "de-CH",
        async (items) => items
    );
    expect(swiss).toBe("Führerausweis");
    resume.language = "de-CH";
    const [czech] = await translateWithTerms(
        [cvTerminology(resume, "cs")(swiss)],
        "cs",
        async (items) => items
    );
    expect(czech).toBe("řidičský průkaz");
});

test("model-added spaced periods collapse without changing protected links or ellipses", async () => {
    const fields = [
        cvTerminology(
            sampleResume(),
            "de-AT"
        )("See https://example.org/a...b for details."),
    ];
    const [result] = await translateWithTerms(fields, "de-AT", async () => [
        "Siehe CVLTERM0END für Details. . Mehr folgt...",
    ]);
    expect(result).toBe("Siehe https://example.org/a...b für Details. Mehr folgt...");
});

test("list translation preserves source markers and line endings around user-reviewed wording", async () => {
    const resume = sampleResume();
    resume.language = "cs";
    const term = { source: "komunitní projekty", target: "Community-Projekte" };
    const parts = cvTerminology(resume, "de-AT", [term])(
        "  - Spravuji komunitní projekty.\r\n• Používám --help."
    );
    const [result] = await translateWithTerms([parts], "de-AT", async (lines) =>
        lines.map((line) => {
            if (line.includes("CVLTERM")) {
                expect(line).toBe("Spravuji CVLTERM0END.");
                return "- Ich betreue CVLTERM0END.";
            }
            expect(line).toBe("Používám --help.");
            return "Ich verwende --help.";
        })
    );
    expect(result).toBe(
        "  - Ich betreue Community-Projekte.\r\n• Ich verwende --help."
    );
});

test("opening older automatic translations cleans only duplicated list markers", () => {
    const source = sampleResume();
    const text = "  - - Migration\n• – Projekt\n- --help bleibt erhalten";
    source.sections[0].entries[0].details = text;
    expect(schema.parse(source).sections[0].entries[0].details).toBe(text);
    source.parent = crypto.randomUUID();
    source.liveTranslation = false;
    expect(schema.parse(source).sections[0].entries[0].details).toBe(text);
    source.liveTranslation = true;
    expect(schema.parse(source).sections[0].entries[0].details).toBe(
        "  - Migration\n• Projekt\n- --help bleibt erhalten"
    );
});
