/**
 * Small sound files: fetched once, decoded once, kept. The same files are saved
 * by the service worker, so this works with no signal too.
 */
import { audio } from "./engine";

const bytes = new Map<string, Promise<ArrayBuffer>>();
const decoded = new Map<string, Promise<AudioBuffer>>();

/** Fetches a file from public/audio ahead of time. A failure is forgotten, so it can be tried again. */
export function fetchSound(path: string): Promise<ArrayBuffer> {
  let p = bytes.get(path);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}audio/${path}`).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.arrayBuffer();
    });
    bytes.set(path, p);
    p.catch(() => bytes.delete(path));
  }
  return p;
}

/** The file ready to play. A decoded buffer outlives the context that made it. */
export function loadSound(path: string): Promise<AudioBuffer> {
  let p = decoded.get(path);
  if (!p) {
    p = fetchSound(path).then((raw) => {
      const ctx = audio.context;
      if (!ctx) throw new Error("no audio context");
      // decodeAudioData takes the bytes away, so it is given a copy.
      return ctx.decodeAudioData(raw.slice(0));
    });
    decoded.set(path, p);
    p.catch(() => decoded.delete(path));
  }
  return p;
}
