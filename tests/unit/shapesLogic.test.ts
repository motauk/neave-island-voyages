import { describe, expect, it } from "vitest";
import { createGemBoard, isDragging, makeShapesRound, releaseKind, ROUNDS_BEFORE_THREE, shapeCount, SHAPES, shouldSnap, SNAP_PX, TAP_PX } from "../../src/scenes/shapes/shapesLogic";

const slot = { left: 100, top: 100, right: 188, bottom: 188 };
const far = { x: -500, y: -500 };

describe("ocean shapes rounds", () => {
  it("starts with two gems and rises to three after three rounds", () => {
    expect([0, 1, 2, 3, 4, 9].map(shapeCount)).toEqual([2, 2, 2, 3, 3, 3]);
    expect(ROUNDS_BEFORE_THREE).toBe(3);
  });

  it("uses each shape once per round, with the same shapes as gems and as cut outs", () => {
    for (let i = 0; i < 200; i++) {
      const r = makeShapesRound(i % 8);
      expect(r.gems).toHaveLength(shapeCount(i % 8));
      expect(new Set(r.gems).size).toBe(r.gems.length);
      expect([...r.slots].sort()).toEqual([...r.gems].sort());
      for (const s of r.gems) expect(SHAPES).toContain(s);
    }
  });

  it("brings in fresh shapes after the last round where it can", () => {
    for (let i = 0; i < 50; i++) {
      const next = makeShapesRound(1, Math.random, 2, ["circle", "star"]);
      expect(next.gems).not.toContain("circle");
      expect(next.gems).not.toContain("star");
    }
    // Three avoided, three wanted: only two are fresh, so one comes back.
    expect(makeShapesRound(5, Math.random, 3, ["circle", "star", "heart"]).gems).toHaveLength(3);
  });

  it("clamps an asked for size to between two and five", () => {
    expect(makeShapesRound(0, Math.random, 1).gems).toHaveLength(2);
    expect(makeShapesRound(0, Math.random, 9).gems).toHaveLength(5);
  });
});

describe("tap to fly", () => {
  it("a release within 16 px of the start is a tap, however long the hold", () => {
    expect(TAP_PX).toBe(16);
    expect(releaseKind({ x: 50, y: 50 }, { x: 50, y: 50 })).toBe("tap");
    expect(releaseKind({ x: 50, y: 50 }, { x: 66, y: 50 })).toBe("tap");
    expect(releaseKind({ x: 50, y: 50 }, { x: 61, y: 61 })).toBe("tap");
  });

  it("past 16 px it is a drag", () => {
    expect(releaseKind({ x: 50, y: 50 }, { x: 67, y: 50 })).toBe("drag");
    expect(isDragging({ x: 50, y: 50 }, { x: 66, y: 50 })).toBe(false);
    expect(isDragging({ x: 50, y: 50 }, { x: 50, y: 67 })).toBe(true);
  });
});

describe("magnetic snap", () => {
  it("snaps when the gem centre is inside the slot grown by 32 px", () => {
    expect(SNAP_PX).toBe(32);
    expect(shouldSnap({ x: 144, y: 144 }, far, slot)).toBe(true);
    expect(shouldSnap({ x: 69, y: 144 }, far, slot)).toBe(true);
    expect(shouldSnap({ x: 144, y: 219 }, far, slot)).toBe(true);
  });

  it("snaps when only the fingertip is inside the grown slot", () => {
    expect(shouldSnap(far, { x: 219, y: 100 }, slot)).toBe(true);
  });

  it("returns the gem when both are outside it", () => {
    expect(shouldSnap({ x: 66, y: 144 }, { x: 66, y: 166 }, slot)).toBe(false);
    expect(shouldSnap({ x: 144, y: 222 }, { x: 144, y: 244 }, slot)).toBe(false);
    expect(shouldSnap(far, far, slot)).toBe(false);
  });
});

describe("gem ownership", () => {
  it("gives one pointer per gem and one gem per pointer", () => {
    const b = createGemBoard(["circle", "star"]);
    expect(b.grab("circle", 1)).toBe(true);
    expect(b.grab("circle", 2)).toBe(false); // already owned
    expect(b.grab("star", 1)).toBe(false); // this finger already holds a gem
    expect(b.grab("star", 2)).toBe(true); // a second finger moves a different gem
    expect(b.held).toBe(2);
    expect(b.holder(1)).toBe("circle");
    expect(b.holder(2)).toBe("star");
  });

  it("ignores gems that are not in the round", () => {
    const b = createGemBoard(["circle", "star"]);
    expect(b.grab("heart", 1)).toBe(false);
    expect(b.place("heart")).toBe(false);
  });

  it("a cancel returns the gem: it is free to be picked up again and is not placed", () => {
    const b = createGemBoard(["circle", "star"]);
    b.grab("circle", 1);
    expect(b.release(1)).toBe("circle");
    expect(b.placed).toEqual([]);
    expect(b.held).toBe(0);
    expect(b.grab("circle", 7)).toBe(true);
    expect(b.release(99)).toBeNull();
  });

  it("places each gem once and cannot be grabbed afterwards", () => {
    const b = createGemBoard(["circle", "star"]);
    b.grab("circle", 1);
    expect(b.place("circle")).toBe(true);
    expect(b.place("circle")).toBe(false);
    expect(b.holder(1)).toBeNull();
    expect(b.grab("circle", 2)).toBe(false);
    expect(b.complete).toBe(false);
    expect(b.finish()).toBe(false);
  });

  it("two gems placed at once complete the round exactly once", () => {
    const b = createGemBoard(["circle", "star"]);
    b.grab("circle", 1);
    b.grab("star", 2);
    // Both fingers lift in the same instant.
    const first = b.place("circle") && b.finish();
    const second = b.place("star") && b.finish();
    const again = b.finish();
    expect([first, second, again]).toEqual([false, true, false]);
    expect(b.placed).toEqual(["circle", "star"]);
    expect(b.complete).toBe(true);
  });
});
