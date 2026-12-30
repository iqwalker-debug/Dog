# Proof report: summer people, eighth pass

Commit: 139251a58e809358868f765638417ad1e83cba47
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 7e4b5e0cdabb92ec21624223668e54fb32df9380 and 139251a. Base for comparison: 3bca1c8.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-8/build.log | |
| 2 | The hiker's shirt hangs straight, with sleeve hems and no ink folds | PASS | proofs/people-8/before-after.jpg, proofs/people-8/studio.jpg | by eye, before left and after right |
| 3 | The hiker's hair has large locks and a soft sheen; the beard fades into the skin | PASS | proofs/people-8/before-after.jpg, proofs/people-8/studio.jpg | by eye |
| 4 | The seated walker's hair has no stripes, no hole at the temple and a soft forehead line | PASS | proofs/people-8/before-after.jpg, proofs/people-8/studio.jpg | by eye; the silver still turns lavender in the shed's shade |
| 5 | No shoulder shows an angle | FAIL | proofs/people-8/studio.jpg | less than before, but the outline at shoulder and collar is still slightly angular up close |
| 6 | Faces have softer nose and mouth, blush, light on cheek and nose, lash line and catch light | PASS | proofs/people-8/studio.jpg | by eye |
| 7 | No page errors on five levels | PASS | proofs/people-8/counts-errors.txt | |
| 8 | Cost at most +1 % on the trail, where the people are | PASS | proofs/people-8/cost.txt | mean -1.7 %; single runs scatter by about 5 %, so an estimate; the bluff is in proofs/bluff-wood.md |
| 9 | Golden and paint looks unchanged | PASS | proofs/people-8/old-looks.jpg | trail only, by eye |
| 10 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Hair in motion was not filmed.
- Golden and paint in the other four levels.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo.
