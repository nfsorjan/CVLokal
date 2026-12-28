import { distributionNotices } from "./tools/distribution-notices.ts";
import { cpSync } from "node:fs";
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
            name: "local-development-websocket",
            apply: "serve",
            transformIndexHtml(html) {
                return html.replace(
                    "connect-src 'self'",
                    "connect-src 'self' ws://localhost:* ws://127.0.0.1:*"
                );
            },
        },
        distributionNotices,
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
