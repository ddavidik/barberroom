# Barber Room design system

This is the single reference for implementation; illustration colors belong to each game, application controls share these rules. See `docs/roster-stage-design.md` for the room composition and `HERO-ARTWORK.md` for active artwork sources.

## Evidence and decisions

Observed: home/roster dark corrugated steel, Nunito 200 neon wordmark, Chakra Petch 700 UI, Octosquares 800 game titles. Services currently use light steel. Normalize to the home/roster scene and Octosquares 800 headings as required by AGENTS. Preserve Nunito 200 logo and system body. This resolves the old light-mode instruction using the user's service-page alignment request.

## Tokens

| Role           | Value                                       |
| -------------- | ------------------------------------------- |
| Scene          | #080a08                                     |
| Steel folds    | #555953, #858982, #343932, #292e28, #60655d |
| Panel          | #141715                                     |
| Panel border   | #444944                                     |
| Primary text   | #f1f1e7                                     |
| Secondary text | #b8bfb4                                     |
| Action / focus | #fff700                                     |
| Glow           | #ff2200                                     |
| Tube core      | #fffbc1                                     |
| Spacing        | 4, 8, 12, 16, 24, 32, 48px                  |
| Border / focus | 1px / 2px with 4px offset                   |
| Radius         | 0 (industrial square geometry)              |
| Handoff        | 900ms; reduced motion bypasses              |
| Interaction    | 160ms; ease-out                             |

CSS custom properties own the palette. No new yellow shades for application controls. Glow supplements contrast; it never conveys state alone.

## Typography

Headings, menu and emphatic controls: self-hosted TT Octosquares Trial, weight 800, normal style. License stays with the supplied font; do not subset/re-encode without confirming permission. `font-display: swap`; reserve size with a system fallback. Body: system-ui 400, 16px minimum for reading. Metadata may use 12–14px. Wordmark: Nunito 200, line-height .92, clamp(3.8rem, 8vw, 7rem), neon core/glow. Wordmark casing from JSON. Screen heading: clamp(1.5rem, 4vw, 3rem), line-height 1.1. Body line-height 1.6. Avoid all-uppercase paragraphs.

## Scene and layout

One scene primitive owns steel + downward fade to #080a08. Layer order: scene, steel (noninteractive), content, transient handoff; fixed logo above content. Home, roster, services and game chrome use this primitive. Illustration backgrounds stay within canvases/portraits. No `body:has` color patch. Logo has explicit intrinsic dimensions, light contrast and a 44px minimum link target.

Content max-width 1280px, centered. Desktop gutter 32px, mobile 20px. Flow top padding 96px accommodates fixed logo, bottom 32px; mobile roster uses 88px top padding. Mobile breakpoint 640px; roster stage and profile sit side by side from 900px. Biography starts collapsed at every viewport size. Short/landscape pages scroll; no viewport-locked content. 200% zoom must retain controls and reading order.

## Shared patterns

Actions use native links for navigation and buttons for state. Primary booking/service buttons: neon yellow fill with dark text; secondary action buttons: transparent dark surface, light text, border. Navigation back actions are borderless Octosquares 800 text with a shared stepped arrow, muted at rest and yellow on hover/focus. Menu links transparent, yellow hover/pressed/focus, 44px minimum. Every interactive control has immediate 2px yellow focus outline. Disabled uses native disabled, clear muted contrast, no motion/sound. Hover never changes keyboard destination.

Booking progress: existing three numbered steps, semantic list and aria-current=step; previous step a real link. Muted text remains readable on steel. Services: same scene, progress, heading, spacing and logo as roster; identity compact on mobile; dark bordered rows with actual provider names from domain data.

Roster: one static, square room stage replaces the three tilted cards. A compact name/photo selector owns selection: yellow border, yellow underline and aria-pressed identify the active barber. No visible `Vybrat` / `Vybráno` badges. Stage is a labelled image, not a button; its accessible name is the selected barber's name. Only the selected profile mounts. Shared room is barber-room-stage-v4, with straight floor grout lines in consistent perspective. Original tall room artwork is delivered uncropped; the square display uses cover with object-position 50% 46% to retain neon, chairs and floor. Full-body character layers contain without distortion at left 3%, bottom 10%, width 66%, height 76%. Ground shadow sits at bottom 11% (Freezer 10%) to compensate for transparent source padding. At 640px and below, selector, stage and profile stack compactly; selected booking action comes before optional biography/game and stays visible at 390×844.

Disclosure: dark square panel with a thin muted border that stays muted on hover and expansion, full-width toggle, yellow 16px Octosquares 800 label and plus/minus icon. Personal labels are `Poznej Filase`, `Poznej Lukáše` and `Poznej Freezera`, with a short 16px bio preview when closed; copy lives in barber JSON. The preview is part of the clickable toggle and its accessible description, while the accessible name stays the personal label. Expanded content replaces the preview without duplication. Biography starts collapsed; owner retains user choice across selection and viewport changes. Body copy is 16px; skill tagline is 18px on desktop and 16px on mobile. Instagram handles have an 18px monochrome outline icon in one 44px-minimum link row, turning yellow on hover/focus. Game link is a quieter 14px secondary action. Content hidden/inert when collapsed. No fake summary parsing.

Game chrome: shared scene, header/back link, loading/retry and result presentation. Each engine retains its rules/art palette. Native controls at least 44×44px. Ready/paused/done do not run continuous frames; render on changes. Sound starts only after an enabled gesture. Preference overrides late async work.

## Motion and assets

Reduced motion removes decorative animation and bypasses handoff. Animation must not block booking. Always render a primary booking link without JavaScript. Ordinary internal/external click may use 900ms feedback; modified and middle clicks remain native. Timers cancel on unmount.

Build-generated responsive WebP artwork, measured sizes, explicit dimensions, selected LCP eager/high priority. Each barber uses one resting pose. Retain the source art needed by the asset build. Initial roster target under 1MB. Fonts preload only where used; no unused heading families. No runtime image library.

## Acceptance examples

Default: muted menu on steel. Hover: yellow label only. Focus: yellow outline independent of razors. Selected: yellow border and underline on pressed name/photo selector. Selector supports ArrowLeft / ArrowRight with wraparound, Home and End; focus follows selection without scrolling. Disabled: muted disabled control. Expanded biography: explicit toggle announces true and owns content ID. Native booking links and JavaScript-free booking routes remain available. At 320×568, 390×844, 430×932, landscape and 200% zoom: no horizontal overflow, booking reachable, short screens scroll. Services consume these rules without selecting a new design.

Font delivery: Nunito wordmark is small and preloaded only on the landing page. Octosquares is loaded after the first painted frame; system heading fallback remains readable until it arrives. Original trial font bytes are preserved pending license confirmation; no unauthorized conversion/subsetting. Glyph styling remains 800 across the interface.

Roster motion: each barber keeps one resting pose, including after selection. Entry uses a brief 280ms arrival; reduced motion bypasses the entry animation. No continuous idle/pose loop on a cold page. Room delivery retains the original tall composition; display framing belongs to CSS.

## Doom-era control refinement — approved 22 October 2026

Preserve the desktop main menu, neon wordmark, paired razor markers, steel scene and existing palette. Supporting controls should feel like a worn 1990s game interface. Physical bevels belong to the in-game sound rocker. About and location use a soft dark wash over the steel scene with the expanded barber biography's text layout; settings remain unframed.

The title screen offers a prominent yellow arcade-text `Vybrat barbera` link directly to the roster and a `Vstoupit do menu` button around 15–20% smaller in type. Both use the arcade option family. The paired razors mark booking at rest, then fade and slide to the menu option on hover or keyboard focus, respecting reduced motion. Menu entry retains a 44px minimum touch target. The internal booking link has no external-navigation arrow. On mobile, main-menu rows are 48px high with no inter-row gap, and controls use automatic vertical margins to sit lower in the available space between the wordmark and footer. On short screens, those margins collapse so the menu remains in normal document flow.

The corner home emblem uses the original supplied logo asset, unchanged, enlarged to a 96px image box on desktop and 80px on mobile (including the source image's transparent padding). Never redraw or replace the logo. Preserve the neon title as its separate brand role. All pages reserve space above content for the emblem.

Information-panel utility buttons use Octosquares 600 without text shadow. Mobile buttons use 13px labels with 16px vertical and 22px horizontal padding. About and location copy use system body text, 1.6 line-height, primary text color, a subtle black text shadow and 12px paragraph spacing. About uses 18px on desktop and 16px on mobile; location stays at 16px. The shared information column stays at 560px maximum; its panel fills the available width, with the page's 20px mobile outer gutter. Headings and the main menu retain their established weight.

About and location use a 65% dark wash with 24px feathering, extending 16px beyond the content container. Steel stays sharp beneath the wash. Both keep their large, centered section headings and the same neon wordmark size as the main menu. The controls no longer absorb spare vertical space above the section. The body has 32px padding on desktop and 24px on mobile. Body and primary action have a 24px gap. The reservation and map buttons are centered and share a 20px line box, giving both a 48px height on desktop and 52px on mobile. Titles are real headings, with no toggle, plus/minus icon or expanded state. The menu return stays outside the panel. About's opening sentence uses the Octosquares heading font at weight 800 and uses 24px on desktop and 20px on mobile and types in with 45ms character steps in the normal body color and no cursor (about one second total). Preserve full text space throughout, render all remaining copy and booking controls immediately, and expose the complete opening sentence to screen readers without live announcements. The accent uses local component state and plays once whenever the About page mounts, including after a reload or return visit. Reduced motion and JavaScript-free rendering show the complete static text.

Information screens put their heading before content and their `Zpět do menu` action after it. The `Hry` menu shares their large centered yellow heading. Booking and games use the same borderless back-action family with destination-specific labels. Game-menu and settings up/down navigation includes the return action. Focus moves without scrolling the page to the control.

Settings use two aligned Doom-style label/value rows: `Jazyk` and `Zvuk`, with the current value aligned right in Octosquares 800. Czech is the current language; The single `English soon` label stays on one line until translation exists. The full sound row is a real accessible switch with `aria-checked`, paired razor markers on hover/focus and explicit `ZAP.` / `VYP.` text. Click, Enter and Space toggle sound; left turns it off and right turns it on. Up/down cycles between the sound row and menu return. Preserve saved preference, default mute and reduced-motion behavior. The mechanical rocker remains in game controls. All interface copy remains in content JSON.

UI sound uses the version-pinned button-sounds 1.0.2 CDN assets through Web Audio: PS5 double for select/confirm, SD squelchy for back and guitar on/off for switches and disclosures. Play one randomized 190ms down sample per activation, never the full sprite. Sound defaults off and persists locally. Only an explicit mute gesture plays its short guitar-off acknowledgement; mute cancels active sounds and invalidates pending gestures. Failed loads retry on later gestures. The booking portal retains its local glitch sound.
