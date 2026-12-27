/**
 * Every touch gets an answer: one small ripple. Pooled elements moved by hand,
 * so a touch never causes a React render.
 */
import { useEffect, useRef } from "react";
import { niv } from "../testHook";

const POOL = 6;
let layerEl: HTMLDivElement | null = null;
let next = 0;

export function spawnRipple(x: number, y: number): void {
  const layer = layerEl;
  if (!layer) return;
  const el = layer.children[next % POOL] as HTMLElement | undefined;
  next++;
  if (!el) return;
  niv.ripples++;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  try {
    for (const a of el.getAnimations()) a.cancel();
    el.animate(
      reduce
        ? [{ opacity: 0.5, transform: "translate(-50%,-50%) scale(0.8)" }, { opacity: 0, transform: "translate(-50%,-50%) scale(0.8)" }]
        : [{ opacity: 0.6, transform: "translate(-50%,-50%) scale(0.25)" }, { opacity: 0, transform: "translate(-50%,-50%) scale(1)" }],
      { duration: 650, easing: "ease-out" },
    );
  } catch {
    /* Web Animations missing: the touch still gets its plip */
  }
}

export function RippleLayer() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    layerEl = ref.current;
    return () => {
      layerEl = null;
    };
  }, []);
  return (
    <div className="ripple-layer" ref={ref} aria-hidden="true">
      {Array.from({ length: POOL }, (_, i) => (
        <div className="ripple" key={i} />
      ))}
    </div>
  );
}
