/**
 * Segment against cached rectangle tests. A fast swipe reports only a few
 * pointer positions, so testing the point alone skips targets. Testing the
 * segment between two positions catches every target on the way, in travel order.
 */
import type { Point } from "./pointerTracker";

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface CrossTarget {
  id: string;
  rect: Rect;
}

export function expandRect(r: Rect, by: number): Rect {
  return { left: r.left - by, top: r.top - by, right: r.right + by, bottom: r.bottom + by };
}

export function pointInRect(p: Point, r: Rect): boolean {
  return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
}

/**
 * Liang Barsky clip. Returns the entry parameter t in 0..1 where the segment
 * a to b first touches the rectangle, or null when it misses.
 */
export function segmentEntry(a: Point, b: Point, r: Rect): number | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, a.x - r.left],
    [dx, r.right - a.x],
    [-dy, a.y - r.top],
    [dy, r.bottom - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  return t0;
}

export interface CrossingDetector {
  /** Replace the cached rectangles (call after layout or resize, never per move). */
  setTargets(targets: CrossTarget[]): void;
  /** Finger down: targets under the point count as entered. */
  begin(pointerId: number, at: Point): string[];
  /** Finger moved from a to b: targets newly entered, in travel order. */
  segment(pointerId: number, a: Point, b: Point): string[];
  /** Finger lifted or cancelled. Safe to repeat. */
  end(pointerId: number): void;
  reset(): void;
}

/**
 * @param exitMargin how far outside a rectangle the finger must be before that
 * rectangle can fire again. This is what stops jitter on an edge from repeating a note.
 */
export function createCrossingDetector(initial: CrossTarget[] = [], exitMargin = 8): CrossingDetector {
  let targets = initial;
  const inside = new Map<number, Set<string>>();

  const setFor = (pointerId: number): Set<string> => {
    let s = inside.get(pointerId);
    if (!s) {
      s = new Set();
      inside.set(pointerId, s);
    }
    return s;
  };

  return {
    setTargets(next) {
      targets = next;
    },
    begin(pointerId, at) {
      const s = setFor(pointerId);
      s.clear();
      const hits: string[] = [];
      for (const t of targets) {
        if (pointInRect(at, t.rect)) {
          s.add(t.id);
          hits.push(t.id);
        }
      }
      return hits;
    },
    segment(pointerId, a, b) {
      const s = setFor(pointerId);
      const entered: { id: string; t: number }[] = [];
      for (const target of targets) {
        if (s.has(target.id)) continue;
        const t = segmentEntry(a, b, target.rect);
        if (t !== null) entered.push({ id: target.id, t });
      }
      entered.sort((p, q) => p.t - q.t);
      for (const e of entered) s.add(e.id);
      // A clear exit is needed before a repeat: only forget a target once the
      // finger has ended up properly outside it.
      for (const target of targets) {
        if (s.has(target.id) && !pointInRect(b, expandRect(target.rect, exitMargin))) s.delete(target.id);
      }
      return entered.map((e) => e.id);
    },
    end(pointerId) {
      inside.delete(pointerId);
    },
    reset() {
      inside.clear();
    },
  };
}
