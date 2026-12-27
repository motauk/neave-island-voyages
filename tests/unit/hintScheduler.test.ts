import { beforeEach, describe, expect, it } from "vitest";
import { createHintScheduler, type HintScheduler } from "../../src/hints/hintScheduler";

/** A tiny fake clock, so five seconds take no time. */
function fakeClock() {
  let now = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimer(fn: () => void, ms: number) {
      timers.set(++seq, { at: now + ms, fn });
      return seq;
    },
    clearTimer(id: number) {
      timers.delete(id);
    },
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    },
    get pending() {
      return timers.size;
    },
  };
}

describe("hint scheduler", () => {
  let clock: ReturnType<typeof fakeClock>;
  let fired: number[];
  let hints: HintScheduler;
  beforeEach(() => {
    clock = fakeClock();
    fired = [];
    hints = createHintScheduler({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, onHint: (l) => fired.push(l) });
  });

  it("fires the first hint at five seconds, not before", () => {
    hints.start();
    clock.advance(4999);
    expect(fired).toEqual([]);
    clock.advance(1);
    expect(fired).toEqual([1]);
  });

  it("fires the second hint five seconds later, then stays quiet", () => {
    hints.start();
    clock.advance(10_000);
    expect(fired).toEqual([1, 2]);
    clock.advance(60_000);
    for (let i = 0; i < 9; i++) hints.explore();
    expect(fired).toEqual([1, 2]);
    expect(clock.pending).toBe(0);
  });

  it("fires on the third exploratory tap", () => {
    hints.start();
    hints.explore("a");
    hints.explore("b");
    expect(fired).toEqual([]);
    hints.explore("c");
    expect(fired).toEqual([1]);
  });

  it("counts one scrub once, however many events it sends", () => {
    hints.start();
    for (let i = 0; i < 40; i++) hints.explore("scrub-1");
    expect(fired).toEqual([]);
    hints.explore("scrub-2");
    expect(fired).toEqual([]);
    hints.explore("scrub-3");
    expect(fired).toEqual([1]);
  });

  it("is cancelled on success and resets cleanly for the next target", () => {
    hints.start();
    hints.explore("a");
    hints.explore("b");
    hints.cancel();
    expect(hints.active).toBe(false);
    clock.advance(30_000);
    hints.explore("c");
    expect(fired).toEqual([]);
    expect(clock.pending).toBe(0);
    hints.start();
    hints.explore("a"); // an old key counts again after a restart
    clock.advance(4999);
    expect(fired).toEqual([]);
    clock.advance(1);
    expect(fired).toEqual([1]);
    expect(hints.level).toBe(1);
  });

  it("pauses during speech or a drag and waits a full five seconds after", () => {
    hints.start();
    clock.advance(4000);
    hints.pause("speech");
    hints.pause("drag");
    clock.advance(20_000);
    expect(fired).toEqual([]);
    hints.resume("speech");
    clock.advance(20_000);
    expect(fired).toEqual([]); // still dragging
    hints.resume("drag");
    clock.advance(4999);
    expect(fired).toEqual([]); // no missed hint fires on return
    clock.advance(1);
    expect(fired).toEqual([1]);
  });

  it("holds a third exploration made while paused until the pause ends", () => {
    hints.start();
    hints.pause("speech");
    hints.explore("a");
    hints.explore("b");
    hints.explore("c");
    expect(fired).toEqual([]);
    hints.resume("speech");
    expect(fired).toEqual([1]);
  });
});
