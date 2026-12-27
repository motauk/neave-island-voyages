/**
 * App icons, drawn from the hero SVG so the Home Screen icon is Neave in her canoe.
 * Run with `npm run icons` after changing the hero. Needs rsvg-convert on the PATH.
 * The PNG files in public/icons are committed, so a normal build does not need it.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "icons");
const hero = readFileSync(join(root, "public", "assets", "hero-neave.svg"), "utf8")
  .replace(/^[\s\S]*?<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "")
  .replace(/<!--[\s\S]*?-->/g, "");

/**
 * @param {number} heroSize hero width in px on the 512 canvas
 * @param {number} heroY top of the hero box
 * @param {number} radius corner radius, 0 for a full square
 * @param {number} sun centre of the sun, from the top left corner
 */
function art(heroSize, heroY, radius, sun = 96) {
  const k = heroSize / 1024;
  const x = (512 - heroSize) / 2;
  const water = heroY + 799 * k;
  const sea = Math.round(water - 26 * k * 2);
  const front = Math.round(water + 30 * k);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE9F2"/><stop offset="1" stop-color="#FDF3DC"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD6CC"/><stop offset="1" stop-color="#3FB4B8"/></linearGradient>
<clipPath id="shape"><rect width="512" height="512" rx="${radius}"/></clipPath>
</defs>
<g clip-path="url(#shape)">
<rect width="512" height="${sea + 2}" fill="url(#sky)"/>
<circle cx="${sun}" cy="${sun}" r="58" fill="#FFC94A" opacity=".22"/>
<circle cx="${sun}" cy="${sun}" r="42" fill="#FFC94A"/>
<rect y="${sea}" width="512" height="${512 - sea}" fill="url(#sea)"/>
<svg x="${x}" y="${heroY}" width="${heroSize}" height="${heroSize}" viewBox="0 0 1024 1024">${hero}</svg>
<path d="M0 ${front}Q64 ${front - 14} 128 ${front}T256 ${front}T384 ${front}T512 ${front}V512H0Z" fill="#50BDBD"/>
<path d="M40 ${front + 2}Q84 ${front - 10} 128 ${front}T216 ${front}M296 ${front}Q340 ${front - 10} 384 ${front}T472 ${front + 2}" stroke="#F4FBF9" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>
</g>
</svg>`;
}

const tmp = mkdtempSync(join(tmpdir(), "niv-icons-"));
mkdirSync(out, { recursive: true });
const render = (name, svg, size, flatten = false) => {
  const src = join(tmp, `${name}.svg`);
  writeFileSync(src, svg);
  const args = ["-w", String(size), "-h", String(size), "-o", join(out, name), src];
  if (flatten) args.unshift("-b", "#BFE9F2");
  execFileSync("rsvg-convert", args);
  console.log(`icons: ${name} ${size} x ${size}`);
};

const rounded = art(424, 34, 104);
const square = art(424, 34, 0);
// Maskable: everything that matters sits inside the middle 80%.
const maskable = art(326, 78, 0, 150);

render("icon-192.png", rounded, 192);
render("icon-512.png", rounded, 512);
render("icon-maskable-512.png", maskable, 512, true);
// iOS rounds the corners itself and shows black behind any transparency.
render("apple-touch-icon.png", square, 180, true);
rmSync(tmp, { recursive: true, force: true });
