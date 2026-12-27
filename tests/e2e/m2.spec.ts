import { centre, expect, holdGate, jumpTo, niv, openGame, ready, round, settle, swipe, test, Touch, wake, type CoveRound } from "./helpers";

const HEX: Record<string, string> = { red: "#E5484D", orange: "#FF8A3D", yellow: "#FFC53D", green: "#3DBE6C", blue: "#3E7BFA", purple: "#8E5BD9" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const item = (i: number) => `.cove-round .cove-item[data-item="${i}"]`;
const shot = (name: string) => `tests/e2e/screenshots/${name}.png`;

async function intoCove(page: import("@playwright/test").Page) {
  await ready(page);
  const t = await Touch.on(page);
  await openGame(page, t, "cove");
  await page.waitForFunction(() => window.__niv.round !== null);
  await page.waitForTimeout(480);
  return t;
}

test.describe("Milestone 2: map hub", () => {
  test("the welcome wash shows Neave, and the first tap on an island unlocks sound and sails there in one touch", async ({ page }) => {
    await ready(page);
    await expect(page.locator(".welcome .welcome-art")).toBeVisible();
    expect(await niv<string>(page, "welcome")).toBe("show");
    expect(await niv<string>(page, "audioState")).toBe("locked");
    await page.screenshot({ path: shot("m2-welcome") });
    const t = await Touch.on(page);
    const island = await centre(page, '[data-island="cove"]');
    await t.tap(island.x, island.y);
    await expect.poll(() => niv<string>(page, "scene")).toBe("cove");
    await expect.poll(() => niv<string>(page, "audioState")).toBe("running");
    await expect.poll(() => niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(2);
    expect(await niv<string>(page, "lastSpoken")).toBe("Shells and colours!");
    await expect.poll(() => niv<string>(page, "welcome")).toBe("gone");
  });

  test("a first tap on plain water only dissolves the welcome", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    expect(await niv<string>(page, "scene")).toBe("map");
    expect(await niv<string>(page, "lastSpoken")).toBe("Hello Neave!");
    await expect(page.locator(".welcome")).toHaveCount(0);
    await page.waitForTimeout(700);
    await page.screenshot({ path: shot("m2-map") });
  });

  test("islands and gate are 80 px or more, 12 px apart, inside the play band, and only the picture bobs", async ({ page }) => {
    await ready(page);
    await wake(page, await Touch.on(page));
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-island], .gate")].map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.dataset.target ?? "", left: r.left, top: r.top, right: r.right, bottom: r.bottom, bob: el.dataset.bob ?? "" };
        }),
      );
    const a = await read();
    expect(a).toHaveLength(5);
    for (const r of a) {
      expect(r.right - r.left, `${r.id} width`).toBeGreaterThanOrEqual(80);
      expect(r.bottom - r.top, `${r.id} height`).toBeGreaterThanOrEqual(80);
      expect(r.top, `${r.id} top`).toBeGreaterThanOrEqual(50);
      expect(r.bottom, `${r.id} bottom`).toBeLessThanOrEqual(844 - 70);
    }
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        const p = a[i]!;
        const q = a[j]!;
        expect(Math.max(p.left - q.right, q.left - p.right, p.top - q.bottom, q.top - p.bottom), `${p.id} to ${q.id}`).toBeGreaterThanOrEqual(12);
      }
    }
    expect(a.filter((r) => r.bob === "true")).toHaveLength(1); // one island bobs at a time
    await page.waitForTimeout(1500);
    const b = await read();
    // The hit areas never move, only the picture inside.
    expect(b.map((r) => [r.left, r.top, r.right, r.bottom])).toEqual(a.map((r) => [r.left, r.top, r.right, r.bottom]));
  });

  test("the scene switch takes under 600 ms, leaves one scene, and does not grow the page", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    const timeSlide = () =>
      page.evaluate(() => {
        (window as unknown as { __slide: Promise<number> }).__slide = new Promise<number>((resolve) => {
          let t0 = 0;
          const tick = () => {
            const moving = window.__niv.transitioning;
            if (moving && !t0) t0 = performance.now();
            if (!moving && t0) return resolve(performance.now() - t0);
            requestAnimationFrame(tick);
          };
          tick();
        });
      });
    const nodes = () => page.evaluate(() => document.querySelectorAll("*").length);
    const mapNodes = await nodes();

    await timeSlide();
    const island = await centre(page, '[data-island="cove"]');
    await t.tap(island.x, island.y);
    // Both scenes are on screen during the slide.
    await expect(page.locator(".layer")).toHaveCount(2);
    const ms = await page.evaluate(() => (window as unknown as { __slide: Promise<number> }).__slide);
    expect(ms).toBeLessThan(600);
    await expect(page.locator(".layer")).toHaveCount(1);
    await expect(page.locator('.scene[data-scene="cove"]')).toBeVisible();
    const coveNodes = await nodes();

    // Leaving the Cove disposes it: no round, no test seam, no leftover scene.
    await holdGate(page, t);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    expect(await round(page)).toBeNull();
    expect(await page.evaluate(() => window.__niv.cove)).toBeNull();
    await settle(page);
    await expect(page.locator(".layer")).toHaveCount(1);
    expect(await nodes()).toBe(mapNodes);

    // Round and round: the page does not grow.
    for (let i = 0; i < 3; i++) {
      await openGame(page, t, "cove");
      await holdGate(page, t);
      await expect.poll(() => niv<string>(page, "scene")).toBe("map");
      await settle(page);
    }
    expect(await nodes()).toBe(mapNodes);
    expect(coveNodes).toBeGreaterThan(0);
  });
});

test.describe("Milestone 2: parent strip", () => {
  test("a two second gate hold opens the strip, the switches work and are remembered, and play is never blocked", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await expect(page.locator(".strip")).toHaveCount(0);
    await holdGate(page, t);
    await expect(page.locator(".strip")).toBeVisible();
    expect(await niv<boolean>(page, "stripOpen")).toBe(true);
    await expect(page.locator(".strip")).toContainText("silent switch");
    await expect(page.locator(".strip")).toContainText("Guided Access");
    await page.screenshot({ path: shot("m2-parent-strip") });

    // The strip sits clear of every island and of the gate.
    const overlaps = await page.evaluate(() => {
      const s = document.querySelector(".strip")!.getBoundingClientRect();
      return [...document.querySelectorAll("[data-island], .gate")].filter((el) => {
        const r = el.getBoundingClientRect();
        return !(r.right <= s.left || r.left >= s.right || r.bottom <= s.top || r.top >= s.bottom);
      }).length;
    });
    expect(overlaps).toBe(0);

    expect(await niv<{ sound: boolean; voice: boolean }>(page, "settings")).toMatchObject({ sound: true, voice: true, findMode: false, followTidey: false });
    for (const key of ["sound", "voice", "findMode"]) {
      const sw = await centre(page, `[data-target="strip-${key}"]`);
      await t.tap(sw.x, sw.y);
    }
    expect(await niv<object>(page, "settings")).toMatchObject({ sound: false, voice: false, findMode: true, followTidey: false });
    await expect(page.locator('[data-target="strip-sound"]')).toHaveAttribute("aria-pressed", "false");
    // Sound back on, voice stays off.
    const sound = await centre(page, '[data-target="strip-sound"]');
    await t.tap(sound.x, sound.y);
    expect(await niv<object>(page, "settings")).toMatchObject({ sound: true, voice: false });

    // An island still opens while the strip is up.
    await openGame(page, t, "cove");
    await expect(page.locator(".strip")).toHaveCount(0);

    // Remembered after a reload.
    await ready(page);
    expect(await niv<object>(page, "settings")).toMatchObject({ sound: true, voice: false, findMode: true });
  });

  test("the strip closes itself after ten seconds", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await holdGate(page, t);
    await expect(page.locator(".strip")).toBeVisible();
    await page.waitForTimeout(9000);
    await expect(page.locator(".strip")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.locator(".strip")).toHaveCount(0);
    expect(await niv<boolean>(page, "stripOpen")).toBe(false);
  });
});

test.describe("Milestone 2: Shells & Colours Cove", () => {
  test("layout: canoe and basket in the upper middle, treasures 80 px or more inside the play band", async ({ page }) => {
    await intoCove(page);
    const m = await page.evaluate(() => {
      const box = (sel: string) => {
        const r = document.querySelector(sel)!.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      };
      return { boat: box(".cove-boat"), basket: box(".cove-basket"), cue: box(".cove-cue"), items: [...document.querySelectorAll(".cove-item")].map((el) => el.getBoundingClientRect().toJSON()) };
    });
    // Upper middle two thirds, above the thumb zone.
    expect(m.boat.top).toBeGreaterThanOrEqual(50);
    expect(m.boat.bottom).toBeLessThanOrEqual(844 * (2 / 3));
    expect(m.basket.bottom).toBeLessThanOrEqual(844 * (2 / 3));
    expect(m.items).toHaveLength(3);
    for (const r of m.items) {
      expect(r.width).toBeGreaterThanOrEqual(80);
      expect(r.height).toBeGreaterThanOrEqual(80);
      expect(r.top).toBeGreaterThanOrEqual(m.boat.bottom - 40);
      expect(r.bottom).toBeLessThanOrEqual(844 - 70);
      expect(r.left).toBeGreaterThanOrEqual(14);
      expect(r.right).toBeLessThanOrEqual(390 - 14);
    }
    const gap = m.items[1]!.left - m.items[0]!.right;
    expect(gap).toBeGreaterThanOrEqual(12);
  });

  test("a colour round completes by tap: other objects answer warmly, the match hops into the basket", async ({ page }) => {
    const t = await intoCove(page);
    const r = (await round(page)) as CoveRound;
    expect(r.type).toBe("colour");
    expect(r.options.filter((c) => c === r.target)).toHaveLength(1);
    expect(r.revealed).toEqual([false, false, false]);
    // Picture cue shows the target colour, so it plays with the voice off.
    expect(await page.locator(".cove-cue [fill]").first().getAttribute("fill")).toBe(HEX[r.target!]);

    const wrong = r.options.findIndex((c) => c !== r.target);
    const notes = await niv<number>(page, "notesPlayed");
    const w = await centre(page, item(wrong));
    await t.tap(w.x, w.y);
    expect(await niv<string>(page, "lastSpoken")).toBe(cap(r.options[wrong]!)); // its colour, one word
    expect(await niv<number>(page, "notesPlayed")).toBeGreaterThan(notes); // its own note
    let now = (await round(page)) as CoveRound;
    expect(now.complete).toBe(false);
    expect(now.revealed[wrong]).toBe(true); // a tap uncovers it too
    await expect(page.locator(item(wrong))).toBeVisible();

    const right = r.options.indexOf(r.target!);
    const g = await centre(page, item(right));
    await t.tap(g.x, g.y);
    now = (await round(page)) as CoveRound;
    expect(now.complete).toBe(true);
    expect(await niv<string>(page, "lastSpoken")).toBe("Well done!");
    await expect(page.locator(item(right))).toHaveAttribute("data-collected", "true");
    // It lands in the basket.
    await page.waitForTimeout(650);
    const landed = await page.evaluate((sel) => {
      const a = document.querySelector(sel)!.getBoundingClientRect();
      const b = document.querySelector(".cove-basket")!.getBoundingClientRect();
      return Math.hypot(a.left + a.width / 2 - (b.left + b.width / 2), a.top + a.height / 2 - (b.top + b.height / 2));
    }, item(right));
    expect(landed).toBeLessThan(6);
    // Then a counting round slides in by itself.
    await expect.poll(async () => (await round(page))?.type, { timeout: 3000 }).toBe("count");
  });

  test("a colour round completes by brushing: one stroke sweeps the sand away, another picks the match", async ({ page }) => {
    const t = await intoCove(page);
    const r = (await round(page)) as CoveRound;
    const first = await centre(page, item(0));
    const last = await centre(page, item(2));
    const ripplesBefore = await niv<number>(page, "ripples");
    // Brush across the whole row, starting and ending on plain sand.
    await swipe(t, 1, first.box.x - 8, first.y + 10, last.box.x + last.box.width + 8, last.y + 10, 30);
    let now = (await round(page)) as CoveRound;
    expect(now.revealed).toEqual([true, true, true]);
    expect(now.complete).toBe(false); // uncovering is not choosing
    for (let i = 0; i < 3; i++) await expect(page.locator(item(i))).toHaveAttribute("data-revealed", "true");
    expect(await page.locator(".cove-mound[data-swept='true']").count()).toBe(9);
    expect(await niv<number>(page, "ripples")).toBe(ripplesBefore + 1);
    await page.waitForTimeout(350);
    await page.screenshot({ path: shot("m2-cove-colour") });

    // A second stroke down through the uncovered match picks it.
    const right = r.options.indexOf(r.target!);
    const g = await centre(page, item(right));
    await swipe(t, 1, g.x, g.box.y - 40, g.x, g.box.y + g.box.height + 20, 12);
    now = (await round(page)) as CoveRound;
    expect(now.complete).toBe(true);
    await expect(page.locator(item(right))).toHaveAttribute("data-collected", "true");
  });

  test("half a brush uncovers only what it crossed", async ({ page }) => {
    const t = await intoCove(page);
    const a = await centre(page, item(0));
    await swipe(t, 1, a.box.x - 8, a.y, a.x, a.y, 10); // stops in the middle of the first object
    const now = (await round(page)) as CoveRound;
    expect(now.revealed).toEqual([false, false, false]);
    const sweptCount = await page.locator(`${item(0)} .cove-mound[data-swept='true']`).count();
    expect(sweptCount).toBeGreaterThanOrEqual(1);
    expect(sweptCount).toBeLessThan(3);
  });

  test("a counting round of five: five rapid taps load five, play five rising notes and never double count", async ({ page }) => {
    const t = await intoCove(page);
    const r = await jumpTo(page, "count", 5);
    expect(r.total).toBe(5);
    await expect(page.locator(".cove-round .cove-item")).toHaveCount(5);
    await expect(page.locator(".cove-slot")).toHaveCount(5);
    // Three plus two layout.
    const tops = await page.evaluate(() => [...document.querySelectorAll(".cove-round .cove-item")].map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops.slice(0, 3)).size).toBe(1);
    expect(new Set(tops.slice(3)).size).toBe(1);
    expect(tops[3]!).toBeGreaterThan(tops[0]!);

    const spots = [];
    for (let i = 0; i < 5; i++) spots.push(await centre(page, item(i)));
    for (const s of spots) {
      expect(s.box.width).toBeGreaterThanOrEqual(80);
      expect(s.box.y + s.box.height).toBeLessThanOrEqual(844 - 70);
    }
    const before = await niv<number>(page, "notesPlayed");
    const spoken: string[] = [];
    for (const s of spots.slice(0, 2)) {
      await t.tap(s.x, s.y, 1, 8);
      spoken.push(await niv<string>(page, "lastSpoken"));
    }
    await page.waitForTimeout(650);
    await page.screenshot({ path: shot("m2-cove-count") });
    expect((await round(page))!.collected).toBe(2);
    for (const s of spots.slice(2)) {
      await t.tap(s.x, s.y, 1, 8);
      spoken.push(await niv<string>(page, "lastSpoken"));
    }
    const after = await niv<number>(page, "notesPlayed");
    expect(spoken).toEqual(["One", "Two", "Three", "Four", "Five"]);
    expect(after - before).toBeGreaterThanOrEqual(5);
    expect(after - before).toBeLessThanOrEqual(7); // five count notes, then at most the two note chime
    const now = (await round(page)) as CoveRound;
    expect(now.collected).toBe(5);
    expect(now.complete).toBe(true);
    // The total is spoken once at the end, and everything stays visible in the canoe.
    await expect.poll(() => niv<string>(page, "lastSpoken")).toMatch(/^Five (coconuts|pearls)!$/);
    const inCanoe = await page.evaluate(() => {
      const boat = document.querySelector(".cove-boat")!.getBoundingClientRect();
      return [...document.querySelectorAll(".cove-round .cove-item")].filter((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return cx > boat.left && cx < boat.right && cy > boat.top && cy < boat.bottom && getComputedStyle(el).visibility === "visible";
      }).length;
    });
    expect(inCanoe).toBe(5);
    await expect.poll(async () => (await round(page))?.type, { timeout: 3000 }).toBe("colour");
  });

  test("counting by swiping, and two fingers on one pearl count it once", async ({ page }) => {
    const t = await intoCove(page);
    await jumpTo(page, "count", 5);
    const a = await centre(page, item(0));
    const c = await centre(page, item(2));
    // Two fingers land on the same item together.
    await t.down(1, a.x - 10, a.y);
    await t.down(2, a.x + 10, a.y);
    await t.up(1);
    await t.up(2);
    expect((await round(page))!.collected).toBe(1);
    // Scrub back and forth along the top row: the other two load once each.
    await swipe(t, 1, a.box.x - 6, a.y, c.box.x + c.box.width + 6, c.y, 20);
    await swipe(t, 1, c.box.x + c.box.width + 6, c.y, a.box.x - 6, a.y, 20);
    expect((await round(page))!.collected).toBe(3);
    const d = await centre(page, item(3));
    const e = await centre(page, item(4));
    await swipe(t, 1, d.box.x - 6, d.y, e.box.x + e.box.width + 6, e.y, 16);
    const now = (await round(page)) as CoveRound;
    expect(now.collected).toBe(5);
    expect(now.complete).toBe(true);
  });

  test("after five idle seconds the target carries the hint, and a correct tap clears it", async ({ page }) => {
    test.setTimeout(45_000);
    const t = await intoCove(page);
    const r = (await round(page)) as CoveRound;
    const right = r.options.indexOf(r.target!);
    await expect(page.locator(item(right))).not.toHaveAttribute("data-hint");
    const notes = await niv<number>(page, "notesPlayed");
    await expect(page.locator(item(right))).toHaveAttribute("data-hint", "1", { timeout: 14_000 });
    expect((await round(page))!.hint).toBe(1);
    expect(await niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(notes + 3); // the giggle motif
    for (const i of [0, 1, 2].filter((n) => n !== right)) await expect(page.locator(item(i))).not.toHaveAttribute("data-hint");
    // Five seconds on, Tidey slides over to point.
    await expect(page.locator(item(right))).toHaveAttribute("data-hint", "2", { timeout: 9_000 });
    await expect(page.locator(".cove-pointer")).toHaveAttribute("data-pointing", "true");
    const g = await centre(page, item(right));
    await t.tap(g.x, g.y);
    await expect(page.locator(item(right))).not.toHaveAttribute("data-hint");
    await expect(page.locator(".cove-pointer")).toHaveAttribute("data-pointing", "false");
    expect((await round(page))!.hint).toBe(0);
  });

  test("three exploratory taps elsewhere bring the hint early", async ({ page }) => {
    const t = await intoCove(page);
    const r = await jumpTo(page, "colour");
    const right = r.options.indexOf(r.target!);
    const wrong = r.options.findIndex((c) => c !== r.target);
    const w = await centre(page, item(wrong));
    await t.tap(w.x, w.y);
    await t.tap(60, 720); // plain sand
    expect((await round(page))!.hint).toBe(0);
    await t.tap(330, 720);
    await expect(page.locator(item(right))).toHaveAttribute("data-hint", "1", { timeout: 4500 });
  });

  test("a gate hold in the Cove returns to the map, and play carries on during the hold", async ({ page }) => {
    const t = await intoCove(page);
    const r = (await round(page)) as CoveRound;
    const wrong = r.options.findIndex((c) => c !== r.target);
    const gate = await centre(page, ".gate");
    await t.down(9, gate.x, gate.y);
    await page.waitForTimeout(500);
    const w = await centre(page, item(wrong));
    await t.tap(w.x, w.y, 2);
    expect(await niv<string>(page, "lastSpoken")).toBe(cap(r.options[wrong]!));
    expect(await niv<string>(page, "scene")).toBe("cove");
    await page.waitForTimeout(1700);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    await t.up(9);
    await settle(page);
    await expect(page.locator(".cove")).toHaveCount(0);
  });

  test("play works with a thumb resting on the edge", async ({ page }) => {
    const t = await intoCove(page);
    const r = (await round(page)) as CoveRound;
    await t.down(7, 3, 560);
    const g = await centre(page, item(r.options.indexOf(r.target!)));
    await t.tap(g.x, g.y, 2);
    expect((await round(page))!.complete).toBe(true);
    await t.up(7);
  });

  test("calm budget: three idle movers, no filters, a short celebration with eight sparkles at most", async ({ page }) => {
    const t = await intoCove(page);
    const m = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>("*")];
      return {
        loops: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
        svgFilters: document.querySelectorAll("filter, feTurbulence, feGaussianBlur, mask").length,
        cssFilters: all.filter((el) => getComputedStyle(el).filter !== "none" || getComputedStyle(el).backdropFilter !== "none").length,
        sparkles: document.querySelectorAll(".cove-sparkle").length,
      };
    });
    expect(m.loops).toBeLessThanOrEqual(3);
    expect(m.svgFilters).toBe(0);
    expect(m.cssFilters).toBe(0);
    expect(m.sparkles).toBeLessThanOrEqual(8);
    const r = (await round(page)) as CoveRound;
    const g = await centre(page, item(r.options.indexOf(r.target!)));
    const started = Date.now();
    await t.tap(g.x, g.y);
    await expect.poll(async () => (await round(page))?.seq, { intervals: [25], timeout: 3000 }).toBe(r.seq + 1);
    const took = Date.now() - started;
    expect(took).toBeGreaterThan(900); // long enough to enjoy
    expect(took).toBeLessThan(1500); // 1.2 s celebration, plus test overhead
  });

  test("with the voice switched off the Cove still plays by picture cue alone", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await holdGate(page, t);
    const voice = await centre(page, '[data-target="strip-voice"]');
    await t.tap(voice.x, voice.y);
    expect(await niv<{ voice: boolean }>(page, "settings")).toMatchObject({ voice: false });
    await openGame(page, t, "cove");
    await page.waitForFunction(() => window.__niv.round !== null);
    await page.waitForTimeout(480);
    const r = (await round(page)) as CoveRound;
    // Read the answer from the picture cue only, then find the object of that colour.
    const cueFill = await page.locator(".cove-cue [fill]").first().getAttribute("fill");
    const colour = Object.keys(HEX).find((k) => HEX[k] === cueFill)!;
    expect(colour).toBe(r.target);
    const g = await centre(page, `.cove-round .cove-item[data-colour="${colour}"]`);
    await t.tap(g.x, g.y);
    expect((await round(page))!.complete).toBe(true);
    // The counting round's cue is the empty places in the canoe.
    await expect.poll(async () => (await round(page))?.type, { timeout: 3000 }).toBe("count");
    await expect(page.locator(".cove-slot")).toHaveCount((await round(page))!.total);
  });

  test("375 x 667: treasures keep their size and stay in the play band", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await intoCove(page);
    for (const type of ["colour", "count"] as const) {
      await jumpTo(page, type, 5);
      const rects = await page.evaluate(() => [...document.querySelectorAll(".cove-round .cove-item")].map((el) => el.getBoundingClientRect().toJSON()));
      for (const r of rects) {
        expect(r.width, type).toBeGreaterThanOrEqual(80);
        expect(r.top, type).toBeGreaterThanOrEqual(50);
        expect(r.bottom, type).toBeLessThanOrEqual(667 - 70);
        expect(r.left, type).toBeGreaterThanOrEqual(14);
        expect(r.right, type).toBeLessThanOrEqual(375 - 14);
      }
      await page.screenshot({ path: shot(`m2-cove-${type}-375`) });
    }
  });
});
