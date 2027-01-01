# Proof report: the river, second pass

Commit: c202d34a5ca281994d7e3f7a869ccd8d4161d77f
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-2/build.log | |
| 2 | Coral up to the bank, lace foam, weaker cloud reflections, fine glints, no bare brown patch | PASS | proofs/r4river-2/before-after.jpg | start before, start after, two more views; judged by eye |
| 3 | No shader error or warning in any of five levels | PASS | proofs/r4river-2/console.txt | |
| 4 | Golden, paint, creek and swimming hole did not change | PASS | proofs/r4river-2/unchanged.txt | |
| 5 | Within 5 percent of the cost before: median 1333 against 1308 CPU ms a frame | PASS | proofs/r4river-2/cost.txt | 6 runs each, noisy machine; 109 draw calls, 375k triangles |
| 6 | Boat, dock, swimming, ball and treats work | PASS | proofs/r4river-2/play.txt | |
| 7 | A true match of the reference photo | FAIL | proofs/r4river-2/before-after.jpg | the photo looks down from a cliff, so its reef and foam lines show further out |
| 8 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software on the shared machine.
- Plants bending under a dog: that code was not touched.

## Mocks and stand-ins
- Headless Chromium with software rendering; claim 4 used a fixed clock and fixed random numbers.
