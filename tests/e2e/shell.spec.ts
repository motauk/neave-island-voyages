import { centre, expect, niv, ready, settle, test, Touch, wake } from "./helpers";

test.describe("Milestone 1 shell at 390 x 844", () => {
  test("the page is locked: no scroll, exact height, nothing wider than the screen", async ({ page }) => {
    await ready(page);
    const m = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const de = document.documentElement;
      const app = document.querySelector<HTMLElement>(".app")!;
      window.scrollTo(0, 400);
      document.body.scrollTop = 400;
      // Elements meant to sit inside the screen. Decorative layers that bleed
      // past the edge on purpose (water, palm, ripples) are clipped by .app.
      const inside = [...document.querySelectorAll<HTMLElement>("html, body, #root, .app, .scene, .bg, .map-grid, .hero, .gate, [data-target]")];
      const tooWide = inside
        .map((el) => ({ el: el.className || el.tagName, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.left < -0.5 || r.right > vw + 0.5)
        .map(({ el }) => String(el));
      return {
        vw,
        vh,
        docH: de.getBoundingClientRect().height,
        bodyH: document.body.getBoundingClientRect().height,
        scrollW: Math.max(de.scrollWidth, document.body.scrollWidth, app.scrollWidth),
        scrollH: Math.max(de.scrollHeight, document.body.scrollHeight, app.scrollHeight),
        scrollY: window.scrollY,
        bodyScroll: document.body.scrollTop,
        tooWide,
        touchAction: getComputedStyle(app).touchAction,
        userSelect: getComputedStyle(app).userSelect,
        viewport: document.querySelector('meta[name="viewport"]')?.getAttribute("content") ?? "",
      };
    });
    expect(m.vw).toBe(390);
    expect(m.docH).toBe(m.vh);
    expect(m.bodyH).toBe(m.vh);
    expect(m.scrollW).toBeLessThanOrEqual(m.vw);
    expect(m.scrollH).toBeLessThanOrEqual(m.vh);
    expect(m.scrollY).toBe(0);
    expect(m.bodyScroll).toBe(0);
    expect(m.tooWide).toEqual([]);
    expect(m.touchAction).toBe("none");
    expect(m.userSelect).toBe("none");
    expect(m.viewport).toContain("viewport-fit=cover");
  });

  test("a swipe and a double tap do not scroll or zoom", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await t.down(1, 195, 600);
    for (let y = 600; y >= 200; y -= 50) await t.move(1, 195, y);
    await t.up(1);
    await t.tap(195, 420);
    await t.tap(195, 420);
    const m = await page.evaluate(() => ({ y: window.scrollY, scale: window.visualViewport?.scale ?? 1 }));
    expect(m.y).toBe(0);
    expect(m.scale).toBe(1);
  });

  test("a real tap unlocks sound and plays notes", async ({ page }) => {
    await ready(page);
    expect(await niv<string>(page, "audioState")).toBe("locked");
    expect(await niv<number>(page, "notesPlayed")).toBe(0);
    const t = await Touch.on(page);
    await t.tap(195, 430);
    await expect.poll(() => niv<string>(page, "audioState")).toBe("running");
    await expect.poll(() => niv<number>(page, "notesPlayed")).toBeGreaterThanOrEqual(2); // the welcome chime
    expect(await niv<string>(page, "lastSpoken")).toBe("Hello Neave!");
    const before = await niv<number>(page, "notesPlayed");
    await t.tap(195, 440); // empty water
    await expect.poll(() => niv<number>(page, "notesPlayed")).toBe(before + 1); // one plip
    expect(await niv<number>(page, "voices")).toBeLessThanOrEqual(8);
  });

  test("a finger resting on the left edge does not block a second finger", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await t.down(1, 3, 420);
    await page.waitForTimeout(150);
    expect(await niv<number>(page, "ripples")).toBe(0); // the edge thumb gets no response
    await t.down(2, 200, 430);
    await t.up(2);
    expect(await niv<number>(page, "ripples")).toBe(1);
    // Still resting: an island still opens with the other hand.
    const island = await centre(page, '[data-island="cove"]');
    await t.tap(island.x, island.y, 3);
    await expect.poll(() => niv<string>(page, "scene")).toBe("cove");
    await t.up(1);
  });

  test("the gate ignores 1.9 s, fires once at 2.1 s, and nothing pauses", { tag: "@timing" }, async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    const gate = await centre(page, ".gate");
    expect(gate.box.width).toBeGreaterThanOrEqual(80);
    expect(gate.box.height).toBeGreaterThanOrEqual(80);
    expect(gate.box.y).toBeGreaterThanOrEqual(50);

    const idleTimes = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && (a as CSSAnimation).animationName?.startsWith("idle-"))
          .map((a) => Number(a.currentTime)),
      );

    await t.down(1, gate.x, gate.y);
    const a = await idleTimes();
    await page.waitForTimeout(1900);
    const b = await idleTimes();
    expect(await niv<number>(page, "gateFires")).toBe(0);
    await t.up(1);
    await page.waitForTimeout(400);
    expect(await niv<number>(page, "gateFires")).toBe(0);
    // The idle animation kept running during the hold.
    expect(a).toHaveLength(3);
    expect(b).toHaveLength(3);
    for (let i = 0; i < 3; i++) expect(b[i]!).toBeGreaterThan(a[i]! + 1500);

    // A second finger plays during a hold.
    await t.down(1, gate.x, gate.y);
    const ripples = await niv<number>(page, "ripples");
    await t.tap(180, 430, 2);
    expect(await niv<number>(page, "ripples")).toBe(ripples + 1);
    await page.waitForTimeout(2100);
    expect(await niv<number>(page, "gateFires")).toBe(1);
    await page.waitForTimeout(600); // still held: must not fire again
    expect(await niv<number>(page, "gateFires")).toBe(1);
    await t.up(1);
    expect(await niv<number>(page, "parentRequests")).toBe(1);
  });

  test("drifting off the gate cancels the hold", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    const gate = await centre(page, ".gate");
    await t.down(1, gate.x, gate.y);
    await page.waitForTimeout(800);
    await t.move(1, gate.x - 120, gate.y + 90);
    await page.waitForTimeout(1600);
    await t.up(1);
    expect(await niv<number>(page, "gateFires")).toBe(0);
  });

  test("each island opens its game slot and a gate hold returns to the map", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    for (const game of ["cove", "shapes", "animals", "reef"]) {
      const island = await centre(page, `[data-island="${game}"]`);
      expect(island.box.width, `${game} width`).toBeGreaterThanOrEqual(110);
      expect(island.box.height, `${game} height`).toBeGreaterThanOrEqual(110);
      await t.tap(island.x, island.y);
      await expect.poll(() => niv<string>(page, "scene")).toBe(game);
      await settle(page);
      await expect(page.locator(`.scene[data-scene="${game}"]`)).toBeVisible();
      const gate = await centre(page, ".gate");
      await t.down(1, gate.x, gate.y);
      await page.waitForTimeout(2150);
      await t.up(1);
      await expect.poll(() => niv<string>(page, "scene")).toBe("map");
      await settle(page);
    }
    expect(await niv<number>(page, "gateFires")).toBe(4);
  });

  test("calm budget: three idle movers, no SVG filters, targets inside the play band", async ({ page }) => {
    await ready(page);
    // Past the welcome wash, and after the first ripple has faded.
    await wake(page, await Touch.on(page));
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => {
      const running = document.getAnimations().filter((a) => a.playState === "running");
      const all = [...document.querySelectorAll<HTMLElement>("*")];
      const targets = [...document.querySelectorAll<HTMLElement>("[data-target]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.target, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      });
      return {
        running: running.length,
        durations: running.map((a) => Number(a.effect?.getTiming().duration)),
        svgFilters: document.querySelectorAll("filter, feTurbulence, feGaussianBlur, mask").length,
        cssFilters: all.filter((el) => getComputedStyle(el).filter !== "none" || getComputedStyle(el).backdropFilter !== "none").length,
        targets,
        vw: window.innerWidth,
        vh: window.innerHeight,
      };
    });
    expect(m.running).toBe(3);
    for (const d of m.durations) {
      expect(d).toBeGreaterThanOrEqual(4000);
      expect(d).toBeLessThanOrEqual(8000);
    }
    expect(m.svgFilters).toBe(0);
    expect(m.cssFilters).toBe(0);
    expect(m.targets).toHaveLength(5);
    for (const t of m.targets) {
      expect(t.top, `${t.id} top`).toBeGreaterThanOrEqual(50);
      expect(t.bottom, `${t.id} bottom`).toBeLessThanOrEqual(m.vh - 70);
      expect(t.left, `${t.id} left`).toBeGreaterThanOrEqual(14);
      expect(t.right, `${t.id} right`).toBeLessThanOrEqual(m.vw - 14);
    }
    // Gaps of 12 px or more between every pair of targets.
    for (let i = 0; i < m.targets.length; i++) {
      for (let j = i + 1; j < m.targets.length; j++) {
        const a = m.targets[i]!;
        const b = m.targets[j]!;
        const dx = Math.max(a.left - b.right, b.left - a.right);
        const dy = Math.max(a.top - b.bottom, b.top - a.bottom);
        expect(Math.max(dx, dy), `${a.id} to ${b.id}`).toBeGreaterThanOrEqual(12);
      }
    }
  });

  test("reduced motion stops the idle movers", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  });

  test("screenshot of the shell", async ({ page }) => {
    await ready(page);
    await wake(page, await Touch.on(page));
    await page.waitForTimeout(800);
    await page.screenshot({ path: "tests/e2e/screenshots/m1-shell.png" });
  });
});

test.describe("other screen sizes", () => {
  test("375 x 667: targets keep their size and stay in the play band", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await ready(page);
    const m = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-target]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.target, w: r.width, h: r.height, top: r.top, bottom: r.bottom };
      }),
    );
    for (const t of m) {
      expect(t.w, `${t.id} width`).toBeGreaterThanOrEqual(80);
      expect(t.h, `${t.id} height`).toBeGreaterThanOrEqual(80);
      expect(t.top, `${t.id} top`).toBeGreaterThanOrEqual(50);
      expect(t.bottom, `${t.id} bottom`).toBeLessThanOrEqual(667 - 70);
    }
    await wake(page, await Touch.on(page));
    await page.waitForTimeout(800);
    await page.screenshot({ path: "tests/e2e/screenshots/m1-shell-375.png" });
  });

  test("landscape does not break: no scroll, targets on screen", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await ready(page);
    const m = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
      off: [...document.querySelectorAll<HTMLElement>("[data-target]")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < 0 || r.top < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight || r.width < 80 || r.height < 80;
      }).length,
    }));
    expect(m.scrollW).toBeLessThanOrEqual(844);
    expect(m.scrollH).toBeLessThanOrEqual(390);
    expect(m.off).toBe(0);
    await wake(page, await Touch.on(page));
    await page.waitForTimeout(800);
    await page.screenshot({ path: "tests/e2e/screenshots/m1-shell-landscape.png" });
  });
});
