# Proof report: a valley beyond the swimming hole's lawn, things to use on its beach, three fuller creek spots

Commit: 858715c9b116c6a4d6532f503f1647528ee76cc0
Date: 2027-01-01
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 1427a0b.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/pool-edges-14/build.log | |
| 2 | Pool: no straight green crest with sea behind it at six places on the walking limit; fields, hedges, lane, farm and village go on | PASS | proofs/pool-edges-14/pool-base-new.jpg | by eye; base left, new right of each pair; rows 1 to 3; one heading at each place |
| 3 | The same on a phone | PASS | proofs/pool-edges-14/pool-phone.jpg | by eye; new only |
| 4 | The leaf wall beside the lawn is now single trees with trunks and sky between them | PASS | proofs/pool-edges-14/pool-base-new.jpg | by eye; row 1 right, row 2 left; one dark hedge-like crown stays at the south-west limit (trunk.jpg, top) |
| 5 | Towel dries a wet dog, and without a towel it stays wet | PASS | proofs/pool-edges-14/use.txt | wetness 0.57 to 0 on the towel; stops at 0.3 without |
| 6 | The dog slides down the rock slide into the water | PASS | proofs/pool-edges-14/use.txt | it runs in from z 20.4 and is in the water by z 11 |
| 7 | Cooler lid opens when the dog is near, and the rope swings when the dog swims into it | PASS | proofs/pool-edges-14/people-things.jpg, proofs/pool-edges-14/rope.jpg | by eye; lid: right column, middle; rope: six pictures in order |
| 8 | Creek: east meadow (24, 10), lawn (-11, -35) and west edge (-17, -5) are fuller and sunnier | PASS | proofs/pool-edges-14/creek-base-new.jpg | by eye; the change is modest, the lawn most of all; the west hedge stays dark |
| 9 | No level bands on near trunks | PASS | proofs/pool-edges-14/bark.txt | faces with level bark: 1,142 in five trees before, 0 now |
| 10 | The crown by the WOOF banner lets sky through | PASS | proofs/pool-edges-14/pool-base-new.jpg | by eye; row 4 left |
| 11 | The walker has separate fingers; the lady in the hut has strands, side locks and a knot, no cap | PASS | proofs/pool-edges-14/people-things.jpg | by eye |
| 12 | Sea glitter seen from the trail is made of bent strokes, not squares | PASS | proofs/pool-edges-14/sea-base-new.jpg | by eye; base left, new right |
| 13 | Golden and paint looks unchanged: 0 px | PASS | proofs/pool-edges-14/old-looks.txt | five levels, start view, on fdc7107; the pool again on 858715c |
| 14 | No console or page errors in five levels | PASS | proofs/pool-edges-14/errors.txt | |
| 15 | Draw calls and triangles not higher | FAIL | proofs/pool-edges-14/counts.txt | pool start view: calls 143.75 to 145.5, triangles 220,766 to 227,101; counted on f6e3a7c, one commit earlier; creek not counted |
| 16 | Cost at most +1 % in the creek (upper end of the 95 % interval) | PASS | proofs/pool-edges-14/cost.txt | -1.02 % [-2.83, +0.78], start view; measured on fdc7107 |
| 17 | Cost at most +1 % in the pool (upper end of the 95 % interval) | FAIL | proofs/pool-edges-14/cost.txt | +0.38 % [-0.95, +1.71], start view; measured on fdc7107 |
| 18 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- All pictures but those of slide, lid and rope, the use test and the pool's old looks, and the checks of the other levels, come from fdc7107. 858715c changes only when the parasol is hidden (lens within 2 m of its pole).
- The far edges of the creek: the gameplay branch brought its own.
- Cost away from the start views, and cost on trail, bluff and river. The changed sea shader and bark are in those levels too.
- The full bake of the valley: it ran out of memory twice. The game has the quick bake, which is softer.
- The pictures of people were taken before the merge of 1427a0b, with the same people files as now.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. A script put the dog in place and pressed the keys.
