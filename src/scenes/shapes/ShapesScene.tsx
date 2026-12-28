/**
 * Game 2: Wayfinder's Ocean Shapes. A constellation sail with shape cut outs
 * hangs in the upper middle, Neave's canoe sits under it, and the gems rest on
 * the sand above the thumb zone. The cut outs are the picture cue, so the game
 * plays with the voice off. No score, no timer, no end.
 *
 * React draws each round once. All play runs in shapesGame.ts against the DOM.
 */
import { useEffect, useRef, useState } from "react";
import { dab } from "../../art/brush";
import { Ground } from "../../art/CoveArt";
import { Cutout, Dolphin, Gem, Sail } from "../../art/ShapeArt";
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
/** The path that lights up on the water when the sail is full: dabs of evening sun. */
const PATH = [0, 1, 2, 3, 4, 5].map((i) => dab(28 + i * 44, 34 - Math.abs(i - 2.5) * 5, 46 - Math.abs(i - 2) * 6, 3.2, 0, -4) + dab(46 + i * 40, 50 - i * 2, 26, 2, 0, -2)).join("");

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
        <div className="shapes-path" data-glow="false" aria-hidden="true">
          <svg className="art" viewBox="0 0 280 64" preserveAspectRatio="none">
            <path d={PATH} fill="#FFE39A" />
          </svg>
        </div>
        <div className="shapes-mast" aria-hidden="true" />
        <div className="shapes-boat">
          <div className="shapes-boat-slide">
            <Hero />
          </div>
        </div>
        <div className="shapes-dolphin" aria-hidden="true">
          <Dolphin />
        </div>
        <div className="shapes-dolphin-water" aria-hidden="true">
          <Ground on="water" />
        </div>
        <div className="shapes-sail" data-lit="false">
          <Sail />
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
              <Ground on="sand" />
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
