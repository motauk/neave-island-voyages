/**
 * The island tune: one 48 second loop, made by scripts/make-music.py.
 *
 * It runs through the shared audio context, so the parent's Sound switch, the
 * dip under speech, and the pause when the phone is locked all come for free.
 * It carries on from the same place when the app comes back.
 */
import { audio } from "./engine";
import { loadSound } from "./files";

export const MUSIC_FILE = "music/tropical-loop.mp3";
/** Loop points in seconds. The file holds a second more than one full turn, see the script. */
export const LOOP_START = 0.25;
export const LOOP_LENGTH = 48;
const FADE_IN = 1.2;
const RETRY_MS = 10_000;

let wanted = false;
let loading = false;
let failedAt = -Infinity;
let playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

function begin(buffer: AudioBuffer): void {
  const ctx = audio.context;
  const bus = audio.musicBus;
  if (!wanted || playing || !ctx || !bus) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.loopStart = LOOP_START;
  src.loopEnd = LOOP_START + LOOP_LENGTH;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_IN);
  src.connect(gain);
  gain.connect(bus);
  src.start(0, LOOP_START);
  playing = { src, gain };
}

/** Starts the tune if it should be playing and is not. Safe to call on every touch. */
function sync(): void {
  if (!wanted || playing || loading || audio.state !== "running") return;
  if (performance.now() - failedAt < RETRY_MS) return;
  loading = true;
  loadSound(MUSIC_FILE)
    .then(begin, () => {
      failedAt = performance.now();
    })
    .finally(() => {
      loading = false;
    });
}

function stop(): void {
  if (!playing) return;
  const { src, gain } = playing;
  playing = null;
  const now = src.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, 0.08);
  src.onended = () => gain.disconnect();
  src.stop(now + 0.5);
}

export function setMusicWanted(on: boolean): void {
  wanted = on;
  if (on) sync();
  else stop();
}

/** True while the tune is really sounding: started, and the context is running. */
export function isMusicPlaying(): boolean {
  return playing !== null && audio.state === "running";
}

audio.onRunning(sync);
audio.onLost(() => {
  playing = null;
});
