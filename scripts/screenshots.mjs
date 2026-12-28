/**
 * Final screenshots of the Island Map Hub and all four games, taken from the
 * production build with real touch input, at iPhone size (390 x 844), at the
 * small size (375 x 667) and sideways (844 x 390). Also the welcome, a counting
 * round in the cove, and the grown up options.
 *
 *   npm run build && npm run screenshots
 *
 * Writes tests/e2e/screenshots/final-<scene>.png, -375.png and -landscape.png.
 * Local only: it serves dist on 127.0.0.1 and closes the server when done.
 * Exits with an error if the page logs any console error or warning, or if a
 * file is missing afterwards.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "tests", "e2e", "screenshots");
const PORT = 4183;
const URL = `http://127.0.0.1:${PORT}/`;
const SIZES = [
  { width: 390, height: 844, suffix: "" },
  { width: 375, height: 667, suffix: "-375" },
  { width: 844, height: 390, suffix: "-landscape" },
];
const GAMES = ["cove", "shapes", "animals", "reef"];
/** On top of the games: welcome, map, cove counting, options. */
const EXTRAS = 4;

if (!existsSync(join(root, "dist", "index.html"))) {
  console.error("screenshots: no dist folder. Run `npm run build` first.");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

// stdin must stay open: Vite exits when its stdin closes.
const server = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort", "--bypass-lock"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
const stop = () => {
  try {
    server.kill("SIGTERM");
  } catch {
    /* already gone */
  }
};
process.on("exit", stop);

async function waitForServer() {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(URL)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("screenshots: the preview server did not start");
}

const problems = [];
const written = [];

async function run() {
  await waitForServer();
  const browser = await chromium.launch();
  try {
    for (const size of SIZES) {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: "en-GB" });
      const page = await context.newPage();
      page.on("console", (m) => {
        if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text()}`);
      });
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("requestfailed", (r) => problems.push(`requestfailed: ${r.url()}`));
      const cdp = await context.newCDPSession(page);
      const point = (x, y) => [{ x, y, id: 1, radiusX: 12, radiusY: 12, force: 1 }];
      const tap = async (x, y, holdMs = 40) => {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(x, y) });
        await page.waitForTimeout(holdMs);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: point(x, y) });
      };
      const centre = async (selector) => {
        const box = await page.locator(selector).boundingBox();
        if (!box) throw new Error(`screenshots: nothing matches ${selector}`);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const settle = () => page.waitForFunction(() => window.__niv.transitioning === false);
      const shoot = async (name) => {
        const file = join(outDir, `final-${name}${size.suffix}.png`);
        await page.screenshot({ path: file });
        written.push(file);
        console.log(`screenshots: ${file.slice(root.length + 1)}`);
      };

      await page.goto(URL);
      await page.waitForFunction(() => typeof window.__niv === "object" && document.querySelector(".scene") !== null);
      await page.waitForFunction(() => {
        const img = document.querySelector(".hero-img");
        return !!img && img.complete && img.naturalWidth > 0;
      });
      await page.waitForTimeout(300);
      await shoot("welcome");
      // First touch on plain water: unlocks sound and dissolves the welcome wash.
      await tap(Math.round(size.width / 2), Math.round(size.height * 0.46));
      await page.waitForFunction(() => window.__niv.welcome === "gone");
      await page.waitForTimeout(900);
      await shoot("map");

      for (const game of GAMES) {
        const island = await centre(`[data-island="${game}"]`);
        await tap(island.x, island.y);
        await page.waitForFunction((g) => window.__niv.scene === g, game);
        await settle();
        await page.waitForFunction(() => window.__niv.round !== null);
        // The round has slid in and the ripple from the island tap has gone.
        await page.waitForTimeout(1300);
        await shoot(game);
        if (game === "cove") {
          await page.evaluate(() => window.__niv.cove?.jump("count", 5));
          await page.waitForTimeout(1300);
          await shoot("cove-count");
        }
        const gate = await centre(".gate");
        await tap(gate.x, gate.y, 2150);
        await page.waitForFunction(() => window.__niv.scene === "map");
        await settle();
        await page.waitForTimeout(300);
      }
      const gate = await centre(".gate");
      await tap(gate.x, gate.y, 2150);
      await page.waitForSelector(".strip");
      await page.waitForTimeout(400);
      await shoot("options");
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

try {
  await run();
} catch (e) {
  console.error(String(e?.stack ?? e));
  process.exitCode = 1;
}
stop();
for (const file of written) {
  if (!existsSync(file) || statSync(file).size < 10_000) problems.push(`missing or empty: ${file}`);
}
if (written.length !== SIZES.length * (GAMES.length + EXTRAS)) problems.push(`expected ${SIZES.length * (GAMES.length + EXTRAS)} screenshots, wrote ${written.length}`);
if (problems.length > 0) {
  console.error(`screenshots: ${problems.length} problem(s)\n${problems.join("\n")}`);
  process.exitCode = 1;
} else if (process.exitCode !== 1) {
  console.log(`screenshots: ${written.length} files, no console errors or warnings`);
}
