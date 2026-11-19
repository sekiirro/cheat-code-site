# CHEAT CODE frontend craft direction

## Working direction

Refine the existing CHEAT CODE portal rather than replacing its visual identity. Keep the black and silver composition, full-bleed portal media, founder credits, glass package cards, the visible English/Arabic links on mobile, and all current route and purchase behavior.

The most important responsive correction is the phone home screen: keep the whole headline, copy, and primary action on a stable black reading surface, then let the doorway scene emerge below them through a soft vertical blend. Keep the desktop left-copy/right-portal composition.

## Design DNA

- Surface: near-black `#050505`; primary text `#f7f7f7`; muted text `#a7a6a6`; fine dividers `rgb(255 255 255 / .18)`; neutral silver glass. The baseline phone screenshot was measured deterministically and is recorded at `audit/design-dna-home-ar-mobile.json`. Its warm charcoal pixels belong to the video image, not the interface palette.
- English: locally hosted Manrope for UI/body and Inter Variable for the CHEAT CODE display wordmark.
- Arabic: Thmanyah Sans for controls and UI; Thmanyah Serif Display for headings; Thmanyah Serif Text for long reading copy. No Palestine font is used.
- Spacing: 4px base with 8/12/16/20/24/32/40/48/64px steps. Readable content stays constrained; repeated cards align to consistent gutters.
- Shape: full pill for primary actions; 18–22px for controls and answer cards; 28–34px for glass package cards; fine silver borders.
- Breakpoints: 360px for the narrow-phone refinement, 767px for the phone/tablet composition, 1023px for tablet spacing. Verify at 320/360/390/430/768px plus desktop.
- Motion: durations 320ms header, 140ms press, 180ms hover, 260ms question, 280ms route, 560ms hero, and 60ms stagger. Use the existing project ease `cubic-bezier(.22, 1, .36, 1)`. CSS owns simple color/press states; Motion for React owns route/hero/question/list/accordion transitions. The About DNA sequence keeps its current requestAnimationFrame scrub and guarded media seeking as its sole scroll owner.

## Motion choreography

1. Header and brand settle in once.
2. Home headline, support copy, action, and founder credit enter as whole elements, preserving Arabic joining and real DOM text.
3. Route changes use a short opacity-only enter so the header stays stable and the next route is immediately available.
4. Questionnaire panels move a short distance in the logical forward/back direction; controls lock until the next panel finishes entering.
5. Recommendation and package cards reveal in a short, non-blocking stagger.
6. The handbook picker and FAQ answers animate their disclosure state with visible expanded semantics and preserved focus.
7. Reduced-motion preferences remove spatial travel and shorten fades. The existing media pause control remains available.

## Explicit resolutions

- UI/UX Pro Max generated a warm/white preset with gold and Playfair. That preset conflicts with the approved portal identity and latest Thmanyah typography, so it was used as a hierarchy/usability checklist only; its palette and font suggestions were not adopted.
- Older design notes that name Noto Sans Arabic are superseded by the later owner instruction requiring Thmanyah throughout Arabic UI.
- No GSAP, Three.js, Remotion, Motion+, or second animation runtime is added. The existing About timeline already owns its scrub behavior.
- The recommendation engine, catalog IDs, questionnaire answers, selected program/package/handbook, pricing, WhatsApp draft, Baki language mapping, and locale persistence remain product-owned behavior.

This is the implementation checkpoint for this pass; it does not wait for another approval.
