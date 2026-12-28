/**
 * Parent settings, changed only from the parent strip behind the gate. Stored
 * in localStorage inside try and catch, because private browsing can throw.
 */
import { audio } from "./audio/engine";
import { setMusicWanted } from "./audio/music";
import { speech } from "./audio/speechBrowser";

export interface Settings {
  /** All sound on or off. */
  sound: boolean;
  /** The quiet island tune. Sound off silences it too. */
  music: boolean;
  /** Spoken words on or off. Every prompt also has a picture cue. */
  voice: boolean;
  /** Animal Friends "find the friend" mode (Milestone 3). */
  findMode: boolean;
  /** Reef "follow Tidey" mode (Milestone 4). */
  followTidey: boolean;
}

export type SettingKey = keyof Settings;

const KEY = "niv.settings.v1";
const DEFAULTS: Settings = { sound: true, music: true, voice: true, findMode: false, followTidey: false };

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Record<SettingKey, unknown>>;
    const out = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as SettingKey[]) if (typeof parsed[k] === "boolean") out[k] = parsed[k];
    return out;
  } catch {
    return { ...DEFAULTS };
  }
}

export const settings: Settings = typeof window === "undefined" ? { ...DEFAULTS } : load();

function apply(): void {
  audio.setMuted(!settings.sound);
  setMusicWanted(settings.sound && settings.music);
  speech.setEnabled(settings.sound && settings.voice);
}

export function applySettings(): void {
  apply();
}

export function setSetting(key: SettingKey, value: boolean): void {
  settings[key] = value;
  apply();
  try {
    window.localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage blocked: the switch still works until the app closes */
  }
}
