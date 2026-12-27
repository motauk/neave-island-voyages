import { describe, expect, it } from "vitest";
import { pickHero, renderModule } from "../../scripts/select-hero.mjs";

describe("hero selection", () => {
  it("uses the svg when it is the only file", () => {
    const r = pickHero(["hero-neave.svg"]);
    expect(r.file).toBe("hero-neave.svg");
    expect(r.warning).toBeNull();
  });

  it("prefers a png over the svg", () => {
    const r = pickHero(["hero-neave.svg", "hero-neave.png", "other.png"]);
    expect(r.file).toBe("hero-neave.png");
    expect(r.fallback).toBe("hero-neave.svg");
    expect(r.warning).toBeNull();
  });

  it("prefers a webp over png and svg, and warns about two overrides", () => {
    expect(pickHero(["hero-neave.svg", "hero-neave.webp"]).file).toBe("hero-neave.webp");
    const both = pickHero(["hero-neave.png", "hero-neave.svg", "hero-neave.webp"]);
    expect(both.file).toBe("hero-neave.webp");
    expect(both.warning).toMatch(/Two hero overrides/);
  });

  it("writes relative paths, so the build works on any sub path", () => {
    const out = renderModule(pickHero(["hero-neave.svg", "hero-neave.png"]));
    expect(out).toContain('HERO_SRC = "assets/hero-neave.png"');
    expect(out).toContain('HERO_FALLBACK = "assets/hero-neave.svg"');
  });
});
