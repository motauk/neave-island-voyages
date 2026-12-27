// Picks the hero image before every build: webp, then png, then svg.
// Drop public/assets/hero-neave.webp (or .png) in and rebuild. No source edits.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const HERO_BASENAME = "hero-neave";
export const HERO_ORDER = ["webp", "png", "svg"];

/**
 * @param {string[]} files file names present in public/assets
 * @returns {{ file: string, fallback: string, warning: string | null }}
 */
export function pickHero(files) {
  const fallback = `${HERO_BASENAME}.svg`;
  const present = HERO_ORDER.filter((ext) => files.includes(`${HERO_BASENAME}.${ext}`));
  const overrides = present.filter((ext) => ext !== "svg");
  const chosen = present[0] ?? "svg";
  let warning = null;
  if (overrides.length > 1) {
    warning = `Two hero overrides found (${overrides.map((e) => `${HERO_BASENAME}.${e}`).join(", ")}). Using ${HERO_BASENAME}.${chosen}. Delete the other one.`;
  } else if (!files.includes(fallback)) {
    warning = `${fallback} is missing. It is the fallback if the chosen hero fails to load.`;
  }
  return { file: `${HERO_BASENAME}.${chosen}`, fallback, warning };
}

export function renderModule({ file, fallback }) {
  return [
    "// Written by scripts/select-hero.mjs before every build. Do not edit by hand.",
    `export const HERO_SRC = ${JSON.stringify(`assets/${file}`)};`,
    `export const HERO_FALLBACK = ${JSON.stringify(`assets/${fallback}`)};`,
    "",
  ].join("\n");
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const assets = join(root, "public", "assets");
  const files = existsSync(assets) ? readdirSync(assets) : [];
  const picked = pickHero(files);
  if (picked.warning) console.warn(`[hero] WARNING: ${picked.warning}`);
  const outDir = join(root, "src", "generated");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "hero.ts"), renderModule(picked));
  console.log(`[hero] using assets/${picked.file}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
