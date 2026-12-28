import type { Page } from "@playwright/test";
import { centre, expect, holdGate, niv, openGame, ready, settle, swipe, test, Touch } from "./helpers";

interface ShapesRound {
  game: "shapes";
  seq: number;
  slots: string[];
  gems: string[];
  placed: string[];
  held: number;
  returns: number;
  complete: boolean;
  hint: number;
}

const NAME: Record<string, string> = { circle: "Circle", star: "Star", triangle: "Triangle", heart: "Heart", square: "Square" };
const gem = (s: string) => `.shape-gem[data-shape="${s}"]`;
const slot = (s: string) => `.shape-slot[data-shape="${s}"]`;
const shot = (name: string) => `tests/e2e/screenshots/${name}.png`;
const sround = (page: Page) => page.evaluate(() => window.__niv.round as ShapesRound | null);

async function intoShapes(page: Page) {
  await ready(page);
  const t = await Touch.on(page);
  await openGame(page, t, "shapes");
  await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "shapes");
  await page.waitForTimeout(480); // the tray's slide in
  return t;
}

/** Waits for the round after `seq` and for its tray to stop moving. */
async function nextRound(page: Page, seq: number) {
  await page.waitForFunction((s) => ((window.__niv.round as { seq: number } | null)?.seq ?? -1) > s, seq);
  await page.waitForTimeout(480);
  return (await sround(page)) as ShapesRound;
}

async function jump(page: Page, n: number) {
  const before = (await sround(page))!.seq;
  await page.evaluate((count) => window.__niv.shapes?.jump(count), n);
  return nextRound(page, before);
}

/** Distance between the middle of a gem and the middle of its cut out. */
async function offBy(page: Page, s: string) {
  const g = await centre(page, gem(s));
  const c = await centre(page, slot(s));
  return Math.hypot(g.x - c.x, g.y - c.y);
}

test.describe("Milestone 3: Wayfinder's Ocean Shapes", () => {
  test("layout: two cut outs on the sail, two gems of 80 px or more inside the play band", async ({ page }) => {
    await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    expect(r.gems).toHaveLength(2);
    expect([...r.slots].sort()).toEqual([...r.gems].sort());
    await expect(page.locator(".shape-slot")).toHaveCount(2);
    const m = await page.evaluate(() => ({
      vw: window.innerWidth,
      vh: window.innerHeight,
      gems: [...document.querySelectorAll<HTMLElement>(".shape-gem")].map((el) => el.getBoundingClientRect().toJSON()),
      slots: [...document.querySelectorAll<HTMLElement>(".shape-slot")].map((el) => el.getBoundingClientRect().toJSON()),
      gate: document.querySelector(".gate")!.getBoundingClientRect().toJSON(),
    }));
    for (const g of m.gems) {
      expect(g.width).toBeGreaterThanOrEqual(80);
      expect(g.height).toBeGreaterThanOrEqual(80);
      expect(g.top).toBeGreaterThanOrEqual(50);
      expect(g.bottom).toBeLessThanOrEqual(m.vh - 70);
      expect(g.left).toBeGreaterThanOrEqual(14);
      expect(g.right).toBeLessThanOrEqual(m.vw - 14);
    }
    expect(m.gems[1]!.left - m.gems[0]!.right).toBeGreaterThanOrEqual(12);
    for (const s of m.slots) {
      expect(s.width).toBeGreaterThanOrEqual(80);
      // The sail sits clear of the gate, and well above the gems.
      expect(s.top).toBeGreaterThanOrEqual(m.gate.bottom);
      expect(s.bottom).toBeLessThan(m.gems[0]!.top - 100);
    }
    await page.screenshot({ path: shot("m3-shapes") });
  });

  test("a round completes by taps alone, and three rounds in there are three gems", async ({ page }) => {
    const t = await intoShapes(page);
    let r = (await sround(page)) as ShapesRound;
    for (let i = 0; i < 3; i++) {
      expect(r.gems, `round ${i}`).toHaveLength(2);
      for (const [k, s] of r.gems.entries()) {
        const before = await niv<number>(page, "notesPlayed");
        const g = await centre(page, gem(s));
        await t.tap(g.x, g.y);
        const now = (await sround(page)) as ShapesRound;
        expect(now.placed).toEqual(r.gems.slice(0, k + 1));
        expect(await niv<number>(page, "notesPlayed")).toBeGreaterThan(before);
        expect(await niv<string>(page, "lastSpoken")).toBe(NAME[s]);
        await expect(page.locator(slot(s))).toHaveAttribute("data-filled", "true");
        await expect.poll(() => offBy(page, s)).toBeLessThan(3); // it flew into its own cut out
      }
      expect((await sround(page))!.complete).toBe(true);
      await expect(page.locator(".shapes-sail")).toHaveAttribute("data-lit", "true");
      await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Well done!");
      r = await nextRound(page, r.seq);
    }
    expect(r.gems).toHaveLength(3);
    await expect(page.locator(".shape-slot")).toHaveCount(3);
    await expect(page.locator(".shapes-sail")).toHaveAttribute("data-lit", "false");
  });

  test("a slow hold that lifts within 16 px still flies the gem home", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const s = r.gems[0]!;
    const g = await centre(page, gem(s));
    await t.down(1, g.x, g.y);
    await page.waitForTimeout(900);
    expect((await sround(page))!.held).toBe(1);
    await t.move(1, g.x + 9, g.y + 8);
    await t.up(1);
    const now = (await sround(page)) as ShapesRound;
    expect(now.placed).toEqual([s]);
    expect(now.held).toBe(0);
    await expect.poll(() => offBy(page, s)).toBeLessThan(3);
  });

  test("a round completes by drags: a near miss returns, a wrong cut out returns, then each gem snaps home", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const [a, b] = r.gems as [string, string];
    const home = await centre(page, gem(a));
    const own = await centre(page, slot(a));
    const other = await centre(page, slot(b));
    const away = own.x < other.x ? -1 : 1; // the side of its own cut out that faces away from the other one

    // Near miss: let go well short of the sail. The gem floats back and nothing is placed.
    await swipe(t, 1, home.x, home.y, home.x, (home.y + own.y) / 2 + 40);
    expect((await sround(page))!.placed).toEqual([]);
    expect((await sround(page))!.returns).toBe(1);
    await expect.poll(async () => Math.hypot((await centre(page, gem(a))).x - home.x, (await centre(page, gem(a))).y - home.y)).toBeLessThan(2);

    // Wrong cut out: dropped on the far half of the other gem's place. It returns too.
    const before = await niv<number>(page, "notesPlayed");
    await swipe(t, 1, home.x, home.y, other.x - away * 20, other.y + 22);
    expect((await sround(page))!.placed).toEqual([]);
    expect((await sround(page))!.returns).toBe(2);
    await expect(page.locator(slot(b))).not.toHaveAttribute("data-filled", "true");
    await expect.poll(async () => Math.hypot((await centre(page, gem(a))).x - home.x, (await centre(page, gem(a))).y - home.y)).toBeLessThan(2);
    expect(await niv<number>(page, "notesPlayed")).toBe(before); // it floats back quietly

    // While dragging, only its own cut out glows, and the gem rides above the finger.
    await t.down(1, home.x, home.y);
    for (let i = 1; i <= 8; i++) await t.move(1, home.x, home.y - i * 10);
    await expect(page.locator(slot(a))).toHaveAttribute("data-glow", "true");
    await expect(page.locator(slot(b))).not.toHaveAttribute("data-glow", "true");
    const riding = await centre(page, gem(a));
    expect(riding.y).toBeLessThan(home.y - 80 - 10);
    // Magnetic snap: let go beside the cut out, outside it but within 32 px.
    for (let i = 1; i <= 10; i++) await t.move(1, home.x + ((own.x + away * 64 - home.x) * i) / 10, home.y - 80 + ((own.y + 22 - (home.y - 80)) * i) / 10);
    await t.up(1);
    expect((await sround(page))!.placed).toEqual([a]);
    await expect(page.locator(slot(a))).not.toHaveAttribute("data-glow", "true");
    await expect.poll(() => offBy(page, a)).toBeLessThan(3);
    expect(await niv<string>(page, "lastSpoken")).toBe(NAME[a]);

    // The second gem is dragged straight in. The round completes.
    const home2 = await centre(page, gem(b));
    await swipe(t, 1, home2.x, home2.y, other.x, other.y + 22);
    const done = (await sround(page)) as ShapesRound;
    expect(done.placed).toEqual([a, b]);
    expect(done.complete).toBe(true);
    expect((await nextRound(page, r.seq)).seq).toBe(r.seq + 1);
  });

  test("a cancelled touch always returns the gem", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const s = r.gems[0]!;
    const home = await centre(page, gem(s));
    const own = await centre(page, slot(s));
    await t.down(1, home.x, home.y);
    for (let i = 1; i <= 10; i++) await t.move(1, home.x + ((own.x - home.x) * i) / 10, home.y + ((own.y + 22 - home.y) * i) / 10);
    await t.cancel(1); // right over its own cut out
    await expect.poll(async () => (await sround(page))!.held).toBe(0);
    expect((await sround(page))!.placed).toEqual([]);
    await expect.poll(async () => Math.hypot((await centre(page, gem(s))).x - home.x, (await centre(page, gem(s))).y - home.y)).toBeLessThan(2);
    // And it can be picked up again straight away.
    await t.tap(home.x, home.y);
    expect((await sround(page))!.placed).toEqual([s]);
  });

  test("two fingers move two gems at once, a second finger cannot take a held gem, and the round ends once", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const [a, b] = r.gems as [string, string];
    const ga = await centre(page, gem(a));
    const gb = await centre(page, gem(b));
    const sa = await centre(page, slot(a));
    const sb = await centre(page, slot(b));
    await t.down(1, ga.x, ga.y);
    await t.down(3, ga.x + 10, ga.y + 10); // a second finger on the same gem owns nothing
    expect((await sround(page))!.held).toBe(1);
    await t.up(3);
    expect((await sround(page))!.placed).toEqual([]);
    await t.down(2, gb.x, gb.y);
    expect((await sround(page))!.held).toBe(2);
    for (let i = 1; i <= 10; i++) {
      await t.move(1, ga.x + ((sa.x - ga.x) * i) / 10, ga.y + ((sa.y + 22 - ga.y) * i) / 10);
      await t.move(2, gb.x + ((sb.x - gb.x) * i) / 10, gb.y + ((sb.y + 22 - gb.y) * i) / 10);
    }
    await t.up(1);
    await t.up(2);
    const done = (await sround(page)) as ShapesRound;
    expect([...done.placed].sort()).toEqual([a, b].sort());
    expect(done.complete).toBe(true);
    const next = await nextRound(page, r.seq);
    await page.waitForTimeout(1900); // a second completion would move the round on again
    expect(next.seq).toBe(r.seq + 1);
    expect((await sround(page))!.seq).toBe(r.seq + 1);
  });

  test("after five idle seconds the next gem gives a gentle hint, then its cut out glows, and a tap clears it", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const s = r.gems[0]!;
    expect(r.hint).toBe(0);
    const before = await niv<number>(page, "notesPlayed");
    await expect.poll(async () => (await sround(page))!.hint, { timeout: 8000 }).toBe(1);
    await expect(page.locator(gem(s))).toHaveAttribute("data-hint", "1");
    expect(await niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(before + 3); // the melodic giggle
    await expect.poll(async () => (await sround(page))!.hint, { timeout: 8000 }).toBe(2);
    await expect(page.locator(slot(s))).toHaveAttribute("data-hint", "2");
    const g = await centre(page, gem(s));
    await t.tap(g.x, g.y);
    expect((await sround(page))!.hint).toBe(0);
    await expect(page.locator("[data-hint]")).toHaveCount(0);
  });

  test("three taps on the water bring the hint early", async ({ page }) => {
    const t = await intoShapes(page);
    const size = page.viewportSize()!;
    for (let i = 0; i < 3; i++) await t.tap(60 + i * 30, Math.round(size.height * 0.52));
    // Hints wait for the voice to finish, then this one comes at once, well before the five idle seconds.
    await expect.poll(async () => (await sround(page))!.hint, { timeout: 3000 }).toBe(1);
  });

  test("edge palm: play carries on with a thumb resting on the edge, and a touch that starts on the edge moves nothing", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    await t.down(7, 3, 600); // a palm on the left edge, held throughout
    await t.down(8, 387, 640); // and one on the right
    const [a, b] = r.gems as [string, string];
    const ga = await centre(page, gem(a));
    await t.tap(ga.x, ga.y, 1);
    expect((await sround(page))!.placed).toEqual([a]);
    // A stroke that begins in the inert edge strip and slides over the last gem picks nothing up.
    const gb = await centre(page, gem(b));
    await swipe(t, 2, 5, gb.y, gb.x, gb.y);
    expect((await sround(page))!.placed).toEqual([a]);
    expect((await sround(page))!.held).toBe(0);
    const sb = await centre(page, slot(b));
    await swipe(t, 2, gb.x, gb.y, sb.x, sb.y + 22);
    expect((await sround(page))!.complete).toBe(true);
    await t.up(7);
    await t.up(8);
  });

  test("a gate hold returns to the map and ends the round, and play carries on during the hold", async ({ page }) => {
    const t = await intoShapes(page);
    const r = (await sround(page)) as ShapesRound;
    const gate = await centre(page, ".gate");
    await t.down(9, gate.x, gate.y);
    const g = await centre(page, gem(r.gems[0]!));
    await t.tap(g.x, g.y, 1);
    expect((await sround(page))!.placed).toEqual([r.gems[0]!]);
    await t.up(9);
    await holdGate(page, t);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    expect(await niv<unknown>(page, "round")).toBeNull();
    await settle(page);
    await expect(page.locator(".shapes")).toHaveCount(0);
    expect(await page.evaluate(() => window.__niv.shapes)).toBeNull();
  });

  test("calm budget: three idle movers, no filters, eight sparkles at most, a celebration of about 1.2 s", async ({ page }) => {
    const t = await intoShapes(page);
    const m = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>("*")];
      return {
        loops: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
        svgFilters: document.querySelectorAll("filter, feTurbulence, feGaussianBlur, mask").length,
        cssFilters: all.filter((el) => getComputedStyle(el).filter !== "none" || getComputedStyle(el).backdropFilter !== "none").length,
        sparkles: document.querySelectorAll(".cove-sparkle").length,
      };
    });
    expect(m.loops).toBe(3);
    expect(m.svgFilters).toBe(0);
    expect(m.cssFilters).toBe(0);
    expect(m.sparkles).toBeLessThanOrEqual(8);
    const r = (await sround(page)) as ShapesRound;
    const first = await centre(page, gem(r.gems[0]!));
    await t.tap(first.x, first.y);
    const last = await centre(page, gem(r.gems[1]!));
    const started = Date.now();
    await t.tap(last.x, last.y);
    await expect.poll(async () => (await sround(page))?.seq, { intervals: [25], timeout: 4000 }).toBe(r.seq + 1);
    const took = Date.now() - started;
    expect(took).toBeGreaterThan(1200);
    expect(took).toBeLessThan(2000); // 0.4 s for the gem to land, then 1.2 s
  });

  test("375 x 667: three gems and three cut outs keep their size inside the play band", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const t = await intoShapes(page);
    const r = await jump(page, 3);
    expect(r.gems).toHaveLength(3);
    const m = await page.evaluate(() => ({
      gems: [...document.querySelectorAll<HTMLElement>(".shape-gem")].map((el) => el.getBoundingClientRect().toJSON()),
      slots: [...document.querySelectorAll<HTMLElement>(".shape-slot")].map((el) => el.getBoundingClientRect().toJSON()),
    }));
    expect(m.gems).toHaveLength(3);
    for (const g of [...m.gems, ...m.slots]) {
      expect(g.width).toBeGreaterThanOrEqual(80);
      expect(g.height).toBeGreaterThanOrEqual(80);
      expect(g.top).toBeGreaterThanOrEqual(50);
      expect(g.bottom).toBeLessThanOrEqual(667 - 70);
      expect(g.left).toBeGreaterThanOrEqual(14);
      expect(g.right).toBeLessThanOrEqual(375 - 14);
    }
    for (let i = 1; i < 3; i++) expect(m.gems[i]!.left - m.gems[i - 1]!.right).toBeGreaterThanOrEqual(12);
    await page.screenshot({ path: shot("m3-shapes-375") });
    for (const s of r.gems) {
      const g = await centre(page, gem(s));
      await t.tap(g.x, g.y);
    }
    expect((await sround(page))!.complete).toBe(true);
  });
});
