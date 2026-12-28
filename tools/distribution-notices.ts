import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

export const distributionNotices: Plugin = {
    name: "distribution-notices",
    generateBundle() {
        this.emitFile({
            type: "asset",
            fileName: "README.md",
            source: readFileSync("docs/static-install.md", "utf8"),
        });
        this.emitFile({
            type: "asset",
            fileName: "model-registry.json",
            source: readFileSync("src/model-registry.json", "utf8"),
        });
        for (const fileName of ["LICENSE", "THIRD_PARTY_NOTICES.md", "PRIVACY.md"]) {
            this.emitFile({
                type: "asset",
                fileName,
                source: readFileSync(fileName, "utf8")
                    .replaceAll("](public/licenses", "](licenses")
                    .replace("](src/model-registry.json)", "](model-registry.json)"),
            });
        }
    },
};
