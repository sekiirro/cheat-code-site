# CHEAT CODE — local implementation

Standalone React + TypeScript + Vite application in this `site` folder. YBS System, YBS Mobile and remote services are untouched. No publication, deployment, payment or messages were performed.

## Run

```powershell
npm install
npm run dev
```

Local URL: **http://127.0.0.1:5178/**

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Browser tests require a Playwright Chromium installation (`npx playwright install chromium`). An existing compatible Chromium executable can be selected through `CHEAT_TEST_CHROMIUM`. Tests never open WhatsApp or send messages; they inspect and decode the generated URL locally.

## Implemented

- Portal Home, About scroll scrub/reveals, numbered FAQ, 17-question quiz, deterministic recommendations, split selection, Plus/Pro/Max pricing, Pro book selection, review and explicit WhatsApp draft.
- Complete checked-in English / Egyptian Arabic dictionaries and FAQ/book content; RTL layout and direction-specific media. Locale changes retain step, answers and selections.
- Numeric normalization including Arabic/Persian digits, inline validation, unusual measurement confirmation, under-18/pain review states and no-match states.
- Pure eligibility engine: tier, schedule, time cap, equipment, library and paired focus filters; leg-distribution ranking; stable family deduplication; up to three actual compatible entries. EOD explicitly means seven sessions in fourteen days, with alternating 3/4 weeks and a fourteen-day preview.
- Confirmed prices 300/500/1000 EGP and access terms 3/6/12 months. Pro requires one book; Max includes five; Plus includes none. No fabricated prices, testimonials, follow-up, billing recurrence or app feature claims.
- Session-storage draft, matching-change invalidation, catalog/variant version checks, selection snapshot, clear answers and copy-message fallback. No visitor backend, trackers or analytics transmission.
- Route-scoped media, held questionnaire pose, neutral pricing boomerang, direct guarded About seeks, hidden-tab pause, visible motion control, reduced-motion posters/static founder text, keyboard controls and focus feedback.

## Inventory boundary

No coach-reviewed paid programs, per-program session estimates, equipment inventories or handbook files were supplied. `src/catalog.ts` therefore exports an **empty real inventory**. `src/fixtures.ts` contains hand-authored development data only, used when Vite is in development mode. Results, pricing and review show a development notice; draft messages also identify a local test inquiry. Production builds cannot recommend these fixtures.

The fixture session summaries and estimates exist to exercise the engine, not to advertise deliverable plans. There is no fake third result for women or other sparse matches. An empty production catalog presents availability/contact guidance.

Before any public sales: supply real program deliverables and reviewed metadata, the five handbook files/rights, nutrition intake and turnaround, payment/delivery/usage/renewal/refund policies, approved privacy terms, bios, media rights and a verified existing-app feature/access audit. The app itself is not rebuilt or connected. The interim bolt and source shoe markings need brand review.

## Evidence

- [Asset mapping](ASSET-MAPPING.md), including the four filename/placement discrepancies.
- [Screenshot gallery](audit/gallery.html): Home, Quiz, Results, Pricing, About, FAQ and Review, in English/Arabic desktop/mobile, plus long-choice and founder captures.
- Browser results: `audit/browser-report/index.html` after `npm run test:e2e`.
- [Verification notes](VERIFICATION.md).

Physical Android Chrome, iOS Safari, actual OS keyboard behavior and real WhatsApp URL limits require device testing. Local browser simulations are not claims of device fulfillment, accessibility certification or production performance. This task is local-only.
