import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const revision = "4f8255a2c763479837f69f1dccf2a3338730cd79";
const upstream =
    process.env.OPENRESUME_REPOSITORY || "https://github.com/xitanggg/open-resume.git";
const patch = path.resolve("integrations/openresume-international-phones.patch");
const results = path.resolve("test-results");
const directories = await readdir(results, { withFileTypes: true });
const fixtures = [];
for (const [locale, phone] of [
    ["cs", "+420 777 123 456"],
    ["de-AT", "+43 660 1234567"],
]) {
    const matches = directories.filter(
        (dir) =>
            dir.isDirectory() &&
            dir.name.includes("bilingual-headings") &&
            dir.name.endsWith("-" + locale)
    );
    assert.equal(
        matches.length,
        1,
        "Run the pagination browser tests first for " + locale
    );
    for (const file of ["local.pdf", "bilingual.pdf"]) {
        fixtures.push({
            url: pathToFileURL(path.join(results, matches[0].name, file)).href,
            phone,
            locale,
            file,
        });
    }
}

const checkout = await mkdtemp(path.join(tmpdir(), "cvlokal-openresume-"));
try {
    const git = (...args) =>
        execFileSync("git", args, { cwd: checkout, stdio: "inherit" });
    git("init", "--quiet");
    git("fetch", "--quiet", "--depth=1", upstream, revision);
    git("checkout", "--quiet", "--detach", revision);
    git("apply", patch);
    const cache = path.join(import.meta.dirname, ".cache");
    await mkdir(cache, { recursive: true });
    const bundle = path.join(cache, "parser.mjs");
    await build({
        entryPoints: [
            path.join(checkout, "src/app/lib/parse-resume-from-pdf/index.ts"),
        ],
        outfile: bundle,
        bundle: true,
        platform: "node",
        format: "esm",
        alias: {
            "pdfjs-dist/build/pdf.worker.entry": path.join(
                import.meta.dirname,
                "worker-path.mjs"
            ),
            "pdfjs-dist": "pdfjs-dist/legacy/build/pdf.mjs",
        },
        nodePaths: [path.join(import.meta.dirname, "node_modules")],
        external: ["pdfjs-dist"],
    });
    const { parseResumeFromPdf } = await import(pathToFileURL(bundle).href);
    for (const { url, phone, locale, file } of fixtures) {
        const resume = await parseResumeFromPdf(url);
        assert.equal(resume.profile.phone, phone, locale + " " + file);
        console.log(locale, file, phone);
    }
} finally {
    await rm(checkout, { recursive: true, force: true });
}
