/**
 * One Web Audio context for the whole app. Everything is synthesised, no audio
 * files. Chain: voice -> fx bus (ducked under speech) -> master gain -> limiter -> out.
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

type AudioCtor = typeof AudioContext;
interface AudioSessionLike {
  type: string;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fx: GainNode | null = null;
  private bed: GainNode | null = null;
  private voices: Voice[] = [];
  private unlockInstalled = false;
  private lifecycleBound = false;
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
    fx.connect(master);
    bed.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.fx = fx;
    this.bed = bed;
    this.voices = [];
  }

  /**
   * Call inside a trusted gesture (pointerup, touchend or click).
   * Safe to call many times.
   */
  unlock = (): void => {
    // Ask iOS to treat the page like a media app, so the silent switch does not mute it.
    try {
      const session = (navigator as unknown as { audioSession?: AudioSessionLike }).audioSession;
      if (session && session.type !== "playback") session.type = "playback";
    } catch {
      /* not supported, fall through */
    }
    if (!this.ctx || this.ctx.state === "closed") this.build();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state !== "running") {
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
    } else {
      this.afterResume();
    }
  };

  private afterResume(): void {
    if (this.state !== "running") return;
    this.removeUnlockListeners();
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(MASTER_LEVEL, this.ctx.currentTime, 0.03);
    }
    if (!this.everUnlocked) {
      this.everUnlocked = true;
      const cbs = this.onUnlock;
      this.onUnlock = [];
      for (const cb of cbs) cb();
    }
  }

  /** Run once, the first time sound is actually running. */
  whenUnlocked(cb: () => void): void {
    if (this.everUnlocked) cb();
    else this.onUnlock.push(cb);
  }

  /** Listeners stay until the context reports running. */
  installUnlock(): void {
    if (!this.unlockInstalled) {
      this.unlockInstalled = true;
      for (const name of ["pointerup", "touchend", "click"]) {
        document.addEventListener(name, this.unlock, { capture: true, passive: true });
      }
    }
    if (!this.lifecycleBound) {
      this.lifecycleBound = true;
      document.addEventListener("visibilitychange", this.onVisibility);
      window.addEventListener("pageshow", this.onShow);
      window.addEventListener("pagehide", this.onHide);
    }
  }

  private removeUnlockListeners(): void {
    if (!this.unlockInstalled) return;
    this.unlockInstalled = false;
    for (const name of ["pointerup", "touchend", "click"]) {
      document.removeEventListener(name, this.unlock, { capture: true });
    }
  }

  private onVisibility = (): void => {
    if (document.visibilityState === "hidden") this.onHide();
    else this.onShow();
  };

  /** Silence on hide. */
  private onHide = (): void => {
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return;
    this.master?.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    for (const l of this.hideListeners) l();
    void ctx.suspend().catch(() => undefined);
  };

  /** Coming back: try to resume. If iOS wants a new gesture, the listeners are back to catch it. */
  private onShow = (): void => {
    if (!this.everUnlocked) return;
    if (this.ctx && this.ctx.state === "closed") this.ctx = null;
    this.unlockInstalled = false;
    this.installUnlock();
    if (this.ctx) void this.ctx.resume().then(() => this.afterResume(), () => undefined);
    for (const l of this.showListeners) l();
  };

  private hideListeners: (() => void)[] = [];
  private showListeners: (() => void)[] = [];
  onHidden(cb: () => void): void {
    this.hideListeners.push(cb);
  }
  onShown(cb: () => void): void {
    this.showListeners.push(cb);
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
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(on ? 0 : MASTER_LEVEL, this.ctx.currentTime, 0.02);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Effects drop to 40% while speech plays. */
  duck(on: boolean): void {
    if (!this.ctx || !this.fx) return;
    this.fx.gain.setTargetAtTime(on ? DUCK_LEVEL : 1, this.ctx.currentTime, 0.08);
  }
}

export const audio = new AudioEngine();
