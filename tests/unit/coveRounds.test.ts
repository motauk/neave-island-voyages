import { describe, expect, it } from "vitest";
import { COLOURS, confusable, createCounter, EARLY_ROUNDS, makeColourRound, makeCountRound, roundAt } from "../../src/scenes/cove/rounds";

/** Small seeded generator, so a failure can be repeated. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe("colour rounds", () => {
  it("always has three different colours and exactly one match", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rng = seeded(seed);
      for (let index = 0; index < 8; index++) {
        const r = makeColourRound(index, rng);
        expect(r.options).toHaveLength(3);
        expect(new Set(r.options).size).toBe(3);
        expect(r.options.filter((c) => c === r.target)).toHaveLength(1);
        for (const c of r.options) expect(COLOURS).toContain(c);
      }
    }
  });

  it("never pairs red with orange or blue with purple in the first three rounds", () => {
    for (let seed = 1; seed <= 600; seed++) {
      const rng = seeded(seed);
      for (let index = 0; index < EARLY_ROUNDS; index++) {
        const { options } = makeColourRound(index, rng);
        for (const a of options) for (const b of options) expect(confusable(a, b), `${options.join(",")} seed ${seed}`).toBe(false);
      }
    }
  });

  it("does not repeat the previous target", () => {
    for (let seed = 1; seed <= 200; seed++) expect(makeColourRound(4, seeded(seed), "red").target).not.toBe("red");
  });
});

describe("counting rounds", () => {
  it("climbs one to five, then stays between one and five", () => {
    expect([0, 1, 2, 3, 4].map((i) => makeCountRound(i).n)).toEqual([1, 2, 3, 4, 5]);
    for (let seed = 1; seed <= 200; seed++) {
      const n = makeCountRound(9, seeded(seed)).n;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(5);
    }
  });

  it("alternates colour and counting rounds", () => {
    expect([0, 1, 2, 3].map((s) => roundAt(s, seeded(7)).type)).toEqual(["colour", "count", "colour", "count"]);
  });

  it("never double counts an item", () => {
    const c = createCounter(3);
    expect(c.collect("a")).toBe(0);
    expect(c.collect("a")).toBeNull();
    expect(c.collect("b")).toBe(1);
    expect(c.count).toBe(2);
    expect(c.done).toBe(false);
    expect(c.finish()).toBe(false);
  });

  it("two simultaneous taps on the last pearl finish exactly one round", () => {
    const c = createCounter(5);
    for (let i = 0; i < 4; i++) c.collect(i);
    const finishes: boolean[] = [];
    // Two fingers land on the last pearl in the same frame.
    for (const _finger of [1, 2]) {
      const order = c.collect(4);
      if (order !== null || c.done) finishes.push(c.finish());
    }
    expect(c.count).toBe(5);
    expect(finishes.filter(Boolean)).toHaveLength(1);
    expect(c.collect(4)).toBeNull();
  });
});
