# Remediation update — 3 October 2026

Shared game presentation, records and lazy state now live in `src/games/shared`. Synth generation runs in a worker only after an enabled sound gesture; muted starts create no worker or audio context. Enabling mid-run joins the current offset. Muting tears down sound work while the performance clock continues. Ready/paused/result states sleep; worker/source/context cleanup is explicit. Mechanics, scoring, artwork and record key remain as described below. Run the current test suite for validation; older counts below are historical.

# Freezer — Cold Beats

Implemented at `/hry/freezer`, linked from Hry and Freezer's barber card. Uses the exact user-approved attached cutout, copied unchanged to `public/images/freezer-character.png`, also shared with barber selection.

## Rules and presentation

45 seconds at 120 BPM. Two lanes, yellow left and mint right. D / K, arrow keys, or independent touch pads; simultaneous notes accept both lanes. Four authored sections introduce straight beats, offbeats, a sparse break and final doubles. First note arrives after two seconds; notes have 1.75 seconds of visual lead time.

Perfect window: ±65 ms. Good window: ±160 ms. Perfect earns 100 points and full accuracy weight; good earns 65 points and 0.65 weight. Every ten consecutive hits raises score multiplier, capped at four. Missed notes and empty/wrong-lane strikes reset combo and subtract 0.15 accuracy weight. Accuracy denominator is the whole chart. Grades: gold ≥90%, silver ≥70%, bronze ≥45%; lower scores get a retry invitation. Mashing never grants duplicate hits and lowers accuracy. Track always finishes.

Two Canvas-drawn pixel ravens perch on studio speakers. Five-hit streaks make them bob and flap; mistakes trigger tilted heads and narrowed eyes for 1.4 seconds. Czech captions reinforce each state. Reduced motion keeps mood changes but disables beat bobbing and wing motion. Freezer bobs to the beat behind a simple console; no articulated character rig.

## Sound and lifecycle

`audio.ts` synthesizes an original 45-second drum/bass backing with lane-specific accents from the actual note chart. No commercial music or claim of authorship by Freezer. A future supplied beat requires chart alignment. One audio buffer keeps the backing sample-scheduled; gameplay reads AudioContext time rather than accumulating frame deltas. Silent fallback uses the performance clock. Sound follows the shared setting and defaults off. Muting changes gain without stopping the clock.

Start/resume has a three-second visual countdown. Pause stops the source and preserves elapsed offset; resume starts a new source at that offset. Blur, hidden document and window resize pause. Audio interruption pauses. Component cleanup cancels frames, detaches listeners and closes audio. Asset loading/error/retry and canvas/audio fallbacks are present.

Records: `br.freezer.score.v1`, local with in-memory fallback. Entry context returns to home or Freezer selection; optional booking link stays independent. No shared leaderboard or booking gate.

## Validation

Eight engine tests plus existing Filas/Lukáš suites: 43 passing. Covers full gold run, simultaneous notes, wrong/repeated strikes, miss counting, raven mood recovery, pause, no-input completion, chart spacing and spam penalties. Typecheck, lint and production build/prerender pass. Browser checks cover phone layout, real pad input, judgmental raven state, countdown/resume, keyboard input, explicit pause, full no-input completion, retry reset and sound toggle. Browser error log was empty. Hardware audio latency and real multi-touch remain device-level follow-ups.
