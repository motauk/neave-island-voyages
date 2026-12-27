# Handover | 27 December 2026, 3:06 PM

## Status
- Milestones complete: Milestone 1 (Foundation and scene shell), except task 13 (deploy), which was skipped on instruction. See "Decisions".
- In progress: none
- Context used when stopping: not readable from inside the session. Estimated under 50%. Stopped after one milestone as instructed.
- Last commit: `820be7d` Milestone 1: scaffold, touch lock, pointer tracker, audio and speech, scene shell, parent gate (this file is committed straight after it)
- Live link: NONE. Nothing has been published, pushed or deployed. No GitHub repo was created. No Tailscale Funnel was opened. Local only.

## Check results
- typecheck: pass (zero errors)
- test: 27 of 27 passed (5 files)
- build: pass (zero errors, zero warnings). JS 247 kB (77 kB gzip), CSS 6.4 kB
- e2e: 14 of 14 passed, browser: Chromium with iPhone style emulation (390 x 844, touch, mobile, scale 3). WebKit was installed but will not launch on this machine (missing system libraries, needs sudo). Real Safari is unproven.

### Milestone 1 acceptance criteria
| Criterion | Result |
|---|---|
| typecheck, test, build, e2e all pass | Pass |
| Unit tests cover the eight named cases | Pass |
| No scroll, document height equals viewport, nothing wider than the screen | Pass |
| A real tap brings audioState to running and raises notesPlayed | Pass |
| Finger held on the left edge, second finger still ripples | Pass (and still opens an island) |
| Gate: 1.9 s nothing, 2.1 s fires once, idle animation keeps running | Pass |
| Drop in hero-neave.png, rebuild, PNG shows with no source edits | Pass |
| No more than three idle movers, no SVG filters | Pass (exactly three, zero filters) |
| Zero console errors or warnings | Pass (every test fails on any) |
| HTTPS link returns 200 | NOT DONE, deploy is blocked by instruction |
| Screenshot at tests/e2e/screenshots/m1-shell.png | Pass (also m1-shell-375.png and m1-shell-landscape.png) |

## Remaining tasks
1. Milestone 2, task 1: scene switch with dispose on exit and a cross slide under 600 ms. Today `go()` in `src/App.tsx` swaps scenes instantly.
2. Milestone 2, task 2: Island Map Hub. The grid, four island buttons and the canoe already exist in `src/scenes/map/MapScene.tsx`. Add the bobbing picture (see the calm budget note under "Known problems").
3. Milestone 2, task 3: welcome wash with Neave waving. `src/art/NeaveWayfinder.tsx` is the waving inline Neave. The first lift already unlocks sound, plays the chime and says hello (in `src/App.tsx`). Move that into the welcome and add "if the touch was on an island it also sails there".
4. Milestone 2, task 4: parent strip. `onGate` in `src/App.tsx` already counts a completed hold on the map in `niv.parentRequests`. Open the strip there. Create `src/components/ParentStrip.tsx`.
5. Milestone 2, task 5: hint scheduler in `src/hints/hintScheduler.ts` (folder does not exist yet, git does not keep empty folders). Unit tests first.
6. Milestone 2, tasks 6 to 9: Cove art, colour rounds, counting rounds, round flow. Replace the body of `src/scenes/cove/CoveScene.tsx`, keep the export name.
7. Deploy (Milestone 1 task 13, and the "live link is updated" line in every later milestone): still blocked. Do not deploy unless Mo lifts the guardrail.

## Files that matter right now
- `PLAN.md`: the plan. Milestone 2 starts at "Milestone 2: Island Map Hub and Shells & Colours Cove".
- `src/App.tsx`: shell, scene switch (`go`, `choose`, `onGate`), first lift sound and speech unlock.
- `src/input/usePointerRoot.ts`: the one place raw pointer events enter. Registers every contact in the tracker, marks edge and palm contacts inert, gives empty touches a ripple and a plip.
- `src/input/pointerTracker.ts`: shared `tracker` keyed by pointerId. `claim(id, owner)`, `release`, `ownerOf`, `anyInside(rect)`, `clearScene`. `safeCapture` wraps setPointerCapture in try and catch.
- `src/input/pathCrossing.ts`: `createCrossingDetector(targets, exitMargin)` with `begin`, `segment`, `end`. Use this for the sand brushing and the pearl swipes.
- `src/input/edgeGuard.ts`: play band and zones (`edge`, `band`, `play`).
- `src/input/useTap.ts`: tap on a still target, fires on finger lift. Used by the islands.
- `src/audio/engine.ts`: `audio` (unlock, 8 voice cap, limiter, duck, hide and show handling).
- `src/audio/instruments.ts`: `marimba`, `steelDrum`, `plip`, `chime`, `giggle`, `countNote(index)`, `startOcean`, `SCALE`.
- `src/audio/speech.ts` and `src/audio/speechBrowser.ts`: pure `SpeechManager` and the live `speech` instance. `speech.say(PHRASES.red)`.
- `src/audio/phrases.ts`: every spoken line. Colour words and one to five are already there. Add Cove prompts here.
- `src/components/SceneShell.tsx`, `Hero.tsx`, `ParentGate.tsx`, `Ripple.tsx`: shell pieces. `spawnRipple(x, y)` is exported from Ripple.
- `src/scenes/GameSlot.tsx`: placeholder every game slot uses until its milestone.
- `src/styles/tokens.css`, `lock.css`, `app.css`: palette and sizes, viewport lock, layout.
- `src/testHook.ts`: `window.__niv`. Set `niv.round` from the Cove.
- `tests/e2e/helpers.ts`: `Touch` (real multi touch through CDP), `niv()`, `centre()`, `ready()`, and the fixture that fails a test on any console error or warning.
- `tests/e2e/shell.spec.ts`, `tests/e2e/hero-dropin.spec.ts`: the 14 browser tests.
- `scripts/select-hero.mjs`: picks webp, then png, then svg and writes `src/generated/hero.ts` (git ignored, rebuilt by every npm script).
- `public/assets/hero-neave.svg`: the hero. Skin and hair are set once on the `<style>` line near the top.

## Decisions made this session
- No deploy. The session brief overrode Milestone 1 task 13: no publish, no push, no `gh repo create`, no Funnel. There is no git remote.
- Test browser is Chromium emulation. `npx playwright install webkit` downloaded WebKit, but it fails to launch (host is missing libraries such as libicu, and the fix needs sudo).
- No `@vitejs/plugin-react`. Vite 8 compiles JSX itself from `"jsx": "react-jsx"` in `tsconfig.json`, so the agreed dependency list holds. Three type only packages were added because strict TypeScript needs them: `@types/react`, `@types/react-dom`, `@types/node`.
- `vite-plugin-pwa` is installed but not wired in. That is Milestone 4.
- Versions installed are the current ones: Vite 8.4, TypeScript 7.1, React 19.3, Vitest 5.1, Playwright 1.66.
- `npm run e2e` builds first, then tests the production build through `vite preview` on port 4173. It never tests the dev server.
- Touch zones. A touch starting in the left or right inert border (14 px plus safe area) gets no response at all. A touch above or below the play band gets a ripple and a plip but can own nothing. Everything else can play.
- Rule for all new code: never call `stopPropagation` on a pointer event. Window listeners in `usePointerRoot.ts` are what remove a contact when its finger lifts.
- Leaving a scene calls `tracker.clearScene`. A finger still down after a gate return has no contact, so `useTap` ignores it until it is lifted and put down again. This already gives "after a gate return, islands need a fresh touch".
- The gate sits just inside the play band: top edge at 50 px plus the safe area, 14 px from the right. Hit area 80 px, visible disc 48 px.
- Extra files beyond the PLAN.md layout: `src/input/lockViewport.ts`, `usePointerRoot.ts`, `useTap.ts`, `src/audio/speechBrowser.ts`, `src/testHook.ts`, `src/scenes/sceneIds.ts`, `src/scenes/GameSlot.tsx`.
- `window.__niv` has extra fields beyond the plan: `gateFires`, `parentRequests`, `ripples`, `voices`.
- The animals island shows a peach pink piglet face with a leaf, because a green turtle on a green island did not read.
- Inline art uses class names (`part-body`, `part-head`, `part-eyes`), not ids, because ids clash when a creature appears twice.

## Known problems and cuts
- Not tested on a real iPhone. Nothing here proves Safari behaviour, the silent switch, the voice, or how it sounds. The tests count notes, they do not hear them.
- Calm budget against Milestone 2 task 2. The shell test asserts exactly three running animations on the map (water, palm, canoe). "A bobbing picture" on four islands would make seven. Either keep the islands still, or bob only one at a time, and update the test in `tests/e2e/shell.spec.ts` ("calm budget") to match the choice.
- Neave's skin and hair live in two places: the `<style>` line in `public/assets/hero-neave.svg` and `--neave-skin` and `--neave-hair` at the top of `src/styles/app.css` (for the inline `NeaveWayfinder`). Change both. Still placeholder tones awaiting Mo.
- Blinks (every 4 to 6 seconds) are not built.
- At 375 x 667 the palm sits slightly behind the bottom left island. It cannot take touches.
- `src/audio/creatures.ts` is a stub with ids only. The six calls are Milestone 3.
- The hero water strip uses one fixed colour (`#50BDBD` in `src/components/Hero.tsx`). If the canoe moves far up or down the lagoon in a game, the strip may show as a faint band.
- Test gotchas found the hard way: (1) CDP `touchEnd` lists the points being lifted, not the ones remaining. The `Touch` helper handles it. (2) Vite 8 refuses a second `vite preview` for the same project unless given `--bypass-lock`. (3) Vite exits if its stdin is closed, so spawn it with stdin as a pipe.
- `npm audit` reports issues in dev dependencies. Not looked at.

## First command for the next session
cd /home/mota/Code/neave-island-voyages && git status --short && npm run typecheck && npm run test && npm run e2e
