/**
 * window.__niv: what Playwright reads, because it cannot hear or see intent.
 * Fields named in PLAN.md: scene, audioState, notesPlayed, lastSpoken, round.
 * Extras (gateFires, parentRequests, ripples, voices) are for the shell tests.
 */
import { audio } from "./audio/engine";
import { speech } from "./audio/speechBrowser";
import type { SceneId } from "./scenes/sceneIds";

export const niv = {
  scene: "map" as SceneId,
  /** Set by each game: its current round state. Null on the map. */
  round: null as unknown,
  gateFires: 0,
  /** Gate holds completed on the map. Milestone 2 opens the parent strip from this. */
  parentRequests: 0,
  ripples: 0,
  get audioState() {
    return audio.state;
  },
  get notesPlayed() {
    return audio.notesPlayed;
  },
  get voices() {
    return audio.activeVoices;
  },
  get lastSpoken() {
    return speech.lastSpoken;
  },
};

export type NivHook = typeof niv;

declare global {
  interface Window {
    __niv: NivHook;
  }
}

export function installTestHook(): void {
  window.__niv = niv;
}
