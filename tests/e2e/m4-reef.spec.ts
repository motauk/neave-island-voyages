import type { Page } from "@playwright/test";
import { centre, expect, holdGate, niv, openGame, ready, settle, swipe, test, Touch } from "./helpers";

interface ReefRound {
  game: "reef";
  mode: "free" | "follow";
  notes: number[];
  counts: number[];
  total: number;
  target: number | null;
  followed: number;
  bobs: number;
  hint: number;
}

const shell = (i: number) => `.reef-shell[data-note="${i}"]`;
const shot = (name: string) => `tests/e2e/screenshots/${name}.png`;
const rround = (page: Page) => page.evaluate(() => window.__niv.round as ReefRound | null);
const notes = async (page: Page) => (await rround(page))!.notes;

async function intoReef(page: Page, follow = false) {
  if (follow) await page.addInitScript(() => window.localStorage.setItem("niv.settings.v1", JSON.stringify({ followTidey: true })));
  await ready(page);
  const t = await Touch.on(page);
  await openGame(page, t, "reef");
  await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "reef");
  return t;
}

const boxes = (page: Page) =>
  page.evaluate(() => ({
    vw: window.innerWidth,
    vh: window.innerHeight,
    shells: [...document.querySelectorAll<HTMLElement>(".reef-shell")].map((el) => ({ note: Number(el.dataset.note), row: el.dataset.row ?? "", ...el.getBoundingClientRect().toJSON() })) as {
      note: number;
      row: string;
      left: number;
      top: number;
      right: number;
      bottom: number;
      width: number;
      height: number;
    }[],
  }));

/** The browser reports sizes through a transform matrix, so 80 px can read as 79.99999. */
const EPS = 0.01;

function checkLayout(m: Awaited<ReturnType<typeof boxes>>) {
  expect(m.shells.map((s) => s.note)).toEqual([0, 1, 2, 3, 4]);
  expect(m.shells.map((s) => s.row)).toEqual(["low", "high", "low", "high", "low"]);
  const mid = m.shells.map((s) => ({ x: s.left + s.width / 2, y: s.top + s.height / 2 }));
  for (const s of m.shells) {
    expect(s.width, `shell ${s.note} width`).toBeGreaterThanOrEqual(80 - EPS);
    expect(s.height, `shell ${s.note} height`).toBeGreaterThanOrEqual(80 - EPS);
    expect(s.top, `shell ${s.note} top`).toBeGreaterThanOrEqual(50 - EPS);
    expect(s.bottom, `shell ${s.note} bottom`).toBeLessThanOrEqual(m.vh - 70 + EPS);
    expect(s.left, `shell ${s.note} left`).toBeGreaterThanOrEqual(14 - EPS);
    expect(s.right, `shell ${s.note} right`).toBeLessThanOrEqual(m.vw - 14 + EPS);
  }
  // Low note on the left, high note on the right, and a true zig zag.
  for (let i = 1; i < mid.length; i++) expect(mid[i]!.x).toBeGreaterThan(mid[i - 1]!.x);
  expect(mid[0]!.y).toBeCloseTo(mid[2]!.y, 1);
  expect(mid[2]!.y).toBeCloseTo(mid[4]!.y, 1);
  expect(mid[1]!.y).toBeCloseTo(mid[3]!.y, 1);
  expect(mid[0]!.y).toBeGreaterThan(mid[1]!.y);
  // Round shells: 80 px across plus a 12 px gap is 92 px between any two centres.
  for (let i = 0; i < mid.length; i++) {
    for (let j = i + 1; j < mid.length; j++) expect(Math.hypot(mid[i]!.x - mid[j]!.x, mid[i]!.y - mid[j]!.y), `${i} to ${j}`).toBeGreaterThanOrEqual(92 - EPS);
  }
  // Centred on the screen.
  expect(Math.abs(m.shells[0]!.left - (m.vw - m.shells[4]!.right))).toBeLessThanOrEqual(1);
}

test.describe("Milestone 4: Rhythm of the Reef", () => {
  test("layout: five shells in a zig zag, 80 px or more, 92 px apart, inside the play band", async ({ page }) => {
    await intoReef(page);
    const r = (await rround(page)) as ReefRound;
    expect(r.mode).toBe("free");
    expect(r.target).toBeNull();
    await expect(page.locator(".reef-guide")).toHaveCount(0);
    await expect(page.locator(".reef-shell")).toHaveCount(5);
    checkLayout(await boxes(page));
    // The gate stays clear of every shell.
    const gate = (await centre(page, ".gate")).box;
    for (const s of (await boxes(page)).shells) expect(s.top - (gate.y + gate.height)).toBeGreaterThanOrEqual(12);
    await page.waitForTimeout(700);
    await page.screenshot({ path: shot("m4-reef") });
  });

  test("tapping each shell plays exactly one note, on the way down", async ({ page }) => {
    const t = await intoReef(page);
    for (let i = 0; i < 5; i++) {
      const before = await niv<number>(page, "notesPlayed");
      const c = await centre(page, shell(i));
      await t.down(1, c.x, c.y);
      // Before the finger lifts.
      expect(await niv<number>(page, "notesPlayed"), `shell ${i}`).toBe(before + 1);
      await expect(page.locator(shell(i))).toHaveAttribute("data-lit", "true");
      await t.up(1);
      expect(await niv<number>(page, "notesPlayed"), `shell ${i} after lift`).toBe(before + 1);
      await expect(page.locator(shell(i))).toHaveAttribute("data-lit", "false");
    }
    const r = (await rround(page)) as ReefRound;
    expect(r.notes).toEqual([0, 1, 2, 3, 4]);
    expect(r.counts).toEqual([1, 1, 1, 1, 1]);
    expect(await niv<number>(page, "ripples")).toBe(0); // a shell answers with its note, not a ripple
  });

  test("a finger slid across plays all five in order, both ways", async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    let before = await niv<number>(page, "notesPlayed");
    await swipe(t, 1, a.x, a.y, b.x, a.y, 16);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 5);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);

    before = await niv<number>(page, "notesPlayed");
    await swipe(t, 1, b.x, b.y, a.x, b.y, 16);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 5);
    expect((await notes(page)).slice(5)).toEqual([4, 3, 2, 1, 0]);
  });

  test("a very fast swipe never skips a shell, and a wavy one never repeats", async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    const hi = await centre(page, shell(1));
    // Two reports only: down on the first shell, then straight to the last.
    await swipe(t, 1, a.x, a.y, b.x, hi.y, 1);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);

    // A slow wavy line back, wobbling a few px sideways at every step.
    const before = await niv<number>(page, "notesPlayed");
    await t.down(1, b.x, b.y);
    for (let i = 1; i <= 40; i++) {
      const x = b.x + ((a.x - b.x) * i) / 40 + (i % 2 === 0 ? 4 : -4);
      await t.move(1, x, b.y + Math.sin(i / 3) * 30);
    }
    await t.move(1, a.x, a.y);
    await t.up(1);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 5);
    expect((await notes(page)).slice(5)).toEqual([4, 3, 2, 1, 0]);
  });

  test("a finger that wobbles on one shell plays one note", async ({ page }) => {
    const t = await intoReef(page);
    const c = await centre(page, shell(2));
    const before = await niv<number>(page, "notesPlayed");
    await t.down(1, c.x, c.y);
    for (const [dx, dy] of [[5, 3], [-6, -4], [9, 8], [-10, 6], [12, -9], [-12, 2], [0, 0]] as const) await t.move(1, c.x + dx, c.y + dy);
    await t.up(1);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 1);
    expect(await notes(page)).toEqual([2]);
    // Down on the very edge of a shell, where it hangs over the next column: still one note.
    const first = await centre(page, shell(0));
    await t.down(1, first.x + 36, first.y);
    await t.move(1, first.x + 38, first.y + 1);
    await t.move(1, first.x + 35, first.y - 1);
    await t.up(1);
    expect(await notes(page)).toEqual([2, 0]);
  });

  test("two fingers on two shells both sound, and the canoe gives one bob for the chord", async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(3));
    const before = await niv<number>(page, "notesPlayed");
    await t.down(1, a.x, a.y);
    await t.down(2, b.x, b.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 2);
    expect(await niv<number>(page, "voices")).toBeGreaterThanOrEqual(2);
    await expect(page.locator(shell(0))).toHaveAttribute("data-lit", "true");
    await expect(page.locator(shell(3))).toHaveAttribute("data-lit", "true");
    let r = (await rround(page)) as ReefRound;
    expect(r.notes).toEqual([0, 3]);
    expect(r.bobs).toBe(1);
    // Each finger then slides its own way.
    const c = await centre(page, shell(1));
    const d = await centre(page, shell(4));
    await t.move(1, c.x, a.y);
    await t.move(2, d.x, b.y);
    r = (await rround(page)) as ReefRound;
    expect(r.notes).toEqual([0, 3, 1, 4]);
    await t.up(1);
    await t.up(2);
    expect((await rround(page))!.total).toBe(4);
  });

  test("mashing all five shells keeps to eight voices and never errors", async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    for (let k = 0; k < 4; k++) {
      await swipe(t, 1, a.x, a.y, b.x, a.y, 5);
      await swipe(t, 1, b.x, b.y, a.x, b.y, 5);
    }
    expect((await rround(page))!.total).toBe(40);
    expect(await niv<number>(page, "voices")).toBeLessThanOrEqual(8);
    expect(await niv<string>(page, "audioState")).toBe("running");
  });

  test("edge palm: the reef plays with thumbs resting on both edges, and a slide that starts on the edge plays nothing", async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await t.down(7, 4, a.y);
    await t.down(8, 386, b.y - 30);
    expect((await rround(page))!.total).toBe(0);
    // The resting thumbs shuffle about: still nothing.
    await t.move(7, 9, a.y + 14);
    await t.move(8, 380, b.y - 10);
    expect((await rround(page))!.total).toBe(0);
    // A playing finger still gets all five.
    await swipe(t, 1, a.x, a.y, b.x, a.y, 12);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);
    const c = await centre(page, shell(2));
    await t.tap(c.x, c.y, 1);
    expect((await notes(page)).at(-1)).toBe(2);
    // A palm that lands on the edge strip and rolls right across the reef owns nothing.
    const before = (await rround(page))!.total;
    await swipe(t, 2, 5, a.y, b.x, a.y, 10);
    expect((await rround(page))!.total).toBe(before);
    await t.up(7);
    await t.up(8);
  });

  test("a cancelled touch stops playing, and the next touch starts fresh", { tag: "@timing" }, async ({ page }) => {
    const t = await intoReef(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await t.down(1, a.x, a.y);
    await t.move(1, a.x + 70, a.y);
    expect(await notes(page)).toEqual([0, 1]);
    await t.cancel(1);
    await t.tap(b.x, b.y, 1);
    expect(await notes(page)).toEqual([0, 1, 4]);
  });

  test("after five quiet seconds one shell gives a gentle hint, then glows, and a note clears it", async ({ page }) => {
    const t = await intoReef(page);
    const c = await centre(page, shell(0));
    await t.tap(c.x, c.y);
    // Shell 0 has played, so the quietest is shell 1.
    await expect.poll(async () => (await rround(page))!.hint, { timeout: 9000 }).toBe(1);
    await expect(page.locator(shell(1))).toHaveAttribute("data-hint", "1");
    await expect(page.locator("[data-hint]")).toHaveCount(1);
    await expect.poll(async () => (await rround(page))!.hint, { timeout: 9000 }).toBe(2);
    await expect(page.locator(shell(1))).toHaveAttribute("data-hint", "2");
    const d = await centre(page, shell(3));
    await t.tap(d.x, d.y);
    expect((await rround(page))!.hint).toBe(0);
    await expect(page.locator("[data-hint]")).toHaveCount(0);
  });

  test("follow Tidey: one shell glows, the others still play, and playing the glowing one moves Tidey on", async ({ page }) => {
    const t = await intoReef(page, true);
    let r = (await rround(page)) as ReefRound;
    expect(r.mode).toBe("follow");
    expect(r.target).toBe(0);
    await expect(page.locator(".reef")).toHaveAttribute("data-mode", "follow");
    await expect(page.locator(".reef-guide")).toHaveCount(1);
    await expect(page.locator('.reef-shell[data-follow="true"]')).toHaveCount(1);
    await expect(page.locator(shell(0))).toHaveAttribute("data-follow", "true");
    checkLayout(await boxes(page));
    await page.waitForTimeout(700);
    await page.screenshot({ path: shot("m4-reef-follow") });

    // Tidey sits just above the glowing shell.
    const over = async (i: number) => {
      const g = await centre(page, ".reef-guide-art");
      const s = await centre(page, shell(i));
      return { dx: Math.abs(g.x - s.x), above: s.box.y - g.y };
    };
    let where = await over(0);
    expect(where.dx).toBeLessThan(3);
    expect(where.above).toBeGreaterThan(0);

    // Another shell plays as normal and nothing is wrong.
    const other = await centre(page, shell(3));
    const before = await niv<number>(page, "notesPlayed");
    await t.tap(other.x, other.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 1);
    r = (await rround(page)) as ReefRound;
    expect(r.target).toBe(0);
    expect(r.followed).toBe(0);

    // The glowing shell moves the glow on, up the reef and back down.
    const walk = [0, 1, 2, 3, 4, 3, 2];
    for (const [k, i] of walk.entries()) {
      expect((await rround(page))!.target).toBe(i);
      const c = await centre(page, shell(i));
      await t.tap(c.x, c.y);
      expect((await rround(page))!.followed).toBe(k + 1);
      await expect(page.locator(shell(i))).toHaveAttribute("data-follow", "false");
    }
    await expect(page.locator(shell(1))).toHaveAttribute("data-follow", "true");
    await page.waitForTimeout(480);
    where = await over(1);
    expect(where.dx).toBeLessThan(3);

    // The last shell of the lap: a short thank you, then round again from the start.
    const last = await centre(page, shell(1));
    await t.tap(last.x, last.y);
    await expect.poll(() => niv<string>(page, "lastSpoken"), { timeout: 2000 }).toBe("Well done!");
    expect((await rround(page))!.target).toBe(0);
    expect((await rround(page))!.followed).toBe(8);
  });

  test("follow Tidey: a slide across counts too, and the hint points at the glowing shell", async ({ page }) => {
    const t = await intoReef(page, true);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await swipe(t, 1, a.x, a.y, b.x, a.y, 12);
    const r = (await rround(page)) as ReefRound;
    expect(r.notes).toEqual([0, 1, 2, 3, 4]);
    expect(r.followed).toBe(5);
    expect(r.target).toBe(3);
    await expect.poll(async () => (await rround(page))!.hint, { timeout: 9000 }).toBe(1);
    await expect(page.locator(shell(3))).toHaveAttribute("data-hint", "1");
  });

  test("a gate hold returns to the map and ends the game, and the reef plays during the hold", async ({ page }) => {
    const t = await intoReef(page);
    const gate = await centre(page, ".gate");
    await t.down(9, gate.x, gate.y);
    const c = await centre(page, shell(4));
    await t.tap(c.x, c.y, 1);
    expect((await rround(page))!.total).toBe(1);
    await t.up(9);
    await holdGate(page, t);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    expect(await niv<unknown>(page, "round")).toBeNull();
    await settle(page);
    await expect(page.locator(".reef")).toHaveCount(0);
    // A stray move after leaving plays nothing and throws nothing.
    const before = await niv<number>(page, "notesPlayed");
    await swipe(t, 1, 200, 330, 240, 330, 4);
    expect(await niv<number>(page, "notesPlayed")).toBeLessThanOrEqual(before + 1); // the plip on the water
  });

  test("calm budget: three idle movers, no filters, a few pooled bubbles, shells still until played", async ({ page }) => {
    const t = await intoReef(page);
    await page.waitForTimeout(700);
    const measure = () =>
      page.evaluate(() => {
        const all = [...document.querySelectorAll<HTMLElement>("*")];
        const running = document.getAnimations().filter((a) => a.playState === "running");
        return {
          loops: running.filter((a) => a.effect?.getTiming().iterations === Infinity).length,
          running: running.length,
          longest: Math.max(0, ...running.filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => Number(a.effect?.getComputedTiming().endTime))),
          svgFilters: document.querySelectorAll("filter, feTurbulence, feGaussianBlur, mask").length,
          cssFilters: all.filter((el) => getComputedStyle(el).filter !== "none" || getComputedStyle(el).backdropFilter !== "none").length,
          bubbles: document.querySelectorAll(".reef-bubble").length,
          sparkles: document.querySelectorAll(".cove-sparkle").length,
          nodes: all.length,
        };
      });
    const idle = await measure();
    expect(idle.loops).toBe(3);
    expect(idle.running).toBe(3);
    expect(idle.svgFilters).toBe(0);
    expect(idle.cssFilters).toBe(0);
    expect(idle.bubbles).toBeLessThanOrEqual(12);
    expect(idle.sparkles).toBeLessThanOrEqual(8);

    // A chord of two: movement is short, small, and adds no elements.
    const a = await centre(page, shell(1));
    const b = await centre(page, shell(3));
    await t.down(1, a.x, a.y);
    await t.down(2, b.x, b.y);
    const busy = await measure();
    expect(busy.loops).toBe(3);
    expect(busy.longest).toBeLessThanOrEqual(1200);
    expect(busy.nodes).toBe(idle.nodes);
    await t.up(1);
    await t.up(2);
    // The shells themselves never move: only the picture inside pulses.
    const still = await centre(page, shell(1));
    expect(still.x).toBeCloseTo(a.x, 1);
    expect(still.y).toBeCloseTo(a.y, 1);
    await page.waitForTimeout(1300);
    expect((await measure()).running).toBe(3);
  });

  test("reduced motion: the reef still plays, with no bubbles and no bobbing", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const t = await intoReef(page);
    await settle(page);
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await swipe(t, 1, a.x, a.y, b.x, a.y, 10);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);
    expect(await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && x.effect?.getTiming().iterations !== Infinity && !(x instanceof CSSTransition)).length)).toBe(0);
  });

  test("375 x 667: the zig zag tightens, keeps its gaps and still plays in order", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const t = await intoReef(page);
    const m = await boxes(page);
    checkLayout(m);
    expect(m.shells[1]!.left - m.shells[0]!.left).toBeCloseTo(66, 1); // positions land on half pixels at this width
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await swipe(t, 1, a.x, a.y, b.x, a.y, 12);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);
    for (let i = 0; i < 5; i++) {
      const c = await centre(page, shell(i));
      await t.tap(c.x, c.y);
    }
    expect((await notes(page)).slice(5)).toEqual([0, 1, 2, 3, 4]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: shot("m4-reef-375") });
  });

  test("landscape does not break: five shells on screen, in order", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    const t = await intoReef(page);
    const m = await boxes(page);
    for (const s of m.shells) {
      expect(s.top).toBeGreaterThanOrEqual(50);
      expect(s.bottom).toBeLessThanOrEqual(390 - 70);
      expect(s.right).toBeLessThanOrEqual(844 - 14);
    }
    const a = await centre(page, shell(0));
    const b = await centre(page, shell(4));
    await swipe(t, 1, a.x, a.y, b.x, a.y, 12);
    expect(await notes(page)).toEqual([0, 1, 2, 3, 4]);
  });
});
