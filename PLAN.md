# Neave's Island Voyages | Agreed implementation plan

27 December 2026 · Synthesised from PRD.md, REVIEW-CODEX.md and REVIEW-CLAUDE.md · For Fergie and the Orca build sessions on motahome

## For Mo, in plain words

Four build stages. Each stage ends with something that works, a clean save point in git and a handover note, so a fresh session can pick up without guessing.

| Stage | What you can do at the end of it |
|---|---|
| 1 | Open a live link on the iPhone, see the lagoon and Neave in her canoe, hear a note, hold the corner button |
| 2 | Pick an island on the map and play Shells & Colours Cove |
| 3 | Play Ocean Shapes and Animal Friends |
| 4 | Play Rhythm of the Reef, add it to the Home Screen, play in aeroplane mode |

Deadline: about 6:30 PM. This plan was written at 2:45 PM.

## The 50% context rotation rule

**Every build session follows this. It overrides finishing the milestone.**

1. A session completes one milestone, two at most.
2. **Stop before 50% context.** Check context use after every task. At about 40%, start no new task and wrap up.
3. Before stopping: all checks pass, or failures are written down. Commit cleanly with nothing left uncommitted.
4. Write `HANDOVER.md` (template at the end of this file) and commit it.
5. Stop. Fergie starts a fresh Orca session, which reads `HANDOVER.md` first, then this plan.

Milestone 3 has a marked halfway commit point. If a session is near 40% there, hand over at that point.

## Agreed decisions

Where the three documents differ, this is the ruling.

| Topic | Decision |
|---|---|
| Stack | Vite, React, TypeScript. React holds the shell only. No React state changes on pointer move or animation frames |
| Dependencies | `react`, `react-dom`, `vite`, `typescript`, `vite-plugin-pwa`, `vitest`, `@playwright/test`. Nothing else |
| Calm versus reward | PRD section 7 wins. The calm budget in REVIEW-CLAUDE.md is a hard limit |
| Touch handling | One shared input model keyed by `pointerId`. `touch-action: none` on the play surface |
| Reef layout | Zig zag of five shells with column bands for slides (REVIEW-CLAUDE.md section 1) |
| Welcome | Part of the map scene. First finger lift unlocks sound. No button, no dialog |
| Narration | System `en-GB` voice, best effort offline. All phrases in `src/audio/phrases.ts` |
| Sound off | Every prompt also has a picture cue |
| Wrong taps | The tapped object answers in its own way. No correction sentence |
| Mode switches | In the parent strip on the map, behind the gate |
| Hero image | Chosen at build time: webp, then png, then svg |
| Scenes | Small separate layers. No animated full screen SVG, no SVG filters |
| Screen sizes | 390 × 844 portrait tuned. 375 × 667 checked. Landscape must not break |
| Play band | Nothing interactive in the top 50 px or bottom 70 px, plus safe area insets |
| Hosting | GitHub Pages by default, Tailscale Funnel as fallback. Relative base path |
| Test browser | Playwright WebKit if it runs on this machine, otherwise Chromium with iPhone emulation, stated in the handover |

## Time budget

| Stage | Budget | Running total |
|---|---|---|
| Milestone 1 | 45 min | 3:30 PM |
| Milestone 2 | 50 min | 4:20 PM |
| Milestone 3 | 60 min | 5:20 PM |
| Milestone 4 | 45 min | 6:05 PM |
| Buffer and phone checks | 25 min | 6:30 PM |

**Cut list, in order, if time runs short:** Follow Tidey mode, reef bridge skin for Game 2, Find mode in Game 3, landscape handling, wake lock. Nothing else is optional.

## Shared conventions

### Folder layout

```
public/assets/hero-neave.svg        hero slot (webp or png may sit beside it)
public/icons/                       app icons
src/main.tsx  src/App.tsx           shell and scene switch
src/styles/tokens.css               palette and sizes from REVIEW-CLAUDE.md
src/styles/lock.css                 viewport, scroll and selection lock
src/input/pointerTracker.ts         contact map keyed by pointerId
src/input/pathCrossing.ts           segment against rectangle tests
src/input/edgeGuard.ts              inert border and play band
src/audio/engine.ts                 context, unlock, limiter, voice cap
src/audio/instruments.ts            marimba, steel drum, plip, chime, giggle, ocean
src/audio/creatures.ts              six creature calls
src/audio/speech.ts                 voice pick, unlock, replace queue, watchdog
src/audio/phrases.ts                every spoken line
src/hints/hintScheduler.ts          five second and three tap hints
src/components/                     SceneShell, Hero, ParentGate, ParentStrip, Ripple
src/art/                            one small SVG component per asset
src/scenes/map/  cove/  shapes/  animals/  reef/
src/generated/hero.ts               written by the hero script, not by hand
scripts/select-hero.mjs             picks the hero file before build
tests/unit/   tests/e2e/            vitest and Playwright
scripts/screenshots.mjs             screenshot capture
```

### Commands every milestone must pass

```
npm run typecheck     tsc with no errors
npm run test          vitest, all passing
npm run build         production build with no warnings that matter
npm run e2e           Playwright at 390 x 844 with touch
```

### Rules for build sessions

* Write unit tests first for pure logic (tracker, crossing, hints, speech queue, round generators).
* Art budget: 2 KB and about 40 lines per creature or object, 6 KB for the hero. Write an SVG once and check it by screenshot. Do not read it back.
* Commit after each task with a short plain message.
* No analytics, no external fonts, no network requests at run time.
* The test hook `window.__niv` exposes: `scene`, `audioState`, `notesPlayed`, `lastSpoken`, `round`. Playwright reads sound through this.
* Wrap `setPointerCapture` in try and catch.

---

## Milestone 1: Foundation and scene shell

**Goal:** a calm lagoon with Neave in her canoe on a live link, with rock solid touch handling and working sound.

### Tasks

1. **Scaffold.** Vite, React, TypeScript, strict mode. Add vitest and Playwright. Relative base path. Add the four npm scripts above.
2. **Playwright browser.** Run `npx playwright install webkit` once. If WebKit launches, use the iPhone 14 device profile. If not, configure Chromium at 390 × 844 with `hasTouch` and `isMobile`, and record this for the handover.
3. **Tokens.** `tokens.css` with the full palette, teaching colours, target sizes and play band values.
4. **Viewport and scroll lock.**
   * Meta: `width=device-width, initial-scale=1, viewport-fit=cover`, plus the Apple web app tags and `black-translucent` status bar.
   * `html`, `body` and root fixed, `overflow: hidden`, `overscroll-behavior: none`.
   * `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` on the app.
   * Height from `100dvh` with a measured fallback variable.
   * Cancel `contextmenu`, `gesturestart` and `dblclick` on the root.
5. **Pointer tracker.** Map of contacts by `pointerId` with origin, last point, owner and scene. Secondary touches accepted. Cleanup safe to repeat. Clears on scene exit, `pagehide` and hide.
6. **Path crossing.** Segment against cached rectangles, crossings reported in travel order, once per entry, clear exit needed before a repeat.
7. **Edge and palm forgiveness.** A contact that starts in the inert border or outside the play band owns nothing until lifted. A resting contact never blocks other contacts.
8. **Audio engine.**
   * One context, `latencyHint: "interactive"`, master gain into a limiter, cap of 8 voices with oldest faded first.
   * Unlock on `pointerup`, `touchend` and `click`. Listeners stay until the state is `running`.
   * Set `navigator.audioSession.type = "playback"` where it exists.
   * Resume on `visibilitychange` and `pageshow`. Recreate a closed context. Silence on hide.
   * Instruments: marimba, steel drum, plip, success chime, giggle motif, ocean bed.
9. **Speech manager.**
   * Voices read at once, again on `voiceschanged`, again on interaction.
   * Prefer local `en-GB`, then other English. Rate 0.9, pitch 1.1.
   * First speak inside the unlock gesture.
   * Replace mode: a new line cancels the old, waits 60 ms, then speaks. Holds a reference to the utterance. Watchdog clears a stuck state. Cancel on hide and on return.
   * `phrases.ts` holds every line, including a phonetic override field for "Neave" and "Tidey".
10. **Hero slot.** `public/assets/hero-neave.svg` on a 1024 square, waterline at 78%, skin and hair fills defined once. `scripts/select-hero.mjs` picks webp, png or svg and writes `src/generated/hero.ts`. Warn if two overrides exist. `<img>` with one fallback to the SVG on error, `pointer-events: none`.
11. **Scene shell.** Static background (sky, far water, sand) as one flat SVG. Separate layers for near water shimmer, one swaying palm and the bobbing canoe with a water strip in front of the hull. Respects reduced motion. A touch on empty water or sand makes one ripple and a plip.
12. **Parent Gate.** A `<button>` top right, 48 px visible and 80 px hit area, inline SVG icon. Owns only a finger that started on it. Ring drawn from elapsed monotonic time. Cancels on early lift, drift outside the padded bounds, cancel or lost capture. Never pauses anything. Fires once at two seconds.
13. **Deploy the shell.** Publish the build to an HTTPS link. Default: GitHub Pages through `gh`. If the account cannot serve a private repo, either make the repo public or use Tailscale Funnel, and record which. Put the link in the handover.

### Acceptance criteria

- [ ] `typecheck`, `test`, `build` and `e2e` all pass.
- [ ] Unit tests cover: two contacts tracked independently, cancel discards only its own contact, crossing order for a fast swipe over three rectangles, no repeat on jitter, edge contact owns nothing, speech replace keeps only the latest line, watchdog clears a stuck state, hero script picks the right file in each of three cases.
- [ ] E2E at 390 × 844: the page does not scroll, the document height equals the viewport height, and no element exceeds the viewport width.
- [ ] E2E: a real tap brings `__niv.audioState` to `running` and raises `notesPlayed`.
- [ ] E2E: with a synthetic pointer held on the left edge, a second pointer still makes a ripple.
- [ ] E2E: holding the gate for 1.9 s does nothing. Holding for 2.1 s fires once. The idle animation keeps running during the hold.
- [ ] E2E: dropping a `hero-neave.png` into `public/assets` and rebuilding shows the PNG with no source edits.
- [ ] No more than three things move while idle. No SVG filters anywhere.
- [ ] Zero console errors or warnings in the e2e run.
- [ ] The HTTPS link returns 200 and shows the scene.
- [ ] Screenshot of the shell saved to `tests/e2e/screenshots/m1-shell.png`.

---

## Milestone 2: Island Map Hub and Shells & Colours Cove

**Goal:** Neave can choose an island and play the first full game.

### Tasks

1. **Scene switch.** In memory only, no URLs. Leaving a scene disposes its listeners, timers and sounds. A slow cross slide between scenes, under 600 ms.
2. **Island Map Hub.** Four islands in a two by two grid, each 110 px or larger with a stationary hit area and a bobbing picture. Each island shows what its game is through its picture: shells, a sail with shapes, animal friends, reef drums. Neave's canoe sits in the middle.
3. **Welcome.** Cream wash with Neave waving. The first finger lift unlocks sound, plays the chime, says hello and dissolves the wash. If the touch was on an island it also sails there. After a gate return, islands need a fresh touch.
4. **Parent strip.** A two second gate hold on the map opens an inline strip with three switches (Find mode, Follow Tidey, voice) and one sound reminder icon. Stored in `localStorage` inside try and catch. Closes itself after 10 seconds. Never blocks play.
5. **Hint scheduler.** Starts when a target becomes available. Fires after five seconds or three exploratory taps. One scrub counts as one exploration. First hint: one wiggle with the giggle motif. Second, five seconds later: Tidey points. Then quiet. Paused during speech and during a relevant drag. Cancelled on success, scene change or hide. No missed hints fire on return.
6. **Art for the Cove.** Shell, starfish and flower in a shape that takes any teaching colour. Sand mound, basket, coconut, pearl, Tidey.
7. **Colour rounds.**
   * Three objects of the same silhouette in three teaching colours on sand, exactly one match. Red with orange, and blue with purple, never together in the first three rounds.
   * Each object starts under three sand mounds. Brushing across it sweeps the mounds away. A tap reveals and acts in one go.
   * Picture cue: Neave holds a sample of the target colour. Spoken cue of five words or fewer.
   * Correct: the object hops into the basket with the chime and up to 8 small sparkles.
   * Other object: it wobbles, plays its own note and its colour is named in one word.
8. **Counting rounds.**
   * One to five coconuts or pearls on the sand in a three plus two layout.
   * Tap or swipe across loads each one into the canoe once. Marked as collected before its animation starts.
   * Each plays the next note of the rising scale at once. The spoken number replaces the last one. The total is spoken once at the end.
   * Loaded items stay visible in the canoe.
9. **Round flow.** Colour and counting rounds alternate. The celebration lasts 1.2 seconds at most. The next round slides in. No new target appears under a finger that is still down. No counter, no end.

### Acceptance criteria

- [ ] `typecheck`, `test`, `build` and `e2e` all pass.
- [ ] Unit tests cover: round generator never pairs the confusable colours early, exactly one match per round, hint fires at five seconds, hint fires on the third exploratory tap, hint is cancelled on success, a scrub counts once, two simultaneous taps on the last pearl finish exactly one round.
- [ ] E2E: first tap on an island unlocks sound and enters that game in one touch.
- [ ] E2E: all four islands and the gate have hit boxes of 80 × 80 px or more with gaps of 12 px or more, measured from rendered rectangles. All sit inside the play band.
- [ ] E2E: a colour round completes by tap and, separately, by a synthetic brush stroke.
- [ ] E2E: a counting round of five reaches `round` complete with `notesPlayed` raised by five, and five rapid taps never double count.
- [ ] E2E: after five idle seconds the target carries the hint state. After a correct tap it does not.
- [ ] E2E: a two second gate hold in the Cove returns to the map. Play continues during the hold.
- [ ] E2E: play works with a synthetic pointer resting on an edge.
- [ ] The Cove is playable with the voice switched off, by picture cue alone.
- [ ] Calm budget holds: no full screen flash, celebrations within 1.2 seconds and 8 particles.
- [ ] Zero console errors. Screenshots saved: `m2-map.png`, `m2-cove-colour.png`, `m2-cove-count.png`.
- [ ] The live link is updated and returns 200.

---

## Milestone 3: Ocean Shapes and Island Animal Friends

**Goal:** two more complete games. **This milestone has a halfway commit point after Game 2.**

### Part A: Wayfinder's Ocean Shapes

1. **Art.** Constellation sail with shape cut outs. Five gems (circle, star, triangle, heart, square) in teaching colours, plain facets, no spirals. Dolphin (shared with Game 3).
2. **Rounds.** Start with two cut outs and two gems. Rise to three after three rounds. Each shape appears once per round.
3. **Tap to fly.** On press the gem lifts slightly. A release within 16 px of where it started flies it to its matching slot, even after a slow hold.
4. **Drag with magnetic snap.** Past 16 px it becomes a drag, with the gem drawn slightly above the finger. Only its matching slot glows. It snaps on release if the gem centre or the fingertip is inside the slot expanded by 32 px. Otherwise it floats back quietly. A cancel always returns the gem.
5. **Ownership.** One pointer per gem. A second finger can move a different gem at the same time.
6. **Calm celebration.** The sail's stars light up, a soft path glows on the water, the canoe slides forward and the dolphin does one jump. 1.2 seconds, then the next round.
7. **Picture cue and hints.** The cut outs are the cue. Hints follow the shared scheduler.
8. **Reef bridge skin (cut list).** The same game drawn as stepping stones, on alternate rounds.

**Halfway commit point.** Run all four commands, commit, and check context. If at or near 40%, write `HANDOVER.md` and stop here.

### Part B: Island Animal Friends

1. **Art.** Pebble the Turtle, Parrot, Whale, Crab and Island Piglet, plus the Dolphin from Part A. Each on a 200 square within the size budget, readable as a silhouette at 80 px. Piglet is peach pink with no spots. No rooster.
2. **Creature calls.** The six recipes in REVIEW-CLAUDE.md, all with their main energy above 400 Hz.
3. **Layout.** Two rows of three, each target 96 px or more, inside the play band. Water friends on the water, land friends on the sand.
4. **Explore mode (default).** Tap any friend: its call, then its name spoken, with its own animation. Choosing another friend cuts the first one short. Every friend responds independently, including two at once.
5. **Find the friend (parent switch, default off).** A sample of the wanted friend appears beside Tidey with a spoken prompt of five words or fewer. The right friend gets the chime and a short celebration. Any other friend gives its normal friendly response. Hints follow the shared scheduler.

### Acceptance criteria

- [ ] `typecheck`, `test`, `build` and `e2e` all pass.
- [ ] Unit tests cover: release within 16 px counts as a tap, snap inside the expanded slot, return outside it, cancel returns the gem, one pointer per gem, two gems placed at once complete the round exactly once, find mode picks a friend and accepts only that friend as the match.
- [ ] E2E: a shapes round completes by taps alone.
- [ ] E2E: a shapes round completes by synthetic drags, including a near miss that returns and a wrong slot that returns.
- [ ] E2E: all six friends respond to a tap, each raising `notesPlayed` and setting `lastSpoken` to its name.
- [ ] E2E: with Find mode on, the right friend completes the round and a different friend does not.
- [ ] E2E: both games work with a synthetic pointer resting on an edge, and the gate returns to the map from each.
- [ ] All targets measure 80 × 80 px or more inside the play band at 390 × 844 and at 375 × 667.
- [ ] Nothing in either game resembles the five Moana specifics listed in REVIEW-CLAUDE.md.
- [ ] Each creature file is within the size budget.
- [ ] Zero console errors. Screenshots saved: `m3-shapes.png`, `m3-animals.png`, `m3-animals-find.png`.
- [ ] The live link is updated and returns 200.

---

## Milestone 4: Rhythm of the Reef, offline, polish and verification

**Goal:** the fourth game, a Home Screen app that works offline, and proof that it all holds together.

### Tasks

1. **Rhythm of the Reef.**
   * Five reef shells in the zig zag layout with the spacing for each width from REVIEW-CLAUDE.md. All above the bottom 70 px.
   * Notes C5, D5, E5, G5, A5 on the steel drum or marimba voice, sounding on finger down.
   * Glissando through five column bands using the shared crossing logic. Fast swipes never skip a shell. Jitter never repeats a note.
   * Two fingers play together. Voices capped, oldest faded first.
   * Each note sends up a few pooled bubbles. The canoe and Tidey give one gentle bob per beat whatever the chord size.
   * Free play has no hints and no goal.
2. **Follow Tidey (cut list, parent switch, default off).** One shell glows at a time. Tapping it moves the glow on. Other shells still play normally. No fail state.
3. **PWA.**
   * `manifest.webmanifest` with name, short name, `id`, `scope` and `start_url` matching the deploy path, standalone display, theme and background colours from the tokens.
   * Icons: 192 and 512 PNG, a maskable 512, and a 180 Apple touch icon, generated from the hero.
   * `vite-plugin-pwa` precaching HTML, scripts, styles, icons and the hero with its SVG fallback. The new version waits and takes over at the next launch. Never reload during play.
   * A small ready mark in the parent strip once the worker controls the page and the cache is complete.
4. **Calm polish pass.** Walk every scene against the calm budget table. Check idle movers, celebration length, particle counts, volume balance and effects ducking under speech. Check reduced motion. Add the wake lock if time allows.
5. **Production build verification.** Build, serve the built files locally and run the whole e2e suite against that build, not the dev server.
6. **Full e2e journey** at 390 × 844 with touch: welcome, each of the four games through one round or free play, a gate return from each, and an offline reload.
7. **Screenshot script.** `scripts/screenshots.mjs` captures the map and all four games at 390 × 844 and 375 × 667 into `tests/e2e/screenshots/final/`.
8. **Deploy and hand over.** Publish the final build. Curl the link for a 200. Write the final `HANDOVER.md` with the link, what was tested by machine, and the phone checklist below for Mo.

### Acceptance criteria

- [ ] `typecheck`, `test`, `build` and `e2e` all pass against the production build.
- [ ] Unit tests cover: the zig zag spacing keeps neighbours 92 px or more apart at 390, 375 and 320 wide, a horizontal sweep in each direction yields the five notes in order, jitter inside one band yields one note.
- [ ] E2E: tapping each shell raises `notesPlayed` by one. A synthetic swipe across raises it by five, in order, both ways.
- [ ] E2E: two synthetic pointers on two shells at once both sound.
- [ ] E2E: the manifest loads, the service worker is active and controlling, and with the network switched off a reload still shows the map and opens all four games.
- [ ] E2E: the full journey passes with zero console errors and zero failed requests.
- [ ] All icon files exist at the right sizes.
- [ ] Every scene passes the calm budget.
- [ ] Ten scene changes in a row leave no growth in DOM node count.
- [ ] Final screenshots exist for both sizes.
- [ ] The live HTTPS link returns 200 and serves the final build.
- [ ] The final `HANDOVER.md` lists the test browser used, anything cut, and anything untested.

---

## Checks only Mo's iPhone can do

Machine tests cannot hear, cannot feel a palm and are not real Safari. These go in the final handover for Mo.

1. Open the link in Safari, then add it to the Home Screen and open it from there.
2. Flip the silent switch on. Is there still sound?
3. Does the voice say "Neave" and "Tidey" properly?
4. Rest a thumb on the edge and play with the other hand.
5. Slide across the reef shells both ways. Does it trigger the home swipe?
6. Turn on aeroplane mode, close the app fully and reopen it. Do all four games open? Does the voice still work?
7. Lock the phone mid game and unlock it. Does sound come back on the next touch?
8. Let Neave choose an island with no coaching. Watch whether her hand hides the result and whether she finds a match without help.

**Setup for handing Neave the phone:** rotation lock on, volume up, disconnected from the car's Bluetooth, and Guided Access started with a triple click of the side button.

## Open points for Mo (none block the build)

| Question | Default in use |
|---|---|
| Neave's skin and hair tone | Placeholder fills, one line to change |
| GitHub Pages or Tailscale Funnel | GitHub Pages |
| Recorded narration | Later. System voice for today |
| iPhone model | Assumed 390 × 844 |

## HANDOVER.md template

```markdown
# Handover | <date and time>

## Status
- Milestones complete: <list>
- In progress: <milestone and task number, or none>
- Context used when stopping: <percent>
- Last commit: <hash and message>
- Live link: <url> (checked 200 at <time>)

## Check results
- typecheck: <pass or fail>
- test: <passed of total>
- build: <pass or fail>
- e2e: <passed of total>, browser: <WebKit or Chromium emulation>

## Remaining tasks
1. <next task, with milestone and task number from PLAN.md>
2. ...

## Files that matter right now
- <exact path>: <one line on why>

## Decisions made this session
- <decision and reason>

## Known problems and cuts
- <problem or cut item, with where it shows>

## First command for the next session
<exact command>
```
