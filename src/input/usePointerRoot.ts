/**
 * The one place raw pointer events enter the app. Registers every contact in
 * the shared tracker before any target sees it, marks edge and palm contacts
 * inert, and answers touches on empty water or sand with a ripple and a plip.
 *
 * Rule for the rest of the app: never stopPropagation on a pointer event. The
 * window listeners here are what remove a contact when its finger lifts.
 */
import { type RefObject, useEffect } from "react";
import { plip } from "../audio/instruments";
import { spawnRipple } from "../components/Ripple";
import { classifyStart, currentPlayBand } from "./edgeGuard";
import type { Rect } from "./pathCrossing";
import { bindTrackerLifecycle, tracker } from "./pointerTracker";

export function usePointerRoot(ref: RefObject<HTMLElement | null>, getScene: () => string): void {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let band: Rect = currentPlayBand();
    const remeasure = () => {
      band = currentPlayBand();
    };

    const onDown = (e: PointerEvent) => {
      const p = { x: e.clientX, y: e.clientY };
      const zone = classifyStart(p, band);
      tracker.down(e.pointerId, p, { scene: getScene(), inert: zone !== "play", time: e.timeStamp });
      if (zone === "edge") return; // a hand holding the phone: no response at all
      const onTarget = e.target instanceof Element && e.target.closest("[data-target]") !== null;
      if (!onTarget) {
        spawnRipple(p.x, p.y);
        plip();
      }
    };
    const onMove = (e: PointerEvent) => {
      tracker.move(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const onEnd = (e: PointerEvent) => {
      tracker.up(e.pointerId);
    };

    root.addEventListener("pointerdown", onDown, { capture: true });
    root.addEventListener("pointermove", onMove, { capture: true });
    // Bubble phase on the window: runs after every target handler.
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    window.addEventListener("resize", remeasure);
    window.addEventListener("orientationchange", remeasure);
    const unbind = bindTrackerLifecycle(tracker);
    return () => {
      root.removeEventListener("pointerdown", onDown, { capture: true });
      root.removeEventListener("pointermove", onMove, { capture: true });
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("orientationchange", remeasure);
      unbind();
    };
  }, [ref, getScene]);
}
