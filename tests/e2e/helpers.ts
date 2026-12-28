import { test as base, expect, type CDPSession, type Page } from "@playwright/test";

/** Every test fails on any console error or warning, and on any page error. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text()}`);
      });
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("requestfailed", (r) => problems.push(`requestfailed: ${r.url()}`));
      await use(problems);
      expect(problems, "console errors or warnings").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export interface TouchPoint {
  id: number;
  x: number;
  y: number;
}

/** Real, trusted multi touch through the Chrome DevTools Protocol. */
export class Touch {
  private points = new Map<number, TouchPoint>();
  private constructor(private cdp: CDPSession) {}

  static async on(page: Page): Promise<Touch> {
    return new Touch(await page.context().newCDPSession(page));
  }

  private list() {
    return [...this.points.values()].map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 12, radiusY: 12, force: 1 }));
  }

  async down(id: number, x: number, y: number) {
    this.points.set(id, { id, x, y });
    await this.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: this.list() });
  }

  async move(id: number, x: number, y: number) {
    this.points.set(id, { id, x, y });
    await this.cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: this.list() });
  }

  /** touchEnd lists the points being lifted (checked by probe in this browser), not the ones remaining. */
  async up(id: number) {
    const p = this.points.get(id);
    if (!p) return;
    this.points.delete(id);
    await this.cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [{ x: p.x, y: p.y, id: p.id, radiusX: 12, radiusY: 12, force: 1 }],
    });
  }

  /** The system takes the touch away (a call, a gesture, a palm rejection). */
  async cancel(id: number) {
    if (!this.points.delete(id)) return;
    await this.cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  }

  async tap(x: number, y: number, id = 1, holdMs = 40) {
    await this.down(id, x, y);
    await new Promise((r) => setTimeout(r, holdMs));
    await this.up(id);
  }
}

export const niv = <T>(page: Page, key: string) => page.evaluate((k) => (window.__niv as unknown as Record<string, T>)[k] as T, key);

export async function centre(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

export async function ready(page: Page) {
  await page.goto("./");
  await page.waitForFunction(() => typeof window.__niv === "object" && document.querySelector(".scene") !== null);
  await page.waitForFunction(() => {
    const img = document.querySelector<HTMLImageElement>(".hero-img");
    return !!img && img.complete && img.naturalWidth > 0;
  });
}

/** Waits for the cross slide between scenes to finish, so targets have stopped moving. */
export async function settle(page: Page) {
  await page.waitForFunction(() => window.__niv.transitioning === false);
}

/** First touch on plain water: unlocks sound and dissolves the welcome wash. */
export async function wake(page: Page, t: Touch) {
  const size = page.viewportSize() ?? { width: 390, height: 844 };
  await t.tap(Math.round(size.width / 2), Math.round(size.height * 0.46));
  await page.waitForFunction(() => window.__niv.welcome === "gone");
}

/** Opens a game from the map and waits until it has slid in. */
export async function openGame(page: Page, t: Touch, game: string) {
  const island = await centre(page, `[data-island="${game}"]`);
  await t.tap(island.x, island.y);
  await page.waitForFunction((g) => window.__niv.scene === g, game);
  await settle(page);
}

/** Holds the parent gate for just over two seconds. */
export async function holdGate(page: Page, t: Touch, id = 9) {
  const gate = await centre(page, ".gate");
  await t.down(id, gate.x, gate.y);
  await page.waitForTimeout(2150);
  await t.up(id);
}

/** Taps the Done button and waits for the options to go. */
export async function closeOptions(page: Page, t: Touch) {
  const done = await centre(page, '[data-target="strip-done"]');
  await t.tap(done.x, done.y);
  await page.waitForFunction(() => document.querySelector(".strip") === null);
}

/** A finger dragged in a straight line, in small steps like a real stroke. */
export async function swipe(t: Touch, id: number, x1: number, y1: number, x2: number, y2: number, steps = 14) {
  await t.down(id, x1, y1);
  for (let i = 1; i <= steps; i++) await t.move(id, x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
  await t.up(id);
}

export interface CoveRound {
  type: "colour" | "count";
  seq: number;
  kind: string;
  target: string | null;
  options: string[];
  revealed: boolean[];
  collected: number;
  total: number;
  complete: boolean;
  hint: number;
}

export const round = (page: Page) => page.evaluate(() => window.__niv.round as CoveRound | null);

/** Jumps the Cove to a fresh round of the given kind and waits until it has slid in. */
export async function jumpTo(page: Page, type: "colour" | "count", n?: number) {
  const before = (await round(page))?.seq ?? -1;
  await page.evaluate(([ty, count]) => window.__niv.cove?.jump(ty as "colour" | "count", count as number | undefined), [type, n] as const);
  await page.waitForFunction(
    ([seq, ty]) => {
      const r = window.__niv.round as { seq: number; type: string } | null;
      return !!r && r.seq > (seq as number) && r.type === ty;
    },
    [before, type] as const,
  );
  await page.waitForTimeout(480); // the round's slide in
  return (await round(page)) as CoveRound;
}
