# Remediation update — 3 October 2026

Shared presentation, asset gates and records now live in `src/games/shared`; engines remain independent. Idle/paused/results no longer run continuous game frames; mute silences a held whistle. Artwork is loaded through the optimized manifest, without changing approved sources, mechanics, scoring or record keys. Run the current test suite for validation; older counts below are historical.

# Lukáš game — new-session handoff

## Implemented — 2026-09-20

Playable at `/hry/lukas`, linked from Hry and Lukáš's barber card. The first-version rules below are implemented: eight unique grouse, 60 seconds, whistle range/cooldown, collision-aware tap paths, keyboard movement, hut return, partial score on timeout and a successful-return time bonus. Record key: `br.lukas.score.v2` (new scoring, previous v1 record retained separately), with session fallback. Pause freezes the simulation; resume uses a fresh countdown. Assets have loading/error/retry states. Sound follows the shared preference; reduced motion keeps visible bird clues.

Approved `public/images/lukas-character.png` is shared by selection and gameplay. A matching whistle-to-mouth frame is `public/images/lukas-whistle.png`. Walking uses a stepped body bob and victory uses a halo; these are sprite effects, not articulated animation. Lukáš's selection stage uses the shared `barber-room-stage-v4.png`. Sprite cropping scales with the loaded image dimensions so optimized variants remain visible.

Implementation: `src/games/lukas/{LukasGame.tsx,engine.ts,renderer.ts}` and `src/routes/hry.lukas.tsx`. Fourteen engine tests cover bird counting, range/cooldown, all-map reachability, collision, normalized movement, full successful runs, deadline/scoring, pause/resume and reset. Existing Filas tests remain passing. Browser checks cover actual tap movement and bird flushing, timeout/retry, responsive controls and pause. Automated browser tool latency prevented a complete uninterrupted browser victory run; the complete route and victory are verified in the simulation tests.

Tuning update: clearing expanded from 720×576 to 864×672 (40% more area), bushes increased from 11 to 24, and walking speed raised from 112 to 152 units/second. Randomized hiding places use the expanded ground. The eight-bird goal and 60-second limit remain; all patches and the complete route pass reachability/time-budget tests. Desktop game view is wider, while the whole clearing remains visible on phones.

Gameplay expansion: eight distinct hiding places shuffle every run (seedable simulation). Two birds hop once to a nearby unoccupied bush before being counted; hopping birds cannot be hit again in the same blast. Holding Space or the whistle button for 1.2 seconds increases range from 76 to 174, with recovery increasing from 1.1 to 2.2 seconds. A single blast earns +100 per extra flushed bird. Three visible bog patches reduce movement to 58% speed for both keyboard and tap movement. One optional golden bird appears 18–22 seconds into the run for 12 seconds and pays +300 once. It never counts toward the required eight. After the eighth bird, dense fog reaches near-whiteout over 2.5 seconds, with drifting banks outside a clear player pocket. A tall yellow hut beacon and return marker remain visible. Reduced motion uses static mist and instant hop presentation with a visible trail.

Live score, charge meter, golden-bird countdown, Czech controls, and pause/cancel handling accompany the changes. Scores keep combo/golden bonuses on timeout, but the return bonus still requires a win. Verification includes 40 seeded complete routes finishing under 55 seconds, unique counting/escape transitions, charge/combo scoring, bonus expiry, and bog speed parity. All 35 tests (including Filas), typecheck, lint and production build pass. Browser checks verify quick Space release and pointer-button whistle, plus desktop and phone layouts; full hold duration is additionally covered by simulation tests.

The remaining sections preserve the original implementation brief for context.

## Request and status

Build the next optional barber game: **Tetřeví poplach** (working title). Its inspiration is Lukáš's real bio: flushing grouse in the Scottish mountains. User likes the concept; the detailed mechanics below are proposed implementation defaults, with numbers to tune through playtesting.

Filas's **Kickflip směna** already works. Main menu → **Hry** contains Filas plus disabled Freezer and Lukáš entries. Enable Lukáš when his game is ready. Games must never be required for registration or booking. Preserve Filas's road, storefront, cleaned graffiti sign, difficulty, and existing menu behavior.

## Proposed first version

- One compact, angled top-down Scottish clearing: hut, rocks, heather, light fog. Hut stays visible.
- Start at the hut. Flush **8 unique grouse**, then return to the hut within **60 seconds**. Counts and time are tuning defaults.
- Occupied heather periodically rustles; empty patches can exist. Essential clues must be visible without sound.
- Phone: tap walkable ground to move along a valid path around rocks. Desktop: arrows/WASD. Avoid getting stuck on obstacles.
- Whistle with Space or a large touch button. Show its effective radius; approximately one-second cooldown. Nearby uncounted birds fly away comically and count once; emptied patches stay visibly empty.
- After all birds, highlight the hut and switch objective to returning. Timer continues. Win requires reaching it before time runs out.
- Proposed score: 100 points per bird, plus 10 per whole second remaining only after a successful return. Timeout keeps partial bird score, marks mission incomplete, and offers retry.
- Begin with one solvable map. Add varied bird placements only when reachability and time budget remain fair. No shooting, enemies, stamina, or moving hazards in the first version.

Purpose: a short personality-driven break built around observation and route planning. Reward: funny bird reactions, a completed mission, score, and personal best; no booking advantage or required reward system.

## Character and visual direction

Lukáš currently has `/images/lukas.jpg`; check `content/barbers.json` for his current portrait and full bio. Create a recognizable character matching Filas's chunky retro/2.5D treatment. Use the same character identity in barber selection and the game. Walking, whistling, and celebration poses are enough; no 3D rig required.

Follow `AGENTS.md`, `DESIGN.md`, and `HERO-ARTWORK.md`. Czech UI copy belongs in `content/site.json` / `content/barbers.json`. Keep the site's industrial/street/graffiti-neon shell; the playfield can evoke Scottish moorland. Respect reduced motion and existing sound settings.

## Implementation map

Stack: React 19, TanStack Start/Router, TypeScript, Vite, Tailwind v4, Bun. Use `bunx`, named arrow exports (route defaults excepted).

Read these existing files before building:

- `src/games/filas/FilasGame.tsx`: canvas lifecycle, native controls, loading/error states, pause/resume countdown, sound, records, navigation.
- `src/games/filas/engine.ts` and `renderer.ts`: separation of simulation and drawing; do not reuse runner physics for the moor game.
- `src/routes/hry.filas.tsx`: game route and `from=home|barbers` entry context.
- `src/routes/index.tsx`: Hry submenu, keyboard navigation, disabled entries.
- `tests/filas-engine.test.ts`: existing simulation-test conventions.
- `docs/barber-minigames-plan.md`: broader plan. Some historical Filas notes are superseded by current code.

Suggested structure: `/hry/lukas`, `src/games/lukas/{LukasGame.tsx,engine.ts,renderer.ts}`. Keep simulation independently testable. Reuse existing UI patterns without forcing both games into one generic engine. Add a Lukáš play link in barber selection if appropriate; preserve entry context when returning. Optional booking link may preselect Lukáš.

Pause on hidden tab/lost window focus; resize safely. Resume via countdown. Clean up animation loops/listeners. Keep touch controls reachable. Filas’s canvas focus border is intentionally disabled for all input modes at the user’s request; native buttons retain their focus styling. Provide asset failure/retry states and storage fallback.

## Records and future scope

First version may use its own versioned local-record key with in-memory fallback. Public cross-player leaderboard remains **MVP+**: optional name after a run, possibly quick login for ownership and cross-device records. Authentication is undecided; a typed name is not verified identity. No backend or account gate needed now. Shared badge collection is not implemented.

Freezer is separate future work: approved 45-second, two-pad rhythm challenge; two ravens react to combos, misses break combos without ending the song, bronze/silver/gold from timing, preferably an original beat supplied by Freezer.

## Verification and completion

Test unique bird counting, whistle range/cooldown, movement and rock collision/path reachability, win only after all birds plus hut return, timeout with no time bonus, pause freezing simulation, and a solvable map/time budget. Check mobile tap movement and controls, desktop keyboard play, retry, sound off, reduced motion, and return navigation. Run relevant tests, typecheck, lint, and build; visually inspect the real game. Do not commit or deploy unless requested.

## Suggested next-session prompt

Implement Lukáš's optional game using `docs/lukas-game-handoff.md`. Treat the proposed rules as first-version defaults and tune for a fair, fun one-minute run. Create his matching character for selection and gameplay, enable his Hry entry, and verify mobile and desktop play. Preserve existing Filas gameplay and artwork.
