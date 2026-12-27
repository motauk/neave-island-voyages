import { describe, expect, it } from "vitest";
import {
  bandAt,
  bandEdges,
  createBandTracker,
  createFollowRound,
  FOLLOW_PATTERN,
  isLow,
  nearestGap,
  quietestShell,
  reefLayout,
  SHELL_SIZE,
  shellCentres,
  stageSize,
} from "../../src/scenes/reef/reefLogic";

/** Column edges for a 390 px wide phone, with the stage centred. */
function edgesFor(width: number) {
  const l = reefLayout(width);
  const left = (width - stageSize(l).width) / 2;
  const xs = shellCentres(l).map((c) => left + c.x);
  return { xs, edges: bandEdges(xs), l, left };
}

describe("reef layout", () => {
  it.each([390, 375, 320, 430])("keeps neighbours 92 px or more apart at %i wide", (width) => {
    expect(nearestGap(reefLayout(width))).toBeGreaterThanOrEqual(92);
  });

  it("fits inside the screen with room for the inert edges at 390 and 375", () => {
    for (const width of [390, 375]) {
      const { width: w } = stageSize(reefLayout(width));
      expect((width - w) / 2).toBeGreaterThanOrEqual(14);
    }
    expect(stageSize(reefLayout(320)).width).toBeLessThanOrEqual(320);
  });

  it("zig zags: shells 1, 3 and 5 low, shells 2 and 4 high, left to right", () => {
    const l = reefLayout(390);
    const c = shellCentres(l);
    expect(c.map((p) => p.x)).toEqual([40, 110, 180, 250, 320]);
    expect(c.map((_, i) => isLow(i))).toEqual([true, false, true, false, true]);
    expect(c[0]!.y - c[1]!.y).toBe(l.dy);
    expect(stageSize(l)).toEqual({ width: 360, height: 60 + SHELL_SIZE });
  });
});

describe("reef columns", () => {
  it("splits the screen into five columns at the midpoints", () => {
    const { edges } = edgesFor(390);
    expect(edges).toEqual([90, 160, 230, 300]);
    expect([0, 89, 90, 200, 299, 300, 389].map((x) => bandAt(x, edges))).toEqual([0, 0, 1, 2, 3, 4, 4]);
  });

  it("a horizontal sweep left to right plays the five notes in order", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    const played = [...t.down(1, xs[0]!, 0)];
    for (let x = xs[0]!; x <= xs[4]!; x += 9) played.push(...t.move(1, x));
    played.push(...t.move(1, xs[4]!));
    expect(played).toEqual([0, 1, 2, 3, 4]);
  });

  it("a horizontal sweep right to left plays the five notes in order", () => {
    const { xs, edges } = edgesFor(375);
    const t = createBandTracker(edges);
    const played = [...t.down(1, xs[4]!, 4)];
    for (let x = xs[4]!; x >= xs[0]!; x -= 7) played.push(...t.move(1, x));
    played.push(...t.move(1, xs[0]!));
    expect(played).toEqual([4, 3, 2, 1, 0]);
  });

  it("a fast swipe that reports only its two ends never skips a shell", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    expect(t.down(1, xs[0]!, 0)).toEqual([0]);
    expect(t.move(1, xs[4]!)).toEqual([1, 2, 3, 4]);
    expect(t.move(1, xs[1]!)).toEqual([3, 2, 1]);
  });

  it("jitter inside one column plays one note", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    const played = [...t.down(1, xs[2]!, 2)];
    for (const d of [3, -4, 6, -2, 9, -9, 12, -12, 0]) played.push(...t.move(1, xs[2]! + d));
    expect(played).toEqual([2]);
  });

  it("jitter on a column edge does not repeat either note", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    const edge = edges[1]!;
    const played = [...t.down(1, xs[1]!, 1)];
    // Wobbling a few px either side of the line: inside the exit margin, so silent.
    for (const d of [-3, 3, -5, 5, -7, 7]) played.push(...t.move(1, edge + d));
    expect(played).toEqual([1]);
    // A clear move into the next column plays it once, and wobbling back stays silent.
    played.push(...t.move(1, edge + 12));
    for (const d of [-3, 3, -6, 2]) played.push(...t.move(1, edge + d));
    expect(played).toEqual([1, 2]);
  });

  it("a finger put down on a shell's overhang belongs to that shell", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    // The right hand 5 px of shell 1 hang over into column 2.
    const x = xs[0]! + SHELL_SIZE / 2 - 2;
    expect(bandAt(x, edges)).toBe(1);
    expect(t.down(1, x, 0)).toEqual([0]);
    expect(t.move(1, x + 1)).toEqual([]);
    expect(t.move(1, x - 1)).toEqual([]);
  });

  it("a finger put down on open water plays nothing until it crosses into another column", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    expect(t.down(1, xs[2]!, null)).toEqual([]);
    expect(t.move(1, xs[2]! + 4)).toEqual([]);
    expect(t.move(1, xs[3]!)).toEqual([3]);
  });

  it("two fingers are tracked apart, and a lifted finger plays nothing more", () => {
    const { xs, edges } = edgesFor(390);
    const t = createBandTracker(edges);
    expect(t.down(1, xs[0]!, 0)).toEqual([0]);
    expect(t.down(2, xs[4]!, 4)).toEqual([4]);
    expect(t.move(1, xs[1]!)).toEqual([1]);
    expect(t.move(2, xs[3]!)).toEqual([3]);
    t.end(1);
    expect(t.has(1)).toBe(false);
    expect(t.move(1, xs[4]!)).toEqual([]);
    expect(t.move(2, xs[2]!)).toEqual([2]);
    t.end(1);
    t.reset();
    expect(t.move(2, xs[0]!)).toEqual([]);
  });

  it("uses new edges after a resize", () => {
    const t = createBandTracker(edgesFor(390).edges);
    const small = edgesFor(375);
    t.setEdges(small.edges);
    expect(t.down(1, small.xs[0]!, 0)).toEqual([0]);
    expect(t.move(1, small.xs[2]!)).toEqual([1, 2]);
  });
});

describe("follow Tidey", () => {
  it("moves the glow on only when the glowing shell is played, with no fail state", () => {
    const f = createFollowRound();
    expect(f.target).toBe(0);
    expect(f.play(3)).toBe(false);
    expect(f.target).toBe(0);
    expect(f.followed).toBe(0);
    expect(f.play(0)).toBe(true);
    expect(f.target).toBe(1);
    expect(f.followed).toBe(1);
  });

  it("walks up and back down, and reports the end of each lap", () => {
    const f = createFollowRound();
    const seen: number[] = [];
    const laps: boolean[] = [];
    for (let i = 0; i < FOLLOW_PATTERN.length * 2; i++) {
      seen.push(f.target);
      f.play(f.target);
      laps.push(f.lapDone);
    }
    expect(seen).toEqual([...FOLLOW_PATTERN, ...FOLLOW_PATTERN]);
    expect(laps.filter(Boolean)).toHaveLength(2);
    expect(laps[FOLLOW_PATTERN.length - 1]).toBe(true);
    expect(f.play(4)).toBe(false);
    expect(f.lapDone).toBe(false);
  });

  it("never asks for the same shell twice in a row", () => {
    const loop = [...FOLLOW_PATTERN, FOLLOW_PATTERN[0]];
    for (let i = 1; i < loop.length; i++) expect(loop[i]).not.toBe(loop[i - 1]);
  });
});

describe("gentle hint", () => {
  it("picks the shell played least, leftmost on a tie", () => {
    expect(quietestShell([0, 0, 0, 0, 0])).toBe(0);
    expect(quietestShell([2, 1, 1, 3, 1])).toBe(1);
    expect(quietestShell([1, 1, 1, 1, 0])).toBe(4);
  });
});
