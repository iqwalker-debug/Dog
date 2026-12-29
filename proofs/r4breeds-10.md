# Proof report: curls as clumps, quiet short strokes, slim muzzles, coats that keep their color under water, a masked frenchie

Commit: e6b39a8946e42b146ee30160ef3d2b91a7e17583
Date: 2026-12-29
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 5ecf610. The after pictures, the swims, and every check below ran on a build of the commit above.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-10/build.log | |
| 2 | Doodle curls read as clumps with a lit side; no winding lines | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only; from the side some clumps still look like rounded stones |
| 3 | Chest and tail locks no longer look like wood grain | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only |
| 4 | Muzzles of lab, bernese and goldens are narrower, with a stop; no whisker dashes; no blue stains on the white doodle | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only |
| 5 | Under water golden, lab, husky and white doodle keep their coat color | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only; the black of the husky turns a little green |
| 6 | Lab from behind shows hair and form | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only |
| 7 | Bernese back shows hair, without cream blotches | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only; hips are still mostly hidden by the coat |
| 8 | Frenchie reads as a masked fawn bulldog at play distance | PASS | proofs/r4breeds-10/compare.jpg | by eye, builder only |
| 9 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-10/levels.txt | |
| 10 | Trail cost at most +2 % against 5ecf610 | PASS | proofs/r4breeds-10/cost.txt | 170 rounds: paired median +0.8 %, 95 % interval +0.2 to +2.0 %: a small real rise, its upper end at the limit. Served builds checked: proofs/r4breeds-10/ports.txt |
| 11 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-10/looks.txt | 0 pixel difference, fixed clock |
| 12 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-10/gait.txt | |
| 13 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-10/size.txt | 170 calls, 433623 triangles; largest color map 194666 bytes; the -n maps are larger, as before |
| 14 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 15 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |
| 16 | Strokes stay calm in motion | NOT_RUN | | not measured again after the new strokes |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Swimming with the other eight coats; wet coats on land

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
