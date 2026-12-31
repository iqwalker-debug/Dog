# Proof report: sunlit crowns, broad reef plates, a planted south lawn; people, fourteenth pass

Commit: 9b7f56df991c06229eaf31b38dfa308c122b89f1
Date: 2026-12-31
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 4347ea1.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-creek-pool-13/build.log | |
| 2 | Creek wood edge: crowns have lit planes, a green shade that is not black, and sky holes | PASS | proofs/people-creek-pool-13/woods-lawn.jpg | by eye; left base, right new; rows 1 and 2 |
| 3 | Pool wood edges: the same, and grass under the trees is lighter | PASS | proofs/people-creek-pool-13/woods-lawn.jpg | by eye; rows 3 and 4; the one wide tree by the WOOF banner is still heavy on its right side |
| 4 | South lawn of the pool has flower drifts, bush groups, three stones and a path | PASS | proofs/people-creek-pool-13/woods-lawn.jpg | by eye; row 3 left; the last metres before the crest are still plain grass |
| 5 | The reef shows fewer, larger plates with a dark side and calm blue between them, also on a phone | PASS | proofs/people-creek-pool-13/reef-phone.jpg | by eye; base and new in turn |
| 6 | Thin foam line along the pool shore | PASS | proofs/people-creek-pool-13/phone.jpg | by eye; broken line, a little wider than before |
| 7 | The JUMP pole hides no part of the dog in the phone views | PASS | proofs/people-creek-pool-13/phone.jpg | 28 views; not every place was tried |
| 8 | Stone steps are lighter | NOT_RUN | | their colors were raised, but no picture was taken close to them |
| 9 | Yellow shirt hangs straight from the shoulders | PASS | proofs/people-creek-pool-13/people.jpg | by eye; front, side and back while walking |
| 10 | No grey patch in pale collars, no dotted stubble | PASS | proofs/people-creek-pool-13/people.jpg | by eye |
| 11 | Wrist narrows into the hand; armpit creases are soft | PASS | proofs/people-creek-pool-13/people.jpg | by eye |
| 12 | Iris with dark rim and light lower half, stronger lid line, shade under the lip, one clear shade plane on the neck | PASS | proofs/people-creek-pool-13/people.jpg | by eye |
| 13 | Golden and paint looks unchanged: 0 px | PASS | proofs/people-creek-pool-13/old-looks.txt | five levels, start view |
| 14 | No console or page errors in five levels | PASS | proofs/people-creek-pool-13/errors.txt | trail, bluff and river wide only |
| 15 | Draw calls and triangles not higher | PASS | proofs/people-creek-pool-13/counts.txt | start views of creek, pool, trail; the new lawn plants are drawn when you look south |
| 16 | Cost at most +1 % in the pool (upper end of the 95 % interval) | PASS | proofs/people-creek-pool-13/cost.txt | -2.8 % [-5.2, -0.3], start view |
| 17 | Cost at most +1 % in creek and trail | FAIL | proofs/people-creek-pool-13/cost.txt | not shown: creek -1.4 % [-3.9, +1.05], trail -0.4 % [-2.9, +2.2] |
| 18 | No new rock, water or plant at (-5.5, 6.5), (-14.5, -28), (3.5, -43) in the creek | PASS | proofs/people-creek-pool-13/three-places.jpg | `creek.js` changes only the light of trees; the pictures show what stands there already |
| 19 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Cost, the people pictures, `phone.jpg` and the trail, bluff and river checks come from 90c28eb, the same work with other constants for the light of leaves.
- Cost of the view over the south lawn, and cost on river and bluff (their shaders are unchanged).
- The people were photographed with a camera placed by script, not from the player's own view.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering.
