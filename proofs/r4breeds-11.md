# Proof report: round curls on the doodles, softer tones on the goldens

Commit: 8008d6778b3c73c796bc6f1fb0101d85979f528d
Date: 2026-12-29
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 0a97a5a. The after pictures and every check below ran on a build of the commit above.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-11/build.log | |
| 2 | Curl clumps read on all three doodles at about 3 m from behind and from the side; on doodle and white doodle also at 5 m and in the bluff and river start views | PASS | proofs/r4breeds-11/compare.jpg | by eye, builder only; the bernedoodle was not taken in bluff or river |
| 3 | The outline of back, topknot, legs and tail is bumpy | PASS | proofs/r4breeds-11/compare.jpg | by eye, builder only; the lower legs are the smoothest |
| 4 | Clumps look like hair close up | FAIL | proofs/r4breeds-11/compare.jpg | softer than before, but on chest and flank some still look like rounded stones |
| 5 | Tone edges on the flank and tail of golden and red golden are softer | PASS | proofs/r4breeds-11/compare.jpg | by eye, builder only |
| 6 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-11/levels.txt | |
| 7 | Trail cost not measurably above 0a97a5a | PASS | proofs/r4breeds-11/cost.txt | 170 rounds: paired median +0.2 %, 95 % interval -0.3 to +0.5 %. Served builds checked: proofs/r4breeds-11/ports.txt |
| 8 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-11/looks.txt | 0 pixel difference, fixed clock |
| 9 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-11/gait.txt | |
| 10 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-11/size.txt | 170 calls, 433377 triangles |
| 11 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 12 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |
| 13 | Curls stay calm in motion | NOT_RUN | | |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- New pictures of the breeds whose coat did not change

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
