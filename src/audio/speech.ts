/**
 * Narration: the recorded line first, the system voice only if the recording is
 * missing or fails. Best effort: no game step ever waits on it.
 *
 * Replace mode: a new line cancels the old one, waits 60 ms (Safari swallows a
 * speak that follows a cancel directly), then speaks. A watchdog clears a stuck
 * "speaking" state, because Safari sometimes never fires the end event.
 *
 * The synth, the utterance factory and the timers are injected so the queue
 * logic is unit tested without a browser.
 */
import { type Phrase, spokenText } from "./phrases";

export interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
  default?: boolean;
}

export interface UtteranceLike {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
  voice: unknown;
  onend: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
}

export interface SynthLike {
  speak(u: UtteranceLike): void;
  cancel(): void;
  getVoices(): VoiceLike[];
}

export interface ClipPlayer {
  /** Starts the recorded line. Returns a function that stops it. Calls back once, with onEnd or onFail. */
  play(phrase: Phrase, onEnd: () => void, onFail: () => void): () => void;
}

export interface SpeechDeps {
  clips?: ClipPlayer;
  synth: SynthLike | null;
  makeUtterance: (text: string) => UtteranceLike;
  setTimer: (fn: () => void, ms: number) => number;
  clearTimer: (id: number) => void;
  onSpeakingChange?: (speaking: boolean) => void;
}

export const REPLACE_GAP_MS = 60;
export const RATE = 0.9;
export const PITCH = 1.1;

/** Prefer a local en-GB voice, then any en-GB, then local English, then any English. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[]): V | null {
  const norm = (v: VoiceLike) => v.lang.replace("_", "-").toLowerCase();
  const gb = voices.filter((v) => norm(v) === "en-gb");
  const en = voices.filter((v) => norm(v).startsWith("en"));
  return gb.find((v) => v.localService) ?? gb[0] ?? en.find((v) => v.localService) ?? en[0] ?? null;
}

/** Roughly how long a line takes, for the watchdog. Generous on purpose. */
export function watchdogMs(text: string): number {
  return 2500 + text.length * 110;
}

export class SpeechManager {
  private current: UtteranceLike | null = null;
  private stopClip: (() => void) | null = null;
  private pendingTimer: number | null = null;
  private watchdog: number | null = null;
  private voice: VoiceLike | null = null;
  private unlocked = false;
  private token = 0;

  enabled = true;
  /** The last line asked for, as written (not the phonetic form). Tests read this. */
  lastSpoken = "";
  speaking = false;
  /** Which voice said the last line. Tests read this. */
  source: "clip" | "system" | null = null;

  constructor(private deps: SpeechDeps) {}

  get available(): boolean {
    return this.deps.synth !== null || this.deps.clips !== undefined;
  }

  /** Read at start, again on voiceschanged, again on interaction: iOS fills the list late. */
  refreshVoices(): void {
    const synth = this.deps.synth;
    if (!synth) return;
    try {
      const picked = pickVoice(synth.getVoices());
      if (picked) this.voice = picked;
    } catch {
      /* ignore */
    }
  }

  get voiceName(): string | null {
    return this.voice?.name ?? null;
  }

  /**
   * Call inside the first trusted gesture. iOS only allows speech that starts
   * in a gesture, so the first line is spoken at once, with no gap.
   */
  unlock(first?: Phrase): void {
    this.refreshVoices();
    if (this.unlocked) {
      if (first) this.say(first);
      return;
    }
    this.unlocked = true;
    if (first) this.speakNow(first, ++this.token);
  }

  get isUnlocked(): boolean {
    return this.unlocked;
  }

  /** Replace mode. Only the latest line survives. */
  say(phrase: Phrase): void {
    this.lastSpoken = phrase.text;
    if (!this.enabled || !this.available) return;
    const token = ++this.token;
    this.clearPending();
    this.stopCurrent();
    this.pendingTimer = this.deps.setTimer(() => {
      this.pendingTimer = null;
      if (token === this.token) this.speakNow(phrase, token);
    }, REPLACE_GAP_MS);
  }

  private speakNow(phrase: Phrase, token: number): void {
    this.lastSpoken = phrase.text;
    if (!this.enabled) return;
    const clips = this.deps.clips;
    if (!clips) return this.speakBySystem(phrase, token);
    this.setSpeaking(true);
    this.clearWatchdog();
    const over = () => {
      if (token !== this.token) return;
      this.stopClip = null;
      this.finish();
    };
    this.watchdog = this.deps.setTimer(() => {
      this.watchdog = null;
      this.stopClip?.();
      over();
    }, watchdogMs(phrase.text));
    this.source = "clip";
    this.stopClip = clips.play(phrase, over, () => {
      if (token !== this.token) return;
      over();
      this.speakBySystem(phrase, token);
    });
  }

  private speakBySystem(phrase: Phrase, token: number): void {
    const synth = this.deps.synth;
    if (!this.enabled || !synth) return;
    this.source = "system";
    const text = spokenText(phrase);
    let u: UtteranceLike;
    try {
      u = this.deps.makeUtterance(text);
    } catch {
      return;
    }
    u.lang = this.voice?.lang ?? "en-GB";
    if (this.voice) u.voice = this.voice;
    u.rate = RATE;
    u.pitch = PITCH;
    u.volume = 1;
    const done = () => {
      if (token === this.token && this.current === u) this.finish();
    };
    u.onend = done;
    u.onerror = done;
    // Hold a reference: Safari can drop an unreferenced utterance mid sentence.
    this.current = u;
    this.setSpeaking(true);
    this.clearWatchdog();
    this.watchdog = this.deps.setTimer(() => {
      this.watchdog = null;
      if (this.current === u) {
        // Stuck: the end event never came. Clear the state so the game carries on.
        try {
          synth.cancel();
        } catch {
          /* ignore */
        }
        this.finish();
      }
    }, watchdogMs(text));
    try {
      synth.speak(u);
    } catch {
      this.finish();
    }
  }

  private finish(): void {
    this.current = null;
    this.clearWatchdog();
    this.setSpeaking(false);
  }

  private stopCurrent(): void {
    this.stopClip?.();
    this.stopClip = null;
    // The system voice is left alone unless it is the one talking: on iOS even a
    // cancel can disturb the page's own sound.
    if (this.current) {
      this.current.onend = null;
      this.current.onerror = null;
      try {
        this.deps.synth?.cancel();
      } catch {
        /* ignore */
      }
    }
    this.finish();
  }

  private clearPending(): void {
    if (this.pendingTimer !== null) {
      this.deps.clearTimer(this.pendingTimer);
      this.pendingTimer = null;
    }
  }

  private clearWatchdog(): void {
    if (this.watchdog !== null) {
      this.deps.clearTimer(this.watchdog);
      this.watchdog = null;
    }
  }

  private setSpeaking(on: boolean): void {
    if (this.speaking === on) return;
    this.speaking = on;
    this.deps.onSpeakingChange?.(on);
  }

  /** Stop everything. Used on hide, on return from the background and on scene change. */
  cancel(): void {
    this.token++;
    this.clearPending();
    this.stopCurrent();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) this.cancel();
  }
}
