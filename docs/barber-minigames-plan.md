# Barber minigames — proposed plan

Status: draft for discussion. Only the user constraints below are settled. Game rules, rewards, routes, and implementation choices are proposals, not approved decisions.

## Settled constraints

- Three optional games inspired by Filas, Freezer, and Lukáš.
- Filas skates, jumping ground obstacles while avoiding overhead obstacles.
- Freezer's direction is approved: a 45-second, two-pad rhythm challenge, performing character, two ravens reacting to combos, and bronze/silver/gold grades based on timing accuracy. Misses break combos without stopping the track. Prefer an original beat supplied by Freezer.
- Lukáš's game draws on his biography about flushing grouse in the Scottish mountains.
- Reuse the same barber characters as barber selection. Only Filas currently has illustrated character assets.
- Games never gate registration or booking.
- A shared player leaderboard belongs in MVP+. Guest name entry after a run is the preferred possibility; a quick login remains an option to evaluate later.

## Purpose and player value

Offer short breaks, introduce each barber's personality, and make the shop memorable. Proposed rewards are personal bests and three collectible barber badges, with a cosmetic trio stamp for earning all three. All games remain available from the start. No discount, appointment priority, or account requirement is proposed.

These are product hypotheses, not claims of increased booking conversion. Start by observing whether people understand the controls, finish a round, and choose to replay. Any later analytics need a separate implementation decision.

## Proposed games

### Filas: Kickflip směna

Side-scrolling skate runner. One action: tap or Space to jump; release before another jump can register. No automatic repeated jumps while holding input. Ground obstacles require a jump; hanging signs occupy the jump arc while leaving enough clearance to skate underneath.

First target: survive a 30-second route to reach the shop. Then optionally continue an endless score run. Score comes from distance, with a personal best. Obstacles use validated patterns and landing gaps rather than unconstrained random placement. Speed increases only to a tested cap. A collision ends the run; restart is immediate.

Art: reuse Filas's face, outfit, tattoos, proportions, and lighting; add a skateboard and matching skating, jump, landing, and stumble poses. Existing idle/selection poses are references, not a complete skating animation.

### Freezer: Cold Beats

Approved direction: a 45-second, two-lane rhythm game. Tap left/right pads or keyboard keys when notes reach the strike line. Freezer performs behind the pads; his two ravens react to successful combos. Misses break the combo but do not stop the song.

Goal: finish the track and earn a bronze, silver, or gold grade from timing accuracy. Initial windows and grade thresholds are tuning values, to be tested on phones. Replaying improves accuracy and combo. Use an original loop or a track supplied with permission; no streaming integration required.

Audio clock drives scoring and note positions. Sound starts only after explicit player input and respects settings. Offer clear sound controls and visible beat cues, plus a forgiving practice mode. Test device/audio latency; add an offset calibration if needed.

### Lukáš: Tetřeví poplach

Small top-down Scottish moor with rocks, heather, and fog. Tap a destination or use arrow keys to move Lukáš. Nearby bushes rustle as a clue. Press a large whistle button or Space within range to flush a hidden grouse; it flies away and counts once. Whistling has a short cooldown, preventing stationary spamming.

Concrete end goal: find and flush eight different grouse, then reach the mountain hut before a 60-second timer ends. Countdown and remaining birds stay visible. Early runs use fixed, reachable hiding places; later variation must preserve solvable routes. Bird count, map size, and time limit are provisional tuning values.

Success score: birds found plus time remaining after reaching the hut. Timeout shows progress and retry. Comic bird reactions carry the joke; there is no shooting. This gives exploration and observation a role distinct from the other games.

Expanded proposed play loop: show one compact clearing from an angled top-down view, with the hut always visible. Lukáš starts at the hut. Several heather patches contain birds; empty patches also exist. Occupied patches periodically rustle, so watching briefly provides reliable information rather than demanding blind guesses. Rocks create short detours. Tap walkable ground to move along a valid path, or steer with arrow keys/WASD; a visible whistle radius communicates how close the player needs to be. A whistle flushes any uncounted bird inside that radius. Its patch then stays visibly empty. Give the whistle a short recovery animation/cooldown, initially around one second.

After the eighth bird, highlight the hut and change the objective to returning there. The clock continues, making the final return part of route planning. Example proposed scoring: 100 points per bird, plus 10 per whole second remaining only on a successful return. A timeout retains the bird score but shows an incomplete mission. These numbers and rules remain proposals pending review and playtesting. Use a fixed introductory layout before adding varied layouts; do not hide essential clues in sound or fog. Additional birds, stamina, and moving hazards are outside the first version.

## Entry and return flow

Proposed home entry: Hry. Add a secondary game action to each barber profile, separate from the booking action. Proposed routes: /hry and /hry/$barberId. Game end screen offers replay, other games, and an optional booking link for the same barber. Closing a game returns to its entry context and preserves selected barber.

No modal automatically interrupts booking. Games require no account. Proposed local records persist on the current browser/device; clearing storage clears those records. Storage failure must leave games playable with in-memory results. No cross-device promise or public leaderboard in the first release.

## MVP+: shared leaderboard

The user wants to revisit browser-only records with a leaderboard shared by all players. Proposed flow: finish a run, choose to submit the score, enter a display name, then see the relevant game's rankings. Submission stays optional. A display name is a label, not a unique or verified identity; duplicate names are possible. Quick login may later support owning a profile and accessing it across devices, but is not yet selected.

Keep rankings separate per game and rules version. Store results behind a replaceable persistence interface so the initial local result screen can later submit to a server without changing game rules. Do not promise that old local scores can become trusted leaderboard entries. Before shipping the shared leaderboard, decide score validation, duplicate-name handling, submission limits, name moderation, and whether guest or signed-in submissions are supported. Login alone does not validate a score.

## Technical approach

Current routes are /, /barbers, and /book. There is no account-registration flow; service selection hands off to Reservio or Instagram. Existing sound settings default off and handle unavailable storage. Reuse that preference policy, while giving the rhythm game its own scheduled audio layer rather than relying on menu sound effects.

Existing React, TypeScript, and TanStack routing can host all three games. Use native accessible page controls and a Canvas 2D playfield. Load each game's code, art, and audio only when opened; initialize browser APIs on the client. Existing Three.js work need not become a dependency of these games.

A small shared shell handles start, pause, resume, retry, sound, controls, result display, local records, and asset loading. Each game owns its own rules and update loop; avoid building a generic game engine. Use elapsed-time simulation with bounded catch-up, predictable collision shapes, and a clean teardown on navigation. Pause on hidden tabs or lost focus; resume via a countdown.

Keep art tied to stable barber IDs. Shared manifests should describe reusable selection art plus game poses, anchor points, and display sizes. Test cutout edges against each game's background: existing Filas SVG/mask assets are approximate silhouettes, not a rigged character.

All Czech UI copy belongs in content/site.json or content/barbers.json. Match industrial steel, chunky retro characters, yellow #fff700 and red #ff2200 accents. Font guidance currently differs between AGENTS.md and DESIGN.md; resolve that discrepancy before any typography changes.

Keep essential controls outside canvas, keyboard-operable with visible focus and comfortable touch targets. Reduced motion disables decorative shake, flashes, and transitions; game motion remains necessary, with an accessible pause and optional slower practice mode. Never capture page keys or touch scrolling outside the active playfield.

## Delivery sequence and acceptance

1. Freezer direction is settled. Review Lukáš's expanded loop, reward details, and remaining entry-flow/game-goal decisions. Confirm shared understanding before implementation.
2. Build Filas first as one complete playable slice: matching poses, fair obstacles, touch/keyboard control, pause, restart, and result. Validate whether it is fun before producing the other games.
3. Create matching Freezer and Lukáš characters, then use them in both selection and games. Build their distinct mechanics within the shared shell.
4. Add approved records/rewards and game entry points. Validate booking links and return state.
5. Test desktop plus real iOS/Android browsers: input, frame timing, audio latency, orientation/resizing, sound off, hidden tabs, reduced motion, blocked storage, failed assets, and repeated route entry/exit. Check build, types, and lint. Add focused logic tests for obstacle reachability/collisions, rhythm scoring, and counting each grouse only once.

Largest uncertainty: producing coherent movement frames and tuning controls/audio on phones. Server-backed competitions or real rewards would add identity, score validation, and reward fulfilment work, and should be scoped separately.

## Technical references

- [MDN Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API): 2D game rendering.
- [MDN Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices): explicit audio activation and scheduling.
- [W3C Web Audio specification](https://www.w3.org/TR/webaudio-1.0/): audio timing and latency considerations.

## Filas implementation — 2026-09-18

The first game is implemented at `/hry/filas`, with optional links from the home menu and Filas's card. The return link preserves Filas selection when entered from his card. Czech copy lives in `content/site.json`.

Implemented: a 30-second route, voluntary endless continuation, keyboard/tap/button jumps, ground crates, overhead signs, fixed-step physics, authored safe spacing, pause/resume countdown, automatic pause on lost focus/hidden tabs/resizing, retry, optional booking link, and a browser-local distance record with an in-memory fallback. Sound respects the existing preference. No shared leaderboard or badge collection is implemented yet.

Art uses the `filas-kickflip.png` atlas, `filas-deck.png` board print and `filas-pause.png` portrait, delivered through the optimized artwork manifest. The street background is drawn in Canvas 2D. The game headings use the requested self-hosted TT Octosquares font.

Validation: production build and prerender, TypeScript, lint, and seven focused engine tests. Tests cover ground/overhead collisions, landing and rejected air jumps, pause freezing, crash freezing, and complete route plus extended endless runs at three playfield widths. Browser checks cover desktop/390px layout, loading the character, starting, a collision result, retained record, pause/resume, keyboard input, and entry/return links. Real iOS/Android hardware testing remains a follow-up.

### Filas arrival refinement

The skateboard now has a black deck and white wheels. A Canvas storefront based on the user's exterior photo appears at the end of the route: arched transom, grey double glass doors, red-lit interior, yellow BARBER ROOM neon, circular handles, and a projecting white sign. Filas decelerates during the final four seconds and stops at the doorway at 30 seconds. The approach is obstacle-free, and the victory controls appear below the canvas so the shop stays visible. Endless mode lets him ride away again. Eight engine tests originally covered arrival and continued endless play; the arrival artwork was also visually checked in the browser.

### Progressive difficulty

Obstacle spawn intervals tighten from 2.5 seconds toward 1.55 seconds during the shop route, with small authored spacing variations. The clear final approach remains intact. Endless mode continues from 260 pixels/second toward a 400 pixels/second ceiling, while intervals approach a 1.1-second minimum. Both ramps are gradual; the minimum interval exceeds the jump duration. The departing shop follows the new endless travel curve. Nine tests pass, including simulated full routes followed by 15-minute endless runs at 440, 800, and 1200 logical pixels.

### Timing challenge refinement

Supersedes the earlier ramp values: route speed now rises from 200 to 320 pixels/second before the four-second arrival slowdown. Endless mode starts at 320 and approaches 440, with a 100-second ramp time constant. Spawn intervals tighten from 2.2 to 1.0 seconds on the route, then toward 0.9 seconds in endless, plus small spacing variations. Repeated crate–sign–crate groups replace adjacent signs; every interior sign has a crate before and after it. Full-route and 15-minute endless simulations remain survivable across three widths and assert this ordering. The sign photograph's lower-right obstruction is covered in the renderer with matching pale white, preserving the original lettering.

### Run variety and kickflip

Each new run receives a new random seed. Seeded obstacle generation varies crate/sign groups and spacing, while preserving the minimum gap, disallowing adjacent signs, and bounding consecutive crates. Regression simulations cover four seeds across three widths, through arrival plus 15 minutes of endless play. Skyline and frontage positions now use persistent world tile indices instead of restarting building identity at each scrolling wrap. The existing street palette, storefront, and sign artwork remain intact. A jump adds one long-axis skateboard flip, with a visible underside and wheels returning below the deck by landing; reduced motion suppresses the cosmetic flip. Browser verification of the skyline wrap detected no large pixel changes across the boundary.

### Tight obstacle groups

After a short opening, most spawns create a complete crate–sign–crate group. The sign follows the first crate by a speed-adjusted 0.66-second gap, tightening toward 0.62 seconds; the next crate follows the sign's full hitbox length plus a short launch window. Group spacing accounts for travel acceleration and retains recovery space between groups. Negative timing tests confirm early and late jumps actually collide with signs, while four seeded routes at three widths remain survivable through 15-minute endless runs. Twenty tests pass. The sign now uses a cleaned full-face asset without corner patches.

### Landing, kickflip and caller update — 22 October 2026

The landing sequence omits the tallest upright sprite (frame 7), recovering through frames 6, 8 and 9 into the riding pose. A regression check measures the delivered atlas: grounded feet keep their baseline and recovery never overshoots riding height. The board rises level, pops about the rear foot, flips once after the flick, then levels and returns beneath the feet for landing. Board, trucks, wheels and the supplied skull print share one rigid projection. Motion references: the supplied pose sequence and [Spartwoo_3D_ARTIST's kickflip animation](https://sketchfab.com/3d-models/kickflip-animation-skateboard-b45d0f6b242f48999808208982461989).

Pause uses the updated caller portrait and the exact Czech quote “Už jsi tam měl bejt 4 minuty ty magore!” beneath “DĚLEEEJ!”, without the old caller label. The production artwork manifest includes the new portrait and the original skull image. Reduced motion keeps the rider/board steady, while pause freezes the trick clock and resumes via the countdown. Validation: 61 unit tests, TypeScript, lint, production build, and desktop/mobile browser checks for jump, reduced motion, visible deck print, asset retry, and pause/resume.

### Thirty-second base route — 22 October 2026

The base route now lasts 30 active seconds, following the existing three-second countdown. The opening singles last 3.5 seconds, the 200–320 pixels/second speed ramp ends at 18 seconds, cruising continues until 26, and the four-second shop approach finishes at 30. New groups stop spawning at 20 seconds; the longest groups stop six seconds earlier so they have time to clear the playfield. Shop positioning integrates the ramp, cruising stretch and final slowdown, and endless acceleration starts relative to the new goal. Timer, progress, pause display, Czech instructions and page description use the shorter duration.

Validation: 63 unit tests and 14 focused desktop/mobile browser checks pass. Four seeds at each of three playfield widths complete the route and continue through 15 minutes of endless play. The shop-travel regression checks its movement against the route speed across acceleration, cruising and the final slowdown. A browser autoplayer drives the real input handler from rendered obstacles, verifies the shop doorway reaches the rider at the 30-second finish, and continues into endless mode.

Filas and the main settings now share `SoundSwitch` and its mechanical-rocker styles. The game keeps an explicit sound label, on/off text, keyboard control, saved preference and immediate feedback when enabling sound. Mobile places the switch on its own row. Browser coverage compares both rockers, verifies preference transfer, keyboard toggling and persistence, and checks that delayed audio loads cannot play after muting.
