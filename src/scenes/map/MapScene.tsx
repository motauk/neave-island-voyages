/**
 * Island Map Hub, ready shell. Four islands in a two by two grid around Neave's
 * canoe. Milestone 2 adds the welcome wash, the cross slide and the parent strip.
 */
import { useRef } from "react";
import { Island } from "../../art/Island";
import { Pebble } from "../../art/Pebble";
import { Tidey } from "../../art/Tidey";
import { Hero } from "../../components/Hero";
import { SceneShell } from "../../components/SceneShell";
import { useTap } from "../../input/useTap";
import type { GameId } from "../sceneIds";

const LABELS: Record<GameId, string> = {
  cove: "Shells and Colours Cove",
  shapes: "Wayfinder's Ocean Shapes",
  animals: "Island Animal Friends",
  reef: "Rhythm of the Reef",
};

function IslandButton({ game, onChoose }: { game: GameId; onChoose: (g: GameId) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useTap(ref, `island-${game}`, () => onChoose(game));
  return (
    <button ref={ref} type="button" className="island-btn" data-target={`island-${game}`} data-island={game} aria-label={LABELS[game]}>
      <Island kind={game} />
    </button>
  );
}

export function MapScene({ onChoose }: { onChoose: (g: GameId) => void }) {
  return (
    <SceneShell scene="map">
      <div className="map-grid">
        <IslandButton game="cove" onChoose={onChoose} />
        <IslandButton game="shapes" onChoose={onChoose} />
        <div className="map-hero">
          <Hero />
          <Tidey className="map-tidey" />
        </div>
        <IslandButton game="animals" onChoose={onChoose} />
        <IslandButton game="reef" onChoose={onChoose} />
      </div>
      <Pebble className="shore-pebble" />
    </SceneShell>
  );
}
