/**
 * The whole app in one sitting at 390 x 844 with touch: welcome, the parent
 * strip, each of the four games, a gate return from each, then an offline
 * reload. Zero console errors and zero failed requests (helpers.ts fails the
 * test on any).
 */
import type { Page } from "@playwright/test";
import { centre, closeOptions, expect, holdGate, niv, openGame, ready, round, settle, swipe, test, Touch, type CoveRound } from "./helpers";

const item = (i: number) => `.cove-round .cove-item[data-item="${i}"]`;
const gem = (s: string) => `.shape-gem[data-shape="${s}"]`;
const friend = (id: string) => `.friend[data-friend="${id}"]`;
const shell = (i: number) => `.reef-shell[data-note="${i}"]`;
const any = <T>(page: Page) => page.evaluate(() => window.__niv.round as T);

async function backToMap(page: Page, t: Touch) {
  await holdGate(page, t);
  await expect.poll(() => niv<string>(page, "scene")).toBe("map");
  await settle(page);
  expect(await niv<unknown>(page, "round")).toBeNull();
  await expect(page.locator(".scene")).toHaveCount(1);
}

const nodeCount = (page: Page) => page.evaluate(() => document.querySelectorAll("*").length);

test.describe("Milestone 4: the full journey", () => {
  test("welcome, parent strip, four games, a gate return from each, then an offline reload", async ({ page, context }) => {
    test.setTimeout(150_000);
    expect(page.viewportSize()).toEqual({ width: 390, height: 844 });
    await ready(page);
    const t = await Touch.on(page);

    // ---- Welcome: one touch on the water unlocks sound and says hello.
    expect(await niv<string>(page, "welcome")).toBe("show");
    expect(await niv<string>(page, "audioState")).not.toBe("running");
    await t.tap(195, 388);
    await page.waitForFunction(() => window.__niv.welcome === "gone");
    expect(await niv<string>(page, "audioState")).toBe("running");
    expect(await niv<string>(page, "lastSpoken")).toBe("Hello Neave!");
    await expect(page.locator("[data-island]")).toHaveCount(4);

    // ---- Parent gate and strip: switch on Find mode and Follow Tidey.
    await holdGate(page, t);
    await expect(page.locator(".strip")).toBeVisible();
    for (const key of ["findMode", "followTidey"]) {
      const sw = await centre(page, `[data-target="strip-${key}"]`);
      await t.tap(sw.x, sw.y);
      await expect(page.locator(`[data-target="strip-${key}"]`)).toHaveAttribute("aria-pressed", "true");
    }
    expect(await niv<object>(page, "settings")).toMatchObject({ sound: true, voice: true, findMode: true, followTidey: true });

    await closeOptions(page, t);

    // ---- Game 1: Shells & Colours Cove. One colour round by tap.
    await openGame(page, t, "cove");
    await expect(page.locator(".strip")).toHaveCount(0);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Shells and colours!");
    await page.waitForFunction(() => window.__niv.round !== null);
    await page.waitForTimeout(480);
    const cove = (await round(page)) as CoveRound;
    expect(cove.type).toBe("colour");
    const right = await centre(page, item(cove.options.indexOf(cove.target!)));
    await t.tap(right.x, right.y);
    expect((await round(page))!.complete).toBe(true);
    expect(await niv<string>(page, "lastSpoken")).toBe("Well done!");
    await backToMap(page, t);

    // ---- Game 2: Wayfinder's Ocean Shapes. One round by taps.
    await openGame(page, t, "shapes");
    await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "shapes");
    await page.waitForTimeout(480);
    const shapes = await any<{ gems: string[] }>(page);
    for (const s of shapes.gems) {
      const g = await centre(page, gem(s));
      await t.tap(g.x, g.y);
    }
    expect((await any<{ complete: boolean; placed: string[] }>(page)).complete).toBe(true);
    await expect(page.locator(".shapes-sail")).toHaveAttribute("data-lit", "true");
    await backToMap(page, t);

    // ---- Game 3: Island Animal Friends, in the Find mode switched on from the strip.
    await openGame(page, t, "animals");
    await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "animals");
    const animals = await any<{ mode: string; target: string; seq: number }>(page);
    expect(animals.mode).toBe("find");
    await expect(page.locator(".animals-cue")).toHaveAttribute("data-cue", animals.target);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe(`Where is the ${animals.target}?`);
    const f = await centre(page, friend(animals.target));
    await t.tap(f.x, f.y);
    expect((await any<{ found: boolean }>(page)).found).toBe(true);
    await expect.poll(() => niv<string>(page, "lastSpoken"), { timeout: 2000 }).toBe("Well done!");
    await expect.poll(async () => (await any<{ seq: number } | null>(page))?.seq, { timeout: 4000 }).toBe(animals.seq + 1);
    await backToMap(page, t);

    // ---- Game 4: Rhythm of the Reef, following Tidey, then a slide across.
    await openGame(page, t, "reef");
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Rhythm of the reef!");
    await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "reef");
    expect((await any<{ mode: string; target: number }>(page)).mode).toBe("follow");
    let notes = await niv<number>(page, "notesPlayed");
    const first = await centre(page, shell(0));
    const last = await centre(page, shell(4));
    await t.tap(first.x, first.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(notes + 1);
    expect((await any<{ target: number }>(page)).target).toBe(1);
    notes = await niv<number>(page, "notesPlayed");
    await swipe(t, 1, last.x, last.y, first.x, last.y, 14);
    expect(await niv<number>(page, "notesPlayed")).toBe(notes + 5);
    expect((await any<{ notes: number[] }>(page)).notes).toEqual([0, 4, 3, 2, 1, 0]);
    await backToMap(page, t);

    // ---- Ten scene changes in a row leave no extra elements behind.
    const before = await nodeCount(page);
    for (let i = 0; i < 5; i++) {
      await openGame(page, t, ["cove", "shapes", "animals", "reef", "reef"][i]!);
      await page.waitForFunction(() => window.__niv.round !== null);
      await backToMap(page, t);
    }
    expect(await nodeCount(page)).toBe(before);
    expect(await niv<number>(page, "voices")).toBeLessThanOrEqual(8);

    // ---- Offline: aeroplane mode, then a reload. Settings are remembered.
    await page.waitForFunction(() => window.__niv.offlineReady === true, undefined, { timeout: 15_000 });
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => typeof window.__niv === "object" && document.querySelector(".scene") !== null);
    expect(await niv<string>(page, "scene")).toBe("map");
    expect(await niv<object>(page, "settings")).toMatchObject({ findMode: true, followTidey: true });
    await openGame(page, t, "reef");
    await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "reef");
    notes = await niv<number>(page, "notesPlayed");
    const mid = await centre(page, shell(2));
    await t.tap(mid.x, mid.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(notes + 1);
    await backToMap(page, t);
    await context.setOffline(false);
  });
});
