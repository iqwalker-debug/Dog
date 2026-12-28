# Proof report: swimming hole water, second pass

Commit: a0568c9e45570fd5a13ca68122b2a2059c04e70d
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-water/build.log | |
| 2 | Start view: reef patches up to the wall, no stretched slope, no flat navy, foam in fine threads, gravel on the near sand | PASS | proofs/swimhole-water/before-after.jpg | left 3d6e0eb, which holds the first half of this pass, right this commit; judged by eye; wide window in proofs/swimhole-water/wide.jpg |
| 3 | No card edge, gap or seam in the reef from 4 spots, 4 directions each | PASS | proofs/swimhole-water/all-ways.jpg | judged by eye |
| 4 | Swim, climb out, stop at the lip, push a swim ring; no page errors | PASS | proofs/swimhole-water/play.txt | keys pressed in a browser |
| 5 | No shader errors or warnings in summer, golden and paint | PASS | proofs/swimhole-water/console.txt | |
| 6 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-water/stat.txt | 153 calls, 233k triangles |
| 7 | At most 10% more software-GPU time than the build before round 4 | FAIL | proofs/swimhole-water/cpu.txt | medians 964 and 1231 ms: +28%. With the round 1 water the merged code is at 1163, so this pass adds about 6%; the rest is round 1 and the merged work. Single runs scatter by 20% |
| 8 | Golden and paint looks unchanged | PASS | proofs/swimhole-water/golden-paint.jpg | left 3d6e0eb, right this commit, for each look; judged by eye |
| 9 | Shake drops are round and soft | PASS | proofs/swimhole-water/drops-enlarged.jpg | drops drawn 10 times larger for this test only |
| 10 | Frame rate on a phone or the MacBook is not lower | NOT_RUN | | no such device here |

## Skipped
- Climbing the flower rock: the test dog swam past it, so this run does not show it.
- The capture at 3840x2160.
- Ian's reference photos are not in the repo; the side-by-side with them stays outside it.

## Mocks and stand-ins
- Headless Chromium with software rendering; `__game.go(x, z, heading)` puts the dog down for tests.
