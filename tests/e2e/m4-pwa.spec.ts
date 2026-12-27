import type { Page } from "@playwright/test";
import { centre, expect, holdGate, niv, openGame, ready, settle, test, Touch, wake } from "./helpers";

const GAMES = ["cove", "shapes", "animals", "reef"] as const;

/** Waits until the service worker controls the page with its cache complete. */
async function offlineReady(page: Page) {
  await page.waitForFunction(() => window.__niv.offlineReady === true, undefined, { timeout: 15_000 });
}

/** Width and height from a PNG header. */
function pngSize(buf: Buffer) {
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colourType: buf[25] };
}

test.describe("Milestone 4: Home Screen app and offline", () => {
  test("the manifest loads with the right name, colours, scope and icons", async ({ page }) => {
    await ready(page);
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    expect(href).toBe("./manifest.webmanifest");
    const res = await page.request.get(new URL(href!, page.url()).toString());
    expect(res.status()).toBe(200);
    const m = (await res.json()) as Record<string, unknown> & { icons: { src: string; sizes: string; type: string; purpose: string }[] };
    expect(m).toMatchObject({
      name: "Neave's Island Voyages",
      short_name: "Neave",
      id: "./",
      start_url: "./",
      scope: "./",
      display: "standalone",
      theme_color: "#BFE9F2",
      background_color: "#BFE9F2",
    });
    expect(m.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
    // The colours are the sky token, and match the theme colour in the page.
    expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe("#BFE9F2");
    expect((await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sky-top"))).trim().toUpperCase()).toBe("#BFE9F2");

    for (const icon of m.icons) {
      const r = await page.request.get(new URL(icon.src, res.url()).toString());
      expect(r.status(), icon.src).toBe(200);
      expect(r.headers()["content-type"]).toContain("image/png");
      const size = pngSize(await r.body());
      expect(`${size.width}x${size.height}`, icon.src).toBe(icon.sizes);
    }
  });

  test("the Apple touch icon is 180 px square with no transparency, and iOS gets its Home Screen tags", async ({ page }) => {
    await ready(page);
    const href = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    expect(href).toBe("./icons/apple-touch-icon.png");
    const r = await page.request.get(new URL(href!, page.url()).toString());
    expect(r.status()).toBe(200);
    const size = pngSize(await r.body());
    expect(size.width).toBe(180);
    expect(size.height).toBe(180);
    expect(size.colourType).toBe(2); // plain RGB: no alpha channel for iOS to fill with black
    // The maskable icon is opaque too.
    const mask = pngSize(await (await page.request.get(new URL("./icons/icon-maskable-512.png", page.url()).toString())).body());
    expect(mask.colourType).toBe(2);
    expect(await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute("content")).toBe("yes");
    expect(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute("content")).toBe("Neave");
    expect(await page.locator('link[rel="icon"]').getAttribute("href")).toBe("./icons/icon-192.png");
  });

  test("the service worker takes control on the first visit and has every file saved", async ({ page }) => {
    await ready(page);
    await offlineReady(page);
    const sw = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const keys = await caches.keys();
      const urls: string[] = [];
      for (const k of keys) for (const req of await (await caches.open(k)).keys()) urls.push(new URL(req.url).pathname.replace(/^\//, ""));
      return {
        state: reg.active?.state,
        script: reg.active ? new URL(reg.active.scriptURL).pathname : "",
        scope: new URL(reg.scope).pathname,
        controlled: navigator.serviceWorker.controller !== null,
        waiting: reg.waiting !== null,
        urls: urls.sort(),
        hero: document.querySelector<HTMLElement>(".hero")?.dataset.heroSrc ?? "",
      };
    });
    expect(sw.state).toBe("activated");
    expect(sw.script).toBe("/sw.js");
    expect(sw.scope).toBe("/");
    expect(sw.controlled).toBe(true);
    expect(sw.waiting).toBe(false);
    for (const want of ["index.html", "manifest.webmanifest", "assets/hero-neave.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"]) {
      expect(sw.urls, want).toContain(want);
    }
    expect(sw.urls.some((u) => /^assets\/index-.+\.js$/.test(u))).toBe(true);
    expect(sw.urls.some((u) => /^assets\/index-.+\.css$/.test(u))).toBe(true);
    // Whichever hero picture is showing is one of the saved files.
    expect(sw.urls).toContain(new URL(sw.hero, page.url()).pathname.replace(/^\//, ""));
  });

  test("the parent strip shows the saved mark once the app is ready offline", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await offlineReady(page);
    await holdGate(page, t);
    await expect(page.locator(".strip")).toBeVisible();
    await expect(page.locator('[data-offline-ready="true"]')).toContainText("Works with no signal");
    // The strip still clears every island and the gate with the extra line in it.
    const overlaps = await page.evaluate(() => {
      const s = document.querySelector(".strip")!.getBoundingClientRect();
      return [...document.querySelectorAll("[data-island], .gate")].filter((el) => {
        const r = el.getBoundingClientRect();
        return !(r.right <= s.left || r.left >= s.right || r.bottom <= s.top || r.top >= s.bottom);
      }).length;
    });
    expect(overlaps).toBe(0);
    const clipped = await page.evaluate(() => {
      const s = document.querySelector<HTMLElement>(".strip")!;
      return s.scrollHeight - s.clientHeight;
    });
    expect(clipped).toBeLessThanOrEqual(0);
    await page.screenshot({ path: "tests/e2e/screenshots/m4-parent-strip.png" });
  });

  test("with the network off, a reload still shows the map and opens all four games", async ({ page, context }) => {
    test.setTimeout(60_000);
    await ready(page);
    await offlineReady(page);
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => typeof window.__niv === "object" && document.querySelector(".scene") !== null);
    await page.waitForFunction(() => {
      const img = document.querySelector<HTMLImageElement>(".hero-img");
      return !!img && img.complete && img.naturalWidth > 0;
    });
    expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    expect(await niv<string>(page, "scene")).toBe("map");
    await expect(page.locator("[data-island]")).toHaveCount(4);
    // Styles came from the cache too: the app fills the screen and the islands are laid out.
    expect((await centre(page, '[data-island="reef"]')).box.width).toBeGreaterThanOrEqual(110);

    const t = await Touch.on(page);
    for (const game of GAMES) {
      await openGame(page, t, game);
      await expect(page.locator(`.scene[data-scene="${game}"]`)).toBeVisible();
      await page.waitForFunction(() => window.__niv.round !== null);
      await holdGate(page, t);
      await expect.poll(() => niv<string>(page, "scene")).toBe("map");
      await settle(page);
    }
    // Sound unlocked offline as well, and the reef played.
    expect(await niv<string>(page, "audioState")).toBe("running");
    await openGame(page, t, "reef");
    const before = await niv<number>(page, "notesPlayed");
    const shell = await centre(page, '.reef-shell[data-note="2"]');
    await t.tap(shell.x, shell.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 1);
    await context.setOffline(false);
  });
});
