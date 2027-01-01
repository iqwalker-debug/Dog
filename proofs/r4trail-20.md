# Proof report: the trail's landmarks answer, a far train, a gate at the end; flowers and light on the bluff

Commit: bc7505764569751b8b898a4bf1cc7256f3ed1d96
Date: 2027-01-01
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = 9c54eca (the joined branch before this work). Changed: `src/levels/trackside.js`, `src/levels/train.js` (new), `src/levels/trail.js`, `src/levels/bluff.js`, `src/feel.js`.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-20/build.log | |
| 2 | Washing, handcar bell, doves, cat, signal and lighthouse are quiet from afar, answer the pack and play a sound; the goal counts 6 of 6 | PASS | proofs/r4trail-20/numbers.txt, proofs/r4trail-20/trail-things.jpg | `life.cjs`, real keys; the reset was tested for washing, doves and cat only |
| 3 | The line ends at a gate with a buffer stop; its lamp turns green and the bell rings on arrival | PASS | proofs/r4trail-20/numbers.txt, proofs/r4trail-20/trail-halt-and-end-old-left-new-right.jpg | |
| 4 | A far train crosses a viaduct left of the lighthouse | PASS | proofs/r4trail-20/trail-train.jpg, proofs/r4trail-20/trail-train-close.jpg | seen from about 130 m on; the close picture is a crop from before the gate was built |
| 5 | No flowers before the golden at 95 m | PASS | proofs/r4trail-20/trail-halt-and-end-old-left-new-right.jpg | by eye |
| 6 | Phone view at (-20.2, 4) shows more of the dog | FAIL | proofs/r4trail-20/numbers.txt | another dog of the pack stands in front, not a plant; the share changes from run to run (last full run: old 0.58, new 0.98); nothing was changed for it |
| 7 | Bluff start: mixed flowers in the lower half, wide and phone, and round the swings | PASS | proofs/r4trail-20/bluff-start-old-above-new-below.jpg | by eye; a strip of plain grass stays beside the dog |
| 8 | Western shade has light patches, leaf variety and flowers | PASS | proofs/r4trail-20/bluff-shade-old-left-new-right.jpg | by eye, a modest step: parts stay dark; the western fight place stays short grass, as agreed |
| 9 | The cabinet and signal never fill the lens when the walker keeps right | PASS | proofs/r4trail-20/trail-signal-walker-right.jpg | by eye at 104 and 106 m; the cabinet still takes the lower right corner at 104 m |
| 10 | Cost at most +1 % on the median | PASS | proofs/r4trail-20/numbers.txt | bluff +0.8 % (-1.5 to 3.1), trail 0.0 % (-2.2 to 1.1), 20 pairs each |
| 11 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-20/numbers.txt | |
| 12 | Golden and paint unchanged on five levels; creek, river, swimming hole unchanged in summer | PASS | proofs/r4trail-20/numbers.txt | 0 pixels differ |
| 13 | Bluff camera at the limits no worse | PASS | proofs/r4trail-20/numbers.txt | bad views 2 and 3, before 3 and 4 |
| 14 | No console errors on five levels; things, pack and older play checks pass; fight places walkable | PASS | proofs/r4trail-20/numbers.txt | |
| 15 | 60 fps on real GPUs; sound heard by ear | NOT_RUN | | neither in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule.
- The hat walker's face: people belong to another thread.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and pixel checks. The pack was put down near each place by script, then walked with real keys.
- River and swimming hole pairs, and golden and paint of creek, river and swimming hole, were taken one commit earlier (9e06555); the last commit changes summer code of trail and bluff only.
