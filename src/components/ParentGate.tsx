/**
 * Parent Gate: a continuous two second press and hold, top right.
 *
 * It never pauses or freezes anything. A brief brush by a toddler does nothing
 * but pulse the ring once. It owns only a finger that started on it, so other
 * fingers keep playing during the hold. The ring is drawn from elapsed
 * monotonic time and written straight to the SVG, with no React renders.
 */
import { useEffect, useRef } from "react";
import { expandRect, pointInRect, type Rect } from "../input/pathCrossing";
import { safeCapture, safeRelease, tracker } from "../input/pointerTracker";
import { niv } from "../testHook";

export const GATE_HOLD_MS = 2000;
const DRIFT_PAD = 16;
const R = 27;
const CIRC = 2 * Math.PI * R;

export function ParentGate({ onOpen }: { onOpen: () => void }) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const btn = btnRef.current;
    const ring = ringRef.current;
    if (!btn || !ring) return;

    let holdId: number | null = null;
    let startedAt = 0;
    let raf = 0;
    let bounds: Rect | null = null;

    const draw = (progress: number) => {
      ring.style.strokeDashoffset = String(CIRC * (1 - progress));
      ring.style.opacity = progress > 0 ? "1" : "0";
    };

    const stop = (pulse: boolean) => {
      if (holdId === null) return;
      const id = holdId;
      holdId = null;
      cancelAnimationFrame(raf);
      tracker.release(id);
      safeRelease(btn, id);
      draw(0);
      btn.dataset.holding = "false";
      if (pulse) {
        // A short tap: one pulse, so a parent learns it is a hold.
        try {
          btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
        } catch {
          /* no Web Animations */
        }
      }
    };

    const tick = () => {
      if (holdId === null) return;
      const progress = (performance.now() - startedAt) / GATE_HOLD_MS;
      if (progress >= 1) {
        stop(false);
        niv.gateFires++;
        onOpenRef.current();
        return;
      }
      draw(progress);
      raf = requestAnimationFrame(tick);
    };

    const onDown = (e: PointerEvent) => {
      if (holdId !== null) return; // already held by another finger
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const contact = tracker.get(e.pointerId);
      if (contact?.inert) return;
      if (contact && !tracker.claim(e.pointerId, "gate")) return;
      holdId = e.pointerId;
      startedAt = performance.now();
      bounds = expandRect(btn.getBoundingClientRect(), DRIFT_PAD);
      safeCapture(btn, e.pointerId);
      btn.dataset.holding = "true";
      raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== holdId || !bounds) return;
      if (!pointInRect({ x: e.clientX, y: e.clientY }, bounds)) stop(false);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === holdId) stop(true);
    };
    const onCancel = (e: PointerEvent) => {
      if (e.pointerId === holdId) stop(false);
    };
    const onHide = () => stop(false);

    btn.addEventListener("pointerdown", onDown);
    // Move and up are read from the window, so the hold still ends correctly
    // when pointer capture is not available.
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    btn.addEventListener("lostpointercapture", onCancel);
    window.addEventListener("blur", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      stop(false);
      btn.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      btn.removeEventListener("lostpointercapture", onCancel);
      window.removeEventListener("blur", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  return (
    <button
      ref={btnRef}
      type="button"
      className="gate"
      data-target="gate"
      data-holding="false"
      aria-label="Grown ups: press and hold for two seconds"
    >
      <svg className="gate-svg" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="24" fill="#FDFBF7" opacity=".5" />
        {/* A small padlock: this one is for grown ups. */}
        <path d="M34 38v-4a6 6 0 0 1 12 0v4M31 38h18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H31a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" stroke="#3A2A3D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".55" />
        <circle
          ref={ringRef}
          className="gate-ring"
          cx="40"
          cy="40"
          r={R}
          fill="none"
          stroke="#F2705F"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC}
          transform="rotate(-90 40 40)"
        />
      </svg>
    </button>
  );
}
