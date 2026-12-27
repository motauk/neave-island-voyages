/**
 * Wayfinder's Ocean Shapes: one round of play, run straight against the DOM so
 * no touch ever causes a React render.
 *
 * Tap a gem and it flies to its own cut out in the sail. Or drag it: the gem
 * rides a little above the finger, only its own cut out glows, and it snaps
 * home when let go near enough. Anywhere else it floats back quietly. There is
 * no wrong answer and no fail state. A cancel always returns the gem.
 *
 * One pointer owns one gem, so two fingers can move two gems at once.
 */
import { chime, giggle, marimba, SCALE } from "../../audio/instruments";
import { PHRASES } from "../../audio/phrases";
import { onSpeaking, speech } from "../../audio/speechBrowser";
import { createHintScheduler, type HintLevel } from "../../hints/hintScheduler";
import { tracker } from "../../input/pointerTracker";
import { niv } from "../../testHook";
import { animate, CELEBRATE_MS, centreOf, makeTimers, rectOf, reducedMotion, sparkle, wiggle } from "../fx";
import { createGemBoard, isDragging, releaseKind, SHAPES, shouldSnap, type Shape, type ShapesRound } from "./shapesLogic";

/** How far above the finger a dragged gem is drawn. */
export const DRAG_LIFT = 22;
/** A gem sits a little inside its cut out. */
const SEAT_SCALE = 0.86;
const PROMPT_DELAY_MS = 650;
const CHEER_DELAY_MS = 420;

export interface ShapesState {
  game: "shapes";
  seq: number;
  slots: Shape[];
  gems: Shape[];
  placed: Shape[];
  /** Gems under a finger right now. */
  held: number;
  /** Gems that floated back after a drag that missed. */
  returns: number;
  complete: boolean;
  hint: number;
}

interface Drag {
  shape: Shape;
  el: HTMLElement;
  start: { x: number; y: number };
  dragging: boolean;
  key: string;
}

export function runShapesRound(root: HTMLElement, round: ShapesRound, seq: number, onDone: () => void): () => void {
  const gems = new Map<Shape, HTMLElement>();
  const slots = new Map<Shape, HTMLElement>();
  for (const el of root.querySelectorAll<HTMLElement>(".shape-gem")) gems.set(el.dataset.shape as Shape, el);
  for (const el of root.querySelectorAll<HTMLElement>(".shape-slot")) slots.set(el.dataset.shape as Shape, el);
  const sail = root.querySelector<HTMLElement>(".shapes-sail");
  const path = root.querySelector<HTMLElement>(".shapes-path");
  const tray = root.querySelector<HTMLElement>(".shapes-tray");
  const boat = root.querySelector<HTMLElement>(".shapes-boat-slide");
  const dolphin = root.querySelector<HTMLElement>(".shapes-dolphin");
  const reduce = reducedMotion();

  const board = createGemBoard(round.gems);
  const state: ShapesState = { game: "shapes", seq, slots: [...round.slots], gems: [...round.gems], placed: [], held: 0, returns: 0, complete: false, hint: 0 };
  niv.round = state;

  const timers = makeTimers();
  const drags = new Map<number, Drag>();

  // ---- hints -------------------------------------------------------------
  const hintShape = (): Shape | null => round.gems.find((s) => !state.placed.includes(s) && ![...drags.values()].some((d) => d.shape === s)) ?? null;
  const clearHint = () => {
    for (const el of gems.values()) delete el.dataset.hint;
    for (const el of slots.values()) delete el.dataset.hint;
    state.hint = 0;
  };
  const showHint = (level: HintLevel) => {
    const shape = hintShape();
    if (!shape || state.complete) return;
    clearHint();
    state.hint = level;
    const gem = gems.get(shape);
    if (gem) gem.dataset.hint = String(level);
    giggle();
    wiggle(gem?.firstElementChild);
    // Second hint: the gem's own place glows as well.
    if (level === 2) {
      const slot = slots.get(shape);
      if (slot) slot.dataset.hint = "2";
    }
  };
  const hints = createHintScheduler({ setTimer: timers.later, clearTimer: timers.unlater, onHint: showHint });

  // ---- moving gems -------------------------------------------------------
  /** Where the gem rests on the sand, whatever it is doing right now. */
  const homeOf = (el: HTMLElement) => {
    const p = (el.offsetParent ?? root).getBoundingClientRect();
    return { x: p.left + el.offsetLeft + el.offsetWidth / 2, y: p.top + el.offsetTop + el.offsetHeight / 2 };
  };
  const goHome = (el: HTMLElement) => {
    delete el.dataset.dragging;
    el.dataset.held = "false";
    el.style.transform = "";
  };
  const celebrate = () => {
    state.complete = true;
    hints.cancel();
    clearHint();
    timers.later(() => {
      chime();
      speech.say(PHRASES.wellDone);
      // The sail's stars light up, a soft path glows on the water, the canoe
      // slides forward and the dolphin does one jump. 1.2 seconds in all.
      if (sail) sail.dataset.lit = "true";
      if (path) path.dataset.glow = "true";
      sparkle(root, sail);
      if (!reduce) {
        animate(boat, [{ transform: "translate3d(0, 0, 0)" }, { transform: "translate3d(18px, 0, 0)", offset: 0.45 }, { transform: "translate3d(18px, 0, 0)", offset: 0.8 }, { transform: "translate3d(0, 0, 0)" }], {
          duration: CELEBRATE_MS,
          easing: "ease-in-out",
        });
        animate(
          dolphin,
          [
            { transform: "translate3d(0, 0, 0) rotate(0)" },
            { transform: "translate3d(-14px, -46px, 0) rotate(-16deg)", offset: 0.45 },
            { transform: "translate3d(-28px, 0, 0) rotate(12deg)", offset: 0.85 },
            { transform: "translate3d(0, 0, 0) rotate(0)" },
          ],
          { duration: 900, easing: "ease-in-out" },
        );
      }
    }, CHEER_DELAY_MS);
    timers.later(() => {
      if (tray) tray.dataset.leaving = "true";
    }, CHEER_DELAY_MS + CELEBRATE_MS - 200);
    timers.later(onDone, CHEER_DELAY_MS + CELEBRATE_MS);
  };
  const place = (shape: Shape, how: "tap" | "drag") => {
    const el = gems.get(shape);
    const slot = slots.get(shape);
    if (!el || !slot || state.complete || !board.place(shape)) return;
    const home = homeOf(el);
    const dest = centreOf(slot);
    delete el.dataset.dragging;
    el.dataset.held = "false";
    el.dataset.placed = "true";
    el.dataset.how = how;
    el.style.transform = `translate3d(${dest.x - home.x}px, ${dest.y - home.y}px, 0) scale(${SEAT_SCALE})`;
    slot.dataset.filled = "true";
    delete slot.dataset.glow;
    state.placed = board.placed;
    marimba(SCALE[SHAPES.indexOf(shape) % SCALE.length] ?? SCALE[0], 0.5);
    speech.say(PHRASES[shape]);
    clearHint();
    if (board.finish()) celebrate();
    else hints.start();
  };

  // ---- pointer handling --------------------------------------------------
  const onDown = (e: PointerEvent) => {
    if (state.complete) return;
    if (!(e.target instanceof Element) || e.target.closest(".gate")) return;
    const contact = tracker.get(e.pointerId);
    if (!contact || contact.inert) return;
    const el = e.target.closest<HTMLElement>(".shape-gem");
    const key = `${seq}-${e.pointerId}-${Math.round(e.timeStamp)}`;
    if (!el) {
      hints.explore(key);
      return;
    }
    const shape = el.dataset.shape as Shape;
    if (!board.grab(shape, e.pointerId)) return;
    drags.set(e.pointerId, { shape, el, start: { x: e.clientX, y: e.clientY }, dragging: false, key });
    state.held = board.held;
    // On press the gem lifts slightly.
    el.dataset.held = "true";
    el.style.transform = "translate3d(0, -6px, 0) scale(1.06)";
  };
  const onMove = (e: PointerEvent) => {
    const d = drags.get(e.pointerId);
    if (!d) return;
    const now = { x: e.clientX, y: e.clientY };
    if (!d.dragging && isDragging(d.start, now)) {
      d.dragging = true;
      d.el.dataset.dragging = "true";
      hints.pause(`drag-${e.pointerId}`);
      clearHint();
      // Only its own cut out glows.
      const slot = slots.get(d.shape);
      if (slot) slot.dataset.glow = "true";
    }
    if (d.dragging) d.el.style.transform = `translate3d(${now.x - d.start.x}px, ${now.y - d.start.y - DRAG_LIFT}px, 0) scale(1.08)`;
  };
  const end = (e: PointerEvent, lifted: boolean) => {
    const d = drags.get(e.pointerId);
    if (!d) return;
    drags.delete(e.pointerId);
    board.release(e.pointerId);
    state.held = board.held;
    if (d.dragging) hints.resume(`drag-${e.pointerId}`);
    const slot = slots.get(d.shape);
    if (slot) delete slot.dataset.glow;
    const finger = { x: e.clientX, y: e.clientY };
    if (lifted && !state.complete) {
      if (releaseKind(d.start, finger) === "tap") {
        place(d.shape, "tap");
        return;
      }
      if (slot && shouldSnap(centreOf(d.el), finger, rectOf(slot))) {
        place(d.shape, "drag");
        return;
      }
      state.returns++;
      hints.explore(d.key);
    }
    // A miss, a wrong cut out or a cancel: the gem floats back quietly.
    goHome(d.el);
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
  if (sail) sail.dataset.lit = "false";
  if (path) path.dataset.glow = "false";
  clearHint();
  hints.start();
  timers.later(() => speech.say(PHRASES.matchShapes), PROMPT_DELAY_MS);

  return () => {
    root.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    document.removeEventListener("visibilitychange", onVisibility);
    offSpeaking();
    hints.cancel();
    timers.clear();
    for (const d of drags.values()) goHome(d.el);
    drags.clear();
    if (niv.round === state) niv.round = null;
  };
}
