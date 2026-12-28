# Proof report: the creek, round 4

Commit: 46373c990774b2bb816c139bf622cd1e36067a72
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/creek-round-4/build.log | |
| 2 | The start view opens to the valley between dark woods, under a leafy oak, over thick turf | PASS | proofs/creek-round-4/start.jpg | before, after; 590x988. Steps: proofs/creek-round-4/rounds.jpg. Landscape: proofs/creek-round-4/wide.jpg |
| 3 | No card edge, gap or see-through from 8 spots, 4 directions each | PASS | proofs/creek-round-4/all-ways.jpg | judged by eye; at two rock spots a slab stands close to the lens |
| 4 | Swimming, treats, ball and the edge of the play area work, no page errors | PASS | proofs/creek-round-4/play.txt | |
| 5 | Plants part round a dog | PASS | proofs/creek-round-4/plants-part.jpg | right: an unseen dog stands right of the visible one |
| 6 | Under 250 draw calls and 700k triangles | PASS | proofs/creek-round-4/numbers.txt | draw calls rose from 132 to 184 at the start view |
| 7 | No more software-GPU time than before | PASS | proofs/creek-round-4/numbers.txt | mean 1293 ms before, 1267 ms after; the runs overlap, so read it as equal |
| 8 | Golden and paint looks unchanged | PASS | proofs/creek-round-4/golden-paint.jpg | each pair: before, after; judged by eye |
| 9 | The other levels that share src/flora.js look the same | PASS | proofs/creek-round-4/other-levels.jpg | each pair: before, after; judged by eye |
| 10 | Frame rate on the iPhone is not lower | NOT_RUN | | no phone here |

## Skipped
- A 3840x2160 screenshot; the phone view was the target.
- Claim 5's pictures and the ball test ran on the same source just before it was committed.
- Ian's reference photos are not in the repo; the side-by-side with them stays outside it.
- GPU time was measured at the start view only.

## Mocks and stand-ins
- Headless Chromium with software rendering; dogs were placed by script, not walked, except at the lip.
