# Runtime asset mapping

## Questionnaire illustrations

The supplied artwork is copied into `public/media/questionnaire` and loaded from local app paths. `background.png` is a full-stage studio backdrop using `cover` sizing and bottom alignment; the backdrop and portrait character are separate visual layers, so both can mirror for Arabic without changing text or controls. `1.png`–`13.png` map to the 13 stable questions below. The existing `homeEquipment` and `gymAvailableAllWeek` follow-ups keep their current order and logic and reuse the artwork for their parent topic. `result.png` is used only on the Results route.

| Artwork | Question | Follow-up use |
|---|---|---|
| `1.png` | `name` | — |
| `2.png` | `library` | — |
| `3.png` | `equipment` | `homeEquipment` |
| `4.png` | `ageYears` | — |
| `5.png` | `experienceBand` | — |
| `6.png` | `regularLast18Months` | — |
| `7.png` | `trainingSchedule` | — |
| `8.png` | `scheduleMode` | `gymAvailableAllWeek` |
| `9.png` | `sessionTimeCap` | — |
| `10.png` | `focusPair` | — |
| `11.png` | `legPlacement` | — |
| `12.png` | `legAttitude` | — |
| `13.png` | `postureConcern` | — |
| `result.png` | Results route only | — |

The four Baki source files remain untouched in the parent `CHEAT CODE` folder. The app uses stable, browser-compatible MP4 copies and matching JPEG posters under `public/media`. The two MKV sources were remuxed to MP4 with H.264 stream copy; the video was not re-encoded.

| Page / locale | Runtime media | Exact source | Format / duration | Composition and playback |
|---|---|---|---|---|
| Questionnaire / English | `baki-quiz-en.mp4` + `.jpg` | `baki q e.mp4` | 1920 × 1080, H.264, 24 fps, 6.0 s | Baki walks in from the right and finishes on the right, pointing left toward the English interface. Plays once; the poster is the final pointing frame (frame 143). |
| Questionnaire / Arabic | `baki-quiz-ar.mp4` + `.jpg` | `baki q a.mkv` | 1920 × 1080, H.264, 24 fps, 6.0 s | Baki walks in from the left and finishes on the left, pointing right toward the Arabic interface. Plays once; the poster is the final pointing frame (frame 143). |
| Results / English | `baki-results-en.mp4` + `.jpg` | `baki a e.mp4` | 1920 × 1080, H.264, 24 fps, 8.5 s | Baki cycles on the stationary bike on the right, facing the interface. Loops forward; the poster is frame 51 (about 2.1 s). |
| Results / Arabic | `baki-results-ar.mp4` + `.jpg` | `baki a a.mkv` | 1920 × 1080, H.264, 24 fps, 8.5 s | Baki cycles on the stationary bike on the left, facing the interface. Loops forward; the poster is frame 51 (about 2.1 s). |
| Home | `home.mp4` + `.jpg` | Existing portal media | 1664 × 1248, 4:3, 10.042 s | Central bright portal and silhouetted person. Unchanged. |
| About | `about.mp4` + `.jpg` and `about-scrub.webm` | Existing DNA media | 1920 × 1080, 16:9, 8.042 s | DNA helix on the left with blue/orange highlights. Scroll-seek behavior unchanged. |
| Pricing | `pricing.mp4` + `.jpg` | Existing pricing media | 1920 × 1080, 16:9, 5.033 s | Silver ribbon. Forward/reverse boomerang behavior unchanged. |

## Inspection notes

Eight points from the beginning through the ending of each Baki clip were reviewed. The questionnaire character stays on the supplied side across the entrance and pointing pose; neither video needs mirroring. The results clips keep Baki and the bike on the supplied side while the pedaling motion continues. Across those samples, the visible results subject/bike envelope is approximately x=1069–1713 px for English and x=206–850 px for Arabic. For the results loop, the first-to-last mean absolute pixel difference is about 4/255, compared with about 1.7/255 for the final adjacent frames; the movement is subtle but the source endpoints are not pixel-identical.

Responsive placement keeps the original 16:9 ratio. Desktop footage is bottom-aligned to the full-bleed black media layer and anchored toward Baki's side. On portrait phones the 16:9 frame scales to a height of at most 320 px, starts below the mobile header, and is anchored left or right by locale. Short landscape screens use a smaller side composition, with the unused scene area blended into the same dark studio surface and the video edge fading only across empty background. The inspected questionnaire motion envelope is approximately x=1091–1815 px for English and x=104–828 px for Arabic; the results envelope is x=1069–1713 px for English and x=206–850 px for Arabic. Those anchors retain the complete subjects at 360 px width and leave the interface panel below the video frame.

The old rabbit files in `public/media` are retained as unused legacy assets; the questionnaire and results components no longer request them. Home, About, and Pricing media are unchanged. Posters were extracted from their corresponding Baki videos, and the video files carry muted inline playback, matching poster fallback, route cleanup, hidden-tab handling, reduced-motion behavior, and the existing pause control.
