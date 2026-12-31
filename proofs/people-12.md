# Proof report: open woods in the pool and the creek; people, thirteenth pass

Commit: c57467ff741087adf26371ffa4ab66bc042f121f
Date: 2026-12-31
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: a050a2d.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-12/build.log | |
| 2 | Pool far shore and creek start views are open: sky, sea and valley show between crowns of clearly different height | PASS | proofs/people-12/far-rows.jpg | by eye; left base, right new; rows 1, 2, 6, 7, 8 |
| 3 | Far crowns have a lit head and a readable shade side | PASS | proofs/people-12/far-rows.jpg | by eye |
| 4 | The dark wood-edge views of the creek are no longer dark | FAIL | proofs/people-12/far-rows.jpg | rows 3 and 4: gaps on one side, but large near crowns are still dark masses |
| 5 | No crown hides the dog and no hole shows on a phone | PASS | proofs/people-12/phone.jpg | 30 views; the pool's far bank, looking out, is now a plain lawn (row 2, sixth) |
| 6 | One soft curved light band on hair, also from the front | PASS | proofs/people-12/people.jpg | by eye; rows 1 and 3 base, 2 and 4 new; under the straw hat it is hidden |
| 7 | Fewer, broader pointed locks | PASS | proofs/people-12/people.jpg | by eye, column 3; a few thin ends remain on the wind side |
| 8 | Large shade planes on legs and forearms | PASS | proofs/people-12/limbs.jpg, proofs/people-12/people.jpg | by eye; top base, bottom new |
| 9 | Large shade plane on the neck | FAIL | proofs/people-12/people.jpg | soft shade under the chin only, not a clear plane |
| 10 | Two or three large soft folds carry each shirt | PASS | proofs/people-12/people.jpg | by eye; creases at the armpit still have a firm edge |
| 11 | Golden and paint looks unchanged: 0 px | PASS | proofs/people-12/old-looks.txt | five levels, start view, both looks; the base against itself is 0 px too |
| 12 | No page errors in five levels, wide and phone | PASS | proofs/people-12/errors.txt | |
| 13 | Draw calls and triangles not higher | FAIL | proofs/people-12/counts.txt | creek 2 calls more (225.5 to 227.5) with 16 % fewer triangles; pool and trail slightly lower, river and bluff the same |
| 14 | Cost at most +1 % in each level (upper end of the 95 % interval) | FAIL | proofs/people-12/cost.txt | not shown: means creek -1.0, pool +0.1, trail -0.4 %; upper ends +1.6, +2.5, +1.7 %. All 24 sessions pooled: -0.4 %, upper end +0.7 % |
| 15 | Cost on river and bluff | NOT_RUN | | they share the far-tree shader, which has a few more operations |
| 16 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- The tree pictures and 24 of the phone pictures come from a build that differs from the commit only in `src/people.js` (light on limbs).
- The people were photographed with a camera placed by script, not from the player's own view.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. `limbs.jpg` comes from a test page with the game's own light and people, not from a level.
