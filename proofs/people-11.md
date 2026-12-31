# Proof report: people, twelfth pass (hair, skin, cloth, hands), and one tree limb

Commit: c16fa226cf6c5e16e403f0af738e48b9d5019491
Date: 2026-12-31
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 4a08f26.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-11/build.log | |
| 2 | Hair reads as grouped locks with pointed tips, gaps and a broken outline, from the front, the side and behind | PASS | proofs/people-11/heads.jpg | by eye; left half base, right half new |
| 3 | The light on hair is a soft band | FAIL | proofs/people-11/heads.jpg, proofs/people-11/play.jpg | short light strokes high on the head; from the front little of it shows, under the straw hat none |
| 4 | Skin has a lighter, rosier tone and a cooler shade; eyes and brows are clean | PASS | proofs/people-11/play.jpg | by eye; rows 1 and 3 base, 2 and 4 new |
| 5 | No flat skin at play distance | FAIL | proofs/people-11/walk.jpg | legs of the person with the backpack and some forearms are still nearly one tone |
| 6 | The yellow shirt is caught, with an open collar, large shade and folds | PASS | proofs/people-11/play.jpg | by eye, columns 4 to 6 |
| 7 | Folds change with arm and knee | NOT_RUN | | built (`FOLDS` in src/people.js); no picture isolates it |
| 8 | Arms are bent in walk and rest; fingers close round leash handle and flowers | PASS | proofs/people-11/play.jpg, proofs/people-11/walk.jpg | by eye; the hand nearest the lens is the clear one |
| 9 | The limb beside the bluff swing no longer opens into dots (phone) | PASS | proofs/people-11/limb.jpg | left base, right new |
| 10 | Whole limbs do not hide the dog on a phone | PASS | proofs/people-11/limits-phone.jpg | 31 views on trail, bluff and creek, by eye, on a build that still held one unused shader variable; wide views and the other levels were not repeated |
| 11 | Far rows at the pool's far shore and the creek wood edge are open; wood-edge views are lighter | NOT_RUN | | not worked on in this pass |
| 12 | No page errors in five levels, wide and phone | PASS | proofs/people-11/errors.txt | |
| 13 | Draw calls the same, triangles within +0.1 % | PASS | proofs/people-11/counts.txt | |
| 14 | Cost of this work at most +1 % (upper end of the 95 % interval) | FAIL | proofs/people-11/cost.txt | not shown: means trail -2.2 at the start and +0.5 near a person, bluff +1.8, creek -1.5, river -0.8, swimming hole -1.4 %; upper ends +1.1 to +5.4 % |
| 15 | The trees of the round before cost the river at most +1 % | PASS | proofs/people-11/cost.txt | +0.12 %, interval -0.47 to +0.72 % |
| 16 | Golden and paint looks unchanged | PASS | proofs/people-11/old-looks.jpg | trail and swimming hole only, by eye; columns: base, base again, new; the lens and dogs move, so the framing differs a little |
| 17 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- The people were photographed with a camera placed by script, not from the player's own view. The yellow shirt shows only in third person.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. `heads.jpg` and `walk.jpg` come from a test page with the game's own light and people, not from a level.
