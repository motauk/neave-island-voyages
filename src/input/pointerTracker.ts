/**
 * One shared contact map keyed by pointerId. Pure logic, no DOM, so it is unit
 * tested directly. Every scene reads touches through this, which is what lets a
 * resting palm or an edge thumb sit on the glass without blocking a second finger.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Contact {
  id: number;
  origin: Point;
  last: Point;
  prev: Point;
  /** What this finger is holding (a gem, the gate, a shell). Null means free. */
  owner: string | null;
  scene: string;
  /** Started in the inert border or outside the play band: owns nothing until lifted. */
  inert: boolean;
  startedAt: number;
  /** Total distance travelled in px, for tap versus drag decisions. */
  travel: number;
}

export interface DownOptions {
  scene: string;
  inert?: boolean;
  owner?: string | null;
  time?: number;
}

export class PointerTracker {
  private contacts = new Map<number, Contact>();

  down(id: number, point: Point, opts: DownOptions): Contact {
    // A repeated down for a live id (lost pointerup) replaces the stale contact.
    const inert = opts.inert ?? false;
    const contact: Contact = {
      id,
      origin: { ...point },
      last: { ...point },
      prev: { ...point },
      owner: inert ? null : (opts.owner ?? null),
      scene: opts.scene,
      inert,
      startedAt: opts.time ?? 0,
      travel: 0,
    };
    this.contacts.set(id, contact);
    return contact;
  }

  move(id: number, point: Point): Contact | undefined {
    const c = this.contacts.get(id);
    if (!c) return undefined;
    c.prev = c.last;
    c.last = { ...point };
    c.travel += Math.hypot(c.last.x - c.prev.x, c.last.y - c.prev.y);
    return c;
  }

  /** Lift. Returns the contact as it was, or undefined if already gone. Safe to repeat. */
  up(id: number): Contact | undefined {
    const c = this.contacts.get(id);
    if (c) this.contacts.delete(id);
    return c;
  }

  /** Cancel discards only this contact. Safe to repeat. */
  cancel(id: number): Contact | undefined {
    return this.up(id);
  }

  /** Give a free, non inert contact an owner. One owner string per finger at a time. */
  claim(id: number, owner: string): boolean {
    const c = this.contacts.get(id);
    if (!c || c.inert) return false;
    if (c.owner !== null && c.owner !== owner) return false;
    if (this.ownerOf(owner) !== undefined && this.ownerOf(owner)?.id !== id) return false;
    c.owner = owner;
    return true;
  }

  release(id: number): void {
    const c = this.contacts.get(id);
    if (c) c.owner = null;
  }

  get(id: number): Contact | undefined {
    return this.contacts.get(id);
  }

  has(id: number): boolean {
    return this.contacts.has(id);
  }

  /** The contact currently holding this owner, if any. */
  ownerOf(owner: string): Contact | undefined {
    for (const c of this.contacts.values()) if (c.owner === owner) return c;
    return undefined;
  }

  all(): Contact[] {
    return [...this.contacts.values()];
  }

  get size(): number {
    return this.contacts.size;
  }

  /** Contacts that can play: not inert. A resting edge thumb is never counted. */
  get activeCount(): number {
    let n = 0;
    for (const c of this.contacts.values()) if (!c.inert) n++;
    return n;
  }

  /** Is any playing finger currently inside this rectangle? Used so no new target appears under a held finger. */
  anyInside(rect: { left: number; top: number; right: number; bottom: number }): boolean {
    for (const c of this.contacts.values()) {
      if (c.inert) continue;
      if (c.last.x >= rect.left && c.last.x <= rect.right && c.last.y >= rect.top && c.last.y <= rect.bottom) return true;
    }
    return false;
  }

  clearScene(scene: string): void {
    for (const [id, c] of this.contacts) if (c.scene === scene) this.contacts.delete(id);
  }

  clear(): void {
    this.contacts.clear();
  }
}

/** The single tracker the whole app shares. */
export const tracker = new PointerTracker();

/** Drop every contact when the page hides, so no finger is ever stuck down on return. */
export function bindTrackerLifecycle(t: PointerTracker = tracker): () => void {
  const clear = () => t.clear();
  const onVis = () => {
    if (document.visibilityState === "hidden") t.clear();
  };
  window.addEventListener("pagehide", clear);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", onVis);
  return () => {
    window.removeEventListener("pagehide", clear);
    window.removeEventListener("blur", clear);
    document.removeEventListener("visibilitychange", onVis);
  };
}

/** setPointerCapture throws for synthetic pointers and for pointers already lifted. */
export function safeCapture(el: Element, pointerId: number): boolean {
  try {
    el.setPointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

export function safeRelease(el: Element, pointerId: number): void {
  try {
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  } catch {
    /* already released */
  }
}
