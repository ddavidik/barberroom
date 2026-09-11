# Barber Room — design system

Approved direction: PRD.md. Industrial street arcade, grounded in the real neon sign and grey folded sheet metal.

## Shared visual language

- Light grey steel environment; CSS folded ridges with narrow highlights, shaded returns and subtle horizontal brushed grain. Red spill stays localized around the sign.
- Dark charcoal control panels; neon yellow #fff700 for selection and primary actions, red #ff2200 for restrained spray marks and portal accents.
- Heading face: self-hosted Chakra Petch Bold 700, SIL OFL. Preload the font and use font-display: block to avoid an immediate fallback-font flash. A bounded browser fallback remains available on network failure.
- Wordmark: existing self-hosted Nunito ExtraLight 200, preloaded; warm tube core and localized red glow. No synthetic weight.
- Body: native system sans for compact, readable Czech content. Type roles and colors live in app.css tokens.
- Spacing: 4/8px rhythm, 1200px maximum content width. Square controls, strong selected-state border, restrained corners and no ornamental metrics.

## Page composition

- Entrance: substantial neon sign on exposed metal, followed by a compact dark shop introduction, booking CTA, original dog illustration and location footer.
- Character select: complete three-person photo roster on desktop; three named portrait controls above one selected profile on mobile. All characters have equal visual treatment. No 3D assets load in the current journey.
- Services: selected barber portrait and identity beside the service list on desktop; compact identity above the list on mobile. Content flows vertically without viewport-height clipping.
- Shared header: home identity and settings. Booking progress is visible in selection and service screens.

## Interaction

- Clear hover, focus, pressed and selected states. Native buttons for selection, native links for external destinations. At least 44px touch targets.
- Service links open their actual destination immediately in a new tab; no timer-based window.open. A brief portal effect decorates the source screen without blocking interaction or asserting success.
- Internal barber confirmation uses a 320ms portal beat; reduced motion navigates immediately. No repeated full-screen flashes.
- Sound off by default; retain an explicitly saved preference. Reduced motion removes portal animation and spatial transitions.
- Czech copy in content JSON. No fictitious prices, durations, availability or skill scores.

## Future

Keep existing 3D work intact. A later pass may replace the photo roster with a coherent set of arcade or 3D characters for all barbers.

## Requested refinements

- Larger black home emblem; larger dog on desktop and mobile, in a fixed-size row separate from the expandable story. Entrance fills at least the viewport.
- Neon sign plays one 850ms light-up sequence without the initial flicker. Reduced motion shows the steady sign immediately.
- Photo cards form a sliding perspective carousel with portrait selector, desktop previous/next buttons and touch swipes. Mobile hides the arrow row and overlaps neighboring cards behind the selected card, leaving their edges visible and clickable. Only the selected card exposes profile actions.
- Portal lasts 1.2 seconds. Normal service clicks play the portal then navigate in the same tab; modifier clicks retain native link behavior. Reduced motion navigates immediately. This supersedes the earlier new-tab handoff and 320ms timing.
- The first booking progress step links back and preserves the selected barber.

## Motion and expanded desktop content

Barber confirmation restores the original 900ms stepped glitch: text jitter, red/blue split copies and brief opacity interruptions. It does not use the smooth portal stretch. Service handoff remains 1.2 seconds. Reduced motion skips both.

At 1100px width and 900px height or above, shop details and the selected barber biography default open. Smaller screens default closed; native summaries still allow manual toggling. Inactive barber biographies stay closed.

## Laptop layout and interaction consistency

Desktop shop copy reserves its expanded space so opening or closing it does not move the footer. Content fades/slides over 220ms, with reduced-motion support. The sign section starts the dark content earlier on laptop screens.

Biography visibility is a shared user preference during carousel browsing; changing cards does not reopen a manually closed biography. Arrow controls are removed at all widths; portrait controls and swipe remain. Both handoffs use the same 900ms character glitch. Navigation, disclosure, profile and settings actions use the existing selection/back/confirmation sounds, respecting the sound toggle.
