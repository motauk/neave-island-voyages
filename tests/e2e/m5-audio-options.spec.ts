import type { Page } from "@playwright/test";
import { centre, closeOptions, expect, holdGate, niv, openGame, ready, settle, test, Touch, wake } from "./helpers";

/** Keeps a handle on every audio context the app makes, so a test can do to it what iOS does. */
async function watchContexts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __ctxs: AudioContext[]; AudioContext: typeof AudioContext };
    w.__ctxs = [];
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor(o?: AudioContextOptions) {
        super(o);
        w.__ctxs.push(this);
      }
    };
  });
}
/** iOS stops the context with the page still open: a call, Siri, a headphone change, the speech voice. */
const interrupt = (page: Page) =>
  page.evaluate(async () => {
    const list = (window as unknown as { __ctxs: AudioContext[] }).__ctxs;
    await list[list.length - 1]!.suspend();
  });

test.describe("Sound on a phone", () => {
  test("the reef gets its sound back after iOS stops the audio while the page stays open, and the first tap is heard", async ({ page }) => {
    await watchContexts(page);
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await openGame(page, t, "reef");
    await interrupt(page);
    expect(await niv<string>(page, "audioState")).toBe("suspended");
    const before = await niv<number>(page, "notesPlayed");
    const shell = await centre(page, '.reef-shell[data-note="2"]');
    await t.tap(shell.x, shell.y);
    await expect.poll(() => niv<string>(page, "audioState")).toBe("running");
    await expect.poll(() => niv<number>(page, "notesPlayed")).toBe(before + 1);
    // Tune and later notes are back as well.
    await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
    await t.tap(shell.x, shell.y);
    expect(await niv<number>(page, "notesPlayed")).toBe(before + 2);
  });

  test("the reef shells really make a sound, measured at the speaker end", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("niv.settings.v1", JSON.stringify({ music: false, voice: false }));
      const w = window as unknown as { __meter: () => number };
      const real = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => AudioNode;
      AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
        if (args[0] instanceof AudioDestinationNode && this instanceof DynamicsCompressorNode) {
          const tap = this.context.createAnalyser();
          tap.fftSize = 8192;
          real.call(this, tap);
          w.__meter = () => {
            const d = new Float32Array(tap.fftSize);
            tap.getFloatTimeDomainData(d);
            return Math.max(...d.map(Math.abs));
          };
        }
        return real.apply(this, args);
      } as typeof AudioNode.prototype.connect;
    });
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await openGame(page, t, "reef");
    const level = () => page.evaluate(() => (window as unknown as { __meter: () => number }).__meter());
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(1100);
      const quiet = await level();
      const shell = await centre(page, `.reef-shell[data-note="${i}"]`);
      await t.tap(shell.x, shell.y);
      await page.waitForTimeout(60);
      const loud = await level();
      expect(loud, `shell ${i}`).toBeGreaterThan(0.15);
      expect(loud, `shell ${i} over the sea`).toBeGreaterThan(quiet * 3);
    }
  });

  test("the first touch says hello in the recorded voice and starts the tune, which pauses when the page is hidden", async ({ page }) => {
    await ready(page);
    expect(await niv<boolean>(page, "musicPlaying")).toBe(false);
    const t = await Touch.on(page);
    await wake(page, t);
    expect(await niv<string>(page, "lastSpoken")).toBe("Hello Neave!");
    expect(await niv<string>(page, "voiceSource")).toBe("clip");
    await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
    await expect.poll(() => niv<boolean>(page, "speaking")).toBe(false);
    const hide = (hidden: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await hide(true);
    await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(false);
    await hide(false);
    await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
  });
});

test.describe("Options open and close", () => {
  test("options stay shut on the way back from a game", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await holdGate(page, t);
    await closeOptions(page, t);
    await openGame(page, t, "cove");
    await holdGate(page, t);
    await expect.poll(() => niv<string>(page, "scene")).toBe("map");
    await settle(page);
    await expect(page.locator(".strip")).toHaveCount(0);
  });

  for (const [name, size] of [
    ["portrait", { width: 390, height: 844 }],
    ["small", { width: 375, height: 667 }],
    ["landscape", { width: 844, height: 390 }],
  ] as const) {
    test(`${name}: switch Music and Sound, then close with the cross, with Done, and by tapping outside`, async ({ page }) => {
      await page.setViewportSize(size);
      await ready(page);
      const t = await Touch.on(page);
      await wake(page, t);
      const strip = page.locator(".strip");
      const tapOn = async (target: string, id = 1) => {
        const c = await centre(page, `[data-target="${target}"]`);
        await t.tap(c.x, c.y, id);
      };
      const settings = () => niv<Record<string, boolean>>(page, "settings");

      await holdGate(page, t);
      await expect(strip).toBeVisible(); // lifting the finger off the gate does not shut it
      await page.screenshot({ path: `tests/e2e/screenshots/m5-options-${name}.png` });
      const panel = (await strip.boundingBox())!;
      expect(panel.y).toBeGreaterThanOrEqual(8);
      expect(panel.y + panel.height).toBeLessThanOrEqual(size.height - 8);
      expect(await strip.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
      for (const target of ["strip-close", "strip-done", "strip-sound", "strip-music", "strip-voice", "strip-findMode", "strip-followTidey"]) {
        const { box } = await centre(page, `[data-target="${target}"]`);
        expect(box.width, target).toBeGreaterThanOrEqual(48);
        expect(box.height, target).toBeGreaterThanOrEqual(48);
      }

      await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
      await tapOn("strip-music");
      expect(await settings()).toMatchObject({ sound: true, music: false });
      expect(await niv<boolean>(page, "musicPlaying")).toBe(false);
      await tapOn("strip-music");
      await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
      await tapOn("strip-sound");
      expect(await settings()).toMatchObject({ sound: false, music: true });
      expect(await niv<boolean>(page, "musicPlaying")).toBe(false); // Sound off silences the tune too
      await tapOn("strip-sound");
      await expect.poll(() => niv<boolean>(page, "musicPlaying")).toBe(true);
      await expect(strip).toBeVisible();

      await tapOn("strip-close");
      await expect(strip).toHaveCount(0, { timeout: 1000 });
      await holdGate(page, t);
      await tapOn("strip-done");
      await expect(strip).toHaveCount(0, { timeout: 1000 });

      // Outside: right at the bottom edge, where touches are ignored during play.
      await holdGate(page, t);
      await expect(strip).toBeVisible();
      await t.tap(panel.x + 60, panel.y + 30); // on the panel heading: stays
      await expect(strip).toBeVisible();
      await t.tap(6, size.height - 6);
      await expect(strip).toHaveCount(0, { timeout: 1000 });

      // Outside, over an island: only closes. The island wants its own tap.
      await holdGate(page, t);
      await t.tap(size.width / 2, 5);
      await expect(strip).toHaveCount(0, { timeout: 1000 });
      expect(await niv<string>(page, "scene")).toBe("map");
      await openGame(page, t, "reef");
    });
  }

  test("a tap whose finger rolls a little still closes the options", async ({ page }) => {
    await ready(page);
    const t = await Touch.on(page);
    await wake(page, t);
    await holdGate(page, t);
    const c = await centre(page, '[data-target="strip-close"]');
    await t.down(1, c.x, c.y);
    for (let i = 1; i <= 6; i++) await t.move(1, c.x + i * 3, c.y + i * 2);
    await t.up(1);
    await expect(page.locator(".strip")).toHaveCount(0, { timeout: 1000 });
  });
});
