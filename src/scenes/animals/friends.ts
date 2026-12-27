/**
 * Island Animal Friends: the pure rules. Who the friends are, where they live,
 * and how "find the friend" picks one and accepts only that one.
 */
import { CREATURE_IDS, type CreatureId } from "../../audio/creatures";

export interface Friend {
  id: CreatureId;
  /** Spoken after the call, and used in the find prompt. */
  name: string;
  home: "water" | "sand";
}

/** Two rows of three: water friends on the water, land friends on the sand. */
export const FRIENDS: readonly Friend[] = [
  { id: "turtle", name: "Turtle", home: "water" },
  { id: "dolphin", name: "Dolphin", home: "water" },
  { id: "whale", name: "Whale", home: "water" },
  { id: "parrot", name: "Parrot", home: "sand" },
  { id: "crab", name: "Crab", home: "sand" },
  { id: "piglet", name: "Piglet", home: "sand" },
];

export type AnimalsMode = "explore" | "find";

export function isFriend(id: unknown): id is CreatureId {
  return typeof id === "string" && (CREATURE_IDS as readonly string[]).includes(id);
}

/** Picks the friend to find. Never the same friend twice running. */
export function pickFriend(previous: CreatureId | null = null, rand: () => number = Math.random): CreatureId {
  const pool = FRIENDS.filter((f) => f.id !== previous);
  return (pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))] as Friend).id;
}

/** Find mode accepts only the wanted friend. Explore mode has nothing to match. */
export function isMatch(target: CreatureId | null, tapped: CreatureId): boolean {
  return target !== null && target === tapped;
}

export interface FindRound {
  readonly target: CreatureId;
  /** True the first time the wanted friend is tapped. Every other tap is false. */
  tap(id: CreatureId): boolean;
  readonly found: boolean;
}

export function createFindRound(target: CreatureId): FindRound {
  let found = false;
  return {
    target,
    tap(id) {
      if (found || !isMatch(target, id)) return false;
      found = true;
      return true;
    },
    get found() {
      return found;
    },
  };
}

/** Explore mode's gentle invitation: the friend tapped least so far, first in row order. */
export function quietest(taps: Readonly<Record<CreatureId, number>>): CreatureId {
  let best = (FRIENDS[0] as Friend).id;
  for (const f of FRIENDS) if (taps[f.id] < taps[best]) best = f.id;
  return best;
}
