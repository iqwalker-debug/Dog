# Proof report: long tails hang again behind the player

Commit: ee2347619ccb28e91ef2c9fde907c225644d427c
Date: 2026-12-31
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 867b7e9 (round 13); "earlier golden" is 737c0ec. The project branch a050a2d was merged after this commit (e4412ca); the golden was shot again on that merged build.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-19/build.log | on the merged tree |
| 2 | The golden's tail hangs long and feathered at the start, in the walk and in the run | PASS | proofs/r4breeds-19/golden.jpg | by eye, builder only. Creek and bluff, 1280x720, beside 867b7e9 and 737c0ec. In the run it is shorter than in the walk. Other dogs hide the golden in three of the four bluff walk frames; the same walk without them is in breeds.jpg |
| 3 | The same for cream golden, lab, collie and bernese | PASS | proofs/r4breeds-19/breeds.jpg | by eye, builder only |
| 4 | Start views of the five breeds at 1280x720, 1920x1080 and 390x844, creek and bluff | PASS | proofs/r4breeds-19/starts.jpg | by eye, builder only. On ee23476; golden and, on the phone, bernese also on the merged build |
| 5 | No strip across the rump, no flakes between the legs | PASS | proofs/r4breeds-19/golden.jpg, proofs/r4breeds-19/breeds.jpg | by eye, builder only |
| 6 | No loose hair anywhere on the five dogs | FAIL | proofs/r4breeds-19/breeds.jpg | a tan lock stands off the collie's right flank; 867b7e9 does not have it |
| 7 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-19/gait.txt | |
| 8 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4breeds-19/looks.txt | 0 pixel difference on the trail and in the creek after a run |
| 9 | Five levels start without page errors | PASS | proofs/r4breeds-19/levels.txt | |
| 10 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-19/size.txt | largest color map 194028 bytes; 201 calls, 482100 triangles |
| 11 | Cost neutral against 867b7e9 | NOT_RUN | | left for the second part, to hand this fix over first |
| 12 | Faces, motion of ears and coat, white doodle in sun, swimming | NOT_RUN | | the same bakes and code carry this work; its checks and its report follow |
| 13 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- Flicker, roaming, 3840x2160 pictures, the other levels' start views: second part
- Levels, gait, looks and size were checked on ee23476, not again after the merge of level scenery and people

## Mocks and stand-ins
- Headless Chromium with software rendering, fixed clock and fixed random numbers
