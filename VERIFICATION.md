# Local verification — 16 October 2026

## Commands and outcomes

- `npm run build`: passed; TypeScript strict checking plus Vite production build.
- `npm run typecheck`: passed independently.
- `npm test`: 29 independent product tests passed.
- Playwright Chromium: full English and Arabic journeys on 1440×900 desktop and 390×844 mobile passed, using the actual development server and media.
- Home and screenshot gallery HTTP readiness: 200.
- Production JavaScript was searched for `DEV-M-A`; no fixture identifier found. Real inventory is empty and development fixture notices are mandatory in local result/purchase views.

## Browser checks performed

1. Four complete journeys: Home → all 17 questions → three compatible fixture results → split → Pro pricing → required handbook → review → consent → inspect decoded WhatsApp destination and full draft. No WhatsApp page was opened; no message was sent.
2. Both locales: document language/direction, Arabic digit entry, persistent answers on refresh, mid-question locale switching without losing progress or resetting selections, required field and handbook errors.
3. Screenshots of Home, Questionnaire (short and long choices), Results, Pricing, Review, About and FAQ, in both languages and both viewport sizes. Also the final About founder reveal. Original screenshots are in `audit/screenshots`; `audit/gallery.html` provides clickable images.
4. Responsive overflow checks on representative routes at 320, 390, 768, 1440 and 1487 pixels wide. Short landscape 844×390 checked. Long-name input and long translated choices exercised.
5. Keyboard-only journey: every question answered, split and Plus chosen, review consent checked and the resulting URL inspected. Menu Escape closes and restores toggle focus; skip link remains offscreen until focused.
6. Reduced-motion About exposes all three founder/project sections in normal flow. Video requests were deliberately aborted; Home retained its actual poster and functional CTA.
7. Questionnaire entrance reaches its stable ending pose; a language change holds the direction-correct counterpart rather than replaying the walk. Screenshot capture waits for the entrance to finish and disables transient CSS entrance animation.
8. Pricing traversed forward→reverse→forward twice. Reverse currentTime decreases, normal playback resumes, pause stops playback, and FAQ contains no lingering video.
9. About scrub time responds to scroll, all three sequential paragraphs reveal, and reverse scrolling restores the hero and beginning frame. About uses one requestAnimationFrame loop and no bitmap collection.
10. Hidden-tab handling tested with synthetic visibility events: background playback pauses/resumes, About has zero pending frames while hidden, one while visible, and zero after SPA navigation away. This is lifecycle instrumentation, not a physical browser tab/device endurance test.

## Visual review and fixes

Inspected actual start/middle/end video contact sheets before mapping. Corrected all four rabbit filenames by their visible placement. Reviewed desktop and mobile screenshots, including Arabic RTL. Mobile portal was repositioned below supporting text to avoid white-on-white contrast. Mobile rabbits use a dedicated contained region so the body is visible. Question entrance screenshots were corrected to avoid capturing a partly faded panel. Scroll reset uses native immediate scrolling rather than a long global smooth transition. Fonts are self-hosted.

## Remaining limits

- No physical iOS Safari, Android Chrome or OS keyboard testing; no real-device WhatsApp URL-size test. Copy-full-message and direct-open fallbacks are available. True browser 200% zoom and assistive technology testing were not completed.
- Browser viewport checks are not accessibility certification, measured contrast certification or field performance results. Reverse-seek smoothness depends on decoder/device; supplied cycle endpoints are close, not perfectly identical.
- Media rights, recognizable source footwear/bike markings, interim bolt identity and founder biographies need owner review before any public release.
- No real paid program inventory, handbook deliverables, nutrition fulfillment workflow or verified app capability/access integration supplied. Development fixtures demonstrate the functional funnel and never enter the production catalog.
- Delivery, usage, renewal, refund, privacy and payment policies need approval before public sales. No recurring billing, follow-up, revisions, former prices or unverified app capabilities are advertised.
- No deployment, production backend change, payment or external message.

## Focused visual and scroll corrections — 17 October 2026

- **About DNA scroll diagnosis:** the scroll mapping was already correct: video seek covers progress 0–0.55, hero fade runs 0.55–0.65, and the three founder reveals occupy 0.65–1. The seek guard already allowed one seek at a time and kept the latest target; listeners and pending animation frames were cleaned up. The actual bottleneck was `about.mp4`: 193 frames but only its first frame marked as a keyframe, so each reverse/random seek had to decode forward from the start. Added an all-keyframe VP9 `about-scrub.webm` source with the original MP4 as fallback. The controller now uses passive scroll handling and a single coalesced animation frame with a 55 ms time constant; it stops when settled or hidden and cleans up on route exit. The derivative is 9.24 MB versus 5.55 MB for the MP4; local random-seek decode averaged 33 ms versus 66 ms for the original. Hardware/browser smoothness still varies.
- **Arabic typography:** read the supplied Thmanyah typography guide. Serif Display is assigned to Arabic headings, Serif Text to longer editorial copy, and Sans to UI and continuous copy. The needed WOFF2 faces are embedded in a CSS data-URI chunk and loaded only for Arabic; there are no standalone Thmanyah font URLs. The chunk is 531.63 KB raw / 398.65 KB gzip. Noto Arabic is no longer referenced or selected. The Latin CHEAT CODE wordmark retains the specified Inter styling.
- **Home direction and CTA:** corrected the Arabic flex cross-axis alignment so the title, supporting copy, and single start CTA share the RTL content edge. Home has one CTA; the header does not duplicate it. Quiz entry resumes at the first unanswered question, while Clear resets the draft. Completed sessions suppress start CTAs.
- **Verification:** `npm run typecheck`, `npm test` (29 passed), `npm run build`, and `npm run test:e2e` (11 passed) all pass after these changes. E2E covers English/Arabic desktop and mobile journeys, RTL alignment, CTA count/resumption/reset, About seeking in both directions, reveals, reduced motion, hidden-tab behavior, and route cleanup.
- **Screenshots:** `audit/fixes` contains the before/after home and About screenshots, plus desktop/mobile founder reveals in both locales. The supplied pre-change About capture was Arabic despite its old English filename, so it is now named `before-about-ar-desktop.png`; no pre-change English About capture was present to relabel or reproduce reliably.
