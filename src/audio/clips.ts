/**
 * Plays the recorded lines in public/audio/voice through the app's own audio
 * context. That matters on iPhone: the system voice runs outside the context,
 * needs its own permission, and can take the sound away from the games.
 */
import { audio } from "./engine";
import { fetchSound, loadSound } from "./files";
import { allPhrases } from "./script";
import { clipId } from "./phrases";
import type { ClipPlayer } from "./speech";

const path = (id: string) => `voice/${id}.mp3`;

export const clips: ClipPlayer = {
  play(phrase, onEnd, onFail) {
    let src: AudioBufferSourceNode | null = null;
    let gain: GainNode | null = null;
    let stopped = false;
    loadSound(path(clipId(phrase))).then(
      (buffer) => {
        if (stopped) return;
        const ctx = audio.context;
        const bus = audio.speechBus;
        if (!ctx || !bus) return onFail();
        src = ctx.createBufferSource();
        src.buffer = buffer;
        gain = ctx.createGain();
        src.connect(gain);
        gain.connect(bus);
        src.onended = () => {
          gain?.disconnect();
          if (!stopped) onEnd();
        };
        // If the touch is still waking the context, this starts the moment it runs.
        src.start();
      },
      () => {
        if (!stopped) onFail();
      },
    );
    return () => {
      stopped = true;
      if (!src || !gain) return;
      const now = src.context.currentTime;
      gain.gain.setTargetAtTime(0, now, 0.012);
      try {
        src.stop(now + 0.05);
      } catch {
        /* already over */
      }
    };
  },
};

/** Fetches every line quietly, a few at a time, so none has to wait for the network later. */
export async function preloadClips(): Promise<void> {
  const queue = [...new Set(allPhrases().map((p) => path(clipId(p))))];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await fetchSound(next).catch(() => undefined);
  };
  await Promise.all([worker(), worker(), worker()]);
}
