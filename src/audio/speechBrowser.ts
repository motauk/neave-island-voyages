/** The live speech manager, wired to the browser. Kept apart from speech.ts so that file stays pure. */
import { clips } from "./clips";
import { audio } from "./engine";
import { SpeechManager, type SynthLike, type UtteranceLike } from "./speech";

const hasSpeech = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

const speakingListeners = new Set<(speaking: boolean) => void>();

export const speech = new SpeechManager({
  clips,
  synth: hasSpeech ? (window.speechSynthesis as unknown as SynthLike) : null,
  makeUtterance: (text) => new SpeechSynthesisUtterance(text) as unknown as UtteranceLike,
  setTimer: (fn, ms) => window.setTimeout(fn, ms),
  clearTimer: (id) => window.clearTimeout(id),
  onSpeakingChange: (speaking) => {
    audio.duck(speaking);
    for (const fn of speakingListeners) fn(speaking);
  },
});

/** Lets a game pause its hints while a line is being spoken. Returns the unsubscribe. */
export function onSpeaking(fn: (speaking: boolean) => void): () => void {
  speakingListeners.add(fn);
  return () => speakingListeners.delete(fn);
}

let bound = false;

/** Voices load late on iOS, and speech can stay stuck after the app was in the background. */
export function bindSpeechLifecycle(): void {
  if (bound) return;
  bound = true;
  const reset = () => speech.cancel();
  document.addEventListener("visibilitychange", reset);
  window.addEventListener("pagehide", reset);
  window.addEventListener("pageshow", reset);
  if (!hasSpeech) return;
  speech.refreshVoices();
  try {
    window.speechSynthesis.addEventListener("voiceschanged", () => speech.refreshVoices());
  } catch {
    /* older Safari has no addEventListener here */
    window.speechSynthesis.onvoiceschanged = () => speech.refreshVoices();
  }
}
