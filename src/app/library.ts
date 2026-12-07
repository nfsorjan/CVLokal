import { visibleDocuments } from "../legacy-library";
import { preferences } from "../preferences";
import { schema } from "../domain";
import { db } from "../storage";
import { session } from "./session";

export async function restoreLibrary(firstVisit: boolean) {
    try {
        const stored = await db.resumes.orderBy("updated").toArray();
        const all = await visibleDocuments(
            stored.map((record) => schema.parse(record))
        );
        session.documents = new Map(all.map((x) => [x.id, x]));
        all.forEach((x) => session.savedRevisions.set(x.id, x.updated));
        if (!firstVisit && all.length && location.hash !== "#draft") {
            session.resume =
                session.documents.get(preferences.getItem("cv-active") || "") ||
                all[all.length - 1];
            session.saveStatus = session.autosave
                ? "Saved locally"
                : "Temporary session";
        }
    } catch {
        session.autosave = false;
        session.saveStatus = "Storage unavailable · export a backup";
    }
}
