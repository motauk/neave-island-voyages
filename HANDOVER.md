# Handover | 27 December 2026, 3:25 PM

## Status
- Milestones complete: Milestone 1 (Foundation and scene shell) and Milestone 2 (Island Map Hub and Shells & Colours Cove). The deploy steps in both are skipped on instruction. See "Decisions".
- In progress: none
- Context used when stopping: not readable from inside the session. Estimated under 50%. Stopped after one milestone as instructed.
- Last commit: `d15b6b8` Milestone 2: scene cross slide, island map hub, welcome, parent strip, hint scheduler, Shells and Colours Cove (this file is committed straight after it)
- Live link: NONE. Nothing has been published, pushed or deployed. No GitHub repo, no git remote, no Tailscale Funnel. Local only.

## Check results
- typecheck: pass (zero errors)
- test: 41 of 41 passed (7 files)
- build: pass (zero errors, zero warnings). JS 269 kB (84 kB gzip), CSS 13 kB
- e2e: 33 of 33 passed, zero console errors or warnings (every test fails on any). Browser: Chromium with iPhone style emulation (390 x 844, touch, mobile, scale 3). WebKit still will not launch on this machine. Real Safari is unproven.

### Milestone 2 acceptance criteria
| Criterion | Result |
|---|---|
| typecheck, test, build, e2e all pass | Pass |
| Unit: no confusable colours early, exactly one match | Pass (`tests/unit/coveRounds.test.ts`) |
| Unit: hint at five seconds, on the third exploratory tap, cancelled on success, a scrub counts once | Pass (`tests/unit/hintScheduler.test.ts`) |
| Unit: two taps on the last pearl finish exactly one round | Pass |
| E2E: first tap on an island unlocks sound and enters the game in one touch | Pass |
| E2E: four islands and gate 80 x 80 or more, gaps 12 or more, inside the play band | Pass (islands measure 110 or more) |
| E2E: colour round completes by tap, and separately by brush | Pass (see "Decisions" for what a brush does) |
| E2E: counting round of five, five notes, five rapid taps never double count | Pass |
| E2E: hint state after five idle seconds, cleared by a correct tap | Pass (also the second hint, and the early hint after three taps elsewhere) |
| E2E: gate hold in the Cove returns to the map, play continues during the hold | Pass |
| E2E: play works with a pointer resting on an edge | Pass |
| Cove playable with the voice off, by picture cue alone | Pass |
| Calm budget: no flash, celebration within 1.2 s, 8 particles at most | Pass |
| Scene switch under 600 ms, old scene disposed, no growth in page size | Pass (520 ms slide) |
| Parent strip opens on the gate hold, switches work and are remembered, closes after 10 s | Pass |
| Zero console errors, screenshots saved | Pass |
| The live link is updated and returns 200 | NOT DONE, deploy is blocked by instruction |

Screenshots in `tests/e2e/screenshots/`: `m2-welcome.png`, `m2-map.png`, `m2-parent-strip.png`, `m2-cove-colour.png`, `m2-cove-count.png`, `m2-cove-colour-375.png`, `m2-cove-count-375.png`. The three `m1-shell*.png` files were retaken after the welcome wash is dismissed.

## Remaining tasks
1. Milestone 3, Part A, tasks 1 to 7: Wayfinder's Ocean Shapes. Replace the body of `src/scenes/shapes/ShapesScene.tsx`. Give it an `active` prop like the Cove and pass it from `render()` in `src/App.tsx`.
2. Milestone 3 halfway commit point: run all four commands, commit, check context.
3. Milestone 3, Part B, tasks 1 to 5: Island Animal Friends. Replace `src/scenes/animals/AnimalsScene.tsx`. Fill in `src/audio/creatures.ts` (still a stub). Find mode reads `settings.findMode` from `src/settings.ts`. The switch already exists in the parent strip.
4. Milestone 3, Part A, task 8 (reef bridge skin): on the cut list, do it last or not at all.
5. Milestone 4: Rhythm of the Reef, PWA, polish, final verification. `settings.followTidey` is already stored and switched from the strip.
6. Deploy (Milestone 1 task 13 and the "live link" line in every milestone): still blocked. Do not deploy unless Mo lifts the guardrail.

### How to build a game the same way as the Cove
- React draws the scene and each round once. All play runs against the DOM in a plain function that returns a dispose function. Copy the shape of `runRound` in `src/scenes/cove/coveGame.ts`.
- Start it from a `useEffect` that depends on `active`. When the scene is left, `active` turns false at once, the effect cleans up, and the scene then only slides out.
- Listen for `pointerdown` on the scene root and for move, up and cancel on `window`. Read the finger from `tracker.get(e.pointerId)`. Ignore it if missing or `inert`. Ignore a down whose target is inside `.gate`.
- Give every touchable thing a `data-target` attribute, otherwise the root answers it with a ripple and a plip as well.
- Hints: `createHintScheduler` from `src/hints/hintScheduler.ts`. Call `start()` when a target is available, `explore(key)` for a tap or stroke elsewhere (same key for one stroke), `pause` and `resume` around drags, `cancel()` on success and in dispose. `onSpeaking` from `src/audio/speechBrowser.ts` pauses hints during speech.
- Set `niv.round` to a plain object the tests can read, and set it back to null in dispose.

## Files that matter right now
- `PLAN.md`: the plan. Milestone 3 starts at "Milestone 3: Ocean Shapes and Island Animal Friends".
- `src/App.tsx`: shell. `go()` swaps scenes with a 520 ms cross slide (`SCENE_SLIDE_MS`), `render(layer, active)` picks the scene, first lift unlocks sound and dissolves the welcome, `onGate` opens the parent strip on the map or returns to the map from a game.
- `src/scenes/map/MapScene.tsx`: hub. Four island buttons, the islands' turn taking bob, the welcome wash and the parent strip.
- `src/components/Welcome.tsx`: cream wash with Neave waving. Takes no touches, so a first tap can land on an island underneath.
- `src/components/ParentStrip.tsx`: four switches (Sound, Voice, Find mode, Follow Tidey), the silent switch reminder and the Guided Access tip. Closes itself after 10 seconds (`STRIP_CLOSE_MS`).
- `src/settings.ts`: `settings`, `setSetting(key, value)`, `applySettings()`. Stored under `niv.settings.v1` in localStorage inside try and catch.
- `src/hints/hintScheduler.ts`: pure hint scheduler with injected timers.
- `src/scenes/cove/rounds.ts`: pure round generators (`makeColourRound`, `makeCountRound`, `roundAt`), `createCounter`, `COLOUR_HEX`.
- `src/scenes/cove/coveGame.ts`: one round of Cove play: sand brushing, tap, counting, hints, celebration, dispose.
- `src/scenes/cove/CoveScene.tsx`: Cove layout and the round to round flow. Sets the test seam `niv.cove.jump(type, n)`.
- `src/art/CoveArt.tsx`: `Treasure` (shell, starfish, flower in any colour), `SandMound`, `Coconut`, `Pearl`, `Countable`, `Basket`, `Beach`.
- `src/audio/phrases.ts`: every spoken line, plus `findPhrase`, `loadPhrase`, `numberPhrase`, `totalPhrase`.
- `src/audio/engine.ts`: `audio.setMuted(on)` is new. `src/audio/speechBrowser.ts`: `onSpeaking(fn)` is new.
- `src/styles/app.css`: everything from the comment "Milestone 2" down is new: `.layer` slide, island bob, `.welcome`, `.strip`, `.cove-*`.
- `src/testHook.ts`: `window.__niv` now also has `transitioning`, `welcome`, `stripOpen`, `settings`, `cove`.
- `tests/e2e/helpers.ts`: new helpers `settle`, `wake`, `openGame`, `holdGate`, `swipe`, `round`, `jumpTo`. Use `wake` first in any test that needs the map without the welcome wash, and `settle` after every scene change before measuring or tapping.
- `tests/e2e/m2.spec.ts`: the 19 Milestone 2 browser tests. `tests/e2e/shell.spec.ts`: Milestone 1 tests, lightly updated for the welcome and the slide.

## Decisions made this session
- No deploy, same as Session 1. The session brief overrode every deploy and "live link" line in PLAN.md.
- Calm budget on the map. The limit is three idle movers. The plan also asks for bobbing islands. So on the map the palm rests and the third mover is one island at a time: the islands take turns, six seconds each. The button never moves, only the picture inside it. In the games the three movers are still water, palm and canoe.
- What a brush does in a colour round. Each object sits under three sand mounds. A stroke across an object sweeps away the mounds it crosses, one third of the object each. Uncovering is not choosing. A tap uncovers and chooses in one go. A later pass of a stroke over an object that is already uncovered chooses it, the same as a tap. So the brush test is two strokes: one to uncover the row, one through the match.
- Any object that is not the match wobbles, plays its own note and has its colour spoken in one word. Repeats are held to one every 450 ms per object so a rub does not chatter.
- Picture cue. The hero image already shows Neave in her canoe, so a second Neave holding a sample would have put two Neaves on screen. Instead a thought bubble beside her shows the exact object and colour to find. In counting rounds it shows the coconut or pearl, and the empty rings on the canoe show how many.
- Counting rounds load on finger down or on a swipe crossing. Counts go 1, 2, 3, 4, 5 over the first five counting rounds, then vary. Coconuts and pearls take turns. Four items are laid out two plus two, five as three plus two.
- A finger that was already down when a round appeared is ignored for that round, which gives "no new target under a held finger".
- Parent strip has four switches, not the three in the plan: the session brief asked for a sound toggle, so Sound was added beside Voice, Find mode and Follow Tidey. It sits over the canoe in the middle of the map and never covers an island or the gate.
- The outgoing scene stays mounted for the 520 ms slide but is inert: it is told `active={false}` at once, its contacts are cleared, and the whole layer takes no touches.
- Muting sets the master gain to zero. Notes are still counted, so play logic and tests behave the same with sound off.
- `niv.cove.jump` is a test seam that ships in the build. It is harmless but could be stripped in Milestone 4.

## Known problems and cuts
- Not tested on a real iPhone. Nothing here proves Safari behaviour, the silent switch, the voice, or how it sounds. The tests count notes, they do not hear them.
- Hints pause while the system voice is speaking. That relies on the browser reporting when speech ends, with the watchdog in `speech.ts` as the fallback. On the phone, check that the wiggle still arrives about five seconds after a prompt.
- Cove in landscape: CSS rules were written but never checked by test or screenshot. Landscape is on the cut list.
- "No new target under a held finger" is built but has no browser test.
- The Cove has no blinks and no celebration movement on the canoe or Tidey. Tidey only moves for the second hint.
- Neave's skin and hair still live in two places (the hero SVG and `--neave-skin`, `--neave-hair` in `app.css`) and are still placeholder tones awaiting Mo.
- The welcome wash shows a coral ring under Neave as a "tap here" cue. It is still, not pulsing. Mo may want it changed.
- `src/audio/creatures.ts` is still a stub. `ShapesScene`, `AnimalsScene` and `ReefScene` are still the `GameSlot` placeholder and take no `active` prop yet.
- Shapes, Animals and Reef placeholders keep three idle movers, so the shell tests still pass for them.
- Test gotchas, old and new: (1) CDP `touchEnd` lists the points being lifted. The `Touch` helper handles it. (2) Vite 8 refuses a second `vite preview` for the same project unless given `--bypass-lock`. (3) Vite exits if its stdin is closed. (4) `npx playwright test` on its own does NOT rebuild. It serves whatever is in `dist`. Use `npm run e2e`, or run `npm run build` first. (5) After a scene change, targets are moving for 520 ms. Call `settle(page)` before `centre()`.
- `npm audit` reports issues in dev dependencies. Not looked at.

## First command for the next session
cd /home/mota/Code/neave-island-voyages && git status --short && npm run typecheck && npm run test && npm run e2e
