# Proof report: summer people on the trail

Commit: 2d0595df72c89abaefa42fa8c922ade8b480eac4
Date: 2026-12-28
Checked by: Claude (builder r4people), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people/build.log | |
| 2 | The trail shows the new people in first and third person, on a phone and a wide page | PASS | proofs/people/trail-phone.jpg, proofs/people/trail-wide.jpg | no page errors in either run |
| 3 | Three adults hold up from the front, behind, the side and near | PASS | proofs/people/people.jpg | studio page with the game's sky, light and final picture |
| 4 | Planted feet do not slide on a curving walk | PASS | proofs/people/foot-slide.txt | at most 0.1 mm at 1.05, 1.4 and 2.4 m/s |
| 5 | Each adult under 6,000 triangles, picture under 300 KB | PASS | proofs/people/cost.txt | 5,657, 5,179 and 5,279 |
| 6 | At most 5% more software-GPU time | PASS | proofs/people/cost.txt | medians of the last full runs: 1072 and 1093 ms, +2%; single runs vary by more than that |
| 7 | Golden and paint keep the old people | PASS | proofs/people/older-looks.jpg | before and after of each, left to right |
| 8 | Looks like the figures in Ian's photos | NOT_RUN | | Ian's judgment; the photos may not be stored here |
| 9 | 60 fps on a phone | NOT_RUN | | no phone GPU in the cloud container |

## Skipped
- Swimming hole: that level has no people, so nothing was replaced there.
- The couple further up the trail was not photographed near by; it uses the same models.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU. Claims 3 and 4 used a throwaway page that is not in the repo.
