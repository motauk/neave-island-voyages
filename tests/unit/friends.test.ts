import { describe, expect, it } from "vitest";
import { CALLS, CREATURE_IDS, type CreatureId } from "../../src/audio/creatures";
import { PHRASES, whereIsPhrase } from "../../src/audio/phrases";
import { createFindRound, FRIENDS, isFriend, isMatch, pickFriend, quietest } from "../../src/scenes/animals/friends";

describe("island animal friends", () => {
  it("has six friends: three on the water and three on the sand, no rooster", () => {
    expect(FRIENDS.map((f) => f.id).sort()).toEqual([...CREATURE_IDS].sort());
    expect(FRIENDS.slice(0, 3).every((f) => f.home === "water")).toBe(true);
    expect(FRIENDS.slice(3).every((f) => f.home === "sand")).toBe(true);
    expect(FRIENDS.slice(0, 3).map((f) => f.id)).toEqual(["turtle", "dolphin", "whale"]);
    expect(isFriend("rooster")).toBe(false);
    expect(isFriend("piglet")).toBe(true);
    expect(isFriend(undefined)).toBe(false);
  });

  it("every friend has a spoken name of one word", () => {
    for (const f of FRIENDS) {
      expect(PHRASES[f.id].text).toBe(f.name);
      expect(f.name.split(" ")).toHaveLength(1);
    }
  });

  it("every call keeps its main energy above 400 Hz and lasts 1.2 s at most", () => {
    for (const id of CREATURE_IDS) {
      expect(CALLS[id].lowHz, id).toBeGreaterThanOrEqual(400);
      expect(CALLS[id].highHz, id).toBeLessThanOrEqual(3200);
      expect(CALLS[id].ms, id).toBeLessThanOrEqual(1200);
    }
  });
});

describe("find the friend", () => {
  it("picks one of the six, and never the same friend twice running", () => {
    let prev: CreatureId | null = null;
    const seen = new Set<CreatureId>();
    for (let i = 0; i < 300; i++) {
      const next = pickFriend(prev);
      expect(CREATURE_IDS).toContain(next);
      expect(next).not.toBe(prev);
      seen.add(next);
      prev = next;
    }
    expect(seen.size).toBe(6);
    // The ends of the random range stay inside the list.
    expect(CREATURE_IDS).toContain(pickFriend(null, () => 0));
    expect(CREATURE_IDS).toContain(pickFriend("turtle", () => 0.999999));
    expect(CREATURE_IDS).toContain(pickFriend("turtle", () => 1));
  });

  it("accepts only the wanted friend as the match", () => {
    for (const target of CREATURE_IDS) {
      for (const tapped of CREATURE_IDS) expect(isMatch(target, tapped)).toBe(target === tapped);
    }
    expect(isMatch(null, "crab")).toBe(false); // explore mode has nothing to find
  });

  it("a round is found once: other friends never finish it, and a second tap does not finish it again", () => {
    const r = createFindRound("whale");
    expect(r.target).toBe("whale");
    for (const id of CREATURE_IDS) if (id !== "whale") expect(r.tap(id)).toBe(false);
    expect(r.found).toBe(false);
    expect(r.tap("whale")).toBe(true);
    expect(r.found).toBe(true);
    expect(r.tap("whale")).toBe(false);
    expect(r.tap("crab")).toBe(false);
  });

  it("the prompt is five words or fewer", () => {
    for (const f of FRIENDS) {
      const p = whereIsPhrase(f.name.toLowerCase());
      expect(p.text).toBe(`Where is the ${f.name.toLowerCase()}?`);
      expect(p.text.split(" ").length).toBeLessThanOrEqual(5);
    }
  });
});

describe("explore mode hint", () => {
  it("invites the friend tapped least, first in row order", () => {
    const taps = { turtle: 0, parrot: 0, dolphin: 0, whale: 0, crab: 0, piglet: 0 };
    expect(quietest(taps)).toBe("turtle");
    expect(quietest({ ...taps, turtle: 2 })).toBe("dolphin");
    expect(quietest({ turtle: 3, dolphin: 3, whale: 3, parrot: 3, crab: 1, piglet: 2 })).toBe("crab");
  });
});
