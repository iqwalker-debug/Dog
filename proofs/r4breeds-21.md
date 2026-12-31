# Proof report: heads, eyes and running tails of the dogs, round 15

Commit: 6ea4adfba7085f6f9898a2a4ff0bb735f32975e2
Date: 2026-12-31
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The base is a build of 85016fe, the dogs of round 14, with the same scenery and people, so that only the dogs differ. `ports.txt` shows which files each port served. Pictures and measurements are from d2a17ab or 8cc50dd (they differ only in the hair under water), before the merge with 5826b35. "By eye" means the builder alone looked.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-21/build.log | on the tree merged with 5826b35 |
| 2 | Golden, lab, husky: a stop, a flat bridge, a tapering muzzle, lips with a dark line and corner, whisker pads | PASS | proofs/r4breeds-21/heads-1.jpg | by eye |
| 3 | The same method on doodles, collie, bernese | PASS | proofs/r4breeds-21/heads-2.jpg | by eye. Frenchie not changed |
| 4 | Eyes smaller than before, amber with a dark rim, no white but a thin corner | PASS | proofs/r4breeds-21/heads-1.jpg, proofs/r4breeds-21/heads-2.jpg | by eye |
| 5 | Doodle: curls over the brow, partly over the eye, and a beard | PASS | proofs/r4breeds-21/heads-2.jpg | by eye. The beard is short; the muzzle under the curls is still smooth. The bernedoodle has a few white specks on the curls at the brow |
| 6 | Husky: clean mask, no tangled hair between the ears | PASS | proofs/r4breeds-21/heads-1.jpg | by eye |
| 7 | Nose: nostrils, matte leather, one soft light | FAIL | proofs/r4breeds-21/heads-1.jpg | calmer, but from some sides it still shines like lacquer and the nostrils are hard to see |
| 8 | Long tails stream about 30 degrees below level in the run | FAIL | proofs/r4breeds-21/tails.txt | mean 35 golden, 34 collie, 35 bernese; before 45, 47, 45. The swing goes down to 52 |
| 9 | From the player's camera the running tail reads as a tail, the collie's stands out from the body | PASS | proofs/r4breeds-21/tails.jpg | by eye, golden and collie, top row before, bottom row now |
| 10 | No gap at the white doodle's tail | PASS | proofs/r4breeds-21/body.jpg | by eye, side and rear |
| 11 | No ragged coat under water | FAIL | proofs/r4breeds-21/swim.jpg | belly and legs are clean now; two points are left at the breeches |
| 12 | Player views at 1920x1080, 1280x720 and 390x844 are clean | PASS | proofs/r4breeds-21/player.jpg | by eye; golden, husky, doodle; bluff and creek |
| 13 | Cost at most +1 % at the upper end of the interval | FAIL | proofs/r4breeds-21/cost.txt | one planned run, 170 paired rounds: median +0.27 %, 95 % -0.43 to +1.39 % |
| 14 | Trail under 250 calls and 700k triangles, color maps under 200 KB | PASS | proofs/r4breeds-21/calls.txt, proofs/r4breeds-21/size.txt | 201 calls, 482k triangles; the `-n` maps go up to 252496 bytes |
| 15 | No added flicker | FAIL | proofs/r4breeds-21/flicker.txt | 24 cases, most within 10 % of the base; worst bernese at 8 m, 1.20 to 1.45, then collie at 5 m, 1.23 to 1.37 |
| 16 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4breeds-21/looks.txt | 0 of 576000 pixels differ in four pairs |
| 17 | Paws do not slide, sink or float, six models | PASS | proofs/r4breeds-21/gait.txt | before the merge, which brings a new `gait.js` |
| 18 | Five levels start without page errors | PASS | proofs/r4breeds-21/levels.txt | first five lines before the merge, last five after it |
| 19 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- Cost, flicker, looks, gait and pictures were not repeated after the merge of 5826b35 (rock steps, camera, woods, people)
- The frenchie was not baked again: its model and paint are from round 14, while `dogs.py` now paints a new eye for every breed, so its next bake will change it
- 3840x2160 pictures; red golden and aussie were baked but not looked at
- A saved comparison with the owner's photos: they are style guidance and stay out of the repo

## Mocks and stand-ins
- Headless Chromium with software rendering, fixed clock and fixed random numbers
- Pictures of heads, bodies and swimming use a test camera, not the player camera
