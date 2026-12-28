# Proof report: summer people, third pass

Commit: d7036e1f8aac3d55bf0000dba0716b9863c94a9a
Date: 2026-12-28
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-3/build.log | |
| 2 | Faces: large calm eyes, small nose and mouth, one clean shade shape | PASS | proofs/people-3/before-after.jpg | own design |
| 3 | Hair is separate tapering locks with a broken band of light; the ends fly on the wind | PASS | proofs/people-3/before-after.jpg | stills; the thinnest tips still look like twigs very close |
| 4 | Slimmer build, placed folds, pale blue shade on white, pleated skirt | PASS | proofs/people-3/before-after.jpg | |
| 5 | Walkers step aside, turn to the dogs, look at them and wave, then go on | PASS | proofs/people-3/play.jpg, proofs/people-3/meetings.txt | |
| 6 | One adult sits at the halt, looks at the dogs and waves | PASS | proofs/people-3/play.jpg | from the track the sign and a post hide part of the figure |
| 7 | No page errors on five levels | PASS | proofs/people-3/errors.txt | |
| 8 | Under 250 calls and 700,000 triangles; picture under 1 MB | PASS | proofs/people-3/cost.txt | 189 and 385,422; 566 KB |
| 9 | At most 2% more software-GPU time on the trail | NOT_RUN | proofs/people-3/cost.txt | measured, not proven: mean -1.4%, median -0.7%, but single runs spread by 40%, so 2% cannot be told apart |
| 10 | Golden and paint looks unchanged | PASS | proofs/people-3/old-looks.jpg | by eye, against two captures of the base; dogs and leaves move between captures |
| 11 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Foot slide was not measured again: the foot solver did not change.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo. For the play pictures the player and walkers were set down near each other, and drawing was paused between shots so that game time ran at normal speed.
