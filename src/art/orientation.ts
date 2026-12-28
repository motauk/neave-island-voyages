/** The book has two sets of pages: upright and sideways. Matches the landscape query in app.css. */
import { useSyncExternalStore } from "react";

const QUERY = "(orientation: landscape) and (max-height: 520px)";

function subscribe(changed: () => void): () => void {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
}

export function useSideways(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}
