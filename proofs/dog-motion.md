# Proof report: natural walk, trot and gallop

Commit: 16e5bbcd39f2a37b77095b62489f434b627b23dd
Date: 2026-12-27
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/dog-motion/build.log | |
| 2 | Walk is a four-beat lateral sequence, trot diagonal pairs, run a rotary gallop | PASS | proofs/dog-motion/after.txt | lab, golden, frenchie |
| 3 | Planted paws slide at most 0.2 cm per stride, turns included (before: 1.3 to 13.8 cm) | PASS | proofs/dog-motion/after.txt | before.txt has the old numbers |
| 4 | The strips look better from the side and from behind | PASS | proofs/dog-motion/lab.jpg | also golden-frenchie.jpg |
| 5 | Standing, sitting, lying, sniffing, shaking and swimming still work | PASS | proofs/dog-motion/poses-after.jpg | lab; poses-before.jpg to compare |
| 6 | Six level and look pages run with no page errors | PASS | proofs/dog-motion/levels.jpg | list in after.txt |
| 7 | JS per dog grows by less than 0.1 ms | PASS | proofs/dog-motion/after.txt | desktop CPU, dog.update only |
| 8 | Frame rate on the iPhone 17 is not lower | NOT_RUN | | no phone here |

## Skipped
- Real phone and GPU timing; motion seen as live video (checked as frame strips only).
- The comparison with a reference painting: motion has none.
- creek, bluff and swimstation levels.

## Mocks and stand-ins
- Headless Chromium with software rendering; a flat test ground with plain light in tools/gait_lab.html.
