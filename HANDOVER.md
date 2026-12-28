# Design pass, 28 December 2026: a painted picture book

One light, top left, on every page. Scenery is soft, the toys are the only bright things. No filters, blur or masks.

| What | Where |
|---|---|
| The brushes: dabs, wobbly edges, leaves, fronds, scallops | `src/art/brush.ts` |
| The painted page for each scene, drawn twice: upright and sideways | `src/art/Spread.tsx` (`PAGES` holds each shoreline) |
| Which way up the phone is | `src/art/orientation.ts`, same query as the landscape rules in `app.css` |
| Neave in her canoe | `public/assets/hero-neave.svg`. Skin and hair are still one line each, still waiting for Mo's tones |
| Neave on the welcome | `src/art/NeaveWayfinder.tsx`, the same drawing. Change both together, then run `npm run icons` |
| Shadows in the sand, water round a floating thing | `Ground` in `src/art/CoveArt.tsx`, water colour from `--wash` in `app.css` |

`npm run screenshots` now also covers sideways, the welcome, a counting round and the options panel (24 files).

# Upgrade, 28 December 2026: recorded voice, island tune, sound and options fixes

| What | Where |
|---|---|
| 69 recorded lines, a warm British storyteller (ElevenLabs "Beth - gentle and nurturing", since the evening of 28 December) | `public/audio/voice/`, file name comes from `clipId()` in `src/audio/phrases.ts` |
| Every line the app can say | `src/audio/script.ts`. A unit test fails if a line has no recording |
| Recording first, phone voice as the spare | `src/audio/speech.ts`, `src/audio/clips.ts` |
| Tune, a 48 second loop | `public/audio/music/tropical-loop.mp3`, made by `scripts/make-music.py`, played by `src/audio/music.ts` |
| Sound wake up on every touch | `src/audio/engine.ts` |
| Options panel | `src/components/ParentStrip.tsx`, opened and closed by `App.tsx` |
| Test drive of every scene, both ways up | `tests/e2e/m5-test-drive.spec.ts` |

To change a spoken line: edit `phrases.ts`, record each line on its own, and run `scripts/make-voice.py` on the folder. The voice, model and delivery tags are at the top of that script. `scripts/cut-voice.py` is the old way, kept for reference: it cut long recordings apart, which made the voice sound flat.
Publishing: the phone loads https://designs.motacreative.co.uk/neave-island-voyages/, which is the 20i folder
`public_html/designs/neave-island-voyages` (`ssh motacreative20i`), not GitHub Pages. Copy `dist/` there with
`index.html` and `sw.js` last, and leave the `.htaccess` in place: it stops caches holding on to `sw.js`.
Rollback copy: `~/backups/neave-island-voyages-20261227.tgz` on that server.

Not proven here: real Safari. This machine can only run Chromium, so the phone is the final check.

# Handover | 27 December 2026, 4:20 PM (final, Build Session 4)

## Status
- Milestones complete: all four. Milestone 1 (Foundation and scene shell), Milestone 2 (Island Map Hub and Shells & Colours Cove), Milestone 3 (Wayfinder's Ocean Shapes and Island Animal Friends) and Milestone 4 (Rhythm of the Reef, Home Screen app, offline, polish and verification).
- In progress: none. The build is finished apart from the deploy, which is skipped on purpose. See "Intentionally skipped".
- Context used when stopping: not readable from inside the session. Stopped after one milestone as instructed.
- Last commit: `2b798a3` Milestone 4. This file is committed straight after it.
- Live link: NONE. Nothing has been published, pushed or deployed. No GitHub repo, no git remote (`git remote -v` prints nothing), no Tailscale Funnel, no public URL. Local only.

## Check results (all run after the last code change)
- typecheck: pass, zero errors.
- test: 83 of 83 passed, 10 files.
- build: pass, zero errors, zero warnings.
  - `dist/index.html` 1.07 kB (0.49 kB gzip)
  - `dist/assets/index-CPF_hmfH.css` 21.08 kB (5.00 kB gzip)
  - `dist/assets/index-gwgUj4Sl.js` 300.02 kB (91.92 kB gzip)
  - `dist/sw.js` and `dist/workbox-9c191d2f.js`, precache of 9 files, 398.75 KiB
- e2e: 79 of 79 passed in 5.4 minutes against the production build, zero console errors or warnings and zero failed requests (every test fails on any). Browser: Chromium with iPhone style emulation (390 x 844, touch, mobile, scale 3). WebKit still will not launch on this machine. Real Safari is unproven.
- screenshots: `npm run screenshots` wrote 10 files with no console errors or warnings.

Two full e2e runs failed before the green one, both on my own new layout checks and not on the game: the browser reported an 80 px shell as 79.99999 px and a 66 px step as 65.999996 px. That is the float noise already listed as test gotcha 6. The reef layout checks now allow 0.01 px. The third full run passed 79 of 79.

### Milestone 4 acceptance criteria
| Criterion | Result |
|---|---|
| typecheck, test, build and e2e all pass against the production build | Pass |
| Unit: zig zag keeps neighbours 92 px or more apart at 390, 375 and 320 wide | Pass (`tests/unit/reefLogic.test.ts`, 20 tests, also 430 wide) |
| Unit: a sweep in each direction gives the five notes in order, jitter inside one column gives one note | Pass (also jitter on a column edge, a two point fast swipe, two fingers, resize) |
| E2E: tapping each shell raises `notesPlayed` by exactly one, on finger down | Pass |
| E2E: a swipe across raises it by five, in order, both ways | Pass (also a two report fast swipe and a slow wavy one) |
| E2E: two pointers on two shells both sound | Pass (and the canoe bobs once for the chord) |
| E2E: edge palm forgiveness | Pass (thumbs resting on both edges, and a slide that starts on the edge plays nothing) |
| E2E: gentle hint after five quiet seconds | Pass (giggle and wiggle, then a glow, cleared by a note) |
| E2E: Follow Tidey from `settings.followTidey` | Pass (glow moves on, other shells still play, a slide counts, no fail state) |
| E2E: manifest loads, service worker active and controlling | Pass |
| E2E: with the network off a reload still shows the map and opens all four games | Pass |
| E2E: full journey with zero console errors and zero failed requests | Pass (`tests/e2e/m4-journey.spec.ts`) |
| All icon files exist at the right sizes | Pass (checked from the PNG headers: 192, 512, maskable 512, Apple touch 180) |
| Every scene passes the calm budget | Pass by test in all five scenes: three idle movers, no filters, 8 sparkles at most |
| Ten scene changes in a row leave no growth in DOM node count | Pass (in the journey test) |
| Final screenshots exist for both sizes | Pass (10 files, listed below) |
| The live HTTPS link returns 200 and serves the final build | NOT DONE, skipped per local only guardrail |
| The final HANDOVER.md lists the test browser, anything cut and anything untested | This file |

### Screenshots, all in `tests/e2e/screenshots/`
Final set at 390 x 844 (saved at scale 3, so 1170 x 2532 pixels):
- `final-map.png` Island Map Hub
- `final-cove.png` Shells & Colours Cove
- `final-shapes.png` Wayfinder's Ocean Shapes
- `final-animals.png` Island Animal Friends
- `final-reef.png` Rhythm of the Reef

Same five at 375 x 667: `final-map-375.png`, `final-cove-375.png`, `final-shapes-375.png`, `final-animals-375.png`, `final-reef-375.png`.

Milestone 4 extras: `m4-reef.png`, `m4-reef-follow.png`, `m4-reef-375.png`, `m4-parent-strip.png`.

I looked at all ten final files, plus `m4-reef.png`, `m4-reef-follow.png` and `m4-parent-strip.png`. The two reef files were viewed at full size. The other eight were viewed at full size from the build just before the last small style change, then again as a contact sheet at phone size from the final build. All are clean: nothing clipped, nothing overlapping a target, no welcome wash or ripple left on screen. I did not open `m4-reef-375.png` (it is the same scene as `final-reef-375.png`, which I did open). The older `m1`, `m2` and `m3` files were rewritten by the test run and I did not reopen them.

## Intentionally skipped per local only guardrail
- Milestone 4 task 8, "Deploy and hand over": no publish, no `gh repo create`, no push, no GitHub Pages, no Tailscale Funnel.
- The acceptance line "The live HTTPS link returns 200".
- The "live link" line in Milestones 1, 2 and 3.
The manifest uses relative paths (`start_url`, `scope` and `id` are all `./`) and the build uses a relative base, so the same `dist` folder works on any host or sub path when Mo decides to publish. No change is needed first.

## What was built this session
1. **Rhythm of the Reef (Game 4).** Five glowing shells in a zig zag, C5 D5 E5 G5 A5 on the steel drum voice, low on the left. 80 px shells, 92 px or more between any two centres. At 390 wide the step is 70 across and 60 down. At 375 it is 66 and 65. Under 360 it is 56 and 73.
2. **Tap and slide.** A tap plays on finger down. A slide plays every column the finger crosses, once each, in order, however fast. Each finger is tracked by its own pointerId, so two fingers play together. A contact that starts on the 14 px edge strip or outside the play band plays nothing and blocks nobody.
3. **Gentle hint.** After five quiet seconds the least played shell gives the giggle and a wiggle. Five seconds later it gets a soft ring. Then it stays quiet. Any note clears it.
4. **Follow Tidey.** Read from `settings.followTidey` when the scene opens. Tidey sits on one glowing shell. Playing it moves Tidey on, up the reef and back down. A full lap gets the chime, "Well done!" and sparkles. Every other shell still plays as normal.
5. **Home Screen app.** `public/manifest.webmanifest`, four icons drawn from the hero in `public/icons/`, and a service worker that saves all nine files. The parent strip shows "Saved on this phone. Works with no signal." once that is true.
6. **Calm polish.** Walked every scene against the calm budget, by test and by eye on the screenshots. Removed the dead `GameSlot` placeholder and its styles. Tightened the parent strip so the new line fits without clipping.
7. **Tests and tools.** 20 new unit tests, 23 new browser tests, `npm run screenshots` and `npm run icons`.

## Files that matter right now
- `src/scenes/reef/reefLogic.ts`: pure rules. `reefLayout`, `shellCentres`, `bandEdges`, `createBandTracker`, `createFollowRound`, `quietestShell`.
- `src/scenes/reef/reefGame.ts`: play against the DOM. `runReef(root, follow)` returns a dispose function.
- `src/scenes/reef/ReefScene.tsx`: layout. Takes `active` from `render()` in `src/App.tsx`.
- `src/art/ReefArt.tsx`: `ReefShell` and `ReefBed`.
- `src/pwa.ts`: registers the service worker in production builds only, and holds the "ready offline" flag.
- `vite.config.ts`: `vite-plugin-pwa` settings.
- `public/manifest.webmanifest`, `public/icons/`: the app manifest and icons.
- `scripts/make-icons.mjs`: redraws the icons from the hero. Needs `rsvg-convert`. The PNGs are committed, so a normal build does not run it.
- `scripts/screenshots.mjs`: the final screenshots. Serves `dist` on 127.0.0.1:4183 and stops the server when done.
- `src/styles/app.css`: the block from "Rhythm of the Reef" down is new.
- `src/testHook.ts`: `window.__niv` now also has `offlineReady`.
- `tests/unit/reefLogic.test.ts` (20), `tests/e2e/m4-reef.spec.ts` (17), `tests/e2e/m4-pwa.spec.ts` (5), `tests/e2e/m4-journey.spec.ts` (1).

## Decisions made this session
- No deploy, same as Sessions 1 to 3. The session brief overrode every deploy and live link line in PLAN.md.
- The brief asked for a 5 second gentle hint in the reef. PLAN.md says free play has no hints. The brief won. It is one soft giggle, then a ring, then silence.
- The reef uses its own small column tracker (`createBandTracker`) and not the shared rectangle detector in `pathCrossing.ts`. Reason: a shell is 80 px wide and the columns are 70 px, so the outer 5 px of each shell hangs over the next column. With rectangles, a tap on that overhang played two notes. The column tracker holds a finger to the shell it landed on, and is covered by a unit test.
- At 375 wide the step down is 65 px, not the 64 px in REVIEW-CLAUDE.md. 66 across and 64 down gives 91.9 px between centres, just under the 92 px rule. 65 gives 92.6.
- A finger put down on open water inside the reef gets the usual ripple and plip, and no note. Notes start when it crosses into another column.
- The canoe and Tidey give one bob per beat. Notes closer together than 220 ms share one bob.
- Each note sends up three bubbles from a pool of twelve. No bubbles and no bobbing with reduced motion on. The note and the glow still happen.
- The shells do not pulse while idle. The glow is a still halo, so the scene keeps to three idle movers.
- Follow Tidey has a fixed order: up the reef and back down. Simple for a two year old to predict, and it never asks for the same shell twice in a row.
- Service worker: the first one takes the open page at once, so the app is ready offline on the first visit. A later version downloads quietly, waits, and takes over the next time the app is opened from cold. Nothing reloads during play.
- The manifest is a plain file in `public/`, not generated by the plugin, so it is easy to read and edit.
- Parent strip switches went from 78 px to 74 px tall to make room for the saved mark. They are for grown ups.

## Known problems and cuts
- Not tested on a real iPhone. Nothing here proves Safari behaviour, the silent switch, the voice, Add to Home Screen, or how any of it sounds. The tests count notes, they do not hear them. Nobody has listened to the reef or the six creature calls.
- Offline is proven in Chromium only. Whether the system voice works in aeroplane mode on the phone is unknown.
- The reef hint, bubbles and bob were checked by test and by screenshot, not watched in motion.
- Wake lock: not added. It was "if time allows" in the plan.
- Landscape: the reef has a rule and one test (five shells on screen, in order). No screenshot. Landscape is on the cut list for the other games.
- At 320 wide the reef fits the screen but the outer shells sit 8 px from the edge, inside the 14 px inert strip. 320 is not a target size.
- At 375 x 667 a palm leaf touches the edge of the red shell and the parrot. Cosmetic. The targets sit on top.
- Reef bridge skin for Ocean Shapes (Milestone 3, optional): not built.
- Neave's skin and hair are still placeholder tones awaiting Mo, in two places. The icons use the same tones, so run `npm run icons` after changing them.
- `niv.cove.jump` and `niv.shapes.jump` test seams still ship in the build. Harmless.
- Test gotchas, unchanged: (1) CDP `touchEnd` lists the points being lifted. (2) Vite 8 refuses a second `vite preview` for the same project without `--bypass-lock`. (3) Vite exits if its stdin is closed. (4) `npx playwright test` on its own does NOT rebuild. Use `npm run e2e`. (5) After a scene change, call `settle(page)` before `centre()`. (6) Sizes can read a hundred thousandth of a pixel short. Leave a little slack.
- `npm audit` reports issues in dev dependencies. Not looked at.

## Checks only Mo's iPhone can do
These need the game on the phone, which needs it to be hosted somewhere first. That step is Mo's call.
1. Open the link in Safari, add it to the Home Screen and open it from there. Is the icon Neave in her canoe?
2. Flip the silent switch on. Is there still sound?
3. Does the voice say "Neave" and "Tidey" properly?
4. Rest a thumb on the edge and play with the other hand.
5. Slide across the reef shells both ways. Does it trigger the home swipe?
6. Turn on aeroplane mode, close the app fully and reopen it. Do all four games open? Does the voice still work?
7. Lock the phone mid game and unlock it. Does sound come back on the next touch?
8. Let Neave choose an island with no coaching. Watch whether her hand hides the result and whether she finds a match without help.

Setup for handing Neave the phone: rotation lock on, volume up, disconnected from the car's Bluetooth, and Guided Access started with a triple click of the side button.

## Remaining tasks
1. Deploy (Milestone 4 task 8). Blocked until Mo lifts the guardrail and picks GitHub Pages or Tailscale Funnel.
2. The phone checklist above.
3. Optional: wake lock, recorded narration, Neave's real skin and hair tones, the reef bridge skin.

## First command for the next session
cd /home/mota/Code/neave-island-voyages && git status --short && npm run typecheck && npm run test && npm run e2e
