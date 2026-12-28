/**
 * The calm tropical scene every screen sits in: two still painted layers, with small
 * separate layers for the three idle movers (water, one palm or its seaweed, the canoe).
 * The canoe is placed by each scene through <Hero />.
 */
import type { ReactNode } from "react";
import { Sea, Shore } from "../art/Spread";
import { Palm, Seaweed } from "../art/Palm";
import { WaterShimmer } from "../art/WaterShimmer";
import type { SceneId } from "../scenes/sceneIds";

export function SceneShell({ scene, children }: { scene: SceneId; children?: ReactNode }) {
  return (
    <div className="scene" data-scene={scene}>
      <Sea scene={scene} />
      <WaterShimmer />
      <Shore scene={scene} />
      {scene === "reef" ? <Seaweed /> : <Palm />}
      {children}
    </div>
  );
}
