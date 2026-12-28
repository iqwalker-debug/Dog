# Proof report: summer people, fourth pass

Commit: 68960b03676b475050fe709ec127e43377d9a95a
Date: 2026-12-28
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-4/build.log | |
| 2 | No dog and no leash passes through a person | PASS | proofs/people-4/gaps.txt | whole line walked at normal pace, brisk, and weaving with stops: closest 0.80 m (dog) and 0.88 m (leash); the base also had no contact here, closest 0.54 m |
| 3 | The hiker is clearly an adult: longer face, short beard, smaller eyes | PASS | proofs/people-4/before-after.jpg | |
| 4 | The seated person shows from the track, clear of sign and post | PASS | proofs/people-4/before-after.jpg | checked 12 m and 7 m before the bench; very far off the figure is small |
| 5 | Hair ends taper softly | PASS | proofs/people-4/after.jpg, proofs/people-4/before-after.jpg | |
| 6 | Tee and shirt hems move in the wind | PASS | proofs/people-4/after.jpg | the tucked blouse moves less |
| 7 | The walker at the halt and the player's body are two people | PASS | proofs/people-4/before-after.jpg | new model `bun` |
| 8 | No page errors on five levels | PASS | proofs/people-4/errors.txt | |
| 9 | Under 250 calls and 700,000 triangles; picture under 1 MB | PASS | proofs/people-4/cost.txt | 189 and 394,098; 767 KB |
| 10 | At most 2% more software-GPU time on the trail | PASS | proofs/people-4/cost.txt | mean +0.8%, median -0.4%; single runs spread by 15%, so this is an estimate |
| 11 | Golden and paint looks unchanged | PASS | proofs/people-4/old-looks.jpg | by eye, against two captures of the base |
| 12 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- People set down by a script right beside the pack: the test walks the line as a player does.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo. For the play pictures player and walkers were set down near each other and drawing was paused between shots.
