/**
 * One Web Audio context for the whole app. Effects are synthesised, the spoken
 * lines and the music are small files played through the same context, so one
 * unlock covers everything.
 * Chain: voice -> fx bus -> master gain -> limiter -> out. The music has its own
 * bus, and both drop under speech. Speech goes straight to the master.
 *
 * iPhone rules this file exists for:
 *  - sound may only start inside a real touch
 *  - iOS can stop the context at any time with the page still open (a call,
 *    Siri, headphones, the system voice). Its state is then "suspended" or
 *    "interrupted" and only another touch brings it back. So the unlock
 *    listeners are never removed: every touch checks, and wakes it if needed.
 *  - it can also say "running" while its clock stands still. That one is rebuilt.
 */
export type AudioState = "locked" | "suspended" | "running" | "closed";

interface Voice {
  out: GainNode;
  endsAt: number;
}

export interface VoiceHandle {
  ctx: AudioContext;
  /** Connect oscillators here. */
  out: GainNode;
  /** Start time for this voice. */
  t: number;
}

const MAX_VOICES = 8;
const MASTER_LEVEL = 0.8;
const DUCK_LEVEL = 0.4;
/** Music sits well under everything else. */
export const MUSIC_LEVEL = 0.3;
const MUSIC_DUCK = 0.35;
/** A note asked for while the context is still waking is played if it wakes this soon. */
export const LATE_NOTE_MS = 1000;
/** "Running" with a clock that has not moved for this long is a dead context. */
const STALL_MS = 1200;
/** Down events alone rarely count as permission on iOS, but they are free to try. */
const WAKE_EVENTS = ["touchstart", "pointerdown", "pointerup", "touchend", "click"] as const;

type AudioCtor = typeof AudioContext;
interface AudioSessionLike {
  type: string;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fx: GainNode | null = null;
  private bed: GainNode | null = null;
  private music: GainNode | null = null;
  private speechOut: GainNode | null = null;
  private late: { fn: () => void; at: number } | null = null;
  private runningListeners: (() => void)[] = [];
  private lostListeners: (() => void)[] = [];
  private clockSeen: { at: number; clock: number } | null = null;
  private silentTag: HTMLAudioElement | null = null;
  private voices: Voice[] = [];
  private installed = false;
  /** Faded out by onHide, so the master level must come back. */
  private asleep = false;
  private onUnlock: (() => void)[] = [];
  private everUnlocked = false;
  private muted = false;

  /** Count of notes started. Tests read this because they cannot hear. */
  notesPlayed = 0;

  get state(): AudioState {
    if (!this.ctx) return "locked";
    if (this.ctx.state === "running") return "running";
    if (this.ctx.state === "closed") return "closed";
    return "suspended";
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  /** Quiet bus for the ocean bed, so it is not counted as a voice. */
  get bedBus(): GainNode | null {
    return this.bed;
  }

  /** The looping music goes here. Ducked under speech. */
  get musicBus(): GainNode | null {
    return this.music;
  }

  /** Recorded speech goes here. Never ducked. */
  get speechBus(): GainNode | null {
    return this.speechOut;
  }

  private build(): void {
    const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor({ latencyHint: "interactive" });
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : MASTER_LEVEL;
    const fx = ctx.createGain();
    const bed = ctx.createGain();
    const music = ctx.createGain();
    music.gain.value = MUSIC_LEVEL;
    const speechOut = ctx.createGain();
    for (const bus of [fx, bed, music, speechOut]) bus.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.fx = fx;
    this.bed = bed;
    this.music = music;
    this.speechOut = speechOut;
    this.voices = [];
    this.clockSeen = null;
    // iOS may bring the context back by itself, for example when a call ends.
    ctx.addEventListener("statechange", () => {
      if (this.ctx === ctx && ctx.state === "running") this.afterResume();
    });
  }

  /**
   * Runs on every touch, and is cheap when sound is already running. Must stay
   * synchronous up to resume(): iOS only counts work done inside the touch itself.
   */
  unlock = (): void => {
    this.askForPlayback();
    if (this.stalled()) this.drop();
    if (this.ctx?.state === "closed") this.drop();
    if (!this.ctx) {
      // Before the browser grants permission a new context would only be blocked.
      const ua = (navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation;
      if (ua && !ua.isActive) return;
      this.build();
    }
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === "running") {
      this.afterResume();
      return;
    }
    void ctx.resume().then(() => this.afterResume(), () => undefined);
    // A one sample silent buffer started inside the gesture wakes older iOS versions.
    try {
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
  };

  /**
   * The silent switch on the side of an iPhone mutes Web Audio, but not the
   * system voice. Asking for a "playback" session makes the page a media app,
   * which the switch leaves alone. Older iOS has no such setting: there, a
   * silent looping audio tag has the same effect.
   */
  private askForPlayback(): void {
    const session = (navigator as unknown as { audioSession?: AudioSessionLike }).audioSession;
    if (session) {
      try {
        if (session.type !== "playback") session.type = "playback";
      } catch {
        /* not allowed: carry on */
      }
      return;
    }
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent);
    if (!isIOS || this.muted) return;
    try {
      if (!this.silentTag) {
        this.silentTag = new Audio(silentWav());
        this.silentTag.loop = true;
        this.silentTag.setAttribute("playsinline", "");
      }
      if (this.silentTag.paused) void this.silentTag.play().catch(() => undefined);
    } catch {
      /* ignore */
    }
  }

  /** True when the context claims to run but its clock has stopped. */
  private stalled(): boolean {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") {
      this.clockSeen = null;
      return false;
    }
    const now = performance.now();
    const seen = this.clockSeen;
    if (!seen || ctx.currentTime !== seen.clock) {
      this.clockSeen = { at: now, clock: ctx.currentTime };
      return false;
    }
    return now - seen.at > STALL_MS;
  }

  /** Lets go of a dead context. The next line of unlock() builds a new one. */
  private drop(): void {
    const old = this.ctx;
    this.ctx = null;
    this.clockSeen = null;
    this.voices = [];
    for (const l of this.lostListeners) l();
    if (old && old.state !== "closed") void old.close().catch(() => undefined);
  }

  private afterResume(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    if (this.asleep) {
      this.asleep = false;
      this.master?.gain.cancelScheduledValues(ctx.currentTime);
      this.master?.gain.setTargetAtTime(this.muted ? 0 : MASTER_LEVEL, ctx.currentTime, 0.03);
    }
    if (!this.everUnlocked) {
      this.everUnlocked = true;
      const cbs = this.onUnlock;
      this.onUnlock = [];
      for (const cb of cbs) cb();
    }
    const late = this.late;
    this.late = null;
    if (late && performance.now() - late.at < LATE_NOTE_MS) late.fn();
    for (const l of this.runningListeners) l();
  }

  /**
   * True when sound is running. When it is not, `fn` is kept and played as soon
   * as the same touch has woken it, so the first tap is heard, not swallowed.
   * Only the newest waiting sound is kept.
   */
  readyOr(fn: () => void): boolean {
    if (this.ctx?.state === "running") return true;
    if (this.everUnlocked) this.late = { fn, at: performance.now() };
    return false;
  }

  /** Called whenever sound is running after a touch or a return. Must be safe to repeat. */
  onRunning(cb: () => void): void {
    this.runningListeners.push(cb);
  }

  /** Called when the context has died, so anything playing in it can be forgotten. */
  onLost(cb: () => void): void {
    this.lostListeners.push(cb);
  }

  /** Run once, the first time sound is actually running. */
  whenUnlocked(cb: () => void): void {
    if (this.everUnlocked) cb();
    else this.onUnlock.push(cb);
  }

  /** On for good: iOS can take the sound away at any time, and only a touch gets it back. */
  installUnlock(): void {
    if (this.installed) return;
    this.installed = true;
    for (const name of WAKE_EVENTS) document.addEventListener(name, this.unlock, { capture: true, passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("pageshow", this.onShow);
    window.addEventListener("pagehide", this.onHide);
  }

  private onVisibility = (): void => {
    if (document.visibilityState === "hidden") this.onHide();
    else this.onShow();
  };

  /** Silence on hide. */
  private onHide = (): void => {
    const ctx = this.ctx;
    this.silentTag?.pause();
    if (!ctx || ctx.state === "closed") return;
    this.asleep = true;
    this.late = null;
    this.master?.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    for (const l of this.hideListeners) l();
    void ctx.suspend().catch(() => undefined);
  };

  /** Coming back: try to resume. If iOS wants a new gesture, the next touch does it. */
  private onShow = (): void => {
    if (!this.everUnlocked) return;
    if (this.ctx?.state === "closed") this.drop();
    this.clockSeen = null;
    if (this.ctx) void this.ctx.resume().then(() => this.afterResume(), () => undefined);
  };

  private hideListeners: (() => void)[] = [];
  onHidden(cb: () => void): void {
    this.hideListeners.push(cb);
  }

  /**
   * Start a voice lasting about `duration` seconds. Returns null when sound is
   * not running, so callers never need their own guard. At most 8 at once: the
   * oldest is faded out first.
   */
  voice(duration: number, level = 1, countNote = true): VoiceHandle | null {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.fx) return null;
    const now = ctx.currentTime;
    this.voices = this.voices.filter((v) => v.endsAt > now);
    while (this.voices.length >= MAX_VOICES) {
      const oldest = this.voices.shift();
      if (!oldest) break;
      oldest.out.gain.cancelScheduledValues(now);
      oldest.out.gain.setTargetAtTime(0, now, 0.015);
      const node = oldest.out;
      window.setTimeout(() => node.disconnect(), 120);
    }
    const out = ctx.createGain();
    out.gain.value = level;
    out.connect(this.fx);
    const voice: Voice = { out, endsAt: now + duration };
    this.voices.push(voice);
    window.setTimeout(() => {
      out.disconnect();
    }, (duration + 0.2) * 1000);
    if (countNote) this.notesPlayed++;
    return { ctx, out, t: now };
  }

  get activeVoices(): number {
    const now = this.ctx?.currentTime ?? 0;
    return this.voices.filter((v) => v.endsAt > now).length;
  }

  /** Parent switch: all sound off or on. Notes are still counted, so play logic never changes. */
  setMuted(on: boolean): void {
    this.muted = on;
    if (on) this.silentTag?.pause();
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(on ? 0 : MASTER_LEVEL, this.ctx.currentTime, 0.02);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Effects and music drop while speech plays. */
  duck(on: boolean): void {
    if (!this.ctx || !this.fx) return;
    this.fx.gain.setTargetAtTime(on ? DUCK_LEVEL : 1, this.ctx.currentTime, 0.08);
    this.music?.gain.setTargetAtTime(MUSIC_LEVEL * (on ? MUSIC_DUCK : 1), this.ctx.currentTime, on ? 0.08 : 0.35);
  }
}

/** Half a second of silence as a WAV address, made here so there is no file to fetch. */
function silentWav(): string {
  const samples = 4000;
  const v = new DataView(new ArrayBuffer(44 + samples));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  text(36, "data");
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([v.buffer], { type: "audio/wav" }));
}

export { AudioEngine };
export const audio = new AudioEngine();
