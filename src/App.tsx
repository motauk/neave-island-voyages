/**
 * App shell. React holds the scene switch only: no React state changes on
 * pointer move or on animation frames. Scenes are held in memory, no URLs.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./audio/engine";
import { chime, startOcean } from "./audio/instruments";
import { PHRASES } from "./audio/phrases";
import { bindSpeechLifecycle, speech } from "./audio/speechBrowser";
import { ParentGate } from "./components/ParentGate";
import { RippleLayer } from "./components/Ripple";
import { lockViewport } from "./input/lockViewport";
import { tracker } from "./input/pointerTracker";
import { usePointerRoot } from "./input/usePointerRoot";
import { AnimalsScene } from "./scenes/animals/AnimalsScene";
import { CoveScene } from "./scenes/cove/CoveScene";
import { MapScene } from "./scenes/map/MapScene";
import { ReefScene } from "./scenes/reef/ReefScene";
import type { GameId, SceneId } from "./scenes/sceneIds";
import { ShapesScene } from "./scenes/shapes/ShapesScene";
import { niv } from "./testHook";

export function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<SceneId>("map");
  const sceneRef = useRef<SceneId>(scene);
  const getScene = useCallback(() => sceneRef.current, []);

  const go = useCallback((next: SceneId) => {
    const prev = sceneRef.current;
    if (prev === next) return;
    // Leaving a scene drops its contacts and its speech. A finger still down
    // owns nothing in the new scene until it is lifted and put down again.
    tracker.clearScene(prev);
    speech.cancel();
    sceneRef.current = next;
    niv.scene = next;
    niv.round = null;
    setScene(next);
  }, []);

  const choose = useCallback(
    (game: GameId) => {
      go(game);
      speech.say(PHRASES[game]);
    },
    [go],
  );

  const onGate = useCallback(() => {
    if (sceneRef.current === "map") {
      niv.parentRequests++; // Milestone 2: open the parent strip here.
    } else {
      go("map");
    }
  }, [go]);

  usePointerRoot(rootRef, getScene);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const unlock = lockViewport(root);

    // Sound unlocks on the first finger lift. No button, no dialog.
    audio.installUnlock();
    audio.whenUnlocked(() => {
      chime();
      startOcean();
    });
    bindSpeechLifecycle();
    // Speech must start inside the gesture itself on iOS.
    const firstLift = () => {
      document.removeEventListener("pointerup", firstLift, true);
      document.removeEventListener("touchend", firstLift, true);
      document.removeEventListener("click", firstLift, true);
      speech.unlock(PHRASES.hello);
    };
    document.addEventListener("pointerup", firstLift, true);
    document.addEventListener("touchend", firstLift, true);
    document.addEventListener("click", firstLift, true);

    return () => {
      unlock();
      document.removeEventListener("pointerup", firstLift, true);
      document.removeEventListener("touchend", firstLift, true);
      document.removeEventListener("click", firstLift, true);
    };
  }, []);

  return (
    <div className="app play-surface" ref={rootRef} data-scene={scene}>
      {scene === "map" ? <MapScene onChoose={choose} /> : null}
      {scene === "cove" ? <CoveScene /> : null}
      {scene === "shapes" ? <ShapesScene /> : null}
      {scene === "animals" ? <AnimalsScene /> : null}
      {scene === "reef" ? <ReefScene /> : null}
      <RippleLayer />
      <ParentGate onOpen={onGate} />
    </div>
  );
}
