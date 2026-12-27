/**
 * Tap for a still target (an island, a friend). Fires on finger lift, when the
 * finger that started on the target lifts on or near it. Slow toddler presses
 * count. Edge and palm contacts never count.
 */
import { type RefObject, useEffect, useRef } from "react";
import { expandRect, pointInRect } from "./pathCrossing";
import { tracker } from "./pointerTracker";

export function useTap(ref: RefObject<HTMLElement | null>, id: string, onTap: () => void, slop = 24): void {
  const cb = useRef(onTap);
  cb.current = onTap;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let mine: number | null = null;
    const onDown = (e: PointerEvent) => {
      if (mine !== null) return;
      const c = tracker.get(e.pointerId);
      if (!c || c.inert) return;
      if (!tracker.claim(e.pointerId, id)) return;
      mine = e.pointerId;
      el.dataset.pressed = "true";
    };
    const end = (e: PointerEvent, fire: boolean) => {
      if (e.pointerId !== mine) return;
      mine = null;
      el.dataset.pressed = "false";
      if (fire && pointInRect({ x: e.clientX, y: e.clientY }, expandRect(el.getBoundingClientRect(), slop))) cb.current();
    };
    const onUp = (e: PointerEvent) => end(e, true);
    const onCancel = (e: PointerEvent) => end(e, false);
    // Keyboard and assistive activation arrive as a click with no pointer.
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) cb.current();
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    el.addEventListener("click", onClick);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      el.removeEventListener("click", onClick);
    };
  }, [ref, id]);
}
