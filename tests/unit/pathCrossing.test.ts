import { describe, expect, it } from "vitest";
import { createCrossingDetector, segmentEntry, type CrossTarget } from "../../src/input/pathCrossing";

const three: CrossTarget[] = [
  { id: "a", rect: { left: 0, top: 0, right: 80, bottom: 80 } },
  { id: "b", rect: { left: 100, top: 0, right: 180, bottom: 80 } },
  { id: "c", rect: { left: 200, top: 0, right: 280, bottom: 80 } },
];

describe("path crossing", () => {
  it("reports a fast swipe over three rectangles in travel order", () => {
    const d = createCrossingDetector(three);
    expect(d.begin(1, { x: -30, y: 40 })).toEqual([]);
    // One single move event jumps across all three.
    expect(d.segment(1, { x: -30, y: 40 }, { x: 320, y: 40 })).toEqual(["a", "b", "c"]);
  });

  it("reports the reverse order for the reverse swipe", () => {
    const d = createCrossingDetector(three);
    d.begin(1, { x: 320, y: 40 });
    expect(d.segment(1, { x: 320, y: 40 }, { x: -30, y: 40 })).toEqual(["c", "b", "a"]);
  });

  it("does not repeat on jitter, and needs a clear exit before a repeat", () => {
    const d = createCrossingDetector(three, 8);
    expect(d.begin(1, { x: 40, y: 40 })).toEqual(["a"]);
    // Wobble inside, and just over the edge by less than the exit margin.
    expect(d.segment(1, { x: 40, y: 40 }, { x: 78, y: 42 })).toEqual([]);
    expect(d.segment(1, { x: 78, y: 42 }, { x: 84, y: 41 })).toEqual([]);
    expect(d.segment(1, { x: 84, y: 41 }, { x: 76, y: 40 })).toEqual([]);
    // A clear exit, then back in: one more entry.
    expect(d.segment(1, { x: 76, y: 40 }, { x: 92, y: 40 })).toEqual([]);
    expect(d.segment(1, { x: 92, y: 40 }, { x: 60, y: 40 })).toEqual(["a"]);
  });

  it("fires once per entry across several moves", () => {
    const d = createCrossingDetector(three);
    d.begin(1, { x: -10, y: 40 });
    const seen: string[] = [];
    for (let x = -10; x < 300; x += 7) seen.push(...d.segment(1, { x, y: 40 }, { x: x + 7, y: 40 }));
    expect(seen).toEqual(["a", "b", "c"]);
  });

  it("keeps two fingers separate", () => {
    const d = createCrossingDetector(three);
    expect(d.begin(1, { x: 40, y: 40 })).toEqual(["a"]);
    expect(d.begin(2, { x: 240, y: 40 })).toEqual(["c"]);
    expect(d.segment(2, { x: 240, y: 40 }, { x: 40, y: 40 })).toEqual(["b", "a"]);
    d.end(1);
    d.end(1);
    expect(d.begin(1, { x: 140, y: 40 })).toEqual(["b"]);
  });

  it("misses a rectangle the segment does not touch", () => {
    expect(segmentEntry({ x: 0, y: 200 }, { x: 300, y: 200 }, three[0]!.rect)).toBeNull();
    expect(segmentEntry({ x: -40, y: 40 }, { x: 40, y: 40 }, three[0]!.rect)).toBeCloseTo(0.5);
  });
});
