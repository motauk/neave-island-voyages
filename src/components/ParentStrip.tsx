/**
 * Parent strip. Opened by the two second gate hold on the map. It sits over the
 * canoe in the middle of the map, never over an island, so play is never
 * blocked. It closes itself ten seconds after the last touch on it.
 */
import { useEffect, useRef, useState } from "react";
import { useTap } from "../input/useTap";
import { isOfflineReady, onOfflineReady } from "../pwa";
import { setSetting, settings, type SettingKey } from "../settings";
import { niv } from "../testHook";

export const STRIP_CLOSE_MS = 10_000;

const SWITCHES: { key: SettingKey; label: string; icon: string }[] = [
  { key: "sound", label: "Sound", icon: "M10 22h8l10-9v30l-10-9h-8ZM34 20q6 8 0 16M39 14q11 14 0 28" },
  { key: "voice", label: "Voice", icon: "M10 12h36v22H26l-9 9v-9h-7ZM18 20h20M18 27h13" },
  { key: "findMode", label: "Find mode", icon: "M24 10a14 14 0 1 0 0 28a14 14 0 0 0 0-28ZM35 35l11 11" },
  { key: "followTidey", label: "Follow Tidey", icon: "M8 44Q6 18 26 14Q42 12 44 26Q44 34 36 34Q40 26 32 25Q24 26 24 34Q26 42 46 44Z" },
];

function Switch({ item, on, onToggle }: { item: (typeof SWITCHES)[number]; on: boolean; onToggle: (k: SettingKey) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useTap(ref, `strip-${item.key}`, () => onToggle(item.key), 8);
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

/** @param openCount rises by one each time the gate asks for the strip. */
export function ParentStrip({ openCount }: { openCount: number }) {
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  const [offline, setOffline] = useState(isOfflineReady);
  const timer = useRef(0);

  const arm = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(false), STRIP_CLOSE_MS);
  };

  useEffect(() => {
    if (openCount === 0) return;
    setOpen(true);
    arm();
  }, [openCount]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    setOffline(isOfflineReady());
    return onOfflineReady(setOffline);
  }, []);
  useEffect(() => {
    niv.stripOpen = open;
    return () => {
      niv.stripOpen = false;
    };
  }, [open]);

  if (!open) return null;
  const toggle = (key: SettingKey) => {
    setSetting(key, !settings[key]);
    setTick((t) => t + 1);
    arm();
  };
  return (
    <div className="strip" role="group" aria-label="Grown up settings">
      <div className="strip-row">
        {SWITCHES.map((item) => (
          <Switch key={item.key} item={item} on={settings[item.key]} onToggle={toggle} />
        ))}
      </div>
      <p className="strip-note">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6ZM9.5 20a2.5 2.5 0 0 0 5 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        No sound? Flip the silent switch off and turn the volume up.
      </p>
      <p className="strip-note">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Guided Access: triple click the side button to lock the screen to this game.
      </p>
      {offline ? (
        <p className="strip-note strip-ready" data-offline-ready="true">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM7.5 12.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Saved on this phone. Works with no signal.
        </p>
      ) : null}
    </div>
  );
}
