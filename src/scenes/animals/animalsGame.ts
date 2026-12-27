/**
 * Island Animal Friends: one round of play, run straight against the DOM.
 *
 * Explore mode (default): tap any friend to hear its call, then its name, with
 * its own little movement. Choosing another friend cuts the first one short.
 * Two fingers on two friends at once both get an answer.
 *
 * Find the friend (parent switch): a picture of the wanted friend sits beside
 * Tidey with a short spoken prompt. The right friend gets the chime and a
 * short celebration. Any other friend answers just as warmly as in explore
 * mode. No fail state, no correction.
 */
import { CALLS, playCreature, type CallHandle, type CreatureId } from "../../audio/creatures";
import { chime, giggle } from "../../audio/instruments";
import { PHRASES, whereIsPhrase } from "../../audio/phrases";
import { onSpeaking, speech } from "../../audio/speechBrowser";
import { createHintScheduler, type HintLevel } from "../../hints/hintScheduler";
import { tracker } from "../../input/pointerTracker";
import { niv } from "../../testHook";
import { animate, CELEBRATE_MS, makeTimers, reducedMotion, sparkle, wiggle } from "../fx";
import { createFindRound, FRIENDS, isFriend, quietest, type AnimalsMode } from "./friends";

/** A second tap on the same friend sooner than this is part of the same pat. */
const REPEAT_MS = 320;
/** Friends tapped closer together than this are "at once": neither cuts the other short. */
const TOGETHER_MS = 220;
/** The name follows the call, but never waits longer than this. */
const NAME_AFTER_MS = 620;
const PROMPT_DELAY_MS = 650;

export interface AnimalsState {
  game: "animals";
  mode: AnimalsMode;
  seq: number;
  /** Find mode: the friend to find. */
  target: CreatureId | null;
  taps: Record<CreatureId, number>;
  last: CreatureId | null;
  found: boolean;
  complete: boolean;
  hint: number;
}

/** Each friend's own movement, played on the wrapper so the hit area stays still. */
const MOVES: Record<CreatureId, { frames: Keyframe[]; ms: number }> = {
  turtle: { ms: 760, frames: [{ transform: "translate3d(0,0,0) rotate(0)" }, { transform: "translate3d(6px,-4px,0) rotate(-5deg)" }, { transform: "translate3d(10px,0,0) rotate(5deg)" }, { transform: "translate3d(4px,-3px,0) rotate(-3deg)" }, { transform: "translate3d(0,0,0) rotate(0)" }] },
  parrot: { ms: 620, frames: [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,-22px,0)" }, { transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,-10px,0)" }, { transform: "translate3d(0,0,0)" }] },
  dolphin: { ms: 820, frames: [{ transform: "translate3d(0,0,0) rotate(0)" }, { transform: "translate3d(8px,-34px,0) rotate(-16deg)" }, { transform: "translate3d(14px,-4px,0) rotate(12deg)" }, { transform: "translate3d(0,0,0) rotate(0)" }] },
  whale: { ms: 1200, frames: [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,8px,0)" }, { transform: "translate3d(0,-5px,0)" }, { transform: "translate3d(0,0,0)" }] },
  crab: { ms: 640, frames: [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(-16px,0,0)" }, { transform: "translate3d(16px,0,0)" }, { transform: "translate3d(-8px,0,0)" }, { transform: "translate3d(0,0,0)" }] },
  piglet: { ms: 640, frames: [{ transform: "rotate(0)" }, { transform: "rotate(-9deg)" }, { transform: "rotate(9deg)" }, { transform: "rotate(-5deg)" }, { transform: "rotate(0)" }] },
};

export function runAnimals(root: HTMLElement, target: CreatureId | null, seq: number, onDone: () => void): () => void {
  const friends = new Map<CreatureId, HTMLElement>();
  for (const el of root.querySelectorAll<HTMLElement>(".friend")) if (isFriend(el.dataset.friend)) friends.set(el.dataset.friend, el);
  const reduce = reducedMotion();
  const find = target ? createFindRound(target) : null;
  const names = new Map(FRIENDS.map((f) => [f.id, f.name]));

  const state: AnimalsState = {
    game: "animals",
    mode: find ? "find" : "explore",
    seq,
    target,
    taps: { turtle: 0, parrot: 0, dolphin: 0, whale: 0, crab: 0, piglet: 0 },
    last: null,
    found: false,
    complete: false,
    hint: 0,
  };
  niv.round = state;

  const timers = makeTimers();
  const lastTap = new Map<CreatureId, number>();
  const acting = new Map<CreatureId, number>();
  let call: { id: CreatureId; at: number; handle: CallHandle | null } | null = null;
  let nameTimer = 0;

  // ---- hints -------------------------------------------------------------
  const clearHint = () => {
    for (const el of friends.values()) delete el.dataset.hint;
    state.hint = 0;
  };
  const showHint = (level: HintLevel) => {
    if (state.complete) return;
    // Find mode points at the wanted friend. Explore mode invites the quietest one.
    const id = target ?? quietest(state.taps);
    const el = friends.get(id);
    if (!el) return;
    clearHint();
    state.hint = level;
    el.dataset.hint = String(level);
    giggle();
    wiggle(el.querySelector(".friend-art"));
  };
  const hints = createHintScheduler({ setTimer: timers.later, clearTimer: timers.unlater, onHint: showHint });

  // ---- a friend answers --------------------------------------------------
  const act = (id: CreatureId, el: HTMLElement) => {
    el.dataset.acting = "true";
    const old = acting.get(id);
    if (old) timers.unlater(old);
    acting.set(
      id,
      timers.later(() => {
        el.dataset.acting = "false";
        acting.delete(id);
      }, MOVES[id].ms),
    );
    if (!reduce) animate(el.querySelector(".friend-art"), MOVES[id].frames, { duration: MOVES[id].ms, easing: "ease-in-out" });
  };
  const respond = (id: CreatureId, el: HTMLElement, key: string) => {
    const now = performance.now();
    if (now - (lastTap.get(id) ?? -Infinity) < REPEAT_MS) return;
    lastTap.set(id, now);

    // Choosing another friend cuts the first one short, unless they were tapped together.
    if (call && (call.id === id || now - call.at > TOGETHER_MS)) call.handle?.stop();
    timers.unlater(nameTimer);
    call = { id, at: now, handle: playCreature(id) };
    state.taps[id]++;
    state.last = id;
    clearHint();
    act(id, el);

    const after = Math.min(CALLS[id].ms, NAME_AFTER_MS);
    if (find?.tap(id)) {
      state.found = true;
      state.complete = true;
      hints.cancel();
      el.dataset.found = "true";
      timers.later(() => {
        chime();
        speech.say(PHRASES.wellDone);
        sparkle(root, el);
      }, after);
      timers.later(onDone, after + CELEBRATE_MS);
      return;
    }
    const name = names.get(id);
    nameTimer = timers.later(() => {
      if (name) speech.say({ text: name });
    }, after);
    if (find) hints.explore(key);
    else {
      // Explore mode: every tap starts the five quiet seconds again.
      hints.cancel();
      hints.start();
    }
  };

  // ---- pointer handling --------------------------------------------------
  const pressed = new Map<number, HTMLElement>();
  const onDown = (e: PointerEvent) => {
    if (state.complete) return;
    if (!(e.target instanceof Element) || e.target.closest(".gate")) return;
    const contact = tracker.get(e.pointerId);
    if (!contact || contact.inert) return;
    const key = `${seq}-${e.pointerId}-${Math.round(e.timeStamp)}`;
    const el = e.target.closest<HTMLElement>(".friend");
    if (!el || !isFriend(el.dataset.friend)) {
      if (find) hints.explore(key);
      return;
    }
    el.dataset.pressed = "true";
    pressed.set(e.pointerId, el);
    // Friends answer on finger down, like every other sound in the game.
    respond(el.dataset.friend, el, key);
  };
  const onUp = (e: PointerEvent) => {
    const el = pressed.get(e.pointerId);
    if (!el) return;
    pressed.delete(e.pointerId);
    if (![...pressed.values()].includes(el)) el.dataset.pressed = "false";
  };
  const onVisibility = () => {
    if (document.hidden) hints.pause("hidden");
    else hints.resume("hidden");
  };

  root.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  document.addEventListener("visibilitychange", onVisibility);
  const offSpeaking = onSpeaking((on) => (on ? hints.pause("speech") : hints.resume("speech")));

  // ---- start -------------------------------------------------------------
  for (const el of friends.values()) delete el.dataset.found;
  clearHint();
  hints.start();
  const targetName = target ? names.get(target) : undefined;
  timers.later(() => speech.say(targetName ? whereIsPhrase(targetName.toLowerCase()) : PHRASES.meetFriends), PROMPT_DELAY_MS);

  return () => {
    root.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    document.removeEventListener("visibilitychange", onVisibility);
    offSpeaking();
    hints.cancel();
    timers.clear();
    call?.handle?.stop();
    for (const el of friends.values()) {
      el.dataset.pressed = "false";
      el.dataset.acting = "false";
    }
    pressed.clear();
    if (niv.round === state) niv.round = null;
  };
}
