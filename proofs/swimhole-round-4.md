# Proof report: swimming hole, summer look, round 4

Commit: 7fda408991f5605b4a2805c8baf23b0dbeeb1cd7
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-round-4/build.log | |
| 2 | Start view on an upright phone: flower bank, stone wall, reef, open valley | PASS | proofs/swimhole-round-4/before-after.jpg | before, after; wide window in proofs/swimhole-round-4/wide.jpg |
| 3 | No card edge, gap or see-through from 4 spots, 4 directions each | PASS | proofs/swimhole-round-4/all-ways.jpg | judged by eye; start, middle, left bank, beach |
| 4 | Swim, climb out, walk back in, stop at the lip, push a swim ring; no page errors | PASS | proofs/swimhole-round-4/play.txt | keys pressed in a browser |
| 5 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-round-4/stat.txt | 137 calls, 141k triangles; before 107 and 179k |
| 6 | At most 10% more software-GPU time | PASS | proofs/swimhole-round-4/cpu.txt | medians: +4% in run 1, +1% in run 2; single runs scatter by 20% |
| 7 | Golden and paint looks unchanged | PASS | proofs/swimhole-round-4/golden-paint.jpg | left before, right after; judged by eye, taken one small summer-only edit before the commit |
| 8 | Frame rate on a phone or the MacBook is not lower | NOT_RUN | | no such device here |

## Skipped
- Plants bending under a dog: same code as the other levels (`updateBrush`), not measured here.
- The capture at 3840x2160.
- Ian's reference photos are not in the repo; the side-by-side with them stays outside it.

## Mocks and stand-ins
- Headless Chromium with software rendering; `__game.go(x, z, heading)` puts the dog down for tests.
