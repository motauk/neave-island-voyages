/**
 * Welcome wash: cream, with Neave waving from the water over a shell to press. It takes no touches itself, so the
 * very first finger can land on an island underneath and sail straight there.
 * The first finger lift (handled in App) unlocks sound and dissolves it.
 */
import { ReefShell } from "../art/ReefArt";
import { NeaveWayfinder } from "../art/NeaveWayfinder";

export type WelcomeState = "show" | "leaving" | "gone";

export function Welcome({ state }: { state: WelcomeState }) {
  if (state === "gone") return null;
  return (
    <div className="welcome" data-state={state} aria-hidden="true">
      <div className="welcome-neave">
        <NeaveWayfinder className="welcome-art" />
      </div>
      <div className="welcome-tap">
        <ReefShell colour="#F2705F" shade="#C94F44" />
      </div>
    </div>
  );
}
