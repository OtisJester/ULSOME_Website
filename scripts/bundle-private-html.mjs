#!/usr/bin/env node
// Bundle a local HTML file into one self-contained file for the /private area.
//
// - Relative images (png/jpg/gif/webp/svg) are inlined as data URIs.
// - Relative fonts (ttf/otf/woff/woff2) are copied to public/private-assets/fonts/
//   and rewritten to an absolute https://ulsome.com URL (fonts are not secret and
//   are too large for a Firestore document).
//
// Usage: node scripts/bundle-private-html.mjs <input.html> [output.html]
// Then upload the output on https://ulsome.com/private/ (owner account only),
// and deploy hosting if new fonts were copied.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE_ORIGIN = "https://ulsome.com";
const FONT_PUBLIC_DIR = "private-assets/fonts";
const FIRESTORE_DOC_LIMIT = 1_048_576; // 1 MiB, includes field names and other fields

const IMAGE_MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml" };
const FONT_EXT = new Set([".ttf", ".otf", ".woff", ".woff2"]);

const [, , inputArg, outputArg] = process.argv;
if (!inputArg) {
    console.error("Usage: node scripts/bundle-private-html.mjs <input.html> [output.html]");
    process.exit(1);
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inputPath = path.resolve(inputArg);
const inputDir = path.dirname(inputPath);
const outputPath = path.resolve(outputArg ?? inputPath.replace(/\.html?$/i, ".bundled.html"));

let html = fs.readFileSync(inputPath, "utf8");
const missing = [];
const fontsCopied = [];
let imageCount = 0;

// Relative paths inside quotes or url( ... )
const re = /(['"(])(\.{1,2}\/[^'"()\s]+?\.(?:png|jpe?g|gif|webp|svg|ttf|otf|woff2?))(?=['")])/gi;

html = html.replace(re, (match, lead, rel) => {
    const abs = path.resolve(inputDir, rel);
    if (!fs.existsSync(abs)) {
        missing.push(rel);
        return match;
    }
    const ext = path.extname(abs).toLowerCase();
    if (FONT_EXT.has(ext)) {
        const name = path.basename(abs);
        const dest = path.join(repoRoot, "public", FONT_PUBLIC_DIR, name);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (!fs.existsSync(dest) || fs.statSync(dest).size !== fs.statSync(abs).size) {
            fs.copyFileSync(abs, dest);
            fontsCopied.push(name);
        }
        return `${lead}${SITE_ORIGIN}/${FONT_PUBLIC_DIR}/${encodeURIComponent(name)}`;
    }
    imageCount++;
    const b64 = fs.readFileSync(abs).toString("base64");
    return `${lead}data:${IMAGE_MIME[ext]};base64,${b64}`;
});

fs.writeFileSync(outputPath, html);

const bytes = Buffer.byteLength(html, "utf8");
console.log(`Output: ${outputPath}`);
console.log(`Size: ${(bytes / 1024).toFixed(1)} KiB (Firestore limit ${FIRESTORE_DOC_LIMIT / 1024} KiB)`);
console.log(`Images inlined: ${imageCount}`);
if (fontsCopied.length) console.log(`Fonts copied to public/${FONT_PUBLIC_DIR}/ (deploy hosting): ${fontsCopied.join(", ")}`);
if (missing.length) console.warn(`Missing files (left as-is):\n  ${[...new Set(missing)].join("\n  ")}`);
if (bytes > FIRESTORE_DOC_LIMIT - 4096) {
    console.error("ERROR: output too large for a single Firestore document.");
    process.exit(2);
}
