/**
 * Dropping hero-neave.png into public/assets and rebuilding shows the PNG with
 * no source edits. This spec makes a real PNG, builds into a throwaway folder,
 * serves it, checks it, then removes every trace.
 */
import { execSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { expect, test } from "./helpers";

const PNG = "public/assets/hero-neave.png";
const OUT = ".tmp-hero-dist";
const PORT = 4179;

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
/** A solid coral 16 x 16 PNG. */
function makePng(size = 16): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, ...Array.from({ length: size }, () => [0xf2, 0x70, 0x5f]).flat()]);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

let server: ChildProcess | null = null;

// Both tests share one picture file and one build, so they stay in one worker.
test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  expect(existsSync(PNG), "a real hero PNG is already present; this test would overwrite it").toBe(false);
  writeFileSync(PNG, makePng());
  execSync(`node scripts/select-hero.mjs && npx vite build --outDir ${OUT} --emptyOutDir`, { stdio: "pipe" });
  server = spawn("npx", ["vite", "preview", "--outDir", OUT, "--host", "127.0.0.1", "--port", String(PORT), "--strictPort", "--bypass-lock"], {
    // stdin must stay open: Vite exits when its stdin closes.
    stdio: ["pipe", "pipe", "pipe"],
  });
  let out = "";
  server.stdout?.on("data", (d) => (out += String(d)));
  server.stderr?.on("data", (d) => (out += String(d)));
  server.on("exit", (code) => (out += `\n[exit ${code}]`));
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) return;
    } catch (e) {
      out += `\n[fetch] ${String((e as Error).cause ?? e)}`.slice(0, 200);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`preview server for the hero build did not start: ${out.slice(0, 1500)}`);
});

test.afterAll(() => {
  server?.kill();
  rmSync(PNG, { force: true });
  rmSync(OUT, { recursive: true, force: true });
  execSync("node scripts/select-hero.mjs", { stdio: "pipe" }); // back to the SVG
});

test("a dropped in hero-neave.png is shown after a rebuild, with no source edits", async ({ page }) => {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  const img = page.locator(".hero-img");
  await expect(img).toHaveAttribute("src", "assets/hero-neave.png");
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(16);
  expect(await img.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
});

test("a hero that fails to load falls back to the SVG once", async ({ page }) => {
  await page.route("**/assets/hero-neave.png", (r) => r.abort());
  page.removeAllListeners("console");
  page.removeAllListeners("requestfailed");
  await page.goto(`http://127.0.0.1:${PORT}/`);
  const img = page.locator(".hero-img");
  await expect(img).toHaveAttribute("src", "assets/hero-neave.svg");
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
});
