import { describe, expect, it } from "vitest";
import { classifyStart, computePlayBand, isInertStart } from "../../src/input/edgeGuard";

describe("edge guard", () => {
  const band = computePlayBand({ width: 390, height: 844 });

  it("computes the play band: 50 px top, 70 px bottom, inert side borders", () => {
    expect(band).toEqual({ left: 14, top: 50, right: 376, bottom: 774 });
  });

  it("adds safe area insets on top", () => {
    expect(computePlayBand({ width: 390, height: 844 }, { top: 47, right: 0, bottom: 34, left: 0 })).toEqual({
      left: 14,
      top: 97,
      right: 376,
      bottom: 740,
    });
  });

  it("marks an edge thumb inert and a centre touch playable", () => {
    expect(classifyStart({ x: 4, y: 400 }, band)).toBe("edge");
    expect(classifyStart({ x: 386, y: 400 }, band)).toBe("edge");
    expect(classifyStart({ x: 195, y: 20 }, band)).toBe("band");
    expect(classifyStart({ x: 195, y: 800 }, band)).toBe("band");
    expect(classifyStart({ x: 195, y: 400 }, band)).toBe("play");
    expect(isInertStart({ x: 4, y: 400 }, band)).toBe(true);
    expect(isInertStart({ x: 195, y: 400 }, band)).toBe(false);
  });
});
