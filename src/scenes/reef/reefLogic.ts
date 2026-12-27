/**
 * Rhythm of the Reef: pure rules, no DOM.
 *
 * Five shells in a zig zag, low to high pitch from left to right. A tap plays
 * the shell under the finger. A slide plays one note per column the finger
 * crosses, so a straight swipe plays the five notes in pitch order whichever
 * way it goes, however fast it is, and jitter on a column edge never repeats.
 */

export const SHELL_COUNT = 5;
/** Shell diameter in px. The minimum touch target. */
export const SHELL_SIZE = 80;
/** A finger must be this far outside its column before the next one sounds. */
export const BAND_EXIT_MARGIN = 8;

export interface ReefLayout {
  /** Centre to centre across, between one shell and the next. */
  dx: number;
  /** Centre to centre down, between the high row and the low row. */
  dy: number;
}

/**
 * Zig zag spacing for a screen width. Every pair of neighbours ends up at
 * least 92 px apart, which is an 80 px shell plus the 12 px gap.
 */
export function reefLayout(width: number): ReefLayout {
  if (width < 360) return { dx: 56, dy: 73 };
  if (width < 390) return { dx: 66, dy: 65 };
  return { dx: 70, dy: 60 };
}

/** Width and height of the box that holds the five shells. */
export function stageSize(l: ReefLayout): { width: number; height: number } {
  return { width: (SHELL_COUNT - 1) * l.dx + SHELL_SIZE, height: l.dy + SHELL_SIZE };
}

/** Shells 1, 3 and 5 sit low. Shells 2 and 4 sit high. */
export function isLow(index: number): boolean {
  return index % 2 === 0;
}

/** Shell centres inside the stage box, left to right. */
export function shellCentres(l: ReefLayout): { x: number; y: number }[] {
  return Array.from({ length: SHELL_COUNT }, (_, i) => ({
    x: i * l.dx + SHELL_SIZE / 2,
    y: (isLow(i) ? l.dy : 0) + SHELL_SIZE / 2,
  }));
}

/** The smallest centre to centre distance between any two shells. */
export function nearestGap(l: ReefLayout): number {
  const c = shellCentres(l);
  let min = Infinity;
  for (let i = 0; i < c.length; i++) {
    for (let j = i + 1; j < c.length; j++) {
      const a = c[i];
      const b = c[j];
      if (a && b) min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
  return min;
}

/** Column edges between shells: the midpoints between neighbouring centres. */
export function bandEdges(centreXs: readonly number[]): number[] {
  const edges: number[] = [];
  for (let i = 1; i < centreXs.length; i++) edges.push(((centreXs[i - 1] ?? 0) + (centreXs[i] ?? 0)) / 2);
  return edges;
}

/** Which column an x position is in. The outer columns run on to the screen edges. */
export function bandAt(x: number, edges: readonly number[]): number {
  let i = 0;
  while (i < edges.length && x >= (edges[i] ?? Infinity)) i++;
  return i;
}

export interface BandTracker {
  /** Replace the column edges (after layout or resize, never per move). */
  setEdges(edges: readonly number[]): void;
  /**
   * Finger down. On a shell it plays that shell and is held to its column.
   * On open water it plays nothing, and is held to the column it landed in.
   */
  down(pointerId: number, x: number, shell: number | null): number[];
  /** Finger moved to x: the columns newly crossed, in travel order. */
  move(pointerId: number, x: number): number[];
  /** Finger lifted or cancelled. Safe to repeat. */
  end(pointerId: number): void;
  has(pointerId: number): boolean;
  reset(): void;
}

export function createBandTracker(initial: readonly number[] = [], exitMargin = BAND_EXIT_MARGIN): BandTracker {
  let edges = [...initial];
  const current = new Map<number, number>();

  return {
    setEdges(next) {
      edges = [...next];
    },
    down(pointerId, x, shell) {
      current.set(pointerId, shell ?? bandAt(x, edges));
      return shell === null ? [] : [shell];
    },
    move(pointerId, x) {
      const from = current.get(pointerId);
      if (from === undefined) return [];
      // Still inside its own column, grown by the margin: nothing new.
      const left = from === 0 ? -Infinity : (edges[from - 1] ?? -Infinity) - exitMargin;
      const right = from === edges.length ? Infinity : (edges[from] ?? Infinity) + exitMargin;
      if (x >= left && x <= right) return [];
      const to = bandAt(x, edges);
      if (to === from) return [];
      const step = to > from ? 1 : -1;
      const crossed: number[] = [];
      for (let i = from + step; i !== to + step; i += step) crossed.push(i);
      current.set(pointerId, to);
      return crossed;
    },
    end(pointerId) {
      current.delete(pointerId);
    },
    has(pointerId) {
      return current.has(pointerId);
    },
    reset() {
      current.clear();
    },
  };
}

/** Follow Tidey: the glow walks up the shells and back down, over and over. */
export const FOLLOW_PATTERN = [0, 1, 2, 3, 4, 3, 2, 1] as const;

export interface FollowRound {
  readonly target: number;
  readonly followed: number;
  /** True when this shell was the glowing one. The glow then moves on. */
  play(shell: number): boolean;
  /** True straight after the last shell of a full pattern. */
  readonly lapDone: boolean;
}

export function createFollowRound(pattern: readonly number[] = FOLLOW_PATTERN): FollowRound {
  let step = 0;
  let followed = 0;
  let lapDone = false;
  return {
    get target() {
      return pattern[step % pattern.length] ?? 0;
    },
    get followed() {
      return followed;
    },
    get lapDone() {
      return lapDone;
    },
    play(shell) {
      lapDone = false;
      if (shell !== (pattern[step % pattern.length] ?? 0)) return false;
      step++;
      followed++;
      lapDone = step % pattern.length === 0;
      return true;
    },
  };
}

/** The shell played least so far, leftmost on a tie. Used for the gentle hint. */
export function quietestShell(counts: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < counts.length; i++) if ((counts[i] ?? 0) < (counts[best] ?? 0)) best = i;
  return best;
}
