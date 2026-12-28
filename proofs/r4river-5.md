# Proof report: river and creek, calm water, boathouse, drifts

Commit: 7a2f09a2aeddf34fbf458baffc3ee0a339719431
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-5/build.log | |
| 2 | River water is a calm mirror at a low angle and shows larger, lighter reef shapes near and below | PASS | proofs/r4river-5/swim-before-after.jpg | six swimming positions, rows 1 and 3 before, 2 and 4 after; judged by eye |
| 3 | The far bank has a boathouse with a landing, boats, two points and an uneven wood | PASS | proofs/r4river-5/river.jpg | |
| 4 | No sea shows between the trunks in the creek views | PASS | proofs/r4river-5/creek.jpg | |
| 5 | Meadows grow in drifts of one color with open grass and tall plants | PASS | proofs/r4river-5/creek.jpg | also proofs/r4river-5/river.jpg |
| 6 | No pale strip under the trees behind the river's start | FAIL | proofs/r4river-5/river.jpg | a thin line of light shows between bushes there |
| 7 | No shader error or warning in any of five levels | PASS | proofs/r4river-5/console.txt | |
| 8 | Golden and paint looks of river and creek did not change | PASS | proofs/r4river-5/unchanged.txt | no pixel differs |
| 9 | River and creek cost no more than before | PASS | proofs/r4river-5/cost.txt | medians 966 against 988, 1056 against 1228; the machine was busy, the spread is larger than the river's gain |
| 10 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-5/draws.txt | |
| 11 | Walking by real keys, boat, dock, swimming, ball and treats work | PASS | proofs/r4river-5/play.txt | walk in proofs/r4river-5/walk.txt |
| 12 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software on the shared machine.
- Cost in the swimming views: only the start views were timed.
- Dogs cannot climb the new landing: the player stops in front of it.
- Picture sheets, walk and cost are from the commits just before 7a2f09a, which only moved `beds()` to another file; five river and creek views were taken again after it.

## Mocks and stand-ins
- Headless Chromium with software rendering; claims 8 and 9 used a fixed clock and fixed random numbers.
- Placed views set the dog down by script; the walk uses the keyboard.
