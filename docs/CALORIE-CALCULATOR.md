# CHEAT CODE Calorie Calculator

## Route and data handling

The public calculator is `/calorie-calculator`, linked beside **Get Started** on the homepage. It is independent of the workout recommendation, checkout, and account flows. Answers remain in React memory while the app is open; calculator measurements are not written to the workout draft, a profile, analytics, or a remote service. The contact name is requested only after the visitor opens the WhatsApp handoff section.

The WhatsApp action reuses `whatsappUrl()` from `src/purchase.ts`, whose configured destination is `https://wa.me/201015501390`. It creates a prefilled draft from the current answers and unrounded calculation result; it does not navigate or send until the visitor activates the link and presses Send in WhatsApp.

## Body-fat range and image mapping

All 25 selector images are direct copies of the original PNGs from `C:\Users\NEW LAP\Desktop\YBS_Body_Fat_Assets_Review\male` and `female`, stored under `public/assets/body-fat/`. The unrelated `goal-ffmi` artwork is excluded. Source files were verified as 4045 × 3467 RGBA PNGs with transparency (alpha values include both 0 and 255). The image percentage is a visual reference; the calculation always uses the midpoint of the selected range.

| Calculation range | Midpoint | Male reference images | Female reference images |
|---|---:|---|---|
| 8–10% | 9% | 10% | Honest text fallback; no source image |
| Above 10% through 12% | 11% | 12% | Honest text fallback; no source image |
| Above 12% through 15% | 13.5% | 15% | Honest text fallback; no source image |
| Above 15% through 20% | 17.5% | 18%, 20% | 18%, 20% |
| Above 20% through 25% | 22.5% | 22%, 25% | 22%, 25% |
| Above 25% through 30% | 27.5% | 28%, 30% | 28%, 30% |
| Above 30% through 35% | 32.5% | 32%, 35% | 32%, 35% |
| Above 35% through 60% | 47.5% | 40% | 38%, 40%, 42%, 45%, 50% |

The 18% images are labeled as references inside the above-15%-through-20% band and use the unchanged 17.5% midpoint. Female bands without an original image remain selectable through text-only cards; no substitute figure is used. The PNGs are rendered with `object-fit: contain`, their original proportions, and a transparent image surface.

## Calculation configuration

`src/calculator/config.ts` is the versioned source of the calculator’s numeric policy. `src/calculator/engine.ts` contains pure, independently tested functions.

- Lean body mass = weight × (1 − selected midpoint ÷ 100).
- Midpoint ≤15% selects Mifflin–St Jeor, using the specified sex constants; midpoint >15% selects Katch–McArdle. The 15% cutoff is a CHEAT CODE product rule, not a clinical threshold.
- Maintenance = estimated BMR × one factor derived from training, steps, and occupational activity together.
- Bulking multiplies maintenance once by 1.05; cutting multiplies it once by 0.85.
- Protein uses total weight at or below 15%, otherwise lean mass. Multipliers are 1.3 g/kg for Low Budget, 1.6 for Any Budget + Bulking, and 2.0 for Any Budget + Cutting.
- Fat uses 22.5% of target calories (configurable from 20–25%). Protein and carbohydrate energy use 4 kcal/g; fat uses 9 kcal/g. Carbohydrates receive the nonnegative remainder. No calculation is rounded early.

### Combined activity heuristic

This replaceable heuristic is conservative and is not a validated physiological model. It averages three scores rather than multiplying independent activity multipliers:

- Training score = resistance-training days ÷ 2.
- Step score: under 3,000 = 0; 3,000–5,999 = 1; 6,000–8,999 = 2; 9,000–11,999 = 3; 12,000+ = 4. Unknown uses the conservative score 1 and is marked lower-confidence.
- Occupation score: sedentary = 0; light = 1; moderate = 2; demanding = 4.
- Combined score = (training score + step score + occupation score) ÷ 3.

| Combined score | Single activity factor |
|---:|---:|
| 0–0.50 | 1.20 |
| >0.50–1.00 | 1.25 |
| >1.00–1.50 | 1.35 |
| >1.50–2.00 | 1.45 |
| >2.00–2.50 | 1.55 |
| >2.50–3.00 | 1.65 |
| >3.00 | 1.75 |

## Example calculation

For a 30-year-old male, 180 cm, 80 kg, above 15% through 20% body-fat range, Any Budget, Bulking, 4 training days, 6,000–8,999 steps, and light occupation:

- Midpoint 17.5%; lean mass = 80 × 0.825 = 66 kg.
- Katch–McArdle BMR = 370 + 21.6 × 66 = 1,795.6 kcal/day.
- Activity score = (2 + 2 + 1) ÷ 3 = 1.666…; factor = 1.45; maintenance = 2,603.62 kcal/day.
- Bulking target = 2,603.62 × 1.05 = 2,733.801 kcal/day.
- Protein = 66 × 1.6 = 105.6 g; fat = 22.5% of target = 68.345025 g; carbohydrates = 424.07394375 g.
- The calorie and macro energy values reconcile before display rounding. UI display rounds calories to whole kcal and macros to whole grams.

