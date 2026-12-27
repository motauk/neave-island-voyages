import { describe, expect, it } from "vitest";
import { PointerTracker } from "../../src/input/pointerTracker";

describe("PointerTracker", () => {
  it("tracks two contacts independently", () => {
    const t = new PointerTracker();
    t.down(1, { x: 10, y: 10 }, { scene: "map" });
    t.down(2, { x: 200, y: 300 }, { scene: "map" });
    t.move(1, { x: 13, y: 14 });
    expect(t.size).toBe(2);
    expect(t.get(1)?.last).toEqual({ x: 13, y: 14 });
    expect(t.get(1)?.origin).toEqual({ x: 10, y: 10 });
    expect(t.get(1)?.travel).toBe(5);
    expect(t.get(2)?.last).toEqual({ x: 200, y: 300 });
    expect(t.get(2)?.travel).toBe(0);
  });

  it("cancel discards only its own contact and is safe to repeat", () => {
    const t = new PointerTracker();
    t.down(1, { x: 0, y: 0 }, { scene: "map" });
    t.down(2, { x: 5, y: 5 }, { scene: "map" });
    expect(t.cancel(1)?.id).toBe(1);
    expect(t.cancel(1)).toBeUndefined();
    expect(t.up(1)).toBeUndefined();
    expect(t.has(2)).toBe(true);
    expect(t.size).toBe(1);
  });

  it("an inert (edge or palm) contact owns nothing until lifted", () => {
    const t = new PointerTracker();
    t.down(7, { x: 2, y: 400 }, { scene: "map", inert: true, owner: "gem-1" });
    expect(t.get(7)?.owner).toBeNull();
    expect(t.claim(7, "gem-1")).toBe(false);
    expect(t.activeCount).toBe(0);
    // A second finger is not blocked by the resting one.
    t.down(8, { x: 200, y: 400 }, { scene: "map" });
    expect(t.claim(8, "gem-1")).toBe(true);
    expect(t.activeCount).toBe(1);
    // Lifted and put down again in the play area, the same id can own things.
    t.up(7);
    t.down(7, { x: 150, y: 400 }, { scene: "map" });
    expect(t.claim(7, "gem-2")).toBe(true);
  });

  it("allows one pointer per owner and one owner per pointer", () => {
    const t = new PointerTracker();
    t.down(1, { x: 0, y: 0 }, { scene: "shapes" });
    t.down(2, { x: 0, y: 0 }, { scene: "shapes" });
    expect(t.claim(1, "gem-a")).toBe(true);
    expect(t.claim(2, "gem-a")).toBe(false);
    expect(t.claim(1, "gem-b")).toBe(false);
    expect(t.claim(2, "gem-b")).toBe(true);
    expect(t.ownerOf("gem-a")?.id).toBe(1);
    t.release(1);
    expect(t.claim(2, "gem-a")).toBe(false); // finger 2 still holds gem-b
    expect(t.ownerOf("gem-a")).toBeUndefined();
  });

  it("clears by scene and clears everything", () => {
    const t = new PointerTracker();
    t.down(1, { x: 0, y: 0 }, { scene: "map" });
    t.down(2, { x: 0, y: 0 }, { scene: "cove" });
    t.clearScene("map");
    expect(t.has(1)).toBe(false);
    expect(t.has(2)).toBe(true);
    t.clear();
    t.clear();
    expect(t.size).toBe(0);
  });

  it("reports whether a playing finger is inside a rectangle", () => {
    const t = new PointerTracker();
    const rect = { left: 0, top: 0, right: 100, bottom: 100 };
    t.down(1, { x: 50, y: 50 }, { scene: "cove", inert: true });
    expect(t.anyInside(rect)).toBe(false);
    t.down(2, { x: 50, y: 50 }, { scene: "cove" });
    expect(t.anyInside(rect)).toBe(true);
  });
});
