/**
 * Game 4: Rhythm of the Reef. Five reef shells in a zig zag, low note
 * on the left, high note on the right. Tap one, or slide a finger across them
 * all. "Follow Tidey" is switched on from the parent strip.
 *
 * React draws the scene once. All play runs in reefGame.ts.
 */
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Perch, ReefShell } from "../../art/ReefArt";
import { SeaFloor } from "../../art/Spread";
import { Tidey } from "../../art/Tidey";
import { Hero } from "../../components/Hero";
import { SceneShell } from "../../components/SceneShell";
import { settings } from "../../settings";
import { SPARKLES } from "../fx";
import { BUBBLE_POOL, runReef } from "./reefGame";
import { isLow, reefLayout, stageSize } from "./reefLogic";

/** One teaching colour per note, C D E G A. */
const SHELLS = [
  { note: "C5", colour: "#E5484D", shade: "#B9353A" },
  { note: "D5", colour: "#FF8A3D", shade: "#D96A22" },
  { note: "E5", colour: "#FFC53D", shade: "#DDA21F" },
  { note: "G5", colour: "#3DBE6C", shade: "#2A9852" },
  { note: "A5", colour: "#3E7BFA", shade: "#2A5ED1" },
] as const;

export function ReefScene({ active = true }: { active?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  // The switch lives on the map, so the mode cannot change while this scene is open.
  const [follow] = useState(() => settings.followTidey);
  // First paint uses the right spacing for this screen. reefGame keeps it right on resize.
  const [stageStyle] = useState(() => {
    const l = reefLayout(window.innerWidth);
    const size = stageSize(l);
    return { "--reef-dx": `${l.dx}px`, "--reef-dy": `${l.dy}px`, "--reef-w": `${size.width}px`, "--reef-h": `${size.height}px` } as CSSProperties;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !active) return;
    return runReef(root, follow);
  }, [active, follow]);

  return (
    <SceneShell scene="reef">
      <div className="reef" ref={rootRef} data-mode={follow ? "follow" : "free"}>
        <SeaFloor />
        <div className="reef-boat">
          <div className="reef-bob">
            <Hero />
          </div>
          {follow ? null : (
            <div className="reef-tidey reef-bob" aria-hidden="true">
              <Tidey />
            </div>
          )}
        </div>
        <div className="reef-stage" style={stageStyle}>
          <div className="reef-perches" aria-hidden="true">
            {[1, 3, 0, 2, 4].map((i) => (
              <div className="reef-perch" key={i} data-row={isLow(i) ? "low" : "high"} style={{ "--i": i } as CSSProperties}>
                <Perch flip={i % 2 === 1} />
              </div>
            ))}
          </div>
          {SHELLS.map((s, i) => (
            <div
              className="reef-shell"
              key={s.note}
              data-note={i}
              data-name={s.note}
              data-row={isLow(i) ? "low" : "high"}
              data-target={`reef-${i}`}
              style={{ "--i": i, "--glow": s.colour } as CSSProperties}
            >
              <div className="reef-glow" />
              <div className="reef-art">
                <ReefShell colour={s.colour} shade={s.shade} />
              </div>
            </div>
          ))}
          {follow ? (
            <div className="reef-guide" aria-hidden="true">
              <div className="reef-guide-art reef-bob">
                <Tidey />
              </div>
            </div>
          ) : null}
        </div>
        {Array.from({ length: BUBBLE_POOL }, (_, i) => (
          <span className="reef-bubble" key={i} aria-hidden="true" />
        ))}
        {Array.from({ length: SPARKLES }, (_, i) => (
          <span className="cove-sparkle" key={i} aria-hidden="true" />
        ))}
      </div>
    </SceneShell>
  );
}
