/**
 * Rhythm of the Reef: play, run straight against the DOM.
 *
 * Free play (default): five shells, five notes of the pentatonic scale. A tap
 * plays the shell under the finger on the way down. A finger slid across the
 * reef plays every shell it passes, in order. Any number of fingers at once.
 * No goal and no fail state. After five quiet seconds one shell gives a soft
 * giggle and a wiggle, and that is all.
 *
 * Follow Tidey (parent switch): one shell glows with Tidey sitting on it.
 * Playing it moves Tidey on. Every other shell still plays as normal.
 */
import { chime, giggle, SCALE, steelDrum } from "../../audio/instruments";
import { PHRASES } from "../../audio/phrases";
import { onSpeaking, speech } from "../../audio/speechBrowser";
import { createHintScheduler, type HintLevel } from "../../hints/hintScheduler";
import { tracker } from "../../input/pointerTracker";
import { niv } from "../../testHook";
import { animate, makeTimers, reducedMotion, sparkle, wiggle } from "../fx";
import { bandEdges, createBandTracker, createFollowRound, quietestShell, reefLayout, SHELL_COUNT, stageSize } from "./reefLogic";

/** Calm budget: a few small bubbles per note, from a fixed pool. */
export const BUBBLE_POOL = 12;
const BUBBLES_PER_NOTE = 3;
/** One gentle bob per beat, whatever the chord size. */
const BOB_GAP_MS = 220;
const BOB_MS = 420;
/** How many recent notes the test hook keeps. */
const HISTORY = 40;

export type ReefMode = "free" | "follow";

export interface ReefState {
  game: "reef";
  mode: ReefMode;
  /** The most recent notes, oldest first, as shell numbers 0 to 4. */
  notes: number[];
  /** How many times each shell has played. */
  counts: number[];
  total: number;
  /** Follow mode: the glowing shell. */
  target: number | null;
  followed: number;
  bobs: number;
  hint: number;
}

const BOB: Keyframe[] = [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,-6px,0)", offset: 0.4 }, { transform: "translate3d(0,0,0)" }];
const TAP: Keyframe[] = [{ transform: "scale(1)" }, { transform: "scale(1.1)", offset: 0.3 }, { transform: "scale(1)" }];

export function runReef(root: HTMLElement, follow: boolean): () => void {
  const stage = root.querySelector<HTMLElement>(".reef-stage");
  const shells = [...root.querySelectorAll<HTMLElement>(".reef-shell")].sort((a, b) => Number(a.dataset.note) - Number(b.dataset.note));
  const bubbles = [...root.querySelectorAll<HTMLElement>(".reef-bubble")];
  const bobbers = [...root.querySelectorAll<HTMLElement>(".reef-bob")];
  const guide = root.querySelector<HTMLElement>(".reef-guide");
  if (!stage || shells.length !== SHELL_COUNT) return () => {};

  const reduce = reducedMotion();
  const timers = makeTimers();
  const bands = createBandTracker();
  const round = follow ? createFollowRound() : null;

  const state: ReefState = {
    game: "reef",
    mode: follow ? "follow" : "free",
    notes: [],
    counts: Array.from({ length: SHELL_COUNT }, () => 0),
    total: 0,
    target: round ? round.target : null,
    followed: 0,
    bobs: 0,
    hint: 0,
  };
  niv.round = state;

  // ---- layout ------------------------------------------------------------
  // Positions are read as layout offsets, not client rectangles, so they are
  // right even while the scene is still sliding in.
  let centres: { x: number; y: number }[] = [];
  const measure = () => {
    const l = reefLayout(window.innerWidth);
    const size = stageSize(l);
    stage.style.setProperty("--reef-dx", `${l.dx}px`);
    stage.style.setProperty("--reef-dy", `${l.dy}px`);
    stage.style.setProperty("--reef-w", `${size.width}px`);
    stage.style.setProperty("--reef-h", `${size.height}px`);
    centres = shells.map((el) => ({
      x: stage.offsetLeft + el.offsetLeft + el.offsetWidth / 2,
      y: stage.offsetTop + el.offsetTop + el.offsetHeight / 2,
    }));
    bands.setEdges(bandEdges(centres.map((c) => c.x)));
    placeGuide();
  };

  // ---- follow Tidey ------------------------------------------------------
  function placeGuide(): void {
    for (const [i, el] of shells.entries()) el.dataset.follow = String(round !== null && round.target === i);
    if (!guide || !round) return;
    const el = shells[round.target];
    if (!el) return;
    guide.style.transform = `translate3d(${el.offsetLeft + el.offsetWidth / 2}px, ${el.offsetTop}px, 0)`;
  }

  // ---- hints -------------------------------------------------------------
  const clearHint = () => {
    for (const el of shells) delete el.dataset.hint;
    state.hint = 0;
  };
  const showHint = (level: HintLevel) => {
    const el = shells[round ? round.target : quietestShell(state.counts)];
    if (!el) return;
    clearHint();
    state.hint = level;
    el.dataset.hint = String(level);
    giggle();
    wiggle(el.querySelector(".reef-art"));
  };
  const hints = createHintScheduler({ setTimer: timers.later, clearTimer: timers.unlater, onHint: showHint });

  // ---- a shell sounds ----------------------------------------------------
  let nextBubble = 0;
  const sendBubbles = (i: number) => {
    const c = centres[i];
    if (!c || reduce || bubbles.length === 0) return;
    for (let k = 0; k < BUBBLES_PER_NOTE; k++) {
      const el = bubbles[nextBubble % bubbles.length];
      nextBubble++;
      if (!el) continue;
      const drift = (k - 1) * 16 + ((nextBubble % 3) - 1) * 4;
      const rise = 62 + k * 14;
      el.style.left = `${c.x}px`;
      el.style.top = `${c.y - 30}px`;
      for (const a of el.getAnimations()) a.cancel();
      animate(
        el,
        [
          { opacity: 0, transform: "translate(-50%, -50%) scale(0.5)" },
          { opacity: 0.85, transform: `translate(calc(-50% + ${drift * 0.5}px), calc(-50% - ${rise * 0.4}px)) scale(1)`, offset: 0.35 },
          { opacity: 0, transform: `translate(calc(-50% + ${drift}px), calc(-50% - ${rise}px)) scale(0.8)` },
        ],
        { duration: 820, delay: k * 70, easing: "ease-out" },
      );
    }
  };

  let lastBob = -Infinity;
  const bob = () => {
    const now = performance.now();
    if (now - lastBob < BOB_GAP_MS) return;
    lastBob = now;
    state.bobs++;
    if (reduce) return;
    for (const el of bobbers) animate(el, BOB, { duration: BOB_MS, easing: "ease-in-out" });
  };

  const lit = new Map<number, number>();
  const play = (i: number) => {
    const el = shells[i];
    const freq = SCALE[i];
    if (!el || freq === undefined) return;
    steelDrum(freq);
    state.counts[i] = (state.counts[i] ?? 0) + 1;
    state.total++;
    state.notes.push(i);
    if (state.notes.length > HISTORY) state.notes.shift();

    // The shell lights up and gives a small pulse. The hit area itself never moves.
    el.dataset.lit = "true";
    const old = lit.get(i);
    if (old) timers.unlater(old);
    lit.set(
      i,
      timers.later(() => {
        el.dataset.lit = "false";
        lit.delete(i);
      }, 260),
    );
    if (!reduce) animate(el.querySelector(".reef-art"), TAP, { duration: 240, easing: "ease-out" });
    sendBubbles(i);
    bob();

    clearHint();
    if (round?.play(i)) {
      state.followed = round.followed;
      state.target = round.target;
      placeGuide();
      if (round.lapDone) {
        // A whole trip up the reef and back: one short, quiet thank you.
        timers.later(() => {
          chime();
          speech.say(PHRASES.wellDone);
          sparkle(root, el);
        }, 320);
      }
    }
    // Every note starts the five quiet seconds again.
    hints.cancel();
    hints.start();
  };

  // ---- pointer handling --------------------------------------------------
  const onDown = (e: PointerEvent) => {
    if (!(e.target instanceof Element) || e.target.closest(".gate")) return;
    const contact = tracker.get(e.pointerId);
    // A thumb resting on the edge, or a palm outside the play band, plays nothing.
    if (!contact || contact.inert) return;
    const el = e.target.closest<HTMLElement>(".reef-shell");
    const shell = el ? Number(el.dataset.note) : null;
    for (const i of bands.down(e.pointerId, e.clientX, shell)) play(i);
  };
  const onMove = (e: PointerEvent) => {
    if (!bands.has(e.pointerId)) return;
    const contact = tracker.get(e.pointerId);
    if (!contact || contact.inert) return;
    for (const i of bands.move(e.pointerId, e.clientX)) play(i);
  };
  const onUp = (e: PointerEvent) => {
    bands.end(e.pointerId);
  };
  const onVisibility = () => {
    if (document.hidden) {
      bands.reset();
      hints.pause("hidden");
    } else hints.resume("hidden");
  };

  root.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", measure);
  document.addEventListener("visibilitychange", onVisibility);
  const offSpeaking = onSpeaking((on) => (on ? hints.pause("speech") : hints.resume("speech")));

  // ---- start -------------------------------------------------------------
  measure();
  clearHint();
  hints.start();

  return () => {
    root.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    window.removeEventListener("resize", measure);
    window.removeEventListener("orientationchange", measure);
    document.removeEventListener("visibilitychange", onVisibility);
    offSpeaking();
    hints.cancel();
    timers.clear();
    bands.reset();
    for (const el of shells) {
      el.dataset.lit = "false";
      el.dataset.follow = "false";
      delete el.dataset.hint;
    }
    if (niv.round === state) niv.round = null;
  };
}
