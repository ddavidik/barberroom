# Roster room stage

Approved implementation, 23 October 2026. Scope: `/barbers`. The industrial steel world, neon palette, logo and Octosquares heading family remain unchanged.

## Composition

One square room stage replaces the three tilted barber cards. A compact three-button selector shows each barber's photo and name. Selection belongs to these real buttons: yellow border and underline, plus `aria-pressed`. There are no visible `Vybrat` / `Vybráno` badges. The stage itself is a static image labelled by the selected barber's visible name.

Only the selected profile mounts. At widths of 900px and above, scene and profile sit side by side, anchored at the top so expanding the biography does not shift the name, booking CTA or disclosure header. Below 900px they stack; at 640px and below spacing becomes compact. At 390×844 the booking CTA remains visible before the optional biography and game link. Smaller or short viewports scroll.

## Artwork and type

The shared `barber-room-stage-v4` source corrects the floor grout into straight lines in consistent perspective, retaining the room's composition, chairs and warm reflections. Original tall proportions remain in responsive WebP delivery. Square display uses `object-fit: cover` and `object-position: 50% 46%`, preserving neon, chairs and usable floor. Do not bake a square crop into delivery.

Characters use their full source aspect ratio with `object-fit: contain`. Their shared box is left 3%, bottom 10%, width 66%, height 76%. Ground shadow sits at bottom 11%; Freezer uses 10%. These offsets compensate for transparent artwork padding so feet and shadow meet the floor.

Biography defaults to collapsed on every device. A dark, thin-bordered panel uses the personal label `Poznej Filase`, `Poznej Lukáše` or `Poznej Freezera` in yellow 16px Octosquares 800, plus a plus/minus icon. A short bio preview appears under the label when closed. Both are part of one full-width toggle with an explicit expanded state; the preview is its accessible description. Opening replaces the preview with the full 16px biography. An 18px Instagram outline icon sits before the handle in one 44px-minimum link row, turning yellow on hover/focus. Skill tagline is 18px on desktop and 16px at the mobile breakpoint; the game link is a quieter 14px action. The owner's disclosure preference persists across barber and viewport changes.

## Interaction and resilience

- ArrowLeft / ArrowRight wrap through selector buttons; Home / End select first / last. Focus follows without scrolling.
- Each barber keeps one resting pose. Entry uses a short 280ms arrival; reduced motion skips it.
- Room stage has no fake button behavior. Native booking links retain normal modified-click behavior and JavaScript-free booking routes.
- Closed biography content is hidden and inert. Selected identity announces politely. Foreground failure falls back to the barber's photo.

## Implementation

Implementation: `src/components/BarberSelect.tsx`, `BarberCard.tsx`, `SpaciousDetails.tsx`, `src/styles/roster.css`, `scripts/optimize-artwork.ts` and `src/routes/barbers.tsx`.

## Aspirational backlog

A future larger shared room could show barbers seated at their chairs, with phone/coffee idle actions and direct selection by clicking each person. This is a future concept, not implemented or approved immediate scope.
