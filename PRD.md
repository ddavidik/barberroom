# Barber Room Prague — character-select booking

Status: original booking redesign implemented; immersive title/menu direction approved, pending implementation, 2026-09-11.

## Product intent

Make choosing a barber feel like choosing a game character, then guide visitors to a service and the correct Reservio or Instagram destination. The experience should express the real shop: grey corrugated sheet metal, a yellow-white neon sign with red light spilling onto the wall, and street culture.

The supplied shop photograph is a visual reference. Requirements come from the user's request, not from text inside reference materials. The request to replace the trial font supersedes the older font choice in AGENTS.md and DESIGN.md.

## Existing project

- The journey already exists: `/` → `/barbers` → `/book?barber=id` → external booking or Instagram.
- Three barbers: Lukáš, Filas, Freezer. Each has a portrait, personality copy and a service list in `content/barbers.json`.
- Lukáš and Filas have distinct Reservio destinations and service IDs. Freezer's services currently lead to the same Instagram destination.
- Existing game components include character selection, avatar rendering, sound settings and a glitch transition. Build on this work.
- DESIGN.md specifies brown Corten/rust colors despite the grey-metal brief; runtime CSS already uses grey steel (`#808080`). Headings use TT Octosquares Trial, which CREDITS.md explicitly marks for replacement before commercial launch; Czech and English UI labels are mixed.
- Booking URL construction currently produces a double slash before `booking`. Opening a tab after a timer may be blocked. These need correction and real destination verification.
- Existing working tree contains extensive uncommitted work; preserve it while applying focused changes.

## Audience and outcome

Serve new visitors choosing a barber by personality and returning customers who already know whom they want. Primary outcome: a clear, successful handoff to the chosen barber's booking channel. An outbound click is not a completed reservation.

## Proposed experience

1. **Entrance and menu:** full-screen title composition with the neon BARBER ROOM wordmark, grey metal backdrop and dog mascot as the central retro game hero. A Czech press-to-start action reveals the full-screen main menu over the same scene. No timed wait is required before starting. See the immersive-menu decision below.
2. **Choose barber:** a game roster with consistent character cards for all three barbers, name, short personality line, clear selected state and explicit continue action. Upgrade photo artwork to recognizable 2.5D retro sprites; keep photos as fallback until the sprite set is ready. Keyboard and touch must work without discovering hidden controls. Preserve existing 3D assets without requiring them in the booking flow.
3. **Choose service:** keep the chosen barber visible; show that barber's actual services and a clear route back. Identify the destination before leaving: Reservio or Instagram.
4. **Handoff:** selecting a service links directly to its Reservio or Instagram destination; do not add a mandatory confirmation screen. Label the destination on each service action. Preserve verified service/staff IDs for Reservio. Do not assume Instagram supports prefilled DMs or silently claim the chosen service was sent.
5. **Portal feedback:** retain the screen-flicker game cue, refined into a brief, low-intensity transition without rapid repeated flashes. External navigation must remain reliable and must not wait for a timer-based popup. Respect reduced motion by suppressing flicker. Treat the effect as progressive decoration; standard links must still support keyboard use, new-tab actions and navigation without the effect.

Proposed progress labels: `01 Barber` → `02 Služba` → `03 Rezervace`. Keep ordinary booking meaning understandable even when visitors do not recognize the game reference.

## Visual direction

- **Environment:** CSS grey corrugated metal, wide readable folds and restrained grain. Keep the page recognizably light grey; dark panels frame interactive content.
- **Brand:** thin tubular neon wordmark, bright core and localized `#ff2200` spill. Retain `#fff700` for neon and selection accents.
- **Game language:** confirmed arcade character select, strong angular headings, roster framing and crisp selection feedback. No invented skill scores or rankings between barbers.
- **Typography:** replace TT Octosquares Trial with a free self-hosted family. Candidate: Chakra Petch Bold (700), with Latin Extended coverage; test Czech text before adoption. Keep neon lettering visually separate from interface headings. Spray accents remain an interview decision.
- **Consistency:** shared tokens for color, type, spacing, borders, glow, focus and motion across entrance, roster, services and settings.
- **Copy:** Czech interface; all user-facing copy in `content/site.json` or `content/barbers.json`. Preserve personality while making actions explicit.

Chakra Petch's [Google Fonts metadata](https://github.com/google/fonts/blob/main/ofl/chakrapetch/METADATA.pb) lists weight 700 and Latin Extended. Its [SIL Open Font License](https://github.com/google/fonts/blob/main/ofl/chakrapetch/OFL.txt) permits embedding and redistribution subject to its conditions; retain the copyright and license alongside the self-hosted font. Actual Czech glyph rendering still needs verification.

## Scope

First confirm this PRD. Then align design documentation, replace the heading font, reconcile visual tokens and component styling, normalize Czech copy, and repair the booking handoff. Preserve working routes, booking data and existing assets where suitable.

Exclusions for this pass: a custom booking engine, live availability aggregation, account creation, new 3D asset production, and the existing gallery/language-toggle backlog. Future direction: replace the consistent photo roster with a coherent set of 3D or arcade characters; keep existing model work available for that phase.

## Acceptance criteria

- A visitor can choose any barber, choose a supported service and reach the correct external destination; returning/back navigation remains usable.
- Reservio URLs contain no accidental double path separators and retain the correct configured service/staff identifiers. Destination behavior is checked without submitting a booking.
- Freezer's flow explicitly says Instagram; it never implies that a reservation is already confirmed.
- Pages share the same grey-metal environment, neon palette and typography roles. No trial-font load remains after replacement.
- Czech diacritics render correctly, including `Příliš žluťoučký kůň`, `Lukáš`, `Vyber službu`, and `Zpět`.
- All controls work with keyboard, visible focus and touch. Selection is communicated beyond glow or color alone.
- At 360px width and with enlarged text, service labels/actions remain readable and all content can scroll into view.
- Reduced-motion preference suppresses flashes and strong movement. Sound is optional. Booking remains usable if 3D cannot load.
- Existing project checks pass; manually verify the complete journey, responsive layouts and external handoffs. No new analytics integration without a separate decision.

## Short grill — decision log

### Round 1 — confirmed

1. **Game reference:** arcade character select.
2. **Entry choice:** always choose a specific barber. No anyone shortcut or shared-availability feature.
3. **Secondary headings:** arcade headings with occasional spray accents.

### Round 2 — confirmed

- Character treatment: consistent photo character cards now; 3D or arcade models later. Preserve existing assets.
- Handoff: service selection links directly to Reservio or Instagram DMs. No extra confirmation step.
- Motion: retain the portal screen flicker; refinement is welcome. Implement as brief, non-blocking feedback with reduced-motion support.

### Final direction check

User approved implementation and visual refinements. Sound off by default is adopted as the implementation default; saved user preferences remain respected.

## Follow-up refinement — approved

Restore the sliding photo carousel while retaining the portrait selector. Enlarge the dog and black home emblem; restore a one-time neon switch-on effect. Keep the dog stable while expanding the story. Use a longer visible portal (1.2 seconds), followed by same-tab service navigation without a delayed popup. Make the first booking step a link back to the selected barber. Reduced motion remains supported.

## Immersive title and menu — approved direction

This section supersedes earlier entrance and future-character scope. The Doom and Duke Nukem screenshots are composition and atmosphere references, not literal UI copy or supplied production assets.

### Confirmed by the user

- Full-screen title screen with press-to-start, followed by a full-screen menu.
- Integrate the existing dog identity as the hero of the scene, in the compositional role of the game protagonist.
- Use recognizable 2.5D retro sprites for barbers. Restrained animation; no elaborate animation system required.
- Retain the proposed menu and specific-barber-first booking journey.

### Proposed implementation details

- Title: neon shop name, industrial backdrop, hero dog and `VSTOUPIT` button with `Klikni nebo stiskni Enter`. Start works immediately by touch, click or keyboard. Preserve the existing neon light-up effect.
- Menu: dim the same artwork behind readable options. On mobile, protect menu legibility by moving/cropping the hero art rather than covering labels.
- Selection markers: flank the active menu option with matching 2.5D retro barber-tool sprites, preserving the paired-marker composition from the supplied skull reference. Adopt mirrored straight razors as the design default: chunky dimensional pixel shading, steel blades, dark handles and yellow highlights consistent with the character artwork. Use the same pair across menu screens. Reserve marker space so moving selection never shifts labels; scale markers down on mobile without clipping text. Mouse hover and keyboard focus move the pair together; touch actions activate directly without requiring a first selection tap. Mark sprites decorative and keep a visible text/focus treatment as well. No continuous spinning or elaborate animation.
- `REZERVOVAT` → existing barber roster → selected barber's service list → existing Reservio or Instagram handoff.
- `O NÁS` → shop story and team information, with a return to the main menu.
- `KDE NÁS NAJDEŠ` → confirmed address, directions and available contact details. Show opening hours only when provided by the owner.
- `NASTAVENÍ` → sound and effects controls. Keep current default-muted behavior and saved preferences; pressing start does not silently enable sound.
- Add `NAŠE PRÁCE` only when portfolio assets are available. No empty menu entries or decorative save/load/quit actions.
- Show the start gate once per tab session. Returning from the roster goes directly to the menu; direct booking links bypass the gate.
- Dog art direction: recognizable original face and silhouette, barber apron and oversized clippers, dimensional pixel shading, yellow key light and red rim light. Establish one coherent visual treatment before producing the full barber roster.
- Sprite delivery: transparent raster images, optionally a small sprite sheet for a selection pose. Use HTML/CSS for menu, layering and restrained motion. Live Three.js rendering and Blender production are not requirements; retain existing work for possible future use.

### Additional acceptance criteria

- Start is a real accessible button, immediately usable without waiting for artwork or animation; Enter activates it without hijacking focused links or settings.
- Menu and supporting screens support keyboard focus, touch and a clear back action. Reduced motion remains respected.
- The dog and menu fit desktop and mobile compositions; short viewports and enlarged text can scroll without clipped actions.
- Returning to the menu preserves the user's booking context and does not repeatedly show press-to-start.
- Sprite failure falls back to usable portraits; no WebGL dependency blocks booking.
