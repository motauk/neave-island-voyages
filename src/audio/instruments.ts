/**
 * Synth recipes, tuned for a phone speaker: main energy between 400 Hz and 3 kHz.
 * Notes start the moment they are called, so call them on finger down.
 */
import { audio } from "./engine";

/** C major pentatonic, one octave up. Used by the reef and by counting. */
export const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0] as const;
export const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5 } as const;

function osc(ctx: AudioContext, type: OscillatorType, freq: number, t: number, stop: number): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.start(t);
  o.stop(stop);
  return o;
}

/** Sine at the note plus a quieter sine at four times the pitch. 2 ms attack, 0.5 s fade. */
export function marimba(freq: number, level = 0.5, delay = 0, bend = 0): void {
  const v = audio.voice(0.55 + delay, 1);
  if (!v) return;
  const { ctx, out } = v;
  const t = v.t + delay;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  env.connect(out);
  const a = osc(ctx, "sine", freq, t, t + 0.55);
  if (bend) a.frequency.exponentialRampToValueAtTime(freq * (1 + bend), t + 0.09);
  a.connect(env);
  const hi = ctx.createGain();
  hi.gain.setValueAtTime(0.22, t);
  hi.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  hi.connect(env);
  osc(ctx, "sine", freq * 4, t, t + 0.2).connect(hi);
}

/** Note plus two and three times, slightly detuned, 0.9 s fade. */
export function steelDrum(freq: number, level = 0.42): void {
  if (!audio.readyOr(() => steelDrum(freq, level))) return;
  const v = audio.voice(0.95, 1);
  if (!v) return;
  const { ctx, out, t } = v;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  env.connect(out);
  const parts: [number, number, number][] = [
    [1, 1, 0],
    [2.003, 0.42, 5],
    [2.996, 0.2, -4],
  ];
  for (const [mult, gain, detune] of parts) {
    const g = ctx.createGain();
    g.gain.value = gain;
    g.connect(env);
    const o = osc(ctx, "sine", freq * mult, t, t + 0.95);
    o.detune.value = detune;
    o.connect(g);
  }
}

/** Any touch: sine dropping 900 to 500 Hz in 80 ms, very quiet. */
export function plip(): void {
  const v = audio.voice(0.12, 1);
  if (!v) return;
  const { ctx, out, t } = v;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  env.connect(out);
  const o = osc(ctx, "sine", 900, t, t + 0.1);
  o.frequency.exponentialRampToValueAtTime(500, t + 0.08);
  o.connect(env);
}

/** Warm success chime: G5 then C6, 120 ms apart. */
export function chime(): void {
  marimba(NOTE.G5, 0.45);
  marimba(NOTE.C6, 0.45, 0.12);
}

/** Melodic "tee hee" for hints: three quick notes with a small upward bend. Never a fake human giggle. */
export function giggle(): void {
  marimba(NOTE.E5, 0.3, 0, 0.04);
  marimba(NOTE.G5, 0.3, 0.09, 0.04);
  marimba(NOTE.A5, 0.3, 0.18, 0.05);
}

/** One rising note per count. */
export function countNote(index: number): void {
  marimba(SCALE[Math.max(0, Math.min(SCALE.length - 1, index))] ?? SCALE[0], 0.5);
}

// Soft ocean shimmer: a two second looped noise buffer through a filter, with
// the gain drifting slowly. Very quiet, stops when the page is hidden.
let oceanSrc: AudioBufferSourceNode | null = null;
let oceanLfo: OscillatorNode | null = null;
let oceanWanted = false;

export function startOcean(): void {
  oceanWanted = true;
  const ctx = audio.context;
  const bus = audio.bedBus;
  if (!ctx || !bus || ctx.state !== "running" || oceanSrc) return;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    // Slightly smoothed noise, cross faded at the loop point so it does not click.
    last = last * 0.6 + (Math.random() * 2 - 1) * 0.4;
    data[i] = last;
  }
  const fade = Math.floor(ctx.sampleRate * 0.05);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    data[i] = (data[i] ?? 0) * k;
    data[len - 1 - i] = (data[len - 1 - i] ?? 0) * k;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900;
  band.Q.value = 0.5;
  const gain = ctx.createGain();
  gain.gain.value = 0.022;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const depth = ctx.createGain();
  depth.gain.value = 0.012;
  lfo.connect(depth);
  depth.connect(gain.gain);
  src.connect(band);
  band.connect(gain);
  gain.connect(bus);
  src.start();
  lfo.start();
  oceanSrc = src;
  oceanLfo = lfo;
}

export function stopOcean(remember = false): void {
  if (!remember) oceanWanted = false;
  try {
    oceanSrc?.stop();
    oceanLfo?.stop();
  } catch {
    /* already stopped */
  }
  oceanSrc?.disconnect();
  oceanLfo?.disconnect();
  oceanSrc = null;
  oceanLfo = null;
}

audio.onHidden(() => stopOcean(true));
audio.onLost(() => stopOcean(true));
audio.onRunning(() => {
  if (oceanWanted) startOcean();
});
