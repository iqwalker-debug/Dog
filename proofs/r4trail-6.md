# Proof report: trail and bluff, sixth pass (level horizon, no jumps)

Commit: 4b86084c4baa5d7f2ff3ca5b08779a8aabaff24c
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-6/build.log | |
| 2 | Upright (590x988): the sea horizon is level and nearly flat on trail and bluff, the coast sits on it | PASS | proofs/r4trail-6/upright.jpg | by eye; top row before, bottom row after |
| 3 | The same in wide view (1280x720) | PASS | proofs/r4trail-6/wide.jpg | by eye; left before, right after |
| 4 | The friend near (20, 8) on the bluff no longer jumps into view | PASS | proofs/r4trail-6/friend.jpg | top before, bottom after, frames 9 to 16. Cause: its heading flipped 66 degrees in one frame, which swung the head into the picture |
| 5 | No pops or flashes in 40 frames in a row: trail walk at four places, bluff turn at three, turn while walking at one, and two walks | PASS | proofs/r4trail-6/steps.jpg, proofs/r4trail-6/numbers.txt | the biggest changes were looked at by eye; the two bluff walks as numbers only in this folder. Found and fixed: tails jumped whenever a dog changed speed |
| 6 | Walk, halt signal, lamps, swing and 5 m leash work | PASS | proofs/r4trail-6/play.txt | |
| 7 | Cost not above the last build | PASS | proofs/r4trail-6/numbers.txt | trail 852 to 856 ms; bluff 770 to 800, and 812 to 774 with the order swapped: no measurable change |
| 8 | Golden and paint looks unchanged | PASS | proofs/r4trail-6/golden-paint.jpg | by eye; left before, right after. Dogs stand differently because each run is random |
| 9 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- A slow turn on the trail: its camera always faces along the rails.
- The full 150 m walk frame by frame: four stretches of 40 frames instead.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader, a fixed clock of 1/30 s and a seeded random for the frame steps. Dogs were put down at each spot by script.
