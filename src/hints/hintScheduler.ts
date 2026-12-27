/**
 * Progressive "giggle and wiggle" hints. Pure logic with injected timers, so it
 * is unit tested directly.
 *
 *  start()          a target became available
 *  after 5 s idle, or 3 exploratory taps elsewhere: hint 1 (wiggle + giggle)
 *  5 s later (or 3 more explorations): hint 2 (Tidey points)
 *  then quiet
 *
 * One scrub counts as one exploration: pass the same key for every event of a
 * stroke. Paused during speech, a relevant drag, and while the page is hidden.
 * A resume always waits the full five seconds again, so no missed hint fires
 * on return. cancel() on success and on scene exit.
 */
export type HintLevel = 1 | 2;

export interface HintDeps {
  setTimer: (fn: () => void, ms: number) => number;
  clearTimer: (id: number) => void;
  onHint: (level: HintLevel) => void;
  idleMs?: number;
  exploreLimit?: number;
}

export interface HintScheduler {
  start(): void;
  /** A tap or scrub somewhere that was not the target. Same key counts once. */
  explore(key?: string): void;
  pause(reason: string): void;
  resume(reason: string): void;
  cancel(): void;
  readonly level: number;
  readonly active: boolean;
}

export const HINT_IDLE_MS = 5000;
export const HINT_EXPLORE_LIMIT = 3;
const MAX_LEVEL = 2;

export function createHintScheduler(deps: HintDeps): HintScheduler {
  const idleMs = deps.idleMs ?? HINT_IDLE_MS;
  const limit = deps.exploreLimit ?? HINT_EXPLORE_LIMIT;
  let active = false;
  let level = 0;
  let explores = 0;
  let timer: number | null = null;
  const seen = new Set<string>();
  const paused = new Set<string>();

  const disarm = () => {
    if (timer !== null) {
      deps.clearTimer(timer);
      timer = null;
    }
  };
  const arm = () => {
    disarm();
    if (!active || paused.size > 0 || level >= MAX_LEVEL) return;
    timer = deps.setTimer(fire, idleMs);
  };
  function fire(): void {
    timer = null;
    if (!active || paused.size > 0 || level >= MAX_LEVEL) return;
    level++;
    explores = 0;
    deps.onHint(level as HintLevel);
    arm();
  }

  return {
    start() {
      active = true;
      level = 0;
      explores = 0;
      seen.clear();
      arm();
    },
    explore(key) {
      if (!active || level >= MAX_LEVEL) return;
      if (key !== undefined) {
        if (seen.has(key)) return;
        seen.add(key);
      }
      explores++;
      if (explores >= limit && paused.size === 0) {
        disarm();
        fire();
      }
    },
    pause(reason) {
      paused.add(reason);
      disarm();
    },
    resume(reason) {
      if (!paused.delete(reason) || paused.size > 0) return;
      if (active && explores >= limit) fire();
      else arm();
    },
    cancel() {
      active = false;
      level = 0;
      explores = 0;
      seen.clear();
      disarm();
    },
    get level() {
      return level;
    },
    get active() {
      return active;
    },
  };
}
