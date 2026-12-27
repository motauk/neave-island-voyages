# Neave's Island Voyages | Claude review

27 December 2026 · Reviews PRD sections 1 to 7 and REVIEW-CODEX.md · Target: iPhone Safari and Home Screen

## The short version for Mo

The PRD is good and Codex's review is strong on engineering. I agree with most of it. My review adds three things Codex left open:

1. **What it should look like.** Exact colours, how the characters are drawn, how much is allowed to move at once.
2. **What it should sound like.** Recipes for every sound, tuned for a phone speaker.
3. **A few iPhone traps** that neither document names, with a simpler fix for the five drum layout.

Nothing here has been tested on a phone. No app code exists yet. Every number below is a starting value to check with Neave.

| Biggest risks | What I recommend |
|---|---|
| The phone's silent switch mutes the whole game | Set the audio session to playback, and tell the parent |
| Swipes near the bottom edge close the app | Keep all play 70 px above the bottom, and use Guided Access |
| Safari redraws a big picture on every animation frame | Build scenes from small separate layers, not one giant SVG |
| The Moana feel drifts into Moana lookalikes | Five specific things to avoid, listed below |
| Six creatures of artwork eat a build session's context | Small files, strict size budget, never read them back |

## Where I agree with Codex

These go into the plan unchanged.

* Section 7 (calm, low-stim) overrules the louder rewards in sections 3 and 4.
* Every activity works with the sound off, through a picture cue.
* One input model keyed by `pointerId`, with a contact map, path crossing tests and repeat safe cleanup.
* `touch-action: none` on the play surface. The PRD's `manipulation` still allows panning, which breaks scrubbing.
* Hit areas stay still while their pictures bob.
* Audio unlock happens inside a trusted release or click. No game step ever waits on speech.
* The hero image is chosen at build time in the order webp, png, svg.
* A new service worker never reloads the page during play.
* Mode switches live on the parent side of the gate.
* Wrong taps get a friendly response from the tapped object, with no correction sentence.

## Where I sharpen or differ

### 1. The reef layout: zig zag, not a winding path

Codex is right that five 80 px pads with 12 px gaps need 448 px and a 390 px phone has less. Its fix is three pads on top and two below in reverse pitch order. That makes a straight left to right swipe play the notes out of order, which is the one gesture the PRD asks for.

**Use a zig zag instead.** Five shells alternate high and low. Centres sit 70 px apart across and 60 px apart down. Neighbours are then 92 px apart centre to centre, which is 80 px plus the 12 px gap.

```
   (2)       (4)
(1)     (3)     (5)        width used: 4 x 70 + 80 = 360 px
```

* Taps use the full 80 px circles.
* Slides use five invisible vertical columns, one per shell. A finger crossing a column plays that note once.
* A straight horizontal swipe in either direction plays all five in pitch order. Both PRD requirements hold at 390 px.
* At 375 px wide use 66 px across and 64 px down. Below 360 px use 56 px across and 73 px down.

### 2. React is fine, with one rule

Mo's milestone list names Vite, React and TypeScript. Codex suggests plain TypeScript. Keep React for the shell: which scene is showing, the parent strip, static structure. **The rule: no React state changes on pointer move or on animation frames.** Moving things are driven through refs, CSS variables and the Web Animations API. No router, no state library, no animation library.

### 3. The welcome overlay and "no start dialog" can both be true

Mo's Milestone 2 asks for an audio unlock welcome overlay. Codex says no separate start dialog. The answer is a welcome that is part of the scene:

* The map opens with Neave waving and a soft cream wash over the lagoon.
* The first finger lift anywhere unlocks sound, plays a chime, says hello and dissolves the wash in 600 ms.
* If that first touch landed on an island, it also sails there. One touch, no button, no text.
* The unlock listeners stay attached until the audio context reports `running`. A first touch that ends in a cancelled palm swipe will not unlock, so the next lift tries again.

### 4. Offline narration: system voice now, recordings later

Codex wants a decision on bundled recordings from day one. For a four hour build I recommend the system voice. iPhone voices are stored on the device, so speech should work in aeroplane mode. That needs one check on the phone. Mark narration as best effort and keep picture cues.

Recorded clips in a warm UK voice would be the single biggest quality upgrade afterwards. The prompt list is about 60 short phrases. Keep every spoken line in one file (`src/audio/phrases.ts`) so a later swap to recordings touches one place.

### 5. Screen sizes: test fewer, test properly

Codex asks for three sizes, each rotated, with browser bars showing. That is a lot for four hours. Priority:

1. **390 × 844 portrait.** Primary. Everything is tuned here.
2. **375 × 667 portrait.** Checked. Nothing overlaps or clips.
3. **Landscape.** Must not break. The stage stays centred and playable. It is not tuned.

Toddlers turn phones constantly. iPhone ignores a web app's request to lock rotation. So the parent setup step is: turn on the phone's rotation lock.

### 6. Deploy early, even though the offline work is in Milestone 4

Codex wants a real HTTPS link in the first 45 minutes. Mo's milestones put the PWA work last. Both fit: Milestone 1 ends with the bare shell on a live HTTPS link so Mo can open it at any time. The offline layer is added in Milestone 4 on the same link.

## Visual art direction

The target is Pok Pok and Sago Mini: flat, warm, quiet, with one thing to look at.

### Palette (exact values)

| Token | Hex | Used for |
|---|---|---|
| `--sky-top` | `#BFE9F2` | Top of sky |
| `--sky-horizon` | `#FDF3DC` | Warm cream at the horizon, welcome wash |
| `--sun` | `#FFC94A` | Sun, highlights |
| `--lagoon-shallow` | `#7FD6CC` | Water near the sand |
| `--lagoon-mid` | `#3FB4B8` | Main water |
| `--lagoon-deep` | `#1F7F95` | Far water, whale |
| `--foam` | `#F4FBF9` | Wave edges, Tidey's fringe |
| `--sand` | `#F6D9A0` | Beach |
| `--sand-shade` | `#E9BE7A` | Sand shadows, sand mounds |
| `--palm` | `#3F9B6B` | Leaves |
| `--palm-shade` | `#2C7A57` | Leaf undersides |
| `--wood` | `#B07A4A` | Canoe, trunks |
| `--wood-shade` | `#8A5A36` | Canoe underside |
| `--coral` | `#F2705F` | Hibiscus, tunic, crab |
| `--ink` | `#3A2A3D` | Eyes and mouths. Never pure black |

**Teaching colours** are separate from the scenery so "red" is never confused with coral:

| Colour | Hex |
|---|---|
| Red | `#E5484D` |
| Orange | `#FF8A3D` |
| Yellow | `#FFC53D` |
| Green | `#3DBE6C` |
| Blue | `#3E7BFA` |
| Purple | `#8E5BD9` |

Rules for teaching colours:

* Colour objects always sit on sand, never on water. Blue on turquoise is too close.
* Orange and red never appear in the same round for the first three rounds. Nor do blue and purple.
* Each colour object has a darker shade of its own hue for depth, never a different hue.

### Shape and face rules

* No black outlines. Edges come from a darker shade of the same colour.
* Each object uses two tones and one highlight. No more.
* Every corner is rounded. Smallest radius 6 px at phone size.
* Eyes are solid `--ink` dots with one small white highlight, set wide apart and low on the face. Mouths are one simple arc.
* Blinks happen every 4 to 6 seconds, at random, lasting 120 ms.
* No text for the child anywhere. The parent strip uses the system font. No web fonts.

### The calm budget

These are hard limits, so "calm" is something a build session can check.

| Limit | Value |
|---|---|
| Things moving while idle | 3 at most (water, one palm, the canoe) |
| Idle loop length | 4 to 8 seconds, ease in and out |
| Idle movement size | 6 px or 2 degrees at most |
| Celebration length | 1.2 seconds at most |
| Celebration particles | 8 at most, small, rising from the object |
| Full screen flashes or colour washes | None, except the one welcome dissolve |
| Sounds at once | 8 voices at most, with a limiter |
| Scenery saturation | Lower than the play objects, so the eye goes to the toy |

**Every touch gets an answer.** A finger on plain water or sand makes one small ripple and a soft plip. A toddler should never touch the screen and get nothing. A resting palm makes one ripple and then nothing more.

### Staying clear of Moana

The feel can be sunny Polynesian voyaging. These five specifics would be too close:

1. **Neave's outfit.** No red top with a pale wrap skirt, no spiral necklace. The PRD's coral and turquoise woven tunic is right.
2. **No spiral motifs** on the sail, oar, gems or stones. Game 2's gems are plain faceted shapes in teaching colours. No glowing green stone.
3. **Tidey is a small character, not living water.** A round wave curl with dot eyes and a foam fringe who sits on the surface. Never a column of water rising up to play with a child.
4. **The piglet.** Warm peach pink, no spots, no grey and white. Give it a small leaf behind one ear.
5. **No rooster.** The parrot is coral with turquoise wings and a sun yellow beak.

Use generic outrigger shapes and simple wave and triangle band patterns. Do not copy real tapa or tatau designs.

### One question for Mo about Neave

The PRD says curly dark hair. It does not give her skin tone. I do not want to guess a real child's likeness. The hero SVG will use one skin fill (`#C98E63` as a placeholder) and one hair fill, each defined once at the top of the file. **Mo, please confirm or correct the tone.** It is a one line change.

## SVG illustration craft

### Build scenes from small layers

This is the most important engineering point in the art. Safari does not hand animations inside one large SVG to the graphics chip. It repaints the whole picture every frame. A full screen scene SVG with swaying palms inside it will stutter.

* Each moving thing is its own small inline SVG inside its own HTML wrapper.
* Animate the HTML wrapper with `transform` and `opacity` only.
* Parts inside a creature (a flipper, a tail) may animate with CSS, using `transform-box: fill-box` so they turn around their own centre. Keep it to two moving parts per creature.
* No SVG filters, no blur, no `feTurbulence`, no masks that change per frame. Softness comes from gradients and stacked translucent shapes.
* Static background (sky, far water, sand) is one flat SVG that never animates.

### Artboard rules

| Asset | Artboard | Notes |
|---|---|---|
| Creatures, shells, gems | 200 × 200 | Feet or base on the bottom edge, centred |
| Hero | 1024 × 1024, transparent | Canoe waterline at 78% of the height, Neave's face centred around 38% |
| Islands | 240 × 200 | Base on the bottom edge |

* Named groups inside each SVG: `#body`, `#head`, `#eyes`, plus up to two movers such as `#flipper-l`.
* Size budget: **2 KB and about 40 lines per creature**, 6 KB for the hero. Simple shapes are also the right style.
* Each creature must be recognisable as a solid silhouette at 80 px. If it is not, simplify it.

### The hero slot

The hero is shown through an `<img>` inside a wrapper, so a PNG or WebP of Neave drops in. The image's insides cannot animate, so only the wrapper bobs and tilts. A separate water strip sits in front of the hull at the 78% line, which lets any replacement image look like it is floating. Mo's replacement needs: square, transparent background, canoe base at 78%.

### The six creatures

| Creature | Drawing | Tap animation | Sound recipe |
|---|---|---|---|
| Pebble the Turtle | Green dome shell with five rounded patches, oversized head, four paddle flippers | Flippers paddle, head pops out | Two soft rising "bloop" bubbles, sine 400 to 700 Hz |
| Parrot | Coral teardrop body, turquoise wing, yellow beak | Wing flap and a hop | Sawtooth with a fast pitch sweep 900 to 1600 Hz, band pass, twice |
| Dolphin | Soft blue grey arc, long smile line | Jump arc with three droplets | Sine chirps gliding 1800 to 3200 Hz, three quick ones |
| Whale | Big rounded loaf in `--lagoon-deep`, small eye | Spout of three droplets, slow bob | Sine glide 220 to 440 Hz with slow wobble, 1.2 s |
| Crab | Coral half circle, two eye stalks, two claws | Sideways scuttle and claw clap | Two short filtered noise clicks |
| Island Piglet | Peach pink bean, big ears, curly tail, leaf | Tail spin and a wiggle | Two short nasal sawtooth notes near 300 Hz through a band pass |

These calls will sound like cartoon instruments, not field recordings. That suits the style and gives each friend a signature sound.

## Sound design

### Tuned for a phone speaker

An iPhone speaker produces very little below about 300 Hz. A whale call at 110 Hz would be silent. Every sound keeps its main energy between 400 Hz and 3 kHz.

| Sound | Recipe |
|---|---|
| Marimba note | Sine at the note plus a quieter sine at 4 times the pitch. 2 ms attack, 0.5 s exponential fade |
| Steel drum | Note plus 2 times and 3 times, slightly detuned, 0.9 s fade |
| Reef scale | C major pentatonic, one octave up: C5 523.25, D5 587.33, E5 659.25, G5 783.99, A5 880.00 Hz |
| Counting scale | The same five notes, rising, one per count |
| Success chime | G5 then C6, two marimba notes 120 ms apart |
| Giggle hint | Three quick marimba notes with a small upward bend. A melodic "tee hee" |
| Plip (any touch) | Sine dropping 900 to 500 Hz in 80 ms, very quiet |
| Ocean bed | A 2 second looped noise buffer through a low pass, gain drifting slowly, very quiet |

**Do not synthesise a human giggle or applause.** Fake laughter sounds eerie. The PRD's "giggles/applause" become the melodic giggle and the success chime.

### Mixing rules

* One audio context, created with `latencyHint: "interactive"`.
* Master chain: gain into a compressor used as a limiter. Two hands mashing five drums must never crackle.
* Notes start on finger down, not finger up. A drum that answers late feels broken.
* Effects drop to 40% volume while speech plays.
* The ocean bed stops when the page is hidden.

## iPhone traps neither document names

### The silent switch

By default, Web Audio on iPhone is muted by the ringer switch on the side of the phone. A parent hands over a silent phone and the game seems broken.

* On first unlock, set `navigator.audioSession.type = "playback"` where that exists (recent iOS versions). This asks iOS to treat the page like a media app.
* Guard it with a feature check. Older versions fall through.
* Whether speech follows the same rule needs checking on the phone.
* Add one icon line in the parent strip: sound on, volume up.

### Bottom and top edge swipes

A web page cannot stop the swipe up from the bottom edge that closes the app, or the pull down from the top that opens notifications. A toddler's glissando along the bottom of the screen will trigger it.

* **No interactive element in the bottom 70 px or the top 50 px**, on top of the safe area insets. The reef shells sit above this line.
* The inert border Codex describes covers the left and right edges.
* **The real answer is Guided Access** (Settings, Accessibility, Guided Access, then triple click the side button). It locks the phone to the app. This belongs in the handover note for Mo as the recommended way to hand Neave the phone.

### Long press side effects

The Parent Gate is a two second press. On iPhone a long press can also bring up a preview, a callout menu or a text loupe.

* The gate is a `<button>`, never a link, with no `<img>` inside it. Its icon is inline SVG.
* `-webkit-touch-callout: none` and `-webkit-user-select: none` on the whole app.
* The hero `<img>` gets `pointer-events: none` and `draggable="false"`.
* Cancel `contextmenu`, `gesturestart` and `dblclick` on the root.

### Speech quirks

* **The name.** The system voice may not say "Neave" as "Neev". Test it first. If it is wrong, the spoken text uses a phonetic spelling while the code keeps the real name. Same check for "Tidey".
* Keep a reference to the current utterance. Safari can drop it mid sentence and then the end event never fires.
* After `cancel()`, wait about 60 ms before the next `speak()`. A speak right after a cancel is sometimes swallowed.
* Call `speechSynthesis.cancel()` when the page comes back from the background. It can stay stuck in a speaking state.
* Voice settings: rate 0.9, pitch 1.1, prefer a local `en-GB` voice.
* Prompts are five words or fewer. "Find the yellow shell!" not "Can you find the yellow shell for me?"

### Counting speed

A two year old taps faster than a voice can count. The note for each coconut plays at once. The spoken number is replaced, not queued, so a burst of taps says only the latest number. When the last one lands the voice says the total once: "Five coconuts!"

### Bluetooth and the car

If the phone is connected to the car, sound goes to the car speakers with a delay of a fifth of a second or more. The drums will feel late. Nothing in code fixes this. Play through the phone's own speaker.

### Screen dimming

In explore mode Neave may watch more than tap, and the screen will dim. Where `navigator.wakeLock` exists, request it while a game is open and release it on hide. Optional, in a try and catch.

## Toddler ergonomics

* **80 px is the floor, not the goal.** Where space allows, targets are 96 to 110 px. Three choices per colour round on a phone, never four.
* **Tap first, drag as a bonus.** In Game 2 a tap flies the gem home. Most two year olds will never drag, and that is fine.
* **The Parent Gate sits top right.** Top corners are touched least in portrait. Visible size 48 px, hit area 80 px, low contrast so it does not invite pressing. A short tap makes the ring pulse once so a parent learns it is a hold.
* **The parent strip.** Holding the gate for two seconds inside a game returns to the map. Holding it on the map opens a small inline strip with three switches: Find mode, Follow Tidey, voice on or off. It closes itself after 10 seconds. It is not a pop up and play continues behind it.
* **Rounds are short.** 20 to 40 seconds each, no round counter, no ending. The next round arrives after the celebration with a slow slide. New targets never appear under a finger that is still down.
* **Sand brushing.** Each buried shell is covered by three overlapping sand mounds, each a small SVG. A finger path crossing the shell sweeps the mounds aside with a transform and fade. A tap sweeps all three at once. No canvas, no masks, nothing redrawn per move.
* **Hints follow Codex's timing:** five seconds or three exploratory taps, one wiggle with the giggle motif, then Tidey points after five more, then quiet.

## Engineering additions

* **Dependencies:** `react`, `react-dom`, `vite`, `typescript`, `vite-plugin-pwa`, `vitest`, `@playwright/test`. Nothing else.
* **Service worker:** `vite-plugin-pwa` produces the revisioned precache list Codex describes in about ten lines of config. Use the mode where a new version waits and takes over on the next launch.
* **Paths:** build with a relative base (`./`) so the same build works on any host and sub path.
* **Viewport height:** `100dvh`, with a fallback CSS variable set from `window.innerHeight` on resize.
* **Storage:** only the three parent switches, in `localStorage`, wrapped in try and catch.
* **Test hook:** a small `window.__niv` object exposing scene name, audio state, a count of notes played and the last spoken phrase. Playwright cannot hear, so this is how sound is verified.
* **Pointer capture in tests:** `setPointerCapture` throws for synthetic pointer events. Wrap it in try and catch, or the palm tests will fail for the wrong reason.
* **Unit tests first** for the pure logic: pointer tracker, path crossing, hint scheduler, speech queue, round generators. These are small and quick to get subtly wrong.

### Two facts about this machine that change the plan

1. **Playwright has Chromium here, not WebKit.** WebKit often fails to launch on Arch Linux. The plan tries to install it once. If it will not run, the tests use Chromium with iPhone emulation at 390 × 844 with touch, and the handover says so. Either way, real Safari is only proven on Mo's phone.
2. **Hosting.** Only `gh` (signed in as `motauk`) and `tailscale` are installed. No Cloudflare or Vercel tools. The fastest link is GitHub Pages. On a free plan that needs a public repository, which would show the code and Neave's first name. No photos are in the repo. The fallback is Tailscale Funnel from motahome, which keeps the repo private but needs motahome switched on. The plan defaults to GitHub Pages and names the fallback.

### Protecting the build sessions' context

Artwork is the largest consumer of context in this build. Rules for build sessions:

* One file per asset, within the size budget above.
* Write an SVG once and do not read it back. Check it with a screenshot.
* Milestone 3 is the heaviest, with two games and six creatures. It has a clean commit point between the games so a session can hand over halfway.

## Open points for Mo

None of these block the build. Each has a default.

| Question | Default if no answer |
|---|---|
| Neave's skin and hair tone for the placeholder | `#C98E63` skin, `#2E2230` hair, one line to change |
| GitHub Pages (public repo) or Tailscale Funnel (private) | GitHub Pages |
| System voice now, recordings later | Yes |
| Which iPhone model and iOS version | Assume 390 × 844 until told |
