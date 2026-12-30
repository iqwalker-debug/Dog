# Proof report: doodle curls with light and shade, flowing collie ruff, golden ear gap, rounded hair locks

Commit: 7ef68d2fb0fe8c7ca9f1ccc1e2c720ecf307997a
Date: 2026-12-30
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 82ee44a, the project branch that this branch had merged.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-17/build.log | |
| 2 | Doodles close up: forehead, rump and back show clumps with a light and a shade side; no flat beige or brown patches on the ears | PASS | proofs/r4breeds-17/heads.jpg, proofs/r4breeds-17/backs.jpg | by eye, builder only. The muzzle is still nearly smooth, and a single flat lock can still be seen on the white forehead (edges.png) |
| 3 | The doodles' new clumps are clear at play distance | FAIL | proofs/r4breeds-17/play.jpg | they are blurred there on purpose against flicker; the change from behind is small |
| 4 | Hair card edges are smooth close up | FAIL | proofs/r4breeds-17/edges.png | the noise that made the edges ragged is gone close up, but thin strands and lock tips are still stepped, one pixel wide |
| 5 | No added flicker | FAIL | proofs/r4breeds-17/flicker.txt | 12 cases: 6 lower or equal, 6 higher; the worst are doodle at 8 m 2.69 to 2.83 and collie at 3 m 1.22 to 1.28 (+5 %) |
| 6 | Collie and aussie chest flows in longer, narrower locks instead of flat grey and white strokes | PASS | proofs/r4breeds-17/heads.jpg | by eye, builder only; no "before" picture of the aussie |
| 7 | Golden: a dark gap between ear and cheek, on the sun side too | PASS | proofs/r4breeds-17/heads.jpg | by eye, builder only; clear from the side and three-quarter, a thin line from the front |
| 8 | Golden tail: no flat locks | PASS | proofs/r4breeds-17/backs.jpg | by eye, builder only, in sun; each lock now has a light side and a shade side |
| 9 | Checked in five levels, start view and run, 1280x720 and 390x844 | PASS | proofs/r4breeds-17/play.jpg, proofs/r4breeds-17/play-phone.jpg, proofs/r4breeds-17/levels.txt | golden, doodle, whiteDoodle and collie in four levels; the trail has a fixed pack. No page errors |
| 10 | Trail cost: upper end of the interval at most +1 % | PASS | proofs/r4breeds-17/cost.txt | 170 rounds, one run: -0.5 %, 95 % interval -1.4 to +0.3 %. Served dog files checked: proofs/r4breeds-17/ports.txt |
| 11 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-17/looks.txt | 0 pixel difference, fixed clock |
| 12 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-17/gait.txt | |
| 13 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-17/size.txt | largest map 192854 bytes (bernedoodle); 171 to 202 calls both; at most 482525 triangles before, 482278 after |
| 14 | Black coats of collie, husky and bernese keep their color | PASS | proofs/r4breeds-17/black.txt | same numbers before and after; the bernedoodle's flank is darker (sun 59 to 46) |
| 15 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 16 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Play pictures of the other eight dogs at every level
- After these checks a later project branch (level scenery) was merged: only the build and the proof check ran on that merge

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Sun and cloud pictures: the test page forces the shader's shadow and cloud terms, so that both show one spot and one camera
