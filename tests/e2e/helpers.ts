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
