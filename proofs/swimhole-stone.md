# Proof report: swimming hole, painted stone, worn steps, cloths on poles

Commit: 7e7cfbc60d2184d9170a079e24f8873e261bcadf
Date: 2026-12-29
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" in before-after.jpg is the third reviewer's own picture of 7cb7ef5; "now" is the same script on this commit. Cost and pixel checks compare with cccb52e.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-stone/build.log | |
| 2 | No net pattern on boulders or bed at the reviewer's spots | PASS | proofs/swimhole-stone/before-after.jpg | by eye, by the agent that built it. The new `rock.webp` holds no cells |
| 3 | Boathouse steps are worn stone blocks with moss and a wet foot | PASS | proofs/swimhole-stone/before-after.jpg | by eye; the model's white boxes are folded away at load |
| 4 | WOOF and JUMP! hang on poles with ropes, sag and folds | PASS | proofs/swimhole-stone/before-after.jpg | by eye; the wind is in the shader and was not measured. Within about 4 m of the lens they melt away |
| 5 | Flowers stand in drifts of one color with quiet grass, large and small | FAIL | proofs/swimhole-stone/before-after.jpg | quieter now, but colors still mix. The pool's own drift code is gone and it calls the shared `beds`; the river agent's new version was not merged yet |
| 6 | Three weakest views better: south-west corner, west woods, right end of the wall | PASS | proofs/swimhole-stone/weak-views.jpg | two small plain gray faces remain at the wall end. On the phone one pole still stands in the middle when the dog turns back to the pool in the south-west |
| 7 | All 13 limits swum to with four turns each, both shapes, on this commit | PASS | proofs/swimhole-stone/limits-wide.jpg | real keys; phone in limits-phone.jpg, positions in limits.txt (the first 13 lines per shape include runs a boat stopped early; the later lines reach those six). View still blocked: from the boathouse water at (19.6, -5) looking back, the deck hides the dog; at (9.7, 18.9) tall blooms stand at the lens. Left for the shared camera work |
| 8 | Cost within 2 % of cccb52e | PASS | proofs/swimhole-stone/cost.txt | cheaper: start -3.9 % (error 1.2), south -3.4 % (error 1.3) |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-stone/stat.txt | 5 views, most 189 and 238k; 5312 is this commit, 5313 the base |
| 10 | Swim, climb out, ring, splash, steps, deck, jumping stone still work | PASS | proofs/swimhole-stone/play.txt | real keys |
| 11 | No flash in 40 frames in a row at 5 places | PASS | proofs/swimhole-stone/turn.txt | mean brightness steps under 1 of 255 |
| 12 | Golden and paint unchanged | PASS | proofs/swimhole-stone/looks.txt | 1280x720, one frame each |
| 13 | No console errors in 3 looks | PASS | proofs/swimhole-stone/console.txt | |
| 14 | Score from an independent reviewer | NOT_RUN | | |
| 15 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.

## Mocks and stand-ins
- Headless Chromium with software rendering; most checks use seeded random numbers and a faked clock.
