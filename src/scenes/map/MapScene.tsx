/**
 * Island Map Hub. Four islands in a two by two grid around Neave's canoe, the
 * welcome wash on first load, and the parent strip over the canoe.
 *
 * Calm budget: three idle movers at most. On the map they are the water, the
 * canoe, and one island at a time (the islands take turns to bob, and the palm
 * stays still here). The island buttons themselves never move, only the picture
 * inside, so the hit area is stationary.
 */
import { useEffect, useRef } from "react";
import { Island } from "../../art/Island";
import { Pebble } from "../../art/Pebble";
import { Tidey } from "../../art/Tidey";
import { Hero } from "../../components/Hero";
import { ParentStrip } from "../../components/ParentStrip";
import { SceneShell } from "../../components/SceneShell";
import { Welcome, type WelcomeState } from "../../components/Welcome";
import { useTap } from "../../input/useTap";
import { GAME_IDS, type GameId } from "../sceneIds";

const LABELS: Record<GameId, string> = {
  cove: "Shells and Colours Cove",
  shapes: "Wayfinder's Ocean Shapes",
  animals: "Island Animal Friends",
  reef: "Rhythm of the Reef",
};

/** One island bobs for this long, then the next takes its turn. Equal to one loop of the bob. */
const BOB_TURN_MS = 6000;

function IslandButton({ game, onChoose }: { game: GameId; onChoose: (g: GameId) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useTap(ref, `island-${game}`, () => onChoose(game));
  return (
    <button ref={ref} type="button" className="island-btn" data-target={`island-${game}`} data-island={game} aria-label={LABELS[game]}>
      <span className="island-bob">
        <Island kind={game} />
      </span>
    </button>
  );
}

interface MapProps {
  onChoose: (g: GameId) => void;
  active?: boolean;
  welcome?: WelcomeState;
  stripCount?: number;
}

export function MapScene({ onChoose, active = true, welcome = "gone", stripCount = 0 }: MapProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  // The islands take turns to bob. Written straight to the DOM: no React render.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !active) return;
    let turn = 0;
    const show = () => {
      for (const game of GAME_IDS) {
        const el = grid.querySelector<HTMLElement>(`[data-island="${game}"]`);
        if (el) el.dataset.bob = String(game === GAME_IDS[turn % GAME_IDS.length]);
      }
      turn++;
    };
    show();
    const timer = window.setInterval(show, BOB_TURN_MS);
    return () => {
      window.clearInterval(timer);
      for (const el of grid.querySelectorAll<HTMLElement>("[data-island]")) el.dataset.bob = "false";
    };
  }, [active]);

  return (
    <SceneShell scene="map">
      <div className="map-grid" ref={gridRef}>
        <IslandButton game="cove" onChoose={onChoose} />
        <IslandButton game="shapes" onChoose={onChoose} />
        <div className="map-hero">
          <Hero />
          <Tidey className="map-tidey" />
          {active ? <ParentStrip openCount={stripCount} /> : null}
        </div>
        <IslandButton game="animals" onChoose={onChoose} />
        <IslandButton game="reef" onChoose={onChoose} />
      </div>
      <Pebble className="shore-pebble" />
      <Welcome state={welcome} />
    </SceneShell>
  );
}
