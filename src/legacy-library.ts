import { schema, type Resume } from "./domain";
import { preferences } from "./preferences";

// Earlier development builds saved the gallery example on startup. Keep its original record
// recoverable in IndexedDB and hide only the exact, unedited factory content.
function contentSignature(resume: Resume) {
    return JSON.stringify(resume, (key, value) =>
        ["id", "created", "updated"].includes(key) ? undefined : value
    );
}

export async function visibleDocuments(documents: Resume[]) {
    let hidden = preferences.getItem("cv-hidden-example");
    if (!hidden && !preferences.getItem("cv-layout")) {
        const candidate = documents.find(
            (resume) =>
                resume.title === "Product Designer CV" &&
                resume.personal.first === "Alex" &&
                !documents.some((version) => version.parent === resume.id)
        );
        if (candidate) {
            const { default: example } =
                await import("../examples/product-designer.json");
            if (
                contentSignature(candidate) ===
                contentSignature(schema.parse(example.resumes[0]))
            ) {
                hidden = candidate.id + "/" + candidate.updated;
                preferences.setItem("cv-hidden-example", hidden);
            }
        }
    }
    return documents.filter((resume) => resume.id + "/" + resume.updated !== hidden);
}
