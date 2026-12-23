import type { Language } from "../languages";
import { regionalProse, type TextPart } from "./terminology";

// Only normalize isolated, spaced full stops introduced by the model.
function translatedProse(text: string, target: Language) {
    return regionalProse(text, target).replace(
        /(?<!\.)\.(?:[ \t]+\.(?!\.))+(?=\s|$)/g,
        "."
    );
}

// Keep full sentences together when the model carries the placeholders through.
// If it drops or duplicates one, translate only the surrounding prose on retry.
export async function translateWithTerms(
    fields: TextPart[][],
    target: Language,
    translate: (items: string[]) => Promise<string[]>
) {
    const marker = (index: number) => "CVLTERM" + index + "END";
    const placeholder = /CVLTERM(\d+)END/g;
    const plans = fields.map((parts) => {
        const fixed: string[] = [];
        const masked = parts
            .map((part) => (part.fixed ? marker(fixed.push(part.text) - 1) : part.text))
            .join("");
        const prose = parts.some((part) => !part.fixed && /\p{L}/u.test(part.text));
        return { parts, masked, fixed, prose };
    });
    const sentences = [
        ...new Set(
            plans
                .filter(
                    (p) =>
                        p.prose && !p.parts.some((part) => /CVLTERM/i.test(part.text))
                )
                .map((p) => p.masked)
        ),
    ];
    const output = sentences.length ? await translate(sentences) : [];
    const translated = new Map(sentences.map((s, i) => [s, output[i]]));
    const fallback = new Set<string>();
    const results = plans.map(({ parts, masked, fixed, prose }) => {
        if (!prose) {
            return parts.map((part) => part.text).join("");
        }
        const result = translated.get(masked);
        if (result !== undefined) {
            const indices = [...result.matchAll(placeholder)].map((match) =>
                Number(match[1])
            );
            if (
                indices.length === fixed.length &&
                new Set(indices).size === fixed.length &&
                indices.every((i) => i < fixed.length)
            ) {
                return translatedProse(result, target).replace(
                    placeholder,
                    (_, i: string) => fixed[Number(i)]
                );
            }
        }
        for (const part of parts) {
            if (!part.fixed && /\p{L}/u.test(part.text)) {
                fallback.add(part.text.trim());
            }
        }
    });
    const fragments = [...fallback];
    const replacements = fragments.length ? await translate(fragments) : [];
    const byText = new Map(
        fragments.map((s, i) => [s, translatedProse(replacements[i], target)])
    );
    return results.map(
        (result, index) =>
            result ??
            fields[index]
                .map((part) => {
                    if (part.fixed || !byText.has(part.text.trim())) {
                        return part.text;
                    }
                    return part.text.replace(/\S[\s\S]*\S|\S/, () =>
                        byText.get(part.text.trim())!
                    );
                })
                .join("")
    );
}
