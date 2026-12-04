import { test as base, expect } from "@playwright/test";
import { sampleResume } from "../tests/sample-resume";

// Editing, translation and print tests start with a real, explicitly saved CV.
export const test = base.extend({
    page: async ({ page }, use) => {
        await page.addInitScript(() =>
            localStorage.setItem(
                "cv-layout",
                JSON.stringify({
                    template: "Alpine",
                    sections: [
                        "Profile",
                        "Experience",
                        "Education",
                        "Skills",
                        "Languages",
                    ],
                })
            )
        );
        await page.goto("./");
        await expect(page.locator(".home")).toBeVisible();
        await page.evaluate(
            (resume) =>
                new Promise<void>((resolve, reject) => {
                    const request = indexedDB.open("CVLokal");
                    request.onsuccess = () => {
                        const database = request.result;
                        const transaction = database.transaction(
                            "resumes",
                            "readwrite"
                        );
                        transaction.objectStore("resumes").put(resume);
                        transaction.oncomplete = () => {
                            database.close();
                            resolve();
                        };
                        transaction.onerror = () => reject(transaction.error);
                    };
                    request.onerror = () => reject(request.error);
                }),
            sampleResume()
        );
        await page.goto("about:blank");
        await use(page);
    },
});

export { expect };

// Passed directly to page.evaluate so the read runs in the app's origin.
export function readSavedCVs(): Promise<import("../src/domain").Resume[]> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("CVLokal");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const database = request.result;
            const transaction = database.transaction("resumes");
            const query = transaction.objectStore("resumes").getAll();
            query.onsuccess = () => resolve(query.result);
            query.onerror = () => reject(query.error);
            transaction.oncomplete = () => database.close();
        };
    });
}
