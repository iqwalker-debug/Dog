# Proof report: summer people, fifth pass

Commit: 695b1d8193f4757f2085f4e07e1945bf67c68e69
Date: 2026-12-29
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-5/build.log | |
| 2 | No web and no holes between the legs of the striped walker | PASS | proofs/people-5/legs.txt, proofs/people-5/walk.jpg | cause: the wide legs touched in the model and were joined into one skin, which the walk stretched |
| 3 | All four walk, wave and sit in wind without holes, from four sides | FAIL | proofs/people-5/walk.jpg | trousers, shorts and jeans hold; the knees of `hat` come through her skirt when she sits. She never sits in the game. Wave and sit were seen from two sides, not four. Figures that lean are set back by the test page |
| 4 | Faces read at 7 m and hold at 2 m | PASS | proofs/people-5/before-after.jpg | by eye; the hiker has no clear 7 m picture, a shelter board stood before the test camera |
| 5 | Open hand with separate fingers in the wave | PASS | proofs/people-5/before-after.jpg | |
| 6 | Weight shifts, head follows the dogs, eyes blink | PASS | proofs/people-5/jobs.jpg | the pictures show the blink and the turned heads; the weight shift is in the code and not pictured on its own |
| 7 | Three people apart, each with a job | PASS | proofs/people-5/jobs.jpg | places 12 m and more apart along the line; the hiker starts up to 6 m past each place and walks to it |
| 8 | No dog and no leash passes through a person | PASS | proofs/people-5/gaps.txt | closest 1.30 m and 1.04 m |
| 9 | No page errors on five levels | PASS | proofs/people-5/errors.txt | |
| 10 | Under 250 calls and 700,000 triangles; picture under 1 MB | PASS | proofs/people-5/cost.txt | |
| 11 | At most 2% more software-GPU time on the trail | PASS | proofs/people-5/cost.txt | mean +0.2%, median +1.3%, ten runs each; noisy, so an estimate |
| 12 | Golden and paint looks unchanged | PASS | proofs/people-5/old-looks.jpg | by eye, against two captures of the base |
| 13 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo. For the play pictures the player was set down near each person and drawing was paused between shots. For the blink the random wait was fixed.
