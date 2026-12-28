/**
 * App shell. React holds the scene switch only: no React state changes on
 * pointer move or on animation frames. Scenes are held in memory, no URLs.
 *
 * Scene switch: the old scene is told it is no longer active at once (it
 * disposes its listeners, timers and sounds), then both scenes cross slide for
 * about half a second and the old one is unmounted.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { preloadClips } from "./audio/clips";
import { audio } from "./audio/engine";
import { chime, startOcean } from "./audio/instruments";
import { PHRASES } from "./audio/phrases";
import { bindSpeechLifecycle, speech } from "./audio/speechBrowser";
import { ParentGate } from "./components/ParentGate";
import { ParentStrip } from "./components/ParentStrip";
import { RippleLayer } from "./components/Ripple";
import type { WelcomeState } from "./components/Welcome";
import { lockViewport } from "./input/lockViewport";
import { tracker } from "./input/pointerTracker";
import { usePointerRoot } from "./input/usePointerRoot";
import { AnimalsScene } from "./scenes/animals/AnimalsScene";
import { CoveScene } from "./scenes/cove/CoveScene";
import { MapScene } from "./scenes/map/MapScene";
import { ReefScene } from "./scenes/reef/ReefScene";
import type { GameId, SceneId } from "./scenes/sceneIds";
import { ShapesScene } from "./scenes/shapes/ShapesScene";
import { applySettings } from "./settings";
import { niv } from "./testHook";

/** Matches --scene-slide in tokens.css. Under 600 ms by rule. */
export const SCENE_SLIDE_MS = 520;
const WELCOME_FADE_MS = 560;

interface Layer {
  scene: SceneId;
  id: number;
}

interface View {
  current: Layer;
  leaving: Layer | null;
}

export function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ current: { scene: "map", id: 0 }, leaving: null });
  const [welcome, setWelcome] = useState<WelcomeState>("show");
  const [optionsOpen, setOptionsOpen] = useState(false);
  const sceneRef = useRef<SceneId>("map");
  const slideTimer = useRef(0);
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
    niv.transitioning = true;
    setView((v) => ({ current: { scene: next, id: v.current.id + 1 }, leaving: v.current }));
    window.clearTimeout(slideTimer.current);
    slideTimer.current = window.setTimeout(() => {
      setView((v) => ({ current: v.current, leaving: null }));
      niv.transitioning = false;
    }, SCENE_SLIDE_MS);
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
      niv.parentRequests++;
      setOptionsOpen(true);
    } else {
      go("map");
    }
  }, [go]);

  const closeOptions = useCallback(() => setOptionsOpen(false), []);

  usePointerRoot(rootRef, getScene);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const unlock = lockViewport(root);
    applySettings();

    // Sound unlocks on the first finger lift. No button, no dialog.
    audio.installUnlock();
    audio.whenUnlocked(() => {
      chime();
      startOcean();
      void preloadClips();
    });
    bindSpeechLifecycle();
    let fadeTimer = 0;
    // Speech must start inside the gesture itself on iOS. This runs in the
    // capture phase, so it is ahead of the island tap that may sail away.
    const firstLift = () => {
      document.removeEventListener("pointerup", firstLift, true);
      document.removeEventListener("touchend", firstLift, true);
      document.removeEventListener("click", firstLift, true);
      speech.unlock(PHRASES.hello);
      niv.welcome = "leaving";
      setWelcome("leaving");
      fadeTimer = window.setTimeout(() => {
        niv.welcome = "gone";
        setWelcome("gone");
      }, WELCOME_FADE_MS);
    };
    document.addEventListener("pointerup", firstLift, true);
    document.addEventListener("touchend", firstLift, true);
    document.addEventListener("click", firstLift, true);

    return () => {
      unlock();
      window.clearTimeout(fadeTimer);
      window.clearTimeout(slideTimer.current);
      document.removeEventListener("pointerup", firstLift, true);
      document.removeEventListener("touchend", firstLift, true);
      document.removeEventListener("click", firstLift, true);
    };
  }, []);

  const render = (layer: Layer, active: boolean) => {
    switch (layer.scene) {
      case "map":
        return <MapScene active={active} onChoose={choose} welcome={welcome} />;
      case "cove":
        return <CoveScene active={active} />;
      case "shapes":
        return <ShapesScene active={active} />;
      case "animals":
        return <AnimalsScene active={active} />;
      case "reef":
        return <ReefScene active={active} />;
    }
  };
  const toMap = view.current.scene === "map";

  return (
    <div className="app play-surface" ref={rootRef} data-scene={view.current.scene}>
      {view.leaving ? (
        <div className="layer layer-out" key={view.leaving.id} data-dir={toMap ? "back" : "forward"}>
          {render(view.leaving, false)}
        </div>
      ) : null}
      <div className={view.current.id === 0 ? "layer" : "layer layer-in"} key={view.current.id} data-dir={toMap ? "back" : "forward"}>
        {render(view.current, true)}
      </div>
      <RippleLayer />
      <ParentGate onOpen={onGate} />
      {optionsOpen ? <ParentStrip onClose={closeOptions} /> : null}
    </div>
  );
}
