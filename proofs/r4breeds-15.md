# Proof report: black that is black on five more coats, heads of their own, a lit muzzle, calmer golden locks

Commit: 3751259233f6d87c99f94afa6291ee0f8f3cdb55
Date: 2026-12-30
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is the dogs of d0f5c9d (round 9), which are also the dogs of e8ee187, the project branch that this branch has merged. Cost, looks and counts are against a build of e8ee187.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-15/build.log | |
| 2 | Collie, husky, bernese and bernedoodle read black or grey-black, not navy | PASS | proofs/r4breeds-15/black.txt | one flank patch, blue minus red: sun +13.5 to +31.6 before, -0.7 to +0.7 after; cloud +26.8 to +37.4 before, +9.3 to +12.5 after, so a little sky blue stays in the shade |
| 3 | Collie, aussie, bernese, husky and doodles have lids, almond eyes and a lighter iris (the husky and one aussie eye stay blue) | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only |
| 4 | Heads differ: collie narrow, husky a wedge with a clear mask, bernese broad with a blaze | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only |
| 5 | Golden and doodle from the front: flatter top, ears further forward and darker than the cheek, muzzle with its own light and shade | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only; better, not finished: the golden's muzzle still reads as a round disc and hair rounds off the crown |
| 6 | Lab from the front: eyes, muzzle and lips can be read | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only, at about 1.6 m; not measured at 5 m |
| 7 | Frenchie: muzzle and lip stand out in the side view | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only |
| 8 | Golden from behind: fewer hard patches, locks run from dark roots to light ends | PASS | proofs/r4breeds-15/compare.jpg | by eye, builder only; the tail still shows a few broad flat locks |
| 9 | The doodles flicker no more than on the project branch | FAIL | proofs/r4breeds-15/flicker.txt | lower in 8 of 9 cases, white doodle at 3 m 0.89 against 0.87 |
| 10 | River, trail, bluff, creek and swimhole run without page errors | PASS | proofs/r4breeds-15/levels.txt | |
| 11 | Trail cost at most 1 % above the project branch | PASS | proofs/r4breeds-15/cost.txt | 170 rounds: +0.2 %, 95 % interval -0.3 to +1.0 %, so the upper end sits on the limit. Served builds checked: proofs/r4breeds-15/ports.txt |
| 12 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-15/looks.txt | 0 pixel difference, fixed clock |
| 13 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-15/gait.txt | |
| 14 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-15/size.txt | 202 calls both; 488462 triangles before, 488832 after. The hair map of the bernese is 253082 bytes |
| 15 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 16 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Sun and cloud pictures: the test page forces the shader's shadow and cloud terms, so that both show one spot and one camera
- Flicker: the dog stands, the camera drifts by less than a pixel a frame, and the best sub-pixel shift is taken out
