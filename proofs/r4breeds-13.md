# Proof report: light grey whites, short hair on the curls, calmer faces, legs that read

Commit: 6f9dac7494a968e00aff5a97f8f5e35260d2a792
Date: 2026-12-30
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of af5ad96. The after pictures and every check below ran on a build of the commit above.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-13/build.log | |
| 2 | White coats are no longer violet in shade and under cloud | PASS | proofs/r4breeds-13/whites.txt | same flank patch, blue minus red: husky shade +15 to -10, cloud +85 to +18; aussie +18 to -10, +86 to +21; white doodle -36 to -28, +44 to +6 |
| 3 | Clay patches on the three doodles are replaced by short hair with broken group edges | PASS | proofs/r4breeds-13/compare.jpg | by eye, builder only |
| 4 | Lab, frenchie and red golden: smaller, calmer eyes, narrower muzzle, brow and cheek planes | PASS | proofs/r4breeds-13/compare.jpg | by eye, builder only; head pose differs between some pairs |
| 5 | Frenchie and lab heads look slim and real close up | FAIL | proofs/r4breeds-13/compare.jpg | still broad and round, a small gain only |
| 6 | Husky hind leg is no white pole, doodle and bernedoodle knees and hocks show in the run | PASS | proofs/r4breeds-13/compare.jpg | by eye, builder only |
| 7 | Doodle coats change no more per frame in motion than before | FAIL | proofs/r4breeds-13/calm.txt | change is 7 to 136 % higher in all 12 cases, because the coat has 1.5 to 2.9 times the detail; change per unit of detail is lower in all 12. Speeds: proofs/r4breeds-13/motion.txt |
| 8 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-13/levels.txt | |
| 9 | Trail cost at most 2 % above af5ad96 | PASS | proofs/r4breeds-13/cost.txt | 170 rounds: paired median +0.3 %, 95 % interval -0.2 to +0.8 %. Served builds checked: proofs/r4breeds-13/ports.txt |
| 10 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-13/looks.txt | 0 pixel difference, fixed clock |
| 11 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-13/gait.txt | |
| 12 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-13/size.txt | 201 calls before and after; 479848 triangles before, 479180 after (a 170-call line is a page still loading) |
| 13 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 14 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Motion pictures of the other breeds: only the breeds named in the review were run

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Sun, shade and cloud pictures: the test page forces the shader's shadow and cloud terms, so that all three show one spot and one camera
- The motion test steps a fixed clock at 16.7 ms with the camera tied to the dog and the other dogs hidden
