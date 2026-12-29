# Proof report: dog faces with thin lips and deep eyes, bodies with a waist, wet fur in the water's color

Commit: 9f4b1d76d71340b7dc03e3b4a0ca69f4be798cd3
Date: 2026-12-29
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-8/build.log | |
| 2 | Lips are thin, brown and tapered with raised corners; eyes are deep brown (husky and aussie keep blue) on all twelve coats | PASS | proofs/r4breeds-8/compare.jpg | by eye, builder only |
| 3 | White doodle: both eyes free, no flecks at the mouth; bernedoodle: no ring in the brow spots | PASS | proofs/r4breeds-8/compare.jpg | by eye, builder only |
| 4 | From behind and from the side a waist, hips and a tail root show | PASS | proofs/r4breeds-8/compare.jpg | by eye, builder only; plain on golden, doodles and frenchie, slight on husky, collie, aussie and bernese |
| 5 | Under water the dog takes the water's color | PASS | proofs/r4breeds-8/compare.jpg | by eye, builder only; golden in the swimming hole |
| 6 | Cream golden and white doodle stay cream in the shade | PASS | proofs/r4breeds-8/compare.jpg | by eye, builder only |
| 7 | Shut eyes show no eyeball beside the lid | PASS | proofs/r4breeds-8/compare.jpg | eight dogs, lying; pictures from e24a962, one commit before the last, which changes only what is under water |
| 8 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-8/levels.txt | |
| 9 | Trail cost at most +2 % against 7cb7ef5 | PASS | proofs/r4breeds-8/cost.txt | 170 rounds: paired median -0.2 %, 95 % interval -1.1 to +0.7 %. Served builds checked: proofs/r4breeds-8/ports.txt |
| 10 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-8/looks.txt | 0 pixel difference, fixed clock |
| 11 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-8/gait.txt | 35 rows |
| 12 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-8/size.txt | 196 calls, 431861 triangles; the -n maps are larger, as before |
| 13 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 14 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Wet fur close up on land, and swimming with other breeds than the golden

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
