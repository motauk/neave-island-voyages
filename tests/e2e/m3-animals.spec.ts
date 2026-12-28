import type { Page } from "@playwright/test";
import { centre, expect, holdGate, niv, openGame, ready, settle, test, Touch } from "./helpers";

interface AnimalsRound {
  game: "animals";
  mode: "explore" | "find";
  seq: number;
  target: string | null;
  taps: Record<string, number>;
  last: string | null;
  found: boolean;
  complete: boolean;
  hint: number;
}

const ORDER = ["turtle", "dolphin", "whale", "parrot", "crab", "piglet"] as const;
const NAME: Record<string, string> = { turtle: "Turtle", dolphin: "Dolphin", whale: "Whale", parrot: "Parrot", crab: "Crab", piglet: "Piglet" };
const friend = (id: string) => `.friend[data-friend="${id}"]`;
const shot = (name: string) => `tests/e2e/screenshots/${name}.png`;
const around = (page: Page) => page.evaluate(() => window.__niv.round as AnimalsRound | null);

async function intoAnimals(page: Page, findMode = false) {
  if (findMode) await page.addInitScript(() => window.localStorage.setItem("niv.settings.v1", JSON.stringify({ findMode: true })));
  await ready(page);
  const t = await Touch.on(page);
  await openGame(page, t, "animals");
  await page.waitForFunction(() => (window.__niv.round as { game?: string } | null)?.game === "animals");
  return t;
}

const boxes = (page: Page) =>
  page.evaluate(() => ({
    vw: window.innerWidth,
    vh: window.innerHeight,
    friends: [...document.querySelectorAll<HTMLElement>(".friend")].map((el) => ({ id: el.dataset.friend ?? "", home: el.dataset.home ?? "", ...el.getBoundingClientRect().toJSON() })) as {
      id: string;
      home: string;
      left: number;
      top: number;
      right: number;
      bottom: number;
      width: number;
      height: number;
    }[],
    beachTop: document.querySelector(".animals-beach")!.getBoundingClientRect().top,
  }));

test.describe("Milestone 3: Island Animal Friends", () => {
  test("layout: two rows of three, each 96 px or more, water friends above the sand friends, inside the play band", async ({ page }) => {
    await intoAnimals(page);
    const r = (await around(page)) as AnimalsRound;
    expect(r.mode).toBe("explore");
    expect(r.target).toBeNull();
    await expect(page.locator(".animals-cue")).toHaveCount(0);
    const m = await boxes(page);
    expect(m.friends.map((f) => f.id)).toEqual([...ORDER]);
    for (const f of m.friends) {
      expect(f.width, f.id).toBeGreaterThanOrEqual(96);
      expect(f.height, f.id).toBeGreaterThanOrEqual(96);
      expect(f.top, f.id).toBeGreaterThanOrEqual(50);
      expect(f.bottom, f.id).toBeLessThanOrEqual(m.vh - 70);
      expect(f.left, f.id).toBeGreaterThanOrEqual(14);
      expect(f.right, f.id).toBeLessThanOrEqual(m.vw - 14);
    }
    const water = m.friends.slice(0, 3);
    const sand = m.friends.slice(3);
    expect(water.every((f) => f.home === "water" && f.top === water[0]!.top)).toBe(true);
    expect(sand.every((f) => f.home === "sand" && f.top === sand[0]!.top)).toBe(true);
    expect(sand[0]!.top - water[0]!.bottom).toBeGreaterThanOrEqual(12);
    for (const row of [water, sand]) for (let i = 1; i < 3; i++) expect(row[i]!.left - row[i - 1]!.right).toBeGreaterThanOrEqual(12);
    // Land friends stand on the sand. Water friends float mostly above the shore line.
    for (const f of sand) expect(f.top + f.height / 2).toBeGreaterThan(m.beachTop);
    for (const f of water) expect(f.top + f.height / 2).toBeLessThan(m.beachTop);
    await page.waitForTimeout(600);
    await page.screenshot({ path: shot("m3-animals") });
  });

  test("all six friends answer a tap with their call, their name and their own movement", async ({ page }) => {
    const t = await intoAnimals(page);
    for (const id of ORDER) {
      const before = await niv<number>(page, "notesPlayed");
      const f = await centre(page, friend(id));
      await t.tap(f.x, f.y);
      expect(await niv<number>(page, "notesPlayed"), id).toBeGreaterThan(before);
      await expect(page.locator(friend(id))).toHaveAttribute("data-acting", "true");
      await expect.poll(() => niv<string>(page, "lastSpoken"), { timeout: 2000 }).toBe(NAME[id]);
      const r = (await around(page)) as AnimalsRound;
      expect(r.last).toBe(id);
      expect(r.taps[id]).toBe(1);
      expect(r.complete).toBe(false);
      await expect(page.locator(friend(id))).toHaveAttribute("data-acting", "false", { timeout: 2500 });
    }
    expect(Object.values((await around(page))!.taps)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  test("choosing another friend cuts the first one short, and a mashed friend does not chatter", async ({ page }) => {
    const t = await intoAnimals(page);
    const whale = await centre(page, friend("whale"));
    const crab = await centre(page, friend("crab"));
    await t.tap(whale.x, whale.y);
    await page.waitForTimeout(300); // the whale is still singing and has not been named yet
    await t.tap(crab.x, crab.y);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Crab");
    await page.waitForTimeout(900);
    expect(await niv<string>(page, "lastSpoken")).toBe("Crab"); // the whale's name never arrives late
    // Six fast pats on one friend within about a third of a second.
    const pig = await centre(page, friend("piglet"));
    for (let i = 0; i < 6; i++) await t.tap(pig.x, pig.y, 1, 10);
    expect((await around(page))!.taps.piglet).toBeLessThanOrEqual(3);
    expect((await around(page))!.taps.piglet).toBeGreaterThanOrEqual(1);
  });

  test("two friends tapped at once both answer", async ({ page }) => {
    const t = await intoAnimals(page);
    const a = await centre(page, friend("turtle"));
    const b = await centre(page, friend("parrot"));
    const before = await niv<number>(page, "notesPlayed");
    await t.down(1, a.x, a.y);
    await t.down(2, b.x, b.y);
    const r = (await around(page)) as AnimalsRound;
    expect(r.taps.turtle).toBe(1);
    expect(r.taps.parrot).toBe(1);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 2);
    await expect(page.locator(friend("turtle"))).toHaveAttribute("data-acting", "true");
    await expect(page.locator(friend("parrot"))).toHaveAttribute("data-acting", "true");
    await expect(page.locator(friend("turtle"))).toHaveAttribute("data-pressed", "true");
    await t.up(1);
    await t.up(2);
    await expect(page.locator(friend("turtle"))).toHaveAttribute("data-pressed", "false");
  });

  test("explore mode: after five quiet seconds the quietest friend giggles and wiggles, and a tap clears it", async ({ page }) => {
    const t = await intoAnimals(page);
    const turtle = await centre(page, friend("turtle"));
    await t.tap(turtle.x, turtle.y); // so the dolphin is now the one not yet met
    const before = await niv<number>(page, "notesPlayed");
    await expect.poll(async () => (await around(page))!.hint, { timeout: 9000 }).toBe(1);
    await expect(page.locator(friend("dolphin"))).toHaveAttribute("data-hint", "1");
    await expect(page.locator("[data-hint]")).toHaveCount(1);
    expect(await niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(before + 3);
    const d = await centre(page, friend("dolphin"));
    await t.tap(d.x, d.y);
    expect((await around(page))!.hint).toBe(0);
    await expect(page.locator("[data-hint]")).toHaveCount(0);
  });

  test("find mode: the picture cue shows the friend, another friend answers kindly, the right friend completes the round", async ({ page }) => {
    const t = await intoAnimals(page, true);
    expect((await page.evaluate(() => window.__niv.settings)).findMode).toBe(true);
    const r = (await around(page)) as AnimalsRound;
    expect(r.mode).toBe("find");
    expect(ORDER).toContain(r.target);
    const target = r.target!;
    await expect(page.locator(".animals-cue")).toHaveAttribute("data-cue", target);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe(`Where is the ${target}?`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: shot("m3-animals-find") });

    // A different friend gives its normal friendly answer and does not finish the round.
    const other = ORDER.find((id) => id !== target)!;
    const o = await centre(page, friend(other));
    await t.tap(o.x, o.y);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe(NAME[other]);
    let now = (await around(page)) as AnimalsRound;
    expect(now.complete).toBe(false);
    expect(now.found).toBe(false);
    expect(now.taps[other]).toBe(1);
    await page.waitForTimeout(1500);
    expect((await around(page))!.seq).toBe(r.seq);

    // The right friend: its call, the chime and a short celebration, then a new friend to find.
    const notes = await niv<number>(page, "notesPlayed");
    const f = await centre(page, friend(target));
    await t.tap(f.x, f.y);
    now = (await around(page)) as AnimalsRound;
    expect(now.complete).toBe(true);
    expect(now.found).toBe(true);
    await expect(page.locator(friend(target))).toHaveAttribute("data-found", "true");
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Well done!");
    expect(await niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(notes + 3); // call, then two chime notes
    await page.waitForFunction((s) => ((window.__niv.round as { seq: number } | null)?.seq ?? -1) > s, r.seq);
    const next = (await around(page)) as AnimalsRound;
    expect(next.seq).toBe(r.seq + 1);
    expect(next.target).not.toBe(target);
    expect(next.complete).toBe(false);
    await expect(page.locator(".animals-cue")).toHaveAttribute("data-cue", next.target!);
    await expect(page.locator("[data-found]")).toHaveCount(0);
  });

  test("find mode hints: three taps elsewhere make the wanted friend giggle and wiggle, five more seconds make it glow", async ({ page }) => {
    const t = await intoAnimals(page, true);
    const r = (await around(page)) as AnimalsRound;
    const size = page.viewportSize()!;
    for (let i = 0; i < 3; i++) await t.tap(40 + i * 24, Math.round(size.height * 0.36));
    // Hints wait for the voice to finish.
    await expect.poll(async () => (await around(page))!.hint, { timeout: 3000 }).toBe(1);
    await expect(page.locator(friend(r.target!))).toHaveAttribute("data-hint", "1");
    await expect.poll(async () => (await around(page))!.hint, { timeout: 9000 }).toBe(2);
    await expect(page.locator(friend(r.target!))).toHaveAttribute("data-hint", "2");
  });

  test("edge palm: friends answer with thumbs resting on both edges, and a touch on the edge strip wakes nobody", async ({ page }) => {
    const t = await intoAnimals(page);
    await t.down(7, 3, 520);
    await t.down(8, 387, 560);
    const crab = await centre(page, friend("crab"));
    await t.tap(crab.x, crab.y, 1);
    expect((await around(page))!.taps.crab).toBe(1);
    await expect.poll(() => niv<string>(page, "lastSpoken")).toBe("Crab");
    const turtle = await centre(page, friend("turtle"));
    await t.tap(6, turtle.y, 2);
    await t.tap(384, turtle.y, 2);
    expect(Object.values((await around(page))!.taps).reduce((a, b) => a + b, 0)).toBe(1);
    await t.up(7);
    await t.up(8);
  });

  test("a gate hold returns to the map and ends the round, and friends answer during the hold", async ({ page }) => {
    const t = await intoAnimals(page);
    const gate = await centre(page, ".gate");
    await t.down(9, gate.x, gate.y);
    const whale = await centre(page, friend("whale"));
    await t.tap(whale.x, whale.y, 1);
    expect((await around(page))!.taps.whale).toBe(1);
    await t.up(9);
    await holdGate(page, t);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    expect(await niv<unknown>(page, "round")).toBeNull();
    await settle(page);
    await expect(page.locator(".animals")).toHaveCount(0);
  });

  test("calm budget: three idle movers, no filters, two moving parts or fewer per friend", async ({ page }) => {
    await intoAnimals(page);
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>("*")];
      return {
        loops: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
        running: document.getAnimations().filter((a) => a.playState === "running").length,
        svgFilters: document.querySelectorAll("filter, feTurbulence, feGaussianBlur, mask").length,
        cssFilters: all.filter((el) => getComputedStyle(el).filter !== "none" || getComputedStyle(el).backdropFilter !== "none").length,
        sparkles: document.querySelectorAll(".cove-sparkle").length,
      };
    });
    expect(m.loops).toBe(3);
    expect(m.running).toBe(3); // friends are still until they are tapped
    expect(m.svgFilters).toBe(0);
    expect(m.cssFilters).toBe(0);
    expect(m.sparkles).toBeLessThanOrEqual(8);
  });

  test("375 x 667: six friends keep their size inside the play band, and find mode still works", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const t = await intoAnimals(page, true);
    const m = await boxes(page);
    expect(m.friends).toHaveLength(6);
    for (const f of m.friends) {
      expect(f.width, f.id).toBeGreaterThanOrEqual(80);
      expect(f.height, f.id).toBeGreaterThanOrEqual(80);
      expect(f.top, f.id).toBeGreaterThanOrEqual(50);
      expect(f.bottom, f.id).toBeLessThanOrEqual(667 - 70);
      expect(f.left, f.id).toBeGreaterThanOrEqual(14);
      expect(f.right, f.id).toBeLessThanOrEqual(375 - 14);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot("m3-animals-find-375") });
    const r = (await around(page)) as AnimalsRound;
    const f = await centre(page, friend(r.target!));
    await t.tap(f.x, f.y);
    expect((await around(page))!.complete).toBe(true);
  });
});
