/**
 * Offline support. Registers the service worker in production builds and keeps
 * one fact for the parent strip: is the whole app saved on this phone yet?
 *
 * A new version never interrupts play. It downloads quietly, waits, and takes
 * over the next time the app is opened from cold.
 */
type Listener = (ready: boolean) => void;

let ready = false;
const listeners = new Set<Listener>();

function set(next: boolean): void {
  if (ready === next) return;
  ready = next;
  for (const fn of listeners) fn(next);
}

/** True once a worker with the full cache controls this page. */
export function isOfflineReady(): boolean {
  return ready;
}

export function onOfflineReady(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function registerOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  // A worker only becomes active after its whole cache has been saved, so
  // "active and in control of this page" means every file is on the phone.
  const check = () => {
    void sw.ready.then((reg) => set(reg.active !== null && sw.controller !== null)).catch(() => set(false));
  };
  sw.addEventListener("controllerchange", check);
  const start = () => {
    sw.register("./sw.js", { scope: "./" }).then(check, () => set(false));
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
