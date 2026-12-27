/**
 * Edge and palm forgiveness. A hand holding the phone rests a thumb or palm on
 * the left or right edge. That contact must own nothing, and must never stop a
 * second finger from playing.
 *
 *  edge  inert border on the left and right: no response at all
 *  band  above or below the play band: a ripple, but it can own no target
 *  play  everything else
 */
import type { Point } from "./pointerTracker";
import type { Rect } from "./pathCrossing";

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface GuardConfig {
  bandTop: number;
  bandBottom: number;
  edgeInert: number;
}

export const DEFAULT_GUARD: GuardConfig = { bandTop: 50, bandBottom: 70, edgeInert: 14 };

export type Zone = "play" | "band" | "edge";

/** The rectangle in which interactive things may sit and fingers may own them. */
export function computePlayBand(
  viewport: { width: number; height: number },
  insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 },
  cfg: GuardConfig = DEFAULT_GUARD,
): Rect {
  return {
    left: insets.left + cfg.edgeInert,
    top: insets.top + cfg.bandTop,
    right: viewport.width - insets.right - cfg.edgeInert,
    bottom: viewport.height - insets.bottom - cfg.bandBottom,
  };
}

export function classifyStart(p: Point, band: Rect): Zone {
  if (p.x < band.left || p.x > band.right) return "edge";
  if (p.y < band.top || p.y > band.bottom) return "band";
  return "play";
}

/** True when a contact starting here may not own anything until it is lifted. */
export function isInertStart(p: Point, band: Rect): boolean {
  return classifyStart(p, band) !== "play";
}

/** Reads the safe area insets the browser reports, through a throwaway probe element. */
export function readInsets(): Insets {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const insets: Insets = {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
  probe.remove();
  return insets;
}

/** The live play band for the current window. Recompute on resize, not per touch. */
export function currentPlayBand(cfg: GuardConfig = DEFAULT_GUARD): Rect {
  return computePlayBand({ width: window.innerWidth, height: window.innerHeight }, readInsets(), cfg);
}
