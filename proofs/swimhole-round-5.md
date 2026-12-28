# Proof report: swimming hole, third pass

Commit: 6ddee19aafbfaf6db3c93cd6daffddd01ca340ad
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-round-5/build.log | |
| 2 | At most 5% more software-GPU time than the build before round 4 | PASS | proofs/swimhole-round-5/cpu.txt | 20 turns each, same run, medians: original 989 ms, second pass 1233 (+24.7%), this commit 1017 (+2.8%). An earlier 16-turn run of this code gave +5.0%, so read it as 3 to 5%. Start view only |
| 3 | Start view: crisp turquoise reef with deep blue channels, solid coast with cliffs, fields and houses, lit stone wall with a clear mirror of it, dark shining stones and sand at the waterline | PASS | proofs/swimhole-round-5/before-after.jpg | left 69fb443, right this commit; judged by eye; wide window in proofs/swimhole-round-5/wide.jpg |
| 4 | No card edge, gap or see-through part from 4 spots, 4 directions each | PASS | proofs/swimhole-round-5/all-ways.jpg | judged by eye |
| 5 | Swim, climb out, stop at the lip, push a swim ring, splash; no page errors | PASS | proofs/swimhole-round-5/play.txt | keys pressed in a browser |
| 6 | No console errors or warnings in summer, golden and paint | PASS | proofs/swimhole-round-5/console.txt | |
| 7 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-round-5/stat.txt | 120 calls, 175k triangles, mean per frame at the start view |
| 8 | Golden and paint looks unchanged | PASS | proofs/swimhole-round-5/golden-paint.jpg | left 69fb443, right this commit, for each look; judged by eye |
| 9 | Frame rate on a phone or the MacBook is not lower | NOT_RUN | | no such device here |

## Skipped
- Climbing the flower rock: the test dog swam past it, so this run does not show it.
- The capture at 3840x2160.
- Ian's reference photos are not in the repo; the side-by-side with them stays outside it.

## Mocks and stand-ins
- Headless Chromium with software rendering; `__game.go(x, z, heading)` puts the dog down for tests. Cost is CPU time of the software GPU with frames stepped by hand, not the speed of a real GPU.
