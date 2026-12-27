# PRD: Neave's Island Voyages (4-Hour Durham Drive Challenge)

## 1. Overview & Goal
Build a joyful, original, educational iPhone game suite for **Neave** (age 2), inspired by the sun-drenched Polynesian ocean-voyager feel of *Moana* while staying 100% original and copyright-safe. The app must be playable directly on an iPhone (mobile-first Progressive Web App / web app in Safari with "Add to Home Screen" support) by the end of Mo's 4-hour drive to Durham (~6:30 PM UK time, 27 December 2026).

## 2. Original World & Character (Copyright-Safe)
- **Hero Character:** **Neave the Wayfinder**, a cheerful toddler island explorer with curly dark hair, a flower behind her ear, and a bright coral-and-turquoise woven tunic, sailing a friendly little wooden outrigger canoe.
- **Sidekicks:** **Tidey** (a playful, sparkling turquoise ocean wave friend) and **Pebble** (a curious baby sea turtle).
- **Custom Photo Hook:** Keep the hero character illustration modular (`public/assets/hero-neave.*` or SVG/PNG sprite slot) so Mo can share a photo of Neave later and we can swap in a custom Moana-inspired illustrated likeness of her with zero code changes.
- **Visual Style:** Bright tropical daylight palette (warm sand gold, turquoise lagoon, hibiscus coral, lush palm green), soft rounded shapes, expressive friendly eyes, gentle idle animations (swaying palms, bobbing boat, shimmering water).

## 3. Target User & Toddler UX Rules (Age 2)
- **Zero reading required:** Every prompt is spoken aloud (Web Speech API with UK English voice fallback + crisp visual pulsing highlights) alongside gentle Web Audio API sound effects (marimba chimes, soft ocean waves, ukulele plucks, cheerful giggles/applause).
- **Huge touch targets:** Minimum 80x80pt interactive hit areas with generous spacing and instant visual + audio feedback on every tap.
- **No fail states or timers:** Tapping a non-target item still gives warm feedback (e.g., "That's the blue star! Can you find the red shell?"). Every completed round triggers a short celebration (sparkles, jumping dolphin, cheering wave) and seamlessly flows into the next gentle round.
- **Parent-safe iPhone ergonomics:**
  - Lock viewport (`touch-action: manipulation`, prevent accidental double-tap zoom, rubber-band scroll, or text selection).
  - Full-screen feel with iOS safe-area inset handling (`env(safe-area-inset-*)`).
  - **Parent Gate** on Home/Settings button (press and hold for 2 seconds with visual ring) so Neave does not accidentally exit mid-game.
  - Works 100% offline once loaded (PWA manifest + service worker), zero ads, zero analytics/tracking.

## 4. The Four Mini-Games
All four games are accessed from a simple illustrated **Island Map Hub** (four big animated island icons floating on the lagoon — tap any island to sail straight in).

### Game 1: Shells & Colours Cove (Colours & Counting 1 to 5)
- **Learning Goal:** Colour recognition (red, yellow, blue, green, purple, orange) and early counting (1 to 5).
- **Gameplay:**
  - **Colour rounds:** 3 to 4 large, brightly coloured tropical shells/starfish/flowers sit on the sand. Voice asks: "Tap the yellow starfish!" Tapping it makes it bounce into Neave's basket with sparkles and a chime.
  - **Counting rounds:** Tap 1 to 5 coconuts or glowing pearls to load them into Neave's outrigger canoe; each tap counts aloud ("One! Two! Three!") with a rising marimba scale.

### Game 2: Wayfinder's Ocean Shapes (Shapes & Matching)
- **Learning Goal:** Basic shape recognition (circle, star, triangle, heart, square) and spatial matching.
- **Gameplay:**
  - Neave's glowing constellation sail or reef bridge shows 2 to 3 chunky shape cut-outs.
  - Neave can **either tap** a matching glowing gem (auto-flies into place for 2-year-old motor skills) **or drag** it to the matching slot with generous magnetic snap.
  - Completing the shapes lights up the ocean path and sails the canoe forward past a jumping dolphin.

### Game 3: Island Animal Friends (Animals, Sounds & Cause-and-Effect)
- **Learning Goal:** Animal vocabulary, sound association, and playful discovery.
- **Gameplay:**
  - A sunny lagoon scene featuring 6 friendly animated creatures: **Turtle (Pebble)**, **Parrot**, **Dolphin**, **Whale**, **Crab**, and **Island Piglet**.
  - **Explore mode:** Tap any animal to hear its friendly sound, spoken name ("Dolphin!"), and watch a silly bounce/splash animation.
  - **Find-the-friend prompt (gentle toggle):** "Who says squawk? Tap the parrot!"

### Game 4: Rhythm of the Reef (Music, Cause-and-Effect & Motor Skills)
- **Learning Goal:** Rhythm, auditory cause-and-effect, and creative play.
- **Gameplay:**
  - Five large, colourful glowing reef shells / island drums across the bottom of the screen (pentatonic scale so every tap sounds harmonious and musical!).
  - Tapping any shell plays a warm marimba/steel-drum note, shoots up glowing water bubbles, and makes Neave's canoe and Tidey dance to the beat.
  - Optional gentle "Follow Tidey" mode where one shell glows at a time for Neave to tap.

## 5. Technical Architecture & Delivery
- **Stack:** Lightweight, fast, zero-bloat mobile web app (Vite + React + TypeScript or clean modular HTML5/Canvas/SVG + Web Audio API + PWA manifest/service worker) designed specifically for iPhone Safari.
- **Audio Engine:** Pure Web Audio API synthesised tropical marimba, steel drum, ocean shimmer, and happy chimes (zero broken external MP3 links) paired with `speechSynthesis` (preferring `en-GB` voice) unlocked cleanly on first tap (iOS Safari audio unlock requirement!).
- **Deployment / Access on iPhone:** Must be immediately playable on Mo's iPhone via a clean HTTPS URL (e.g. Cloudflare Pages / Vercel / Grok Build / local preview URL or GitHub Pages — pick the fastest zero-friction live HTTPS URL Mo can tap on his iPhone when he arrives in Durham).

## 6. Review & Orchestration Requirements (From Mo)
1. **Mutual PRD Review:** Have both **Codex** and **Claude** review this PRD first, sharpen any toddler UX / iOS Safari audio / visual polish gaps, and agree on a tight implementation plan.
2. **Orchestration:** **Fergie** acts as orchestrator, running the build in **Orca** on `motahome`.
3. **50% Context Rotation Rule:** Whenever an Orca session reaches **50% context**, write a concise handover state file (`HANDOVER.md` with completed milestones, remaining tasks, test results, and exact file paths) and **start a fresh Orca session** to continue cleanly.
4. **Definition of Done (4-Hour Challenge):**
   - All 4 mini-games playable end-to-end on iPhone Safari (verified at iPhone viewport sizes, touch events + iOS audio unlock tested).
   - Zero console errors, smooth 60fps animations, warm visual polish, parent-gated menu, modular hero character asset slot ready for Neave's photo.
   - Live link ready for Mo and Neave to open on iPhone when they arrive in Durham (~6:30 PM UK time).

## 7. Reddit-Backed Toddler UX Requirements (Ages 2–3)
Synthesised from parent & game-dev threads across `r/toddlers`, `r/Parenting`, `r/gamedesign`, `r/gamedev`, and `r/iosapps` (referencing what parents praise in Pok Pok Playroom, Sago Mini, Khan Academy Kids, and Sesame Street games):

1. **Calm, Low-Stim Design (Pok Pok / Sago Mini principle):**
   - Soft, soothing tropical soundscape and gentle transitions; **zero pop-up modals, zero coins/streaks/scores/timers, zero flashing "confetti explosions"** that overstimulate toddlers or trigger meltdowns.
   - Stateless / open-ended feel: if left idle, the scene gently breathes (swaying palms, rippling water) with no "you ran out of time" or penalty state.
2. **True Multitouch & Edge-Palm Forgiveness:**
   - 2-year-olds routinely rest a thumb or palm on the iPhone edge while tapping with their other hand. Handle multi-pointer events (`pointerId` tracking) so an accidental edge touch never blocks or freezes gameplay on the rest of the screen.
3. **Swipe, Scrub & Drag-Friendly Controls (Not Just Precision Taps):**
   - Toddlers instinctively swipe and rub the screen before they master precise taps.
   - Support **both** tap and swipe-across/scrub gestures (e.g., in *Shells & Colours Cove*, let Neave brush/rub away warm sand or swipe across bubbles to reveal glowing shells; in *Rhythm of the Reef*, sliding a finger across the 5 shells plays a smooth marimba glissando!).
4. **Keep the Hero & Main Action Above the Bottom Thumb Zone:**
   - Place Neave's canoe and focal animations in the upper-middle two-thirds of the screen so a 2-year-old's hand/arm does not cover the character while interacting.
5. **Non-Freezing Parent Gate:**
   - Brushing the Home/Settings corner button must **never** pause or freeze the active mini-game. Require a smooth 2-second continuous press-and-hold (with a subtle radial ring) to return to the Island Map Hub.
6. **Giggle-and-Wiggle Progressive Hints:**
   - If Neave does not tap the prompted target within ~5 seconds (or after 3+ exploratory taps elsewhere), make the target item gently wiggle, shimmer, and play a soft playful giggle/chime so she discovers it effortlessly without frustration.
7. **Strict iOS Safari Double-Tap Zoom Lock:**
   - Prevent accidental iOS Safari double-tap zoom and rubber-band bounce (`touch-action: manipulation`, non-scalable viewport meta, `user-select: none`, `-webkit-touch-callout: none`) so rapid toddler tapping stays rock-solid.
