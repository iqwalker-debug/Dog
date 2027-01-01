# Proof report: dogs at play distance (light and shade, lab, doodles, frenchie, whiskers)

Commit: 67aba51eaa36a9532a52670fc5f2ecb36e8e3f55
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-6/build.log | |
| 2 | At play distance golden and doodle coats show a lit area, a cool shade shape and a thin rim | PASS | proofs/r4breeds-6/before-after.jpg | by eye, builder only; four levels at their starts |
| 3 | The lab's face and mouth read in the shade and it is still black; doodle eyes are level; no dark specks on the frenchie's cheek | PASS | proofs/r4breeds-6/before-after.jpg | by eye, builder only |
| 4 | Whiskers are unbroken lines at a 600x560 canvas | PASS | proofs/r4breeds-6/before-after.jpg | by eye; they hide when a pixel is wider than 3.6 mm |
| 5 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-6/levels.txt | |
| 6 | Trail cost at most +2 % against b5eb6a8 | PASS | proofs/r4breeds-6/cost.txt | 170 rounds: paired median 0.0 %, 95 % interval -3.3 to +2.0 %. The first 50 rounds were too noisy (up to +3.0 %), so 120 were added. Served builds checked: proofs/r4breeds-6/ports.txt |
| 7 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-6/looks.txt | 0 pixel difference, fixed clock |
| 8 | Paws do not slide, sink or float: golden, doodle, lab, frenchie | PASS | proofs/r4breeds-6/gait.txt | 20 rows |
| 9 | Color maps under 200 KB | PASS | proofs/r4breeds-6/size.txt | the -n maps are larger, as before |
| 10 | The dogs match the cats in the photos | NOT_RUN | | for the independent reviewer |
| 11 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Gait of husky, collie and bernese: their skeletons did not change

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
