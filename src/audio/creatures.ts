/**
 * Creature calls: the six recipes from REVIEW-CLAUDE.md, tuned for a phone
 * speaker. They are cartoon instruments, not field recordings, so each friend
 * has a signature sound. Every call keeps its main energy above 400 Hz: the
 * whale sings an octave up from the review's 220 Hz, and the piglet's low
 * sawtooth is heard through a band pass near 950 Hz.
 */
import { audio, type VoiceHandle } from "./engine";

export type CreatureId = "turtle" | "parrot" | "dolphin" | "whale" | "crab" | "piglet";

export const CREATURE_IDS: readonly CreatureId[] = ["turtle", "parrot", "dolphin", "whale", "crab", "piglet"];

export interface CallSpec {
  /** Where the call's main energy sits, in Hz. */
  lowHz: number;
  highHz: number;
  /** How long the call lasts. */
  ms: number;
}

export const CALLS: Record<CreatureId, CallSpec> = {
  turtle: { lowHz: 400, highHz: 700, ms: 460 },
  parrot: { lowHz: 900, highHz: 1600, ms: 400 },
  dolphin: { lowHz: 1800, highHz: 3200, ms: 380 },
  whale: { lowHz: 440, highHz: 880, ms: 1200 },
  crab: { lowHz: 1800, highHz: 2600, ms: 300 },
  piglet: { lowHz: 700, highHz: 1200, ms: 420 },
};

export interface CallHandle {
  /** Fades the call out quickly. Used when another friend is chosen. */
  stop(): void;
}

interface Bus {
  ctx: AudioContext;
  out: GainNode;
  t: number;
}

/** A short swept tone with a soft attack and an exponential fade. */
function tone(b: Bus, type: OscillatorType, from: number, to: number, at: number, len: number, level: number, dest: AudioNode = b.out): OscillatorNode {
  const { ctx } = b;
  const t = b.t + at;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + Math.min(0.02, len / 4));
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  env.connect(dest);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len * 0.85);
  o.connect(env);
  o.start(t);
  o.stop(t + len + 0.03);
  return o;
}

function bandPass(b: Bus, freq: number, q: number): BiquadFilterNode {
  const f = b.ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(b.out);
  return f;
}

const RECIPES: Record<CreatureId, (b: Bus) => void> = {
  // Two soft rising "bloop" bubbles, sine 400 to 700 Hz.
  turtle(b) {
    tone(b, "sine", 400, 700, 0, 0.17, 0.5);
    tone(b, "sine", 440, 760, 0.23, 0.19, 0.5);
  },
  // Sawtooth with a fast pitch sweep 900 to 1600 Hz, band pass, twice.
  parrot(b) {
    const f = bandPass(b, 1400, 1.6);
    tone(b, "sawtooth", 900, 1600, 0, 0.13, 0.3, f);
    tone(b, "sawtooth", 950, 1650, 0.2, 0.15, 0.3, f);
  },
  // Three quick sine chirps gliding 1800 to 3200 Hz.
  dolphin(b) {
    for (let i = 0; i < 3; i++) tone(b, "sine", 1800, 3200, i * 0.12, 0.09, 0.3);
  },
  // A slow sine glide with a gentle wobble, 1.2 s, sung high enough for a phone speaker.
  whale(b) {
    const { ctx, t } = b;
    const main = tone(b, "sine", 440, 660, 0, 1.2, 0.42);
    main.frequency.exponentialRampToValueAtTime(520, t + 1.15);
    tone(b, "sine", 880, 1320, 0, 1.0, 0.1);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5;
    const depth = ctx.createGain();
    depth.gain.value = 10;
    lfo.connect(depth);
    depth.connect(main.frequency);
    lfo.start(t);
    lfo.stop(t + 1.25);
  },
  // Two short filtered noise clicks.
  crab(b) {
    const { ctx, t } = b;
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const f = bandPass(b, 2200, 3);
    for (const at of [0, 0.14]) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 0.9;
      src.connect(g);
      g.connect(f);
      src.start(t + at);
    }
  },
  // Two short nasal sawtooth notes near 300 Hz through a band pass.
  piglet(b) {
    const f = bandPass(b, 950, 4);
    tone(b, "sawtooth", 300, 330, 0, 0.14, 0.6, f);
    tone(b, "sawtooth", 340, 300, 0.2, 0.17, 0.6, f);
  },
};

/**
 * Plays a friend's call. If the phone has put sound to sleep, the call waits
 * for the same touch to wake it, and can still be stopped.
 */
export function playCreature(id: CreatureId): CallHandle | null {
  let playing: VoiceHandle | null = null;
  let stopped = false;
  const start = () => {
    if (stopped) return;
    playing = audio.voice(CALLS[id].ms / 1000 + 0.1, 1);
    if (playing) RECIPES[id](playing);
  };
  if (audio.readyOr(start)) start();
  return {
    stop() {
      stopped = true;
      if (!playing) return;
      const now = playing.ctx.currentTime;
      playing.out.gain.cancelScheduledValues(now);
      playing.out.gain.setTargetAtTime(0, now, 0.02);
    },
  };
}
