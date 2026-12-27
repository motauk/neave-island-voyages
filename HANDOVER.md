# Handover | 27 December 2026, 3:50 PM

## Status
- Milestones complete: Milestone 1 (Foundation and scene shell), Milestone 2 (Island Map Hub and Shells & Colours Cove) and Milestone 3 (Wayfinder's Ocean Shapes and Island Animal Friends). The deploy step in each is skipped on instruction. See "Decisions".
- In progress: none
- Context used when stopping: not readable from inside the session. Estimated under 50%. Stopped after one milestone as instructed.
- Last commits: `2c8654b` Milestone 3 part A (Ocean Shapes) and `aec9a30` Milestone 3 part B (Animal Friends, tests, screenshots). This file is committed straight after them.
- Live link: NONE. Nothing has been published, pushed or deployed. No GitHub repo, no git remote, no Tailscale Funnel. Local only.

## Check results
- typecheck: pass (zero errors)
- test: 63 of 63 passed (9 files)
- build: pass (zero errors, zero warnings). JS 291 kB (89 kB gzip), CSS 19 kB
- e2e: 56 of 56 passed in 3.5 minutes, zero console errors or warnings (every test fails on any). Browser: Chromium with iPhone style emulation (390 x 844, touch, mobile, scale 3). WebKit still will not launch on this machine. Real Safari is unproven.

### Milestone 3 acceptance criteria
| Criterion | Result |
|---|---|
| typecheck, test, build, e2e all pass | Pass |
| Unit: release within 16 px is a tap, snap inside the slot grown by 32 px, return outside it, cancel returns the gem, one pointer per gem, two gems placed at once complete the round exactly once | Pass (`tests/unit/shapesLogic.test.ts`, 14 tests) |
| Unit: find mode picks a friend and accepts only that friend | Pass (`tests/unit/friends.test.ts`, 8 tests) |
| E2E: a shapes round completes by taps alone | Pass (three rounds in a row, then three gems appear) |
| E2E: a shapes round completes by drags, with a near miss that returns and a wrong cut out that returns | Pass (also a snap from beside the cut out, and a slow hold that still counts as a tap) |
| E2E: all six friends answer a tap, each raising `notesPlayed` and setting `lastSpoken` to its name | Pass |
| E2E: with Find mode on, the right friend completes the round and a different friend does not | Pass |
| E2E: both games work with a pointer resting on an edge, and the gate returns to the map from each | Pass (thumbs on both edges, and a touch that starts in the edge strip does nothing) |
| Targets 80 x 80 or more inside the play band at 390 x 844 and 375 x 667 | Pass (gems 96, cut outs 88, friends 104) |
| Hints after five idle seconds in both games | Pass (first hint, second hint, early hint after three taps elsewhere, cleared by a tap) |
| Nothing resembles the five Moana specifics | Pass by eye on the screenshots: plain faceted gems with no spirals, peach piglet with a leaf and no spots, coral parrot, no rooster |
| Each creature within the size budget | Pass (four new creatures share 4.5 kB, about 1 kB each. Dolphin is in `ShapeArt.tsx`) |
| Zero console errors, screenshots saved | Pass |
| The live link is updated and returns 200 | NOT DONE, deploy is blocked by instruction |

Screenshots in `tests/e2e/screenshots/`: `m3-shapes.png`, `m3-shapes-375.png`, `m3-animals.png`, `m3-animals-find.png`, `m3-animals-find-375.png`. I looked at `m3-shapes`, `m3-shapes-375` and `m3-animals-find`. I did not open the other two.

## Remaining tasks
1. Milestone 4, task 1: Rhythm of the Reef. Replace `src/scenes/reef/ReefScene.tsx` (still the `GameSlot` placeholder, no `active` prop yet) and pass `active` from `render()` in `src/App.tsx`. The zig zag layout numbers are in REVIEW-CLAUDE.md, section "The reef layout". `steelDrum` and `marimba` already exist in `src/audio/instruments.ts`. The crossing detector is `createCrossingDetector` in `src/input/pathCrossing.ts`.
2. Milestone 4, task 2: Follow Tidey (cut list). `settings.followTidey` is already stored and switched from the parent strip.
3. Milestone 4, tasks 3 to 7: PWA (manifest, icons, `vite-plugin-pwa` is already installed), calm polish pass, production build check, full journey test, screenshot script.
4. Milestone 3, Part A, task 8 (reef bridge skin for Ocean Shapes): not built. It was optional and on the cut list.
5. Deploy (Milestone 4 task 8 and the "live link" line in every milestone): still blocked. Do not deploy unless Mo lifts the guardrail.

### How to build a game the same way
- React draws the scene and each round once. All play runs against the DOM in a plain function that returns a dispose function. The shortest example to copy is `runAnimals` in `src/scenes/animals/animalsGame.ts`. For drags, copy `runShapesRound` in `src/scenes/shapes/shapesGame.ts`.
- Put the rules in a pure file with no DOM (`shapesLogic.ts`, `friends.ts`) and unit test that file.
- Start the game from a `useEffect` that depends on `active`. When the scene is left, `active` turns false at once and the effect cleans up.
- Listen for `pointerdown` on the scene root and for move, up and cancel on `window`. Read the finger from `tracker.get(e.pointerId)`. Ignore it if missing or `inert` (that is the edge palm cover). Ignore a down whose target is inside `.gate`.
- Give every touchable thing a `data-target` attribute, otherwise the root answers it with a ripple and a plip as well.
- Shared helpers for new games are in `src/scenes/fx.ts`: `makeTimers`, `animate`, `sparkle`, `wiggle`, `rectOf`, `centreOf`, `reducedMotion`, `CELEBRATE_MS`, `SPARKLES`. Sparkles reuse the `.cove-sparkle` class, so render eight of those spans in the scene.
- Set `niv.round` to a plain object the tests can read, and set it back to null in dispose.

## Files that matter right now
- `PLAN.md`: the plan. Milestone 4 starts at "Milestone 4: Rhythm of the Reef, offline, polish and verification".
- `src/App.tsx`: shell. `render(layer, active)` now passes `active` to Cove, Shapes and Animals. Reef still takes none.
- `src/scenes/fx.ts`: new shared DOM helpers (see above).
- `src/scenes/shapes/shapesLogic.ts`: pure rules. `makeShapesRound`, `shapeCount`, `releaseKind`, `isDragging`, `shouldSnap`, `createGemBoard`, `SHAPE_COLOUR`.
- `src/scenes/shapes/shapesGame.ts`: one round of Ocean Shapes. `src/scenes/shapes/ShapesScene.tsx`: layout and the round to round flow. Sets the test seam `niv.shapes.jump(n)`.
- `src/art/ShapeArt.tsx`: `Gem`, `Cutout`, `SHAPE_PATH`, `Dolphin`.
- `src/audio/creatures.ts`: `playCreature(id)` returns a handle with `stop()`. `CALLS` holds each call's band and length.
- `src/scenes/animals/friends.ts`: pure rules. `FRIENDS`, `pickFriend`, `isMatch`, `createFindRound`, `quietest`.
- `src/scenes/animals/animalsGame.ts`: one round of Animal Friends, both modes. `src/scenes/animals/AnimalsScene.tsx`: layout, reads `settings.findMode` once when the scene opens.
- `src/art/Creatures.tsx`: `Parrot`, `Whale`, `Crab`, `Piglet` and `Creature({ id })`. The turtle is the existing `Pebble`.
- `src/audio/phrases.ts`: new lines for shape names, friend names, `matchShapes`, `meetFriends` and `whereIsPhrase(friend)`.
- `src/styles/app.css`: everything from the comment "Milestone 3: shared" down is new: `.shapes-*`, `.shape-gem`, `.shape-slot`, `.animals-*`, `.friend`, the `part-*` keyframes.
- `src/testHook.ts`: `window.__niv` now also has `shapes`.
- `tests/e2e/helpers.ts`: `Touch` has a new `cancel(id)` that sends a real touch cancel.
- `tests/e2e/m3-shapes.spec.ts` (12 tests) and `tests/e2e/m3-animals.spec.ts` (11 tests).

## Decisions made this session
- No deploy, same as Sessions 1 and 2. The session brief overrode every deploy and "live link" line in PLAN.md.
- Ocean Shapes layout. The sail with its cut outs sits under the gate line, the canoe under the sail, the gems on the sand at 67% of the height. Each shape keeps one teaching colour: blue circle, yellow star, green triangle, red heart, orange square.
- Tap or drag is judged on where the finger ends up. A release within 16 px of the start flies the gem home, even after a wander and a slow hold. Further than that it is a drag, and the gem snaps only if its centre or the fingertip is inside its own cut out grown by 32 px.
- A dragged gem is drawn 22 px above the finger (`DRAG_LIFT`).
- A gem that misses floats back with no sound and no words. The miss counts as one exploration towards the hint.
- Shapes hints: first the next gem giggles and wiggles, then its own cut out glows as well. Tidey is not in this scene.
- Shapes celebration starts 0.42 s after the last gem is let go, so the gem lands first, then runs 1.2 s. From last touch to next round is about 1.6 s.
- Animal Friends answers on finger down, like every other sound. The name is spoken after the call, 0.62 s at the latest.
- "Cuts the first one short" and "two at once both respond" pull against each other. The rule used: friends tapped within 220 ms of each other are "at once" and both keep singing. A later tap fades the earlier call and drops its pending name.
- A second tap on the same friend inside 320 ms is ignored, so mashing does not chatter.
- Explore mode has hints too, because the brief asked for them in this game: after five quiet seconds the friend tapped least gives a giggle and a wiggle. Every tap starts the five seconds again. In find mode the hint is the wanted friend, and the second hint adds a glow.
- Find mode prompt is "Where is the turtle?" The picture cue is a bubble beside the canoe above Tidey. The right friend gets its own call, the chime, "Well done!" and sparkles, then a different friend is chosen.
- The whale sings 440 to 660 Hz, not the review's 220 to 440 Hz, because the plan asks for main energy above 400 Hz. The piglet keeps its 300 Hz sawtooth but is heard through a band pass at 950 Hz.
- `niv.shapes.jump` is a test seam that ships in the build, like `niv.cove.jump`. Harmless, could be stripped in Milestone 4.

## Known problems and cuts
- Not tested on a real iPhone. Nothing here proves Safari behaviour, the silent switch, the voice, or how the creature calls actually sound. The tests count notes, they do not hear them. The six calls have never been listened to by anyone.
- The "above 400 Hz" unit test checks the numbers written in the `CALLS` table, not the audio that comes out.
- Find mode is switched on in the tests by writing the saved setting before the page loads. The switch itself in the parent strip is tested in Milestone 2, but no test goes strip, switch, then Animal Friends in one journey. Milestone 4's full journey test is the place for it.
- Landscape: rules were written for both new games and never checked by test or screenshot. Landscape is on the cut list.
- Reef bridge skin for Ocean Shapes: not built.
- Each friend has one moving part (head, wing, tail, spout, claws). The dolphin has none beyond its jump. No droplets on the dolphin's jump.
- Ocean Shapes has no Tidey and no blink. The dolphin there only moves in the celebration.
- The find cue bubble overlaps the horizon line a little at 390 x 844. Cosmetic.
- Hints pause while the system voice is speaking, as before. On the phone, check that the wiggle still arrives about five seconds after a prompt.
- Neave's skin and hair are still placeholder tones awaiting Mo, in two places.
- `ReefScene` is still the `GameSlot` placeholder.
- Test gotchas, old and new: (1) CDP `touchEnd` lists the points being lifted. The `Touch` helper handles it. (2) Vite 8 refuses a second `vite preview` for the same project unless given `--bypass-lock`. (3) Vite exits if its stdin is closed. (4) `npx playwright test` on its own does NOT rebuild, and `npm run build` stops on a type error in a test file, leaving the old `dist` in place. This cost one full wasted run this session. Run `npx tsc --noEmit` first, or use `npm run e2e`. (5) After a scene change, targets are moving for 520 ms. Call `settle(page)` before `centre()`. (6) Grid gaps can measure 11.999998 px. Leave a pixel or two of slack over the 12 px rule.
- `npm audit` reports issues in dev dependencies. Not looked at.

## First command for the next session
cd /home/mota/Code/neave-island-voyages && git status --short && npm run typecheck && npm run test && npm run e2e
