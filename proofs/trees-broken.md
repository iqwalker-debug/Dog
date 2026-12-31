# Proof report: trees with dark masses, gaps and steps in height; people, eleventh pass

Commit: 5fd800080dd62f17c14e57c5c9389f28db1369fa
Date: 2026-12-31
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: a52a6b7. In every sheet the left picture of a pair is the base, the right one is new.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/trees-broken/build.log | |
| 2 | Crowns are dark masses with a few lit clumps, small leaves at the rim, and visible wood | PASS | proofs/trees-broken/before-after.jpg | by eye, start and turn-round view of all five levels |
| 3 | Clear steps in height and sky gaps in creek and swimming hole | PASS | proofs/trees-broken/limits-creek.jpg, proofs/trees-broken/limits-swimhole.jpg | by eye |
| 4 | The far rows no longer read as a wall from any limit | FAIL | proofs/trees-broken/limits-swimhole.jpg, proofs/trees-broken/limits-creek.jpg | far shore of the pool and the wood edge of the creek still close the view with a row |
| 5 | Trees do not block the camera or hide the dog | PASS | proofs/trees-broken/limits-creek.jpg, proofs/trees-broken/limits-swimhole.jpg, proofs/trees-broken/limits-bluff.jpg, proofs/trees-broken/limits-river.jpg, proofs/trees-broken/limits-trail.jpg, proofs/trees-broken/limits-phone.jpg | 101 wide and 53 phone views, by eye; the dog was set down at each limit, not walked there |
| 6 | No limb near the lens opens into dots | FAIL | proofs/trees-broken/limits-phone.jpg | bluff beside the swing on a phone: a short piece of one limb still does |
| 7 | No page errors in five levels at three sizes | PASS | proofs/trees-broken/errors.txt | |
| 8 | Stubble reads as short hairs instead of a brown patch | PASS | proofs/trees-broken/people.jpg | by eye, top row |
| 9 | Shirts have folds with shade planes | PASS | proofs/trees-broken/people.jpg | blue and striped shirt, by eye; the yellow shirt was not caught |
| 10 | Hair is no longer a solid shell | FAIL | proofs/trees-broken/people.jpg | more strands and a lighter edge, but the mass is still closed |
| 11 | Draw calls and triangles stay the same | PASS | proofs/trees-broken/counts.txt | within 0.75 of a call; trail +0.4 % triangles from the people |
| 12 | Cost at most +1 % in each level, upper end of the 95 % interval | FAIL | proofs/trees-broken/cost.txt | not shown: means trail -1.5, bluff -0.1, creek 0.0, river +1.6, swimming hole -1.1 %; standard error 1.3 to 2.1 %, 12 runs each |
| 13 | Golden and paint looks unchanged | PASS | proofs/trees-broken/old-looks.jpg | five levels, by eye; columns: base, base again, new |
| 14 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Walking to the limits with real keys: the dog was set down there.
- The cost runs share the machine with other jobs; a +1 % limit needs far more runs.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering.
