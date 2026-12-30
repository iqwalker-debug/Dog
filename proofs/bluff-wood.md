# Proof report: the bluff's far wood

Commit: 139251a58e809358868f765638417ad1e83cba47
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 925e4c3e316b278e45d584f318f37afabf762660. Checks ran on 139251a, which adds only people. Base for comparison: 3bca1c8.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/bluff-wood/build.log | |
| 2 | The east wood has depth layers, sky gaps and light beams | PASS | proofs/bluff-wood/before-after.jpg | by eye, before left and after right |
| 3 | The whole far wood is open | FAIL | proofs/bluff-wood/before-after.jpg | last row: the south wood was not changed and is still a fairly even wall |
| 4 | The dog stays in view at the fixed places | PASS | proofs/bluff-wood/1920x1080.jpg, proofs/bluff-wood/portrait.jpg | by eye; no walk was tested |
| 5 | Cost at most +1 % on the bluff | FAIL | proofs/bluff-wood/cost.txt | mean +1.6 %, median +1.1 % over 18 runs each; runs scatter by 7 to 9 %, so the true value is uncertain; 3 more draw calls (160 to 163) |
| 6 | Cost at most +1 % on the other four levels | PASS | proofs/bluff-wood/cost.txt | means -1.2 to -6.2 %; an estimate, creek and river scatter most |
| 7 | The pool's 165.5 or 129.5 draw calls came from the counter, not from planting | PASS | proofs/bluff-wood/counts-errors.txt | the old counter averaged two frames, but the mirror draws every fourth; over four frames both builds give 147.5, the mean of the two, in three starts each |
| 8 | No console errors in five levels at three sizes | PASS | proofs/bluff-wood/counts-errors.txt | |
| 9 | Golden and paint looks unchanged | PASS | proofs/bluff-wood/old-looks.jpg | trail only, by eye; the bluff's older looks were not photographed |
| 10 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- Golden and paint in the other four levels.

## Mocks and stand-ins
- Headless Chromium with software rendering; the player was set down at each place, with fixed random numbers.
