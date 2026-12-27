/**
 * Wayfinder's Ocean Shapes: the pure rules. No DOM here, so every rule is unit
 * tested directly: round make up, tap or drag, the magnetic snap, and who owns
 * which gem.
 */
import { expandRect, pointInRect, type Rect } from "../../input/pathCrossing";
import type { Point } from "../../input/pointerTracker";

export const SHAPES = ["circle", "star", "triangle", "heart", "square"] as const;
export type Shape = (typeof SHAPES)[number];

/** Teaching colours. Each shape keeps one colour so the gem and its place are easy to talk about. */
export const SHAPE_COLOUR: Record<Shape, string> = {
  circle: "#3E7BFA",
  star: "#FFC53D",
  triangle: "#3DBE6C",
  heart: "#E5484D",
  square: "#FF8A3D",
};

/** A release this close to where the finger started is a tap, even after a slow hold. */
export const TAP_PX = 16;
/** The slot's magnetic reach beyond its own edge. */
export const SNAP_PX = 32;
/** Two gems for the first three rounds, then three. */
export const ROUNDS_BEFORE_THREE = 3;

export interface ShapesRound {
  /** The cut outs on the sail, left to right. */
  slots: Shape[];
  /** The gems on the sand, left to right. */
  gems: Shape[];
}

export function shapeCount(index: number): 2 | 3 {
  return index < ROUNDS_BEFORE_THREE ? 2 : 3;
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Each shape appears once per round. `avoid` keeps the next round from repeating the last one where it can. */
export function makeShapesRound(index: number, rand: () => number = Math.random, n: number = shapeCount(index), avoid: readonly Shape[] = []): ShapesRound {
  const count = Math.max(2, Math.min(SHAPES.length, Math.round(n)));
  const fresh = shuffle(SHAPES.filter((s) => !avoid.includes(s)), rand);
  const rest = shuffle(SHAPES.filter((s) => avoid.includes(s)), rand);
  const picked = [...fresh, ...rest].slice(0, count);
  return { slots: shuffle(picked, rand), gems: shuffle(picked, rand) };
}

export type ReleaseKind = "tap" | "drag";

/** Tap to fly: judged only on where the finger ends up, so a slow hold still counts. */
export function releaseKind(start: Point, end: Point): ReleaseKind {
  return Math.hypot(end.x - start.x, end.y - start.y) <= TAP_PX ? "tap" : "drag";
}

/** Past this the gem follows the finger. */
export function isDragging(start: Point, now: Point): boolean {
  return Math.hypot(now.x - start.x, now.y - start.y) > TAP_PX;
}

/** Magnetic snap: the gem's centre or the fingertip inside the slot grown by 32 px. */
export function shouldSnap(gemCentre: Point, finger: Point, slot: Rect): boolean {
  const reach = expandRect(slot, SNAP_PX);
  return pointInRect(gemCentre, reach) || pointInRect(finger, reach);
}

export interface GemBoard {
  /** True when this pointer now owns this gem. One pointer per gem, one gem per pointer. */
  grab(shape: Shape, pointerId: number): boolean;
  holder(pointerId: number): Shape | null;
  /** Lets go without placing. Returns the gem that was held. */
  release(pointerId: number): Shape | null;
  /** True the first time a gem is placed. */
  place(shape: Shape): boolean;
  /** True exactly once, when every gem is placed. */
  finish(): boolean;
  readonly placed: Shape[];
  readonly held: number;
  readonly complete: boolean;
}

export function createGemBoard(shapes: readonly Shape[]): GemBoard {
  const owner = new Map<Shape, number>();
  const byPointer = new Map<number, Shape>();
  const placed: Shape[] = [];
  let finished = false;
  const free = (shape: Shape) => {
    const id = owner.get(shape);
    if (id !== undefined) byPointer.delete(id);
    owner.delete(shape);
  };
  return {
    grab(shape, pointerId) {
      if (!shapes.includes(shape) || placed.includes(shape) || owner.has(shape) || byPointer.has(pointerId)) return false;
      owner.set(shape, pointerId);
      byPointer.set(pointerId, shape);
      return true;
    },
    holder: (pointerId) => byPointer.get(pointerId) ?? null,
    release(pointerId) {
      const shape = byPointer.get(pointerId) ?? null;
      if (shape) free(shape);
      return shape;
    },
    place(shape) {
      if (!shapes.includes(shape) || placed.includes(shape)) return false;
      free(shape);
      placed.push(shape);
      return true;
    },
    finish() {
      if (finished || placed.length < shapes.length) return false;
      finished = true;
      return true;
    },
    get placed() {
      return [...placed];
    },
    get held() {
      return owner.size;
    },
    get complete() {
      return placed.length >= shapes.length;
    },
  };
}
