import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

const basePath = "/CVLokal/";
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
http.createServer(async (request, response) => {
    try {
        const pathname = new URL(request.url, "http://localhost").pathname;
        if (!pathname.startsWith(basePath)) {
            throw Error("Outside the application path");
        }
        const file = path.resolve(
            root,
            decodeURIComponent(pathname.slice(basePath.length)) || "index.html"
        );
        if (!file.startsWith(root + path.sep)) {
            throw Error("Outside the build directory");
        }
        const body = await readFile(file);
        response.writeHead(200, {
            "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        });
        response.end(body);
    } catch {
        response.writeHead(404);
        response.end();
    }
}).listen(4173, "127.0.0.1");
