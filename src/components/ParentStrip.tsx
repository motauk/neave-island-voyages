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

/** One icon set: 24 grid, one 1.75 stroke, drawn in the text colour. */
const SWITCHES: { key: SettingKey; label: string; icon: string }[] = [
  { key: "sound", label: "Sound", icon: "M11 5 6.500 9H3v6h3.500L11 19ZM15.500 9a4 4 0 0 1 0 6M18.500 6a8.500 8.500 0 0 1 0 12" },
  { key: "music", label: "Music", icon: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z" },
  { key: "voice", label: "Voice", icon: "M20 4H4a1.500 1.500 0 0 0-1.500 1.500v10A1.500 1.500 0 0 0 4 17h3v4l4.500-4H20a1.500 1.500 0 0 0 1.500-1.500v-10A1.500 1.500 0 0 0 20 4ZM7.500 9h9M7.500 12.500h5" },
  { key: "findMode", label: "Find mode", icon: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM16 16l5 5" },
  { key: "followTidey", label: "Follow Tidey", icon: "M2 8q2.500-3 5 0t5 0t5 0t5 0M2 13q2.500-3 5 0t5 0t5 0t5 0M2 18q2.500-3 5 0t5 0t5 0t5 0" },
];

function Switch({ item, on, onToggle }: { item: (typeof SWITCHES)[number]; on: boolean; onToggle: (k: SettingKey) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useTap(ref, `strip-${item.key}`, () => onToggle(item.key), 4, true);
  return (
    <button ref={ref} type="button" className="strip-switch" data-target={`strip-${item.key}`} data-on={on} aria-pressed={on}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={item.icon} />
      </svg>
      <span className="strip-label">{item.label}</span>
      <span className="strip-state">{on ? "On" : "Off"}</span>
      <span className="strip-toggle" aria-hidden="true">
        <i />
      </span>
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
              <path d="M6 6l12 12M18 6 6 18" />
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
          <p className="strip-note">Guided Access: triple click the side button to keep the phone in this game.</p>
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
