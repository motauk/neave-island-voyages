/**
 * Grown up options. Opened by the two second gate hold on the map, as a panel
 * over the whole screen. Closes with the cross, with Done, with a tap anywhere
 * outside it, with Escape, or by itself after a while without a touch.
 *
 * App mounts it when open and removes it when closed. It keeps no "open" state
 * of its own, so it cannot come back when the map is shown again.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useTap } from "../input/useTap";
import { isOfflineReady, onOfflineReady } from "../pwa";
import { setSetting, settings, type SettingKey } from "../settings";
import { niv } from "../testHook";

export const STRIP_CLOSE_MS = 20_000;

const SWITCHES: { key: SettingKey; label: string; icon: string }[] = [
  { key: "sound", label: "Sound", icon: "M10 22h8l10-9v30l-10-9h-8ZM34 20q6 8 0 16M39 14q11 14 0 28" },
  { key: "music", label: "Music", icon: "M20 40V12l24-5v27M20 40a6 5 0 1 1-12 0a6 5 0 0 1 12 0ZM44 34a6 5 0 1 1-12 0a6 5 0 0 1 12 0Z" },
  { key: "voice", label: "Voice", icon: "M10 12h36v22H26l-9 9v-9h-7ZM18 20h20M18 27h13" },
  { key: "findMode", label: "Find mode", icon: "M24 10a14 14 0 1 0 0 28a14 14 0 0 0 0-28ZM35 35l11 11" },
  { key: "followTidey", label: "Follow Tidey", icon: "M8 44Q6 18 26 14Q42 12 44 26Q44 34 36 34Q40 26 32 25Q24 26 24 34Q26 42 46 44Z" },
];

function Switch({ item, on, onToggle }: { item: (typeof SWITCHES)[number]; on: boolean; onToggle: (k: SettingKey) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useTap(ref, `strip-${item.key}`, () => onToggle(item.key), 4, true);
  return (
    <button ref={ref} type="button" className="strip-switch" data-target={`strip-${item.key}`} data-on={on} aria-pressed={on}>
      <svg viewBox="0 0 56 56" aria-hidden="true">
        <path d={item.icon} fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        {on ? null : <path d="M10 48 46 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />}
      </svg>
      <span>{item.label}</span>
      <b>{on ? "On" : "Off"}</b>
    </button>
  );
}

export function ParentStrip({ onClose }: { onClose: () => void }) {
  const [, setTick] = useState(0);
  const [offline, setOffline] = useState(isOfflineReady);
  const backRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);

  // The backdrop sits behind the panel, not around it, so a tap on the panel is never a tap outside.
  useTap(backRef, "strip-backdrop", onClose, 0, true);
  useTap(closeRef, "strip-close", onClose, 12, true);
  useTap(doneRef, "strip-done", onClose, 12, true);

  const arm = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(onClose, STRIP_CLOSE_MS);
  }, [onClose]);
  useEffect(() => {
    arm();
    return () => window.clearTimeout(timer.current);
  }, [arm]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    setOffline(isOfflineReady());
    return onOfflineReady(setOffline);
  }, []);
  useEffect(() => {
    niv.stripOpen = true;
    return () => {
      niv.stripOpen = false;
    };
  }, []);

  const toggle = (key: SettingKey) => {
    setSetting(key, !settings[key]);
    setTick((t) => t + 1);
  };
  return (
    <div className="strip-layer">
      <div className="strip-backdrop" ref={backRef} data-target="strip-backdrop" aria-hidden="true" />
      <div className="strip" role="dialog" aria-modal="true" aria-label="Grown up options" data-target="strip" onPointerDown={arm}>
        <div className="strip-head">
          <h2>Grown up options</h2>
          <button ref={closeRef} type="button" className="strip-close" data-target="strip-close" aria-label="Close options">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="strip-row">
          {SWITCHES.map((item) => (
            <Switch key={item.key} item={item} on={settings[item.key]} onToggle={toggle} />
          ))}
        </div>
        <div className="strip-notes">
          <p className="strip-note">No sound? Turn the volume up, then tap the screen once.</p>
          <p className="strip-note">Guided Access: triple click the side button to lock the phone to this game.</p>
          {offline ? (
            <p className="strip-note strip-ready" data-offline-ready="true">
              Saved on this phone. Works with no signal.
            </p>
          ) : null}
        </div>
        <button ref={doneRef} type="button" className="strip-done" data-target="strip-done">
          Done
        </button>
      </div>
    </div>
  );
}
