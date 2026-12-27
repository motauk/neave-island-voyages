/** Small DOM helpers shared by the Milestone 3 games. No React, no state. */
import type { Rect } from "../input/pathCrossing";

/** Calm budget: a celebration lasts 1.2 s at most, with 8 particles at most. */
export const CELEBRATE_MS = 1200;
export const SPARKLES = 8;

export function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

export function centreOf(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function animate(el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions): void {
  if (!el) return;
  try {
    el.animate(frames, options);
  } catch {
    /* no Web Animations: the state change still happens */
  }
}

export function reducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export interface Timers {
  later(fn: () => void, ms: number): number;
  unlater(id: number): void;
  clear(): void;
}

/** Timeouts that all end together when a round is disposed. */
export function makeTimers(): Timers {
  const ids = new Set<number>();
  return {
    later(fn, ms) {
      const id = window.setTimeout(() => {
        ids.delete(id);
        fn();
      }, ms);
      ids.add(id);
      return id;
    },
    unlater(id) {
      window.clearTimeout(id);
      ids.delete(id);
    },
    clear() {
      for (const id of ids) window.clearTimeout(id);
      ids.clear();
    },
  };
}

/** Up to eight small sparkles rising from an element. No flash. */
export function sparkle(root: HTMLElement, dest: Element | null | undefined): void {
  if (!dest || reducedMotion()) return;
  const dots = [...root.querySelectorAll<HTMLElement>(".cove-sparkle")].slice(0, SPARKLES);
  const home = root.getBoundingClientRect();
  const c = centreOf(dest);
  dots.forEach((el, i) => {
    const angle = (-Math.PI * (i + 0.5)) / dots.length;
    const reach = 40 + (i % 3) * 10;
    el.style.left = `${c.x - home.left}px`;
    el.style.top = `${c.y - home.top}px`;
    animate(
      el,
      [
        { opacity: 0, transform: "translate(-50%, -50%) scale(0.4)" },
        { opacity: 0.95, transform: `translate(calc(-50% + ${Math.cos(angle) * reach * 0.6}px), calc(-50% + ${Math.sin(angle) * reach * 0.6}px)) scale(1)`, offset: 0.35 },
        { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(angle) * reach}px), calc(-50% + ${Math.sin(angle) * reach - 14}px)) scale(0.7)` },
      ],
      { duration: 760, delay: i * 22, easing: "ease-out" },
    );
  });
}

const WIGGLE: Keyframe[] = [{ transform: "rotate(0)" }, { transform: "rotate(-7deg)" }, { transform: "rotate(7deg)" }, { transform: "rotate(-4deg)" }, { transform: "rotate(0)" }];

/** The gentle hint wiggle. */
export function wiggle(el: Element | null | undefined): void {
  if (reducedMotion()) return;
  animate(el, WIGGLE, { duration: 700, easing: "ease-in-out" });
}
