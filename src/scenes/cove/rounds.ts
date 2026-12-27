/**
 * Round generators and the counting state for Shells & Colours Cove. Pure, so
 * the rules ("exactly one match", "no confusable pair early", "never double
 * count") are unit tested without a browser.
 */
export const COLOURS = ["red", "yellow", "blue", "green", "purple", "orange"] as const;
export type Colour = (typeof COLOURS)[number];
export const TREASURES = ["shell", "starfish", "flower"] as const;
export type Treasure = (typeof TREASURES)[number];
export const COUNTABLES = ["coconut", "pearl"] as const;
export type Countable = (typeof COUNTABLES)[number];

export const COLOUR_HEX: Record<Colour, string> = {
  red: "#E5484D",
  orange: "#FF8A3D",
  yellow: "#FFC53D",
  green: "#3DBE6C",
  blue: "#3E7BFA",
  purple: "#8E5BD9",
};

/** Pairs a toddler mixes up. Never shown together in the first three colour rounds. */
const CONFUSABLE: readonly (readonly [Colour, Colour])[] = [
  ["red", "orange"],
  ["blue", "purple"],
];
export const EARLY_ROUNDS = 3;

export function confusable(a: Colour, b: Colour): boolean {
  return CONFUSABLE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export type Rng = () => number;

function pick<T>(list: readonly T[], rng: Rng): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))] as T;
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export interface ColourRound {
  type: "colour";
  index: number;
  kind: Treasure;
  target: Colour;
  /** Three colours in screen order, exactly one of them the target. */
  options: Colour[];
}

export interface CountRound {
  type: "count";
  index: number;
  kind: Countable;
  n: number;
}

export type Round = ColourRound | CountRound;

/** @param index which colour round this is, from 0. @param avoid the previous target, for variety. */
export function makeColourRound(index: number, rng: Rng = Math.random, avoid?: Colour): ColourRound {
  const early = index < EARLY_ROUNDS;
  const target = pick(COLOURS.filter((c) => c !== avoid), rng);
  const others: Colour[] = [];
  let pool = COLOURS.filter((c) => c !== target && !(early && confusable(c, target)));
  while (others.length < 2) {
    const next = pick(pool, rng);
    others.push(next);
    pool = pool.filter((c) => c !== next && !(early && confusable(c, next)));
  }
  return { type: "colour", index, kind: TREASURES[index % TREASURES.length] as Treasure, target, options: shuffle([target, ...others], rng) };
}

/** Counts climb one to five, then vary. Coconuts and pearls take turns. */
export function makeCountRound(index: number, rng: Rng = Math.random, n?: number): CountRound {
  const count = n ?? (index < 5 ? index + 1 : 1 + Math.min(4, Math.floor(rng() * 5)));
  return { type: "count", index, kind: COUNTABLES[index % COUNTABLES.length] as Countable, n: Math.max(1, Math.min(5, count)) };
}

/** Colour and counting rounds alternate, colour first. No counter, no end. */
export function roundAt(seq: number, rng: Rng = Math.random, avoid?: Colour): Round {
  const index = Math.floor(seq / 2);
  return seq % 2 === 0 ? makeColourRound(index, rng, avoid) : makeCountRound(index, rng);
}

export interface Counter {
  /** Marks an item collected before any animation. Returns its order from 0, or null if already loaded. */
  collect(id: string | number): number | null;
  /** True exactly once, when everything is loaded. */
  finish(): boolean;
  readonly count: number;
  readonly done: boolean;
}

export function createCounter(total: number): Counter {
  const loaded = new Set<string>();
  let finished = false;
  return {
    collect(id) {
      const key = String(id);
      if (loaded.has(key) || loaded.size >= total) return null;
      loaded.add(key);
      return loaded.size - 1;
    },
    finish() {
      if (finished || loaded.size < total) return false;
      finished = true;
      return true;
    },
    get count() {
      return loaded.size;
    },
    get done() {
      return loaded.size >= total;
    },
  };
}
