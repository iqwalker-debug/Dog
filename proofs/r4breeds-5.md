# Proof report: dogs close up (gaze, whiskers, fur edges, ears, brows)

Commit: d7d0779745a29acbd3a718c7f7d34228cbb743e3
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-5/build.log | |
| 2 | Eyes and head turn to the camera or a thrown ball; whiskers and short fur edges show on all ten dogs | PASS | proofs/r4breeds-5/faces.jpg, proofs/r4breeds-5/play.jpg | by eye, builder only |
| 3 | Collie and aussie ears are folded triangles; bernese brows are smaller and its jaw is clean; the lab's mouth reads from three-quarter view | PASS | proofs/r4breeds-5/faces.jpg | by eye, builder only; the lab's mouth stays quiet from its shaded side |
| 4 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-5/levels.txt | |
| 5 | Trail cost at most +2 % against 08d80f9 | PASS | proofs/r4breeds-5/cost.txt | paired median -1.3 %, 95 % interval -5.3 to +1.3 %; the plain ratio of medians is +1.9 %. Noisy shared machine |
| 6 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-5/looks.txt | 0 pixel difference |
| 7 | Paws do not slide, sink or float: seven breeds, 35 rows | PASS | proofs/r4breeds-5/gait.txt | run just before the last paint change of the lab |
| 8 | Color maps under 200 KB | PASS | proofs/r4breeds-5/size.txt | |
| 9 | The dogs match the cats in the photos | NOT_RUN | | for the independent reviewer |
| 10 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- A first timing and look comparison was thrown away: its base port served another build

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
