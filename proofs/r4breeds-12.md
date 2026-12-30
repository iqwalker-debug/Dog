# Proof report: doodle curls as large flowing groups

Commit: ac0149dcf660860868fe4e1912c114d6c8426bf9
Date: 2026-12-30
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 0a860c4. The after pictures and every check below ran on a build of the commit above.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-12/build.log | |
| 2 | The even round stones with dark rings are gone: a few large groups per body part, calm inside, small curls at their edges | PASS | proofs/r4breeds-12/compare.jpg | by eye, builder only |
| 3 | The lower legs have a tufted outline | PASS | proofs/r4breeds-12/compare.jpg | by eye, builder only |
| 4 | Every doodle still reads as curly at first sight | FAIL | proofs/r4breeds-12/compare.jpg | the bernedoodle's flank is nearly smooth; the red doodle's side comes nearer to a golden retriever |
| 5 | Bernedoodle in bluff and river, and all three doodles at 6 m, look calmer than before | PASS | proofs/r4breeds-12/compare.jpg | by eye, builder only |
| 6 | Doodle and white doodle flicker less at walk (3 m/s) and run (6.5 m/s) than before | PASS | proofs/r4breeds-12/calm.txt | grey change per frame 8 to 27 % lower in all 8 cases; speeds: proofs/r4breeds-12/motion.txt |
| 7 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-12/levels.txt | |
| 8 | Trail cost not measurably above 0a860c4 | PASS | proofs/r4breeds-12/cost.txt | 170 rounds: paired median +0.1 %, 95 % interval -0.2 to +0.4 %. Served builds checked: proofs/r4breeds-12/ports.txt |
| 9 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-12/looks.txt | 0 pixel difference, fixed clock |
| 10 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-12/gait.txt | |
| 11 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-12/size.txt | 201 calls before and after; 479585 triangles before, 479848 after |
| 12 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 13 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Bernedoodle at walk and run: same model and motion as the other two, other paint

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- The motion test steps a fixed clock at 16.7 ms with the camera tied to the dog and the other dogs hidden
