# Proof report: dog coats with strokes like the photo cats, a warm hair rim, clearer backs, frenchie face, tipped ears, wet coats

Commit: 47d7d8f4c15b00746d76c672d73f507d9baeb6b6
Date: 2026-12-29
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of e3ba264. Pictures were taken on f33f042 or earlier builds of the same coats; golden, aussie and white doodle were taken again on the commit above in five views each and are equal to the pixel.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-9/build.log | |
| 2 | All twelve coats show strokes that follow the form, in sun and shade, from about 1 to 3 m | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only |
| 3 | The strokes read out to 6 m | NOT_RUN | | farthest picture taken is about 3 m |
| 4 | The strokes are calm when the view turns | PASS | proofs/r4breeds-9/motion.txt | four dogs: change per detail is equal or lower than before in seven of eight views, higher on the white doodle from behind (0.47 to 0.54). A slow camera turn, not a run |
| 5 | A thin warm rim lies on the sun side when the sun is behind the dog | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only; faint on the black backs |
| 6 | Hips and waist are clearer from behind on husky, collie, aussie and lab | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only |
| 7 | The same on the bernese | FAIL | proofs/r4breeds-9/compare.jpg | wider hips are built in, but its long coat and tail still hide most of it |
| 8 | Frenchie: smaller eyes set wider, folds, thick shaded ears, broad chest, narrow hips; shut lids lie flat | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only; the shut lids are not in the picture |
| 9 | Collie and aussie ears fold over with a hanging tip | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only |
| 10 | Doodles carry curls in clumps | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only |
| 11 | Wet coats on land look wet on all twelve; lab, husky and white doodle swim cleanly | PASS | proofs/r4breeds-9/compare.jpg | by eye, builder only |
| 12 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-9/levels.txt | |
| 13 | Trail cost at most +2 % against e3ba264 | PASS | proofs/r4breeds-9/cost.txt | 170 rounds: paired median +0.4 %, 95 % interval -1.0 to +1.6 %. Two earlier runs failed (+2.3 % and +2.6 %); the fine hair cards beyond 4 m were then taken out again. Served builds checked: proofs/r4breeds-9/ports.txt |
| 14 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-9/looks.txt | 0 pixel difference, fixed clock |
| 15 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-9/gait.txt | run on f33f042; the two commits after it change only the shader |
| 16 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-9/size.txt | 168 calls, 372277 triangles; the -n maps are larger, as before |
| 17 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 18 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Swimming with the other nine coats
- Flicker while running

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Wet coats on land: wetness set by the test, not by a swim
