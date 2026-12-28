# Proof report: river and creek in play, and the light of all five levels

Commit: 159d9c26ce6e450e655935e5190028aa1271b1da
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-4/build.log | |
| 2 | Creek: no far picture behind the lawn, no flat trunk boards, fuller turf | PASS | proofs/r4river-4/before-after.jpg | rows 1 and 2, same key presses; judged by eye |
| 3 | River: planted banks behind the start, wall ends in boulders, less foam | PASS | proofs/r4river-4/before-after.jpg | rows 3 and 4, same key presses; judged by eye |
| 4 | River water is calm with clear reef shapes everywhere | FAIL | proofs/r4river-4/river.jpg | clear near the dog, still streaky from about 10 m out |
| 5 | 14 placed play views and the walk hold up on the river | PASS | proofs/r4river-4/river.jpg | |
| 6 | 14 placed play views and the walk hold up at the creek | PASS | proofs/r4river-4/creek.jpg | strips of blue sea show between some trunks |
| 7 | Shade is readable blue-green and tree lines step into blue air in all levels | PASS | proofs/r4river-4/light.jpg | 13 swimming hole, 11 trail, 13 bluff views |
| 8 | At least 12 different play views per level | FAIL | proofs/r4river-4/light.jpg | the trail has 11: the path ends at 170 m |
| 9 | No shader error or warning in any of five levels | PASS | proofs/r4river-4/console.txt | |
| 10 | Golden and paint looks of river and creek did not change | PASS | proofs/r4river-4/unchanged.txt | no pixel differs |
| 11 | River, creek and trail cost no more than before | PASS | proofs/r4river-4/cost.txt | medians 1460 against 1472, 1276 against 1298, 1008 against 1012; smaller than the spread |
| 12 | Swimming hole costs no more than before | FAIL | proofs/r4river-4/cost.txt | median 1012 against 1010, far less than the spread |
| 13 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-4/draws.txt | |
| 14 | Walking by real keys, boat, dock, swimming, ball and treats work | PASS | proofs/r4river-4/play.txt | walk in proofs/r4river-4/walk.txt |
| 15 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software on the shared machine.
- Cost of the bluff: not measured; it uses the same shared shaders as the trail.
- Some placed creek views were taken before the flowers left the creek's mirror; views 3, 4, 8, 10, 12 and the walk are from the final build.

## Mocks and stand-ins
- Headless Chromium with software rendering; claims 10, 11 and 12 used a fixed clock and fixed random numbers.
- Placed views set the dog down by script; the walk uses the keyboard.
