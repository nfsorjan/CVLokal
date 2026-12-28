import { makeResume, newEntry } from "./domain";
import type { Language } from "./languages";

// gallery data lives outside the editable document and is never persisted
export function templateSample(language: Language) {
    const resume = makeResume([
        "Profile",
        "Experience",
        "Education",
        "Skills",
        "Languages",
    ]);
    const german = language.startsWith("de");
    const czech = language === "cs";
    resume.language = language;
    Object.assign(
        resume.personal,
        german
            ? {
                  first: "Anna",
                  last: "Gruber",
                  location: "Linz, Österreich",
                  headline: "Produktdesignerin",
                  email: "anna@example.org",
              }
            : {
                  first: "Jan",
                  last: "Novák",
                  location: czech ? "Praha, Česko" : "Prague, Czechia",
                  headline: czech ? "Produktový designér" : "Product designer",
                  email: "jan@example.org",
              }
    );
    const [profile, experience, education, skills, languages] = resume.sections;
    const wording = (english: string, deutsch: string, cesky: string) =>
        german ? deutsch : czech ? cesky : english;
    profile.entries = [
        newEntry(
            "",
            "",
            "",
            "",
            wording(
                "I design accessible digital services for public institutions.",
                "Ich gestalte barrierefreie digitale Angebote für öffentliche Einrichtungen.",
                "Navrhuji přístupné digitální služby pro veřejné instituce."
            )
        ),
    ];
    experience.entries = [
        newEntry(
            resume.personal.headline,
            german ? "Studio Donau" : "Studio Vltava",
            "2021",
            "",
            wording(
                "User research and interface design.",
                "Nutzerforschung und Interfacegestaltung.",
                "Uživatelský výzkum a návrh rozhraní."
            )
        ),
    ];
    experience.entries[0].ongoing = true;
    education.entries = [
        newEntry(
            wording("Interaction design", "Interaktionsdesign", "Interakční design"),
            german ? "Linz" : "Praha",
            "2016",
            "2020"
        ),
    ];
    skills.entries = [
        "Figma",
        wording("Prototyping", "Prototyping", "Prototypování"),
    ].map((skill) => newEntry(skill));
    languages.entries = [newEntry(wording("Czech", "Deutsch", "Čeština"))];
    return resume;
}
