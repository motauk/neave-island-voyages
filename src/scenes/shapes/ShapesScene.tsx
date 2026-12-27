/**
 * Game 2: Wayfinder's Ocean Shapes. A constellation sail with shape cut outs
 * hangs in the upper middle, Neave's canoe sits under it, and the gems rest on
 * the sand above the thumb zone. The cut outs are the picture cue, so the game
 * plays with the voice off. No score, no timer, no end.
 *
 * React draws each round once. All play runs in shapesGame.ts against the DOM.
 */
import { useEffect, useRef, useState } from "react";
import { Beach } from "../../art/CoveArt";
import { Cutout, Dolphin, Gem } from "../../art/ShapeArt";
import { Hero } from "../../components/Hero";
import { SceneShell } from "../../components/SceneShell";
import { niv } from "../../testHook";
import { SPARKLES } from "../fx";
import { runShapesRound } from "./shapesGame";
import { makeShapesRound, type ShapesRound } from "./shapesLogic";

interface Turn {
  seq: number;
  round: ShapesRound;
}

const STARS = 5;

export function ShapesScene({ active = true }: { active?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState<Turn>(() => ({ seq: 0, round: makeShapesRound(0) }));

  // Play the round on screen. Leaving the scene (active false) disposes it at once.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !active) return;
    return runShapesRound(root, turn.round, turn.seq, () => {
      setTurn((t) => ({ seq: t.seq + 1, round: makeShapesRound(t.seq + 1, Math.random, undefined, t.round.gems) }));
    });
  }, [active, turn]);

  // Test seam: jump straight to a round with this many gems.
  useEffect(() => {
    if (!active) return;
    niv.shapes = { jump: (n) => setTurn((t) => ({ seq: t.seq + 1, round: makeShapesRound(t.seq + 1, Math.random, n) })) };
    return () => {
      niv.shapes = null;
    };
  }, [active]);

  const { round, seq } = turn;
  return (
    <SceneShell scene="shapes">
      <div className="shapes" ref={rootRef}>
        <Beach className="shapes-beach" />
        <div className="shapes-path" data-glow="false" aria-hidden="true" />
        <div className="shapes-boat">
          <div className="shapes-boat-slide">
            <Hero />
          </div>
        </div>
        <div className="shapes-dolphin" aria-hidden="true">
          <Dolphin />
        </div>
        <div className="shapes-sail" data-lit="false">
          <div className="sail-stars" aria-hidden="true">
            {Array.from({ length: STARS }, (_, i) => (
              <span className="sail-star" key={i} />
            ))}
          </div>
          <div className="shapes-slots" key={seq}>
            {round.slots.map((shape) => (
              <div className="shape-slot" key={shape} data-shape={shape}>
                <Cutout shape={shape} />
              </div>
            ))}
          </div>
        </div>
        <div className="shapes-tray" key={`tray-${seq}`} data-n={round.gems.length}>
          {round.gems.map((shape) => (
            <div className="shape-gem" key={shape} data-shape={shape} data-target={`gem-${shape}`}>
              <Gem shape={shape} />
            </div>
          ))}
        </div>
        {Array.from({ length: SPARKLES }, (_, i) => (
          <span className="cove-sparkle" key={i} aria-hidden="true" />
        ))}
      </div>
    </SceneShell>
  );
}
