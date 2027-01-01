# Proof report: swimming hole, a reef of broken plates and sand channels

Commit: 47b079297fdee0b4339590422d3ca41d9ba96e8f
Date: 2026-12-29
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Coral bed" is 5ecf610, the base of this work; "pale bed" is 1b3cedb, the one before it. The bed pictures were taken at 6be69c2; the two commits after it change only where the lens stands at the boathouse.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-plates/build.log | |
| 2 | The bed is broken plates of many sizes in ochre, olive and green, with joined channels of pale sand, blue toward the open side, little pink | PASS | proofs/swimhole-plates/before-after-wide.jpg | by eye, by the agent that built it. Also phone-start.jpg |
| 3 | It holds when the dog turns round, wide and phone | PASS | proofs/swimhole-plates/turned-round.jpg | by eye; phone in phone-back.jpg |
| 4 | Thin foam lines at the rims of the high plates | PASS | proofs/swimhole-plates/boathouse.jpg | by eye; much fainter than the surf in the reference photo |
| 5 | The boathouse rail and deck no longer melt open in front of the lens | PASS | proofs/swimhole-plates/boathouse.jpg | real keys, 4 directions, wide and phone; the lens swings along the deck instead |
| 6 | The dog reaches the wall end and the whole south bank | PASS | proofs/swimhole-plates/limits.txt | real keys, both shapes, at 6be69c2; it now slides along what blocks it. Pictures in limits.jpg |
| 7 | Six flower patches fill the bare south lawn | PASS | proofs/swimhole-plates/limits.jpg | by eye; the bank still lies in tree shade |
| 8 | Cost within 2 % of 5ecf610 | PASS | proofs/swimhole-plates/cost.txt | start -5.2 % (error 0.4), south -6.4 % (error 0.8); software rendering. The first version read +2.4 % and was trimmed |
| 9 | Under 250 draw calls and 700k triangles; each new bake under 1 MB | PASS | proofs/swimhole-plates/stat.txt | 5312 is this commit, 5313 the base; sizes in sizes.txt |
| 10 | Swim, climb out, ring, splash, steps, deck, jumping stone still work | PASS | proofs/swimhole-plates/play.txt | real keys |
| 11 | No flash in 40 frames in a row at 5 places | PASS | proofs/swimhole-plates/turn.txt | |
| 12 | Golden and paint unchanged | PASS | proofs/swimhole-plates/looks.txt | 1280x720, one frame each |
| 13 | No console errors in 3 looks | PASS | proofs/swimhole-plates/console.txt | |
| 14 | The dog's legs keep their color under water | FAIL | proofs/swimhole-plates/turned-round.jpg | still gray: the tint sits in `src/dogmesh.js` (the `vSink` line), which belongs to the dog work. Not bent either |
| 15 | Score from an independent reviewer | NOT_RUN | | |
| 16 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.

## Mocks and stand-ins
- Headless Chromium with software rendering; most checks use seeded random numbers and a faked clock.
