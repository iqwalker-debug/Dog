# Proof report: honey shade, one shade shape per face, frenchie mask, see-through whiskers

Commit: 41a877197820291af12be55e75db06e6c18bd449
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-7/build.log | |
| 2 | The golden's shade is honey again, not grey-brown | PASS | proofs/r4breeds-7/color.txt, proofs/r4breeds-7/compare.jpg | five patches: saturation 0.74 (b948351 0.62, 68f9e53 0.46), hue 28 (31, 22) |
| 3 | With the sun behind, golden, red doodle and frenchie show two tones in the shade and a bright rim | PASS | proofs/r4breeds-7/compare.jpg | by eye, builder only |
| 4 | Golden, red doodle and frenchie faces hold one soft shade shape, without islands | PASS | proofs/r4breeds-7/compare.jpg | by eye, builder only |
| 4b | Bernese, collie, husky, aussie, bernedoodle and white doodle faces hold one shade shape | PASS | proofs/r4breeds-7/other-faces.jpg | by eye, builder only |
| 5 | The frenchie's mask stays under the eyes, both eyes open | PASS | proofs/r4breeds-7/compare.jpg | by eye, builder only |
| 6 | Whiskers are thin, see-through, three a side at small sizes | PASS | proofs/r4breeds-7/compare.jpg | by eye, builder only |
| 7 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-7/levels.txt | |
| 8 | Trail cost at most +2 % against b948351 | PASS | proofs/r4breeds-7/cost.txt | 170 rounds: paired median -1.8 %, 95 % interval -4.1 to +0.7 %. Served builds checked: proofs/r4breeds-7/ports.txt |
| 9 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-7/looks.txt | 0 pixel difference, fixed clock |
| 10 | Paws do not slide, sink or float: golden, frenchie | PASS | proofs/r4breeds-7/gait.txt | 10 rows |
| 11 | Color maps under 200 KB | PASS | proofs/r4breeds-7/size.txt | the -n maps are larger, as before |
| 12 | The dogs match the cats in the photos | NOT_RUN | | for the independent reviewer |
| 13 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
