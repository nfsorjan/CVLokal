import { defineConfig } from "@playwright/test";
export default defineConfig({
    testDir: "e2e",
    snapshotPathTemplate: "{testDir}/snapshots/{arg}{ext}",
    workers: 2,
    use: {
        baseURL: "http://127.0.0.1:4173/CVLokal/",
        locale: "en-GB",
        viewport: { width: 1440, height: 960 },
        launchOptions: { executablePath: process.env.CV_BROWSER },
    },
    webServer: {
        command: "node tools/serve-build.mjs",
        url: "http://127.0.0.1:4173/CVLokal/",
        reuseExistingServer: !process.env.CI,
    },
});
