# Proof report: rock form on the bluff cliff, islands of mixed flowers, no blade across the dogs

Commit: eabe502997f67443fdfcd1c81667b6cce5cd8143
Date: 2026-12-31
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = 8dfeac0 (the project branch before this work). Only `src/levels/bluff.js` changed.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-17/build.log | |
| 2 | Cliff at the start: shade paler and less saturated, of uneven width, shifted or broken at the ledges, soft on the lit side | PASS | proofs/r4trail-17/cliff-start-old-left-new-right.jpg | by eye; in the top bed several joints are still near vertical |
| 3 | Cliff: 2-3 clearly broken corners on the left outline | PASS | proofs/r4trail-17/cliff-start-old-left-new-right.jpg | by eye; the top left corner is the clear one, the lower ones are small |
| 4 | Water stains are warm gray-brown | PASS | proofs/r4trail-17/cliff-start-old-left-new-right.jpg | by eye; faint, seen in the top bed |
| 5 | Cast shadows of ledges and bushes on the cliff | FAIL | proofs/r4trail-17/cliff-start-old-left-new-right.jpg | in the code; the ledge shade reads, the shadows of the bushes hardly do |
| 6 | Meadow from the west and the east: islands of mixed colours, a clear shaded band, long blades between, no single violet field | PASS | proofs/r4trail-17/meadow-old-left-new-right.jpg | by eye |
| 7 | Meadow: big heads near the lens as in the swing photo, no short lawn left | FAIL | proofs/r4trail-17/meadow-old-left-new-right.jpg | heads near the lens are larger than before but far smaller than in the photo; patches of short ground stay round the dog |
| 8 | Slab: standing blades near the camera and behind the dogs | PASS | proofs/r4trail-17/start-old-above-new-below.jpg | by eye |
| 9 | Slab no longer reads as painted ground | FAIL | proofs/r4trail-17/start-old-above-new-below.jpg | the part round and before the dogs is kept clear for claim 10 and is painted; one tuft at the lower right shows the straight cut end of its card |
| 10 | Start at 1920x1080, 1280x720 and 390x844: lens not blocked, no grass or flower crosses a dog | PASS | proofs/r4trail-17/paws-1920-1280-390.jpg, proofs/r4trail-17/start-1280-new.jpg, proofs/r4trail-17/phone-start-old-left-new-right.jpg | holds for the start poses; petals in the air still pass before the dogs, and a dog that walks off can stand behind grass |
| 11 | No new view at the limits that hides a dog | PASS | proofs/r4trail-17/numbers.txt | 12 of 168 views lost more than .05; the lowest of them still shows .74 |
| 12 | Cost at most +1 % on the median | PASS | proofs/r4trail-17/numbers.txt | bluff 0.0 % (-2.0 to 0.5), 35 pairs; +0.3 % (-0.2 to 1.1), 80 pairs, one commit earlier |
| 13 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-17/numbers.txt | highest: creek, 221 and 502k |
| 14 | Golden and paint looks unchanged on five levels; river and swimming hole unchanged in summer | PASS | proofs/r4trail-17/numbers.txt | 0 pixels differ at the start |
| 15 | No console errors on five levels; climb, treats, bowl, bench, swing, lamps, walk work | PASS | proofs/r4trail-17/numbers.txt | |
| 16 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- Creek cost: its code did not change.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Claims 13, 15 and, for the levels other than the bluff, 14 were checked at 4a5db94. After it only `clearOf` changed, which drops plants round the dogs at the start.
- Two headless pages crashed while the shared container was short of memory; three repeats ran clean (numbers.txt).
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and the old looks. The dog was put down at the meadow and cliff spots by script; the start views are untouched.
