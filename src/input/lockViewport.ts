/**
 * Runtime half of the viewport lock (the CSS half is styles/lock.css).
 * Cancels the browser behaviours a toddler triggers by accident and keeps a
 * measured height variable for browsers without dvh.
 */
export function lockViewport(root: HTMLElement): () => void {
  const cancel = (e: Event) => e.preventDefault();
  const opts: AddEventListenerOptions = { passive: false };

  const setHeight = () => {
    document.documentElement.style.setProperty("--vh-px", `${window.innerHeight}px`);
  };
  setHeight();

  // Safari only: pinch gestures. Double tap zoom and the long press menu.
  const rootEvents = ["contextmenu", "gesturestart", "gesturechange", "gestureend", "dblclick", "dragstart", "selectstart"];
  for (const name of rootEvents) root.addEventListener(name, cancel, opts);

  // Rubber band bounce and pinch: no touch move may scroll or zoom the page.
  const onTouchMove = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault();
  };
  document.addEventListener("touchmove", onTouchMove, opts);

  // Ctrl or pinch wheel zoom on desktop test browsers.
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) e.preventDefault();
  };
  document.addEventListener("wheel", onWheel, opts);

  // If anything ever scrolls the page, put it straight back.
  const onScroll = () => {
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", setHeight);
  window.addEventListener("orientationchange", setHeight);

  return () => {
    for (const name of rootEvents) root.removeEventListener(name, cancel);
    document.removeEventListener("touchmove", onTouchMove);
    document.removeEventListener("wheel", onWheel);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", setHeight);
    window.removeEventListener("orientationchange", setHeight);
  };
}
