/**
 * The calm tropical scene every screen sits in: one flat background, then small
 * separate layers for the three idle movers (water, one palm, the canoe).
 * The canoe is placed by each scene through <Hero />.
 */
import type { ReactNode } from "react";
import { Background } from "../art/Background";
import { Palm } from "../art/Palm";
import { WaterShimmer } from "../art/WaterShimmer";
import type { SceneId } from "../scenes/sceneIds";

export function SceneShell({ scene, children }: { scene: SceneId; children?: ReactNode }) {
  return (
    <div className="scene" data-scene={scene}>
      <Background />
      <div className="sun" aria-hidden="true" />
      <WaterShimmer />
      <Palm />
      {children}
    </div>
  );
}
