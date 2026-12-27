# Neave’s Island Voyages | Codex review

27 December 2026 · PRD sections 1 to 7 · iPhone Safari and Home Screen

**Proceed with a shared play surface first.** The most revealing test is Neave resting one thumb on the edge, rubbing across the reef with another finger and looking up to see her canoe dance. If that fails, four beautifully illustrated scenes will all feel broken. Prove it with simple shapes on Mo’s phone before investing in artwork.

This is a design review. No app or device results exist yet. Treat section 7 as product requirements. The PRD supplies no thread links or observations of Neave herself. The gesture distances below are starting values to check with her.

## Decisions before building

1. Give section 7 priority over the louder rewards in sections 3 and 4. One small response per action, one gentle scene change per round. Keep idle play available indefinitely.
2. Make every activity understandable with the sound off. A spoken colour or animal question alone fails in a noisy car. Show a matching object in Neave’s hand, a silhouette on the sail or a sample creature beside Tidey. Preserve the learning goal by letting the child compare the cue with real choices.
3. Define offline readiness as a completed local download in the intended launch mode. A visible first screen proves very little. If every prompt must be spoken offline, budget for bundled recordings from day one.
4. Record Mo’s iPhone model, iOS version and available screen size at the first test. Reserve the final hour for real device checks. A desktop simulation cannot sign off palm contact, system gestures, audio interruptions or Home Screen relaunch.

## Layout a small hand can use

At initial scale 1 use **80 × 80 CSS pixels minimum** as the practical web equivalent of 80 × 80 iPhone points. Measure the actual rendered hit boxes after scaling, including map islands, gate and toggles. Never multiply by device pixel ratio. Start with 12 px clear gaps and avoid overlapping invisible padding. Keep the hit areas stationary while their pictures bob. Draw the layout in the usable rectangle after safe insets and margins.

Reserve the upper and middle two thirds for Neave’s face, canoe, destinations and visible results. Put reachable controls below or beside them. A finger can hide a shell, so send its ripple upwards. On short screens remove scenery first and use side by side groups in landscape. Check the gate has its own space. Never shrink the whole SVG to make controls fit.

**The reef needs a layout change.** Five targets with four 12 px gaps need 448 px before margins. Even a 390 px portrait phone fails. Use a shallow winding path of three pads with two below in reverse pitch order. Round the turn at the right and draw a continuous trail. Three across need 264 px. Keep a straight row where 448 px actually fit. Verify that one continuous stroke in either direction plays all five in order. A straight horizontal sweep in narrow portrait cannot satisfy both requirements. If that exact motion is essential, agree a separate continuous ribbon above the pads.

Use a two by two map, three plus two pearls and two rows of three animals where space allows. On a short viewport move the gate beside the hero and spread controls across the wider axis. Check 320 × 568, 375 × 667 and 390 × 844 CSS px, rotated too, with browser bars visible. Measure the available height again after the bars move.

## One input model for all scenes

* Track each contact in a map keyed by pointerId, with origin, previous point, owner, scene and round. Accept secondary touches. Never depend on isPrimary or a global busy flag. Give immediate visual feedback on contact and a quiet sound when available. Use a single activation path so a later synthetic click cannot repeat an action. Preserve keyboard and assistive activation for labelled controls.
* Leave a small inert perimeter outside the controls. A contact starting there owns nothing until lifted. A stationary thumb elsewhere can own one toy at most. Contact width is an unreliable palm detector. Never reject another finger because the first looks large.
* Capture active pointers on a stable play surface. During capture the event target can stay fixed. Hit test the path between successive client coordinates against cached screen rectangles. Process crossings in travel order once per entry. Require a clear exit before retriggering. Recalculate on resize and cancel active drags before changing geometry.
* On pointerup commit once, then release ownership. On pointercancel or unexpected lostpointercapture discard only that contact. Make cleanup safe to repeat. Clear all contacts, holds and delayed callbacks on scene exit, pagehide or hiding. Ignore stale events until a fresh press. Two fingers reaching the last pearl together must finish exactly one round. Mark it collected synchronously before starting animation.

### What each game should do

**Shells & Colours Cove.** Start with three distinct objects. For a colour question use the same silhouette in different colours and exactly one match. Pair colours with consistent markings for easier discrimination. A tap through sand reveals and acts in one go. A rub clears a broad trail, roughly 48 px radius, using connected strokes or a coarse tile mask. Reveal on crossing, with no percentage threshold. Let a swipe collect distinct pearls once each. Keep already loaded pearls visible in the canoe. For rapid counts show every addition immediately and speak the latest total if audio falls behind. Never replay the previous round’s count.

**Wayfinder’s Ocean Shapes.** Start with two unique pairs. On press lift the gem slightly. Release within about 16 px of the origin flies it straight home, even after a slow hold. Beyond that distance enter drag once, keeping the gem visible slightly above the finger. Highlight only its matching slot. Snap on release if the gem centre or fingertip is inside that slot expanded by about 32 px. Otherwise float back quietly and leave tap available. Cancellation always returns an unplaced gem. Reserve each gem for one pointer while allowing another gem to move. Test tremor, a near miss, a wrong slot and two simultaneous matches.

**Island Animal Friends.** Default to free exploration with all six animals. Every animal responds independently. Play its call then name, shortening the sequence if another animal is chosen. In Find mode show the requested animal beside Tidey. A different choice still gets its own friendly response. Avoid a correction speech after every touch. Put mode choices on the parent side of the gate.

**Rhythm of the Reef.** Sound the first pad on contact. Use the shared crossing logic for glissando so fast swipes cannot skip intermediate pads. Bridge small gaps without repeating the same note on jitter. Let two fingers play together. Bound simultaneous voices, soften their gain and fade the oldest sound first. Pool bubbles and give the canoe one gentle bob regardless of chord size. Free play has no hints. Follow Tidey can wait until the core games pass.

## Calm behaviour and parent control

No visible timers, scores, streaks, penalties, modals, flashing highlights or confetti explosions. No applause layered over narration. A short bob and a soft chime are enough. Let the next round arrive without a blocking celebration or sudden new target under a held finger. Keep one quiet ambient movement and respect reduced motion with static outlines and colour changes.

For a prompted task start an internal idle check when the target becomes available. After **five seconds or three separate exploratory taps**, whichever comes first, gently wiggle the target once with a quiet giggle or chime. Count one scrub as one exploration at most. A resting palm never counts. If still needed after another five seconds, have Tidey demonstrate or show a steady matching outline. Then wait quietly. Defer hints during a relevant drag or speech. Cancel on success, mode change or hiding. Restart on return without firing missed hints.

The **two second Parent Gate** owns only a finger that began on the inset button. A slide into it cannot arm it. Draw a subtle radial ring from elapsed monotonic time. Allow small drift, cancel on leaving the padded bounds, early lift, interruption or lost capture. Never combine holds across fingers. Keep other input, animation and sound live. At two continuous seconds navigate once to the map, clear old scene events and require fresh contact for island selection. Keep settings inline there. This guards app navigation only. Safari and iOS can still leave the app.

## Safari engineering checks

**Viewport.** Use width=device-width, initial-scale=1 and viewport-fit=cover. Size the fixed root to the dynamic viewport with a measured fallback. Apply all four env(safe-area-inset-*) values plus breathing room to controls. Let scenery bleed to the edges. Lock overflow on html, body and root, remove default margins and use overscroll-behavior: none. Avoid nested scroll containers. Apply touch-action: none before contact across the game including gaps and gate. Manipulation suppresses double tap but allows panning and pinch. Disable selection, image dragging and WebKit touch callouts on play artwork. If bounce persists on a supported phone, test a scoped nonpassive touchmove guard for cancelable game gestures only. Avoid global event cancellation that breaks activation.

Do not promise a universal zoom lock from user-scalable=no. Safari may ignore viewport restrictions. Preserve accessibility outside play. Test rapid repeated taps, two finger rubbing, long presses and outward pulls with visible browser chrome. Require no page movement or accidental zoom during play. Document any system edge gestures separately. See [WebKit on tapping](https://webkit.org/blog/5610/more-responsive-tapping-on-ios/), [safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) and [MDN on overscroll](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior).

**Sound.** Use one AudioContext and master gain. In the first trusted island tap handler, before awaiting anything, create or resume the context and start a short audible response. Use a trusted release or click for touch activation and retry on subsequent genuine gestures if blocked. Enter play immediately even if resume hangs. Unlocking Web Audio does not prove speech works. Keep effects quiet under speech and cap concurrent sounds across games.

On hiding, cancel speech, clear pending notes and suspend or silence the mix. On visible visibilitychange and pageshow inspect context state, attempt resume for suspended or interrupted audio and retry on the next trusted tap if still blocked. Recreate a closed context on activation. Handle rejection and check actual state before restoring sound. Never replay queued rewards. Test screen lock, an incoming call and switching apps mid note. See [AudioContext states](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/state).

**Speech.** Query getVoices immediately, refresh on voiceschanged and retry on interaction if empty. Never wait for that event to enter a game. Set utterance language to en-GB, prefer a local en-GB voice, then another local English voice with matching language. If none is listed try the system English default when available. Avoid relying on a specific voice name. Try the initial spoken cue within the trusted tap. Keep one current utterance and a round identifier. Cancel stale prompts on navigation or replacement, coalesce quick requests and ignore late callbacks. Repeated cancel and speak calls can lose cues, so test replacement on the phone. Use a bounded watchdog to clear stuck speech state if end or error never arrives. No game transition depends on speech.

A voice listing cannot certify offline playback. For guaranteed narration, precache recorded UK English phrases, names and counts with a complete prompt inventory. Prefer those clips offline. Otherwise explicitly mark offline narration as best effort and retain picture cues and synthesised tones. Synthesised chimes alone also leave the animal calls and giggles unspecified. Agree short original sounds or use the permitted chime for hints. See [voice discovery](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices) and [local voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService).

## Architecture and delivery

Use Vite and TypeScript with one persistent DOM play surface, SVG scenery and ordinary labelled controls. Keep the map and four scenes as small modules sharing input, audio, hint scheduling, gate and lifecycle cleanup. Separate round state from drawing. Each scene owns its callbacks and disposes of them on exit. Keep high frequency movement outside component rerenders. No backend, analytics, external fonts or runtime asset services.

**Frame budget.** At 60 fps there are 16.7 ms per frame for all work. Batch visual writes in requestAnimationFrame, cache geometry and animate small groups with transforms and opacity. Avoid full screen SVG filters, animated blur, path morphing and rebuilding sand masks per move. Limit particles and stop hidden loops. Profile a minute of two finger reef slides and sand rubbing on the phone using Safari Web Inspector. Check frame times, input to visible response and memory after ten scene changes. Investigate repeated missed frames and growing node counts. Cut decoration first.

**Hero contract.** Ship public/assets/hero-neave.svg. At build time select the first valid file in this explicit order, hero-neave.webp, hero-neave.png, hero-neave.svg, under the same directory. Warn if both overrides exist. Generate a revisioned asset reference for the shared hero and precache the selected image plus SVG fallback. Use one transparent square artboard, fixed bottom centre canoe anchor, consistent face position and contain sizing. Animate the wrapper so raster art moves identically. On decode failure fall back once to SVG. Mo drops in an illustration and rebuilds and deploys with zero source edits. Remove any higher priority override when switching formats. Never ship a source photo. Test each format, replacement under the same name and offline relaunch after updating.

**Offline release.** Serve over HTTPS. Align manifest id, scope, start_url, worker scope and asset base with the deployment path. Include name, short name, standalone display, theme and background colours, 192 and 512 px PNG icons, a maskable variant and a 180 px Apple touch icon. Use a root worker within the app path and a generated revision list covering HTML, scripts, styles, all scenes, icons, hero, audio and local fonts. Check successful responses and media types so a missing image cannot quietly cache the HTML shell.

Install into a new versioned cache. Fail installation on missing essentials and retain the working version. Serve matching local assets and an in scope navigation fallback. Activate a coherent release between sessions, never force a reload during play. Clean only obsolete caches belonging to this app. Show a small parent facing readiness mark only after the current release is controlled and required files are cached. First visit offline and storage eviction remain limitations. Open the installed app online first and verify it separately from the Safari tab. See [service worker lifecycle and caching](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers).

## Four hour plan and release checks

**P0 means required for the drive. P1 can wait.** Fergie should reconcile both reviews before implementation and follow section 6’s Orca handover rule at 50% context. These are time budgets, not evidence that the deadline is achievable.

1. **Minutes 0 to 45, P0.** Deploy the shared surface to HTTPS immediately. Prove layout, palm plus swipe, gate, first sound, spoken cue and worker control on Mo’s phone. Decide the offline recording scope now.
2. **Minutes 45 to 120, P0.** Finish Reef and Cove first to exercise continuous paths, counting, hints and rapid input. Build Shapes using the same contact ownership. Check cancellation and near misses.
3. **Minutes 120 to 180, P0.** Complete Animals, map transitions, hero slot, all core art and sound, manifest and revisioned offline inventory. Freeze features. P1 includes optional modes, extra scenery and elaborate transitions.
4. **Minutes 180 to 240, P0.** Run the checks below in Safari and from the Home Screen. Fix blockers and repeat affected checks against the final HTTPS release. Record device, build, actual results and exceptions. Treat untested claims as open.

### Acceptance walk through

1. Start fresh online. Tap an island once. Expect instant feedback and no separate start dialog. Play each game through two rounds or repeated free play. Check all colours, counts through five, shapes, animals and notes. Repeat muted with picture cues alone.
2. Hold a thumb on each edge while the other hand taps, scrubs and slides quickly both ways. Try simultaneous notes and duplicate grabs. Expect no freeze, skipped crossings, double counts, page bounce, text selection or zoom.
3. Brush the gate, hold for 1.9 seconds, then hold for two while playing with another finger. Only the last attempt returns home. Interrupt a hold and a drag by locking the phone. Neither may complete on return.
4. Wait five seconds, try three exploratory taps in another round and solve just before a hint in a third. Check that only the intended target responds and old speech never crosses scenes. Leave free play idle for a minute.
5. After readiness, enable aeroplane mode, fully close and reopen each launch mode. Visit all four games, including previously unopened assets. Check speech separately. Restore connectivity, test a broken update and then a valid hero replacement. Relaunch offline and verify the right artwork.
6. Check console errors and frame traces under load. Finally let Neave choose an island without coaching. Watch whether her hand hides the result, whether a rub does something useful and whether she can discover a match without adult rescue. Adjust spacing and tolerance before adding more hints.
