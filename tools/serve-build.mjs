import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const root = path.resolve("dist");
const mime = {
    ".html": "text/html",
    ".wasm": "application/wasm",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".woff2": "font/woff2",
    ".png": "image/png",
};
http.createServer(async (req, res) => {
    try {
        const pathname = new URL(req.url, "http://localhost").pathname;
        if (!pathname.startsWith("/CVLokal/")) throw Error();
        const file = path.resolve(
            root,
            decodeURIComponent(pathname.slice(9)) || "index.html",
        );
        if (!file.startsWith(root + path.sep)) throw Error();
        const body = await readFile(file);
        res.writeHead(200, {
            "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        });
        res.end(body);
    } catch {
        res.writeHead(404);
        res.end();
    }
}).listen(4173, "127.0.0.1");
