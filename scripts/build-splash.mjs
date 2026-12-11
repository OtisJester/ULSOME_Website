// Game splash screens from the monochrome full logo.
// Reads public/images/ulsome-logo-full-mono.svg, writes brand/splash/*.png.
// Run: node scripts/build-splash.mjs

import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "public/images/ulsome-logo-full-mono.svg"), "utf8");
const [vx, vy, vw, vh] = src.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
const d = src.match(/ d="([^"]+)"/)[1];

const themes = {
  dark: { bg: "#080A0F", fg: "#F2F4F7" },  // site background, near-white mark
  light: { bg: "#FFFFFF", fg: "#142C4A" }, // brand navy on white
};

// [name, width, height, logo size as a share of the limiting screen side]
const sizes = [
  ["1920x1080", 1920, 1080, 0.42],
  ["3840x2160", 3840, 2160, 0.42],
  ["1080x1920", 1080, 1920, 0.6], // portrait: limited by width
];

const out = join(root, "brand/splash");
mkdirSync(out, { recursive: true });

for (const [name, W, H, share] of sizes) {
  // Fit the logo by height on landscape, by width on portrait.
  const s = W >= H ? (H * share) / vh : (W * share) / vw;
  const cw = W / s, ch = H / s;
  const ox = vx + vw / 2 - cw / 2;
  const oy = vy + vh / 2 - ch / 2;
  for (const [theme, { bg, fg }] of Object.entries(themes)) {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${ox} ${oy} ${cw} ${ch}">` +
      `<rect x="${ox}" y="${oy}" width="${cw}" height="${ch}" fill="${bg}"/>` +
      `<path fill="${fg}" fill-rule="evenodd" d="${d}"/></svg>`;
    const file = join(out, `ulsome-splash-${theme}-${name}.png`);
    await sharp(Buffer.from(svg), { density: 72 }).png({ compressionLevel: 9 }).toFile(file);
    console.log("wrote", file);
  }
}
