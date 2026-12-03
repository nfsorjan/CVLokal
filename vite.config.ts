import { cpSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
cpSync("node_modules/@browsermt/bergamot-translator/worker", "public/bergamot-0.4.9", {
    recursive: true,
});
export default defineConfig({
    css: { preprocessorOptions: { scss: { quietDeps: true } } },
    base: process.env.CV_BASE || "./",
    plugins: [
        {
            name: "distribution-notices",
            generateBundle() {
                this.emitFile({
                    type: "asset",
                    fileName: "model-registry.json",
                    source: readFileSync("src/model-registry.json", "utf8"),
                });
                for (const fileName of [
                    "LICENSE",
                    "THIRD_PARTY_NOTICES.md",

                ])
                    this.emitFile({
                        type: "asset",
                        fileName,
                        source: readFileSync(fileName, "utf8")
                            .replaceAll("](public/licenses", "](licenses")
                            .replace(
                                "](src/model-registry.json)",
                                "](model-registry.json)",
                            ),
                    });
            },
        },
        VitePWA({
            registerType: "prompt",
            manifest: {
                name: "CVLokal — CV Builder",
                short_name: "CVLokal",
                start_url: "./",
                scope: "./",
                display: "standalone",
                background_color: "#f8f9fc",
                theme_color: "#171b2c",
                icons: [
                    { src: "icon-192.png", sizes: "192x192", type: "image/png" },
                    { src: "icon-512.png", sizes: "512x512", type: "image/png" },
                ],
            },
            workbox: {
                globPatterns: ["**/*.{html,js,css,svg,png,woff2,webmanifest}"],
                globIgnores: ["**/bergamot-0.4.9/**"],
                runtimeCaching: [
                    {
                        urlPattern: /\/bergamot-0\.4\.9\/[^/]+$/,
                        handler: "CacheFirst",
                        options: { cacheName: "bergamot-0.4.9" },
                    },
                ],
                cleanupOutdatedCaches: true,
            },
        }),
    ],
});
