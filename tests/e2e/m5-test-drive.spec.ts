/**
 * A test drive of every scene, upright and sideways: play each game properly,
 * mash the screen the way a two year old does, and check that nothing breaks,
 * nothing is missing, every target is big enough and nothing falls off screen.
 */
import type { Page } from "@playwright/test";
import { centre, expect, holdGate, niv, openGame, ready, settle, swipe, test, Touch, wake, type CoveRound } from "./helpers";

const any = <T>(page: Page) => page.evaluate(() => window.__niv.round as T);
const MIN = 64;

/** Everything a small finger is meant to hit in the scene, with its real box. */
async function targets(page: Page, selector: string) {
  const size = page.viewportSize()!;
  const boxes = await page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute("data-target") ?? el.className.toString(), x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  expect(boxes.length, selector).toBeGreaterThan(0);
  const gate = (await page.locator(".gate").boundingBox())!;
  for (const b of boxes) {
    expect(Math.min(b.w, b.h), `${b.name} is big enough`).toBeGreaterThanOrEqual(MIN - 0.5);
    const underGate = b.x + b.w > gate.x + 0.5 && b.x < gate.x + gate.width - 0.5 && b.y + b.h > gate.y + 0.5 && b.y < gate.y + gate.height - 0.5;
    expect(underGate, `${b.name} is clear of the grown up button`).toBe(false);
    expect(b.x, `${b.name} left`).toBeGreaterThanOrEqual(-0.5);
    expect(b.y, `${b.name} top`).toBeGreaterThanOrEqual(-0.5);
    expect(b.x + b.w, `${b.name} right`).toBeLessThanOrEqual(size.width + 0.5);
    expect(b.y + b.h, `${b.name} bottom`).toBeLessThanOrEqual(size.height + 0.5);
  }
}

/** Quick random taps and swipes with up to three fingers. Seeded, so a failure repeats. */
async function mash(page: Page, t: Touch, seed: number) {
  const size = page.viewportSize()!;
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const spot = () => ({ x: 4 + rnd() * (size.width - 8), y: 4 + rnd() * (size.height - 8) });
  for (let i = 0; i < 14; i++) {
    const a = spot();
    const b = spot();
    if (i % 3 === 0) await swipe(t, 1, a.x, a.y, b.x, b.y, 5);
    else {
      await t.down(1, a.x, a.y);
      await t.down(2, b.x, b.y);
      await t.up(2);
      await t.up(1);
    }
  }
}

for (const [name, size] of [
  ["portrait", { width: 390, height: 844 }],
  ["landscape", { width: 844, height: 390 }],
] as const) {
  test(`test drive, ${name}: every scene plays, survives mashing, and gets home`, async ({ page }) => {
    test.setTimeout(120_000);
    const bad: string[] = [];
    const sounds = new Map<string, number>();
    page.on("response", (r) => {
      if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
      if (r.url().endsWith(".mp3")) sounds.set(r.url().split("/audio/")[1]!, r.status());
    });
    await page.setViewportSize(size);
    await ready(page);
    const t = await Touch.on(page);
    const shot = (scene: string) => page.screenshot({ path: `tests/e2e/screenshots/m5-drive-${scene}-${name}.png` });
    const heardClip = async () => expect(await niv<string>(page, "voiceSource")).toBe("clip");
    const home = async () => {
      await settle(page);
      await holdGate(page, t);
      await expect.poll(() => niv<string>(page, "scene")).toBe("map");
      await settle(page);
      await expect(page.locator(".strip")).toHaveCount(0);
      expect(await niv<string>(page, "audioState")).toBe("running");
    };

    await shot("welcome");
    await wake(page, t);
    await targets(page, "[data-island]");
    await shot("map");

    // Shells and colours: a wrong tap, then the right one, then a counting round to the end.
    await openGame(page, t, "cove");
    await page.waitForFunction(() => window.__niv.round !== null);
    await page.waitForTimeout(480);
    await targets(page, ".cove-round .cove-item");
    await shot("cove");
    const cove = await any<CoveRound>(page);
    const right = cove.options.indexOf(cove.target!);
    const tapItem = async (i: number) => {
      const c = await centre(page, `.cove-round .cove-item[data-item="${i}"]`);
      await t.tap(c.x, c.y);
    };
    await tapItem((right + 1) % cove.options.length);
    expect((await any<CoveRound>(page)).complete).toBe(false);
    await tapItem(right);
    expect((await any<CoveRound>(page)).complete).toBe(true);
    await page.evaluate(() => window.__niv.cove?.jump("count", 5));
    await page.waitForFunction(() => (window.__niv.round as { type?: string } | null)?.type === "count");
    await page.waitForTimeout(480);
    await targets(page, ".cove-round .cove-item");
    await shot("count");
    for (let i = 0; i < 5; i++) await tapItem(i);
    await expect.poll(async () => (await any<CoveRound>(page)).complete).toBe(true);
    await heardClip();
    await mash(page, t, 11);
    await home();

    // Ocean shapes: every gem dragged into its own place.
    await openGame(page, t, "shapes");
    await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "shapes");
    await page.waitForTimeout(480);
    await targets(page, ".shape-gem");
    await shot("shapes");
    for (const s of (await any<{ gems: string[] }>(page)).gems) {
      const g = await centre(page, `.shape-gem[data-shape="${s}"]`);
      const own = await centre(page, `.shape-slot[data-shape="${s}"]`);
      await swipe(t, 1, g.x, g.y, own.x, own.y + 22, 10);
      await expect.poll(async () => (await any<{ placed: string[] }>(page)).placed).toContain(s);
    }
    await mash(page, t, 22);
    await home();

    // Animal friends: every one answers.
    await openGame(page, t, "animals");
    await page.waitForFunction(() => window.__niv.round !== null);
    await targets(page, ".friend");
    await shot("animals");
    for (const id of await page.locator(".friend").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.friend!))) {
      const before = await niv<number>(page, "notesPlayed");
      const c = await centre(page, `.friend[data-friend="${id}"]`);
      await t.tap(c.x, c.y);
      await expect.poll(() => niv<number>(page, "notesPlayed"), { message: id }).toBeGreaterThan(before);
      await page.waitForTimeout(250);
    }
    await mash(page, t, 33);
    await home();

    // Reef: five taps, five notes, then a slide.
    await openGame(page, t, "reef");
    await page.waitForFunction(() => window.__niv.round !== null);
    await targets(page, ".reef-shell");
    await shot("reef");
    for (let i = 0; i < 5; i++) {
      const before = await niv<number>(page, "notesPlayed");
      const c = await centre(page, `.reef-shell[data-note="${i}"]`);
      await t.tap(c.x, c.y);
      expect(await niv<number>(page, "notesPlayed"), `shell ${i}`).toBe(before + 1);
    }
    await mash(page, t, 44);
    await home();

    // Mashing the map may open an island. Either way the way home still works.
    await mash(page, t, 55);
    await settle(page);
    if ((await niv<string>(page, "scene")) !== "map") await home();

    expect(bad, "missing files").toEqual([]);
    expect([...sounds.values()].every((s) => s === 200)).toBe(true);
    expect(sounds.size, "69 lines and the tune all fetched").toBe(70);
    expect(await niv<boolean>(page, "musicPlaying")).toBe(true);
    expect(await niv<number>(page, "voices")).toBeLessThanOrEqual(8);
  });
}
