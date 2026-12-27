/**
 * Shells & Colours Cove: one round of play, run straight against the DOM so no
 * touch ever causes a React render. React draws the round, this file plays it.
 *
 * Colour round: three objects under sand. A brush sweeps the mounds away, a tap
 * uncovers and chooses in one go, and a later stroke across an uncovered object
 * chooses it too. The match hops into the basket. Any other object wobbles,
 * plays its own note and has its colour named. No fail state.
 *
 * Counting round: tap or swipe across each coconut or pearl to load it into the
 * canoe. Each is marked loaded before its animation starts, so nothing is ever
 * counted twice.
 *
 * runRound returns a dispose function: listeners, timers, hints and speech
 * subscriptions all end with it.
 */
import { chime, countNote, giggle, marimba, plip, SCALE } from "../../audio/instruments";
import { findPhrase, loadPhrase, numberPhrase, PHRASES, totalPhrase } from "../../audio/phrases";
import { onSpeaking, speech } from "../../audio/speechBrowser";
import { createHintScheduler, type HintLevel } from "../../hints/hintScheduler";
import { createCrossingDetector, expandRect, pointInRect, type CrossTarget, type Rect } from "../../input/pathCrossing";
import { tracker } from "../../input/pointerTracker";
import { niv } from "../../testHook";
import { COLOURS, createCounter, type Colour, type Round } from "./rounds";

/** Calm budget: a celebration lasts 1.2 s at most, with 8 particles at most. */
export const CELEBRATE_MS = 1200;
export const SPARKLES = 8;
const DRAG_PX = 16;
const TAP_SLOP = 24;
const WRONG_REPEAT_MS = 450;
const PROMPT_DELAY_MS = 650;
const TOTAL_DELAY_MS = 520;

export interface RoundState {
  type: "colour" | "count";
  seq: number;
  kind: string;
  /** Colour round: the colour to find. */
  target: Colour | null;
  options: Colour[];
  revealed: boolean[];
  collected: number;
  total: number;
  complete: boolean;
  hint: number;
}

interface Stroke {
  key: string;
  downItem: number | null;
  dragging: boolean;
  success: boolean;
  /** Mounds touched before the finger had moved far enough to be a brush. */
  waiting: [number, number][];
}

function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

function animate(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): void {
  try {
    el.animate(frames, options);
  } catch {
    /* no Web Animations: the state change still happens */
  }
}

export function runRound(root: HTMLElement, round: Round, seq: number, onDone: () => void): () => void {
  const items = [...root.querySelectorAll<HTMLElement>(".cove-item")];
  const roundEl = root.querySelector<HTMLElement>(".cove-round");
  const basket = root.querySelector<HTMLElement>(".cove-basket");
  const slots = [...root.querySelectorAll<HTMLElement>(".cove-slot")];
  const pointer = root.querySelector<HTMLElement>(".cove-pointer");
  const sparkles = [...root.querySelectorAll<HTMLElement>(".cove-sparkle")].slice(0, SPARKLES);
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const isColour = round.type === "colour";
  const state: RoundState = {
    type: round.type,
    seq,
    kind: round.kind,
    target: isColour ? round.target : null,
    options: isColour ? [...round.options] : [],
    revealed: items.map(() => !isColour),
    collected: 0,
    total: isColour ? 1 : round.n,
    complete: false,
    hint: 0,
  };
  niv.round = state;

  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const unlater = (id: number) => {
    window.clearTimeout(id);
    timers.delete(id);
  };

  const swept = items.map(() => [!isColour, !isColour, !isColour]);
  const gone = items.map(() => false);
  const lastWrong = items.map(() => -Infinity);
  const counter = createCounter(state.total);
  const detector = createCrossingDetector([], 8);
  const strokes = new Map<number, Stroke>();

  // ---- hints -------------------------------------------------------------
  const targetIndex = (): number => (isColour ? state.options.indexOf(round.target) : gone.findIndex((g) => !g));
  const homePointer = () => {
    if (!pointer) return;
    pointer.style.transform = "";
    pointer.dataset.pointing = "false";
  };
  const clearHint = () => {
    for (const el of items) delete el.dataset.hint;
    state.hint = 0;
    homePointer();
  };
  const showHint = (level: HintLevel) => {
    const el = items[targetIndex()];
    if (!el || state.complete) return;
    state.hint = level;
    el.dataset.hint = String(level);
    if (level === 1) {
      giggle();
      if (!reduce) {
        animate(el, [{ transform: "rotate(0)" }, { transform: "rotate(-7deg)" }, { transform: "rotate(7deg)" }, { transform: "rotate(-4deg)" }, { transform: "rotate(0)" }], {
          duration: 700,
          easing: "ease-in-out",
        });
      }
    } else if (pointer) {
      // Tidey slides over and points at it.
      const home = pointer.offsetParent?.getBoundingClientRect();
      const t = el.getBoundingClientRect();
      if (home) {
        const x = t.left - home.left - pointer.offsetLeft + t.width * 0.62;
        const y = t.top - home.top - pointer.offsetTop - pointer.offsetHeight * 0.55;
        pointer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        pointer.dataset.pointing = "true";
      }
    }
  };
  const hints = createHintScheduler({ setTimer: later, clearTimer: unlater, onHint: showHint });

  // ---- shared effects ----------------------------------------------------
  const fly = (el: HTMLElement, dest: HTMLElement | null | undefined, scale: number) => {
    if (!dest) return;
    const a = el.getBoundingClientRect();
    const b = dest.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    el.style.zIndex = "3";
    animate(
      el,
      reduce
        ? [{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})` }, { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})` }]
        : [
            { transform: "translate3d(0, 0, 0) scale(1)" },
            { transform: `translate3d(${dx * 0.5}px, ${dy * 0.5 - 44}px, 0) scale(${(1 + scale) / 2})`, offset: 0.55 },
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})` },
          ],
      { duration: reduce ? 1 : 560, easing: "ease-in-out", fill: "forwards" },
    );
  };
  /** Up to eight small sparkles rising from where the object landed. No flash. */
  const sparkle = (dest: HTMLElement | null | undefined) => {
    if (!dest || reduce) return;
    const home = root.getBoundingClientRect();
    const d = dest.getBoundingClientRect();
    const cx = d.left + d.width / 2 - home.left;
    const cy = d.top + d.height / 2 - home.top;
    sparkles.forEach((el, i) => {
      const angle = (-Math.PI * (i + 0.5)) / sparkles.length;
      const reach = 34 + (i % 3) * 10;
      el.style.left = `${cx}px`;
      el.style.top = `${cy}px`;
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
  };
  const finish = (celebrateAfter: number) => {
    state.complete = true;
    hints.cancel();
    clearHint();
    later(() => {
      if (roundEl) roundEl.dataset.leaving = "true";
    }, celebrateAfter + CELEBRATE_MS - 200);
    later(onDone, celebrateAfter + CELEBRATE_MS);
  };

  // ---- colour round ------------------------------------------------------
  const sweep = (i: number, k: number, quiet = false) => {
    const row = swept[i];
    const el = items[i];
    if (!row || !el || row[k]) return;
    row[k] = true;
    const mound = el.querySelectorAll<HTMLElement>(".cove-mound")[k];
    if (mound) mound.dataset.swept = "true";
    if (!quiet) plip();
    if (row.every(Boolean)) {
      state.revealed[i] = true;
      el.dataset.revealed = "true";
    }
  };
  const choose = (i: number, stroke: Stroke | null) => {
    const el = items[i];
    const colour = state.options[i];
    if (!el || !colour || state.complete || gone[i]) return;
    if (isColour && colour === round.target) {
      if (stroke) stroke.success = true;
      gone[i] = true;
      state.collected = 1;
      el.dataset.collected = "true";
      chime();
      speech.say(PHRASES.wellDone);
      fly(el, basket, 0.5);
      later(() => sparkle(basket), 420);
      finish(0);
      return;
    }
    // Any other object answers in its own way: a wobble, its own note, its colour in one word.
    const now = performance.now();
    if (now - (lastWrong[i] ?? 0) < WRONG_REPEAT_MS) return;
    lastWrong[i] = now;
    marimba(SCALE[COLOURS.indexOf(colour) % SCALE.length] ?? SCALE[0], 0.4);
    speech.say(PHRASES[colour]);
    if (!reduce) {
      animate(el, [{ transform: "rotate(0)" }, { transform: "rotate(-9deg)" }, { transform: "rotate(8deg)" }, { transform: "rotate(-4deg)" }, { transform: "rotate(0)" }], {
        duration: 420,
        easing: "ease-in-out",
      });
    }
  };

  // ---- counting round ----------------------------------------------------
  const load = (i: number, stroke: Stroke | null) => {
    const el = items[i];
    if (!el || state.complete) return;
    const order = counter.collect(i); // marked before any animation starts
    if (order === null) return;
    if (stroke) stroke.success = true;
    gone[i] = true;
    state.collected = counter.count;
    el.dataset.collected = "true";
    countNote(order);
    speech.say(numberPhrase(order));
    const slot = slots[order];
    fly(el, slot, slot ? slot.getBoundingClientRect().width / Math.max(1, el.getBoundingClientRect().width) : 0.36);
    if (slot) slot.dataset.filled = "true";
    clearHint();
    if (counter.finish()) {
      later(() => {
        chime();
        speech.say(totalPhrase(state.total, round.kind));
        sparkle(slots[Math.floor((state.total - 1) / 2)]);
      }, TOTAL_DELAY_MS);
      finish(TOTAL_DELAY_MS);
    } else {
      hints.start();
    }
  };

  // ---- pointer handling --------------------------------------------------
  const measure = (): CrossTarget[] => {
    const out: CrossTarget[] = [];
    items.forEach((el, i) => {
      if (gone[i]) return;
      const r = rectOf(el);
      out.push({ id: `i:${i}`, rect: r });
      if (!state.revealed[i]) {
        const w = (r.right - r.left) / 3;
        for (let k = 0; k < 3; k++) {
          if (!swept[i]?.[k]) out.push({ id: `m:${i}:${k}`, rect: { left: r.left + w * k, top: r.top, right: r.left + w * (k + 1), bottom: r.bottom } });
        }
      }
    });
    return out;
  };
  const handle = (ids: string[], stroke: Stroke) => {
    // Items first, judged on how they were before this movement uncovered anything.
    const wasRevealed = [...state.revealed];
    for (const id of ids) {
      const [kind, a] = id.split(":");
      const i = Number(a);
      if (kind !== "i") continue;
      if (!isColour) load(i, stroke);
      else if (wasRevealed[i] && stroke.dragging) choose(i, stroke);
    }
    for (const id of ids) {
      const [kind, a, b] = id.split(":");
      if (kind !== "m") continue;
      if (stroke.dragging) sweep(Number(a), Number(b));
      else stroke.waiting.push([Number(a), Number(b)]);
    }
  };

  const onDown = (e: PointerEvent) => {
    if (state.complete) return;
    if (e.target instanceof Element && e.target.closest(".gate")) return;
    const contact = tracker.get(e.pointerId);
    if (!contact || contact.inert) return;
    detector.setTargets(measure());
    const stroke: Stroke = { key: `${seq}-${e.pointerId}-${Math.round(e.timeStamp)}`, downItem: null, dragging: false, success: false, waiting: [] };
    strokes.set(e.pointerId, stroke);
    const hits = detector.begin(e.pointerId, { x: e.clientX, y: e.clientY });
    for (const id of hits) if (id.startsWith("i:")) stroke.downItem = Number(id.slice(2));
    if (stroke.downItem !== null) {
      const el = items[stroke.downItem];
      if (el) el.dataset.pressed = "true";
    }
    handle(hits, stroke);
  };
  const onMove = (e: PointerEvent) => {
    const stroke = strokes.get(e.pointerId);
    const contact = tracker.get(e.pointerId);
    if (!stroke || !contact) return;
    if (!stroke.dragging && contact.travel >= DRAG_PX) {
      stroke.dragging = true;
      hints.pause(`drag-${e.pointerId}`);
      for (const [i, k] of stroke.waiting) sweep(i, k);
      stroke.waiting = [];
    }
    handle(detector.segment(e.pointerId, contact.prev, contact.last), stroke);
  };
  const end = (e: PointerEvent, lifted: boolean) => {
    const stroke = strokes.get(e.pointerId);
    if (!stroke) return;
    strokes.delete(e.pointerId);
    detector.end(e.pointerId);
    if (stroke.dragging) hints.resume(`drag-${e.pointerId}`);
    const i = stroke.downItem;
    const el = i === null ? undefined : items[i];
    if (el) el.dataset.pressed = "false";
    // A tap on a colour object uncovers it and chooses it in one go.
    if (lifted && isColour && !stroke.dragging && i !== null && el && !gone[i]) {
      if (pointInRect({ x: e.clientX, y: e.clientY }, expandRect(rectOf(el), TAP_SLOP))) {
        const hidden = !state.revealed[i];
        for (let k = 0; k < 3; k++) sweep(i, k, true);
        if (hidden) plip();
        choose(i, stroke);
      }
    }
    if (!stroke.success && !state.complete) hints.explore(stroke.key);
  };
  const onUp = (e: PointerEvent) => end(e, true);
  const onCancel = (e: PointerEvent) => end(e, false);
  const onVisibility = () => {
    if (document.hidden) hints.pause("hidden");
    else hints.resume("hidden");
  };

  root.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  document.addEventListener("visibilitychange", onVisibility);
  const offSpeaking = onSpeaking((on) => (on ? hints.pause("speech") : hints.resume("speech")));

  // ---- start -------------------------------------------------------------
  clearHint();
  hints.start();
  later(() => speech.say(isColour ? findPhrase(round.target, round.kind) : loadPhrase(round.kind)), PROMPT_DELAY_MS);

  return () => {
    root.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    document.removeEventListener("visibilitychange", onVisibility);
    offSpeaking();
    hints.cancel();
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
    strokes.clear();
    detector.reset();
    homePointer();
    if (niv.round === state) niv.round = null;
  };
}
