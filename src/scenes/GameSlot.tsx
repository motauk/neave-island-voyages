/**
 * Placeholder shell for a mini game. Each game folder exports a scene built on
 * this until its milestone replaces it. The scene shell, the gate, the tracker
 * and sound all work here already, so a new game only adds its own targets.
 */
import type { ReactNode } from "react";
import { Island } from "../art/Island";
import { Tidey } from "../art/Tidey";
import { Hero } from "../components/Hero";
import { SceneShell } from "../components/SceneShell";
import type { GameId } from "./sceneIds";

export function GameSlot({ game, children }: { game: GameId; children?: ReactNode }) {
  return (
    <SceneShell scene={game}>
      <div className="slot-badge" aria-hidden="true">
        <Island kind={game} />
      </div>
      <div className="slot-stage play-surface" data-slot={game}>
        {children}
      </div>
      <div className="slot-hero">
        <Hero />
        <Tidey className="map-tidey" />
      </div>
    </SceneShell>
  );
}
