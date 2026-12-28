/**
 * Game 3: Island Animal Friends. Two rows of three: turtle, dolphin and whale
 * on the water, parrot, crab and piglet on the sand. Explore mode by default.
 * "Find the friend" is switched on from the parent strip, and shows a picture
 * of the wanted friend beside Tidey so it plays with the voice off.
 *
 * React draws the scene once per round. All play runs in animalsGame.ts.
 */
import { useEffect, useRef, useState } from "react";
import type { CreatureId } from "../../audio/creatures";
import { Ground } from "../../art/CoveArt";
import { Creature } from "../../art/Creatures";
import { Tidey } from "../../art/Tidey";
import { Hero } from "../../components/Hero";
import { SceneShell } from "../../components/SceneShell";
import { settings } from "../../settings";
import { SPARKLES } from "../fx";
import { runAnimals } from "./animalsGame";
import { FRIENDS, pickFriend } from "./friends";

interface Turn {
  seq: number;
  /** Find mode: the friend to find. Explore mode: null. */
  target: CreatureId | null;
}

export function AnimalsScene({ active = true }: { active?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  // The switch lives on the map, so the mode cannot change while this scene is open.
  const [findMode] = useState(() => settings.findMode);
  const [turn, setTurn] = useState<Turn>(() => ({ seq: 0, target: findMode ? pickFriend() : null }));

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !active) return;
    return runAnimals(root, turn.target, turn.seq, () => {
      setTurn((t) => ({ seq: t.seq + 1, target: pickFriend(t.target) }));
    });
  }, [active, turn]);

  return (
    <SceneShell scene="animals">
      <div className="animals" ref={rootRef} data-mode={findMode ? "find" : "explore"}>
        <div className="animals-boat">
          <Hero />
          {turn.target ? (
            <div className="animals-cue" key={turn.seq} data-cue={turn.target} aria-hidden="true">
              <Creature id={turn.target} />
            </div>
          ) : null}
          <div className="animals-tidey" aria-hidden="true">
            <Tidey />
          </div>
        </div>
        <div className="animals-grid">
          {FRIENDS.map((f) => (
            <div className="friend" key={f.id} data-friend={f.id} data-home={f.home} data-target={`friend-${f.id}`}>
              <div className="friend-glow" />
              {f.home === "sand" ? <Ground on="sand" /> : null}
              <div className="friend-art">
                <Creature id={f.id} />
              </div>
              {f.home === "water" ? <Ground on="water" /> : null}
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
