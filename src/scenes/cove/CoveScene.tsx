/**
 * Game 1: Shells & Colours Cove. A beach cove with Neave's canoe and her basket
 * in the upper middle of the screen, and the treasures on the sand below, above
 * the thumb zone. Colour rounds and counting rounds take turns, with no score,
 * no timer and no end.
 *
 * React draws each round once. All play inside a round runs in coveGame.ts
 * against the DOM, so no touch causes a render.
 */
import { useEffect, useRef, useState } from "react";
import { Basket, Countable, Ground, SandMound, Treasure } from "../../art/CoveArt";
import { Tidey } from "../../art/Tidey";
import { Hero } from "../../components/Hero";
import { SceneShell } from "../../components/SceneShell";
import { niv } from "../../testHook";
import { runRound, SPARKLES } from "./coveGame";
import { COLOUR_HEX, makeColourRound, makeCountRound, roundAt, type Round } from "./rounds";

interface Turn {
  seq: number;
  round: Round;
}

export function CoveScene({ active = true }: { active?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState<Turn>(() => ({ seq: 0, round: roundAt(0) }));

  // Play the round on screen. Leaving the scene (active false) disposes it at once.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !active) return;
    return runRound(root, turn.round, turn.seq, () => {
      setTurn((t) => {
        const avoid = t.round.type === "colour" ? t.round.target : undefined;
        return { seq: t.seq + 1, round: roundAt(t.seq + 1, Math.random, avoid) };
      });
    });
  }, [active, turn]);

  // Test seam: jump straight to a kind of round.
  useEffect(() => {
    if (!active) return;
    niv.cove = {
      jump: (type, n) =>
        setTurn((t) => {
          // Keep colour rounds on even turns and counting rounds on odd ones.
          let seq = t.seq + 1;
          if ((seq % 2 === 0) !== (type === "colour")) seq++;
          const index = Math.floor(seq / 2);
          return { seq, round: type === "colour" ? makeColourRound(index) : makeCountRound(index, Math.random, n) };
        }),
    };
    return () => {
      niv.cove = null;
    };
  }, [active]);

  const { round, seq } = turn;
  return (
    <SceneShell scene="cove">
      <div className="cove" ref={rootRef} data-round={round.type}>
        <div className="cove-boat">
          <Hero />
          <div className="cove-slots" aria-hidden="true">
            {round.type === "count" ? Array.from({ length: round.n }, (_, i) => <span className="cove-slot" key={`${seq}-${i}`} />) : null}
          </div>
          {/* Picture cue: what Neave is looking for, so the game plays with the voice off. */}
          <div className="cove-cue" key={seq} aria-hidden="true">
            {round.type === "colour" ? <Treasure kind={round.kind} colour={COLOUR_HEX[round.target]} /> : <Countable kind={round.kind} />}
          </div>
          <div className="cove-basket">
            <Ground on="sand" />
            <Basket />
          </div>
          <div className="cove-pointer" data-pointing="false">
            <Tidey />
          </div>
        </div>
        <div className="cove-round" key={seq} data-type={round.type} data-n={round.type === "count" ? round.n : 3}>
          {round.type === "colour"
            ? round.options.map((colour, i) => (
                <div className="cove-item" key={i} data-target={`cove-item-${i}`} data-item={i} data-colour={colour}>
                  <div className="cove-glow" />
                  <Treasure kind={round.kind} colour={COLOUR_HEX[colour]} />
                  <SandMound className="cove-mound" />
                  <SandMound className="cove-mound" />
                  <SandMound className="cove-mound" />
                </div>
              ))
            : Array.from({ length: round.n }, (_, i) => (
                <div className="cove-item" key={i} data-target={`cove-item-${i}`} data-item={i} data-revealed="true">
                  <div className="cove-glow" />
                  <Countable kind={round.kind} />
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
