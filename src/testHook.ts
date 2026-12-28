/**
 * window.__niv: what Playwright reads, because it cannot hear or see intent.
 * Fields named in PLAN.md: scene, audioState, notesPlayed, lastSpoken, round.
 * Extras (gateFires, parentRequests, ripples, voices) are for the shell tests.
 */
import { audio } from "./audio/engine";
import { isMusicPlaying } from "./audio/music";
import { speech } from "./audio/speechBrowser";
import { isOfflineReady } from "./pwa";
import type { SceneId } from "./scenes/sceneIds";
import { settings } from "./settings";

export const niv = {
  scene: "map" as SceneId,
  /** Set by each game: its current round state. Null on the map. */
  round: null as unknown,
  gateFires: 0,
  /** Gate holds completed on the map. Milestone 2 opens the parent strip from this. */
  parentRequests: 0,
  ripples: 0,
  /** True while two scenes are cross sliding. */
  transitioning: false,
  /** Welcome wash: show, leaving, gone. */
  welcome: "show" as "show" | "leaving" | "gone",
  stripOpen: false,
  get settings() {
    return { ...settings };
  },
  /** Test seam set by the Cove while it is on screen: jump straight to a round. */
  cove: null as null | { jump: (type: "colour" | "count", n?: number) => void },
  /** Test seam set by Ocean Shapes while it is on screen: jump to a round with n gems. */
  shapes: null as null | { jump: (n?: number) => void },
  /** True once the service worker controls the page with its cache complete. */
  get offlineReady() {
    return isOfflineReady();
  },
  get audioState() {
    return audio.state;
  },
  get notesPlayed() {
    return audio.notesPlayed;
  },
  get voices() {
    return audio.activeVoices;
  },
  get musicPlaying() {
    return isMusicPlaying();
  },
  /** "clip" when the last line was the recording, "system" when it fell back to the phone's voice. */
  get voiceSource() {
    return speech.source;
  },
  get speaking() {
    return speech.speaking;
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
