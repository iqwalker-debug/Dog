# Proof report: dogs from behind, shade planes on curls, frenchie and lab heads

Commit: dd796fa3177690c42b4b234f1688e3f5a90d95ff
Date: 2026-12-31
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of a52a6b7, the project branch that this branch had merged.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-18/build.log | |
| 2 | From behind the dogs are wider for their height | PASS | proofs/r4breeds-18/silhouette.txt, proofs/r4breeds-18/play.jpg | width/height, creek standing: golden .45 to .60, lab .31 to .36, doodle .36 to .41, frenchie .46 to .51; bluff running: .43 to .51, .31 to .39, .37 to .45, .33 to .46. The width includes the tail; a good part of the golden's gain standing is its raised tail |
| 3 | A dog at rest no longer stands pitched up on a step | PASS | proofs/r4breeds-18/roam.txt | worst pitch at rest: creek 28.6 to 6.8, river 23.4 to 6.9, bluff 28.6 to 18.0 degrees |
| 4 | The dog gets as far as before | FAIL | proofs/r4breeds-18/roam.txt | creek 11.6 to 10.5 m per run, because it halts before walls; bluff and river the same |
| 5 | Doodles in sun and in motion show gray planes and darker far legs | PASS | proofs/r4breeds-18/motion.jpg, proofs/r4breeds-18/backs.jpg | by eye, builder only. The white doodle is still bright, and its legs are close in tone when gathered |
| 6 | Frenchie from behind has a round, wide rump; lab eye rims are dark, not purple | PASS | proofs/r4breeds-18/backs.jpg, proofs/r4breeds-18/heads.jpg | by eye, builder only |
| 7 | Husky in motion clearly better | FAIL | proofs/r4breeds-18/motion.jpg | small change only: neck line, stance, leg shade |
| 8 | A clear tail from behind on every breed | FAIL | proofs/r4breeds-18/backs.jpg | golden, lab yes; collie and bernese tails point at the lens and shorten to a round stub with a white tip |
| 9 | No added flicker | FAIL | proofs/r4breeds-18/flicker.txt | 15 cases: 8 lower or equal, 7 higher by 2 to 4 %; doodle at 5 m 2.83 to 1.08. Measured on 84804fd |
| 10 | Checked in five levels, start view and run, 1280x720 and 390x844 | PASS | proofs/r4breeds-18/play.jpg, proofs/r4breeds-18/play-phone.jpg, proofs/r4breeds-18/levels.txt | the trail has a fixed pack. No page errors |
| 11 | Trail cost: upper end of the interval at most +1 % | FAIL | proofs/r4breeds-18/cost.txt | first run +1.1 % (+0.8 to +1.5 %); after making the shade terms cheaper, second run +0.8 % (+0.5 to +1.3 %). Served dog files checked: proofs/r4breeds-18/ports.txt |
| 12 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4breeds-18/looks.txt | 0 pixel difference on the trail and in the creek after a run |
| 13 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-18/gait.txt | a first run found 1.1 to 1.5 cm float in tight turns (golden, doodle, collie); fixed in dd796fa |
| 14 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-18/size.txt | largest map 192854 bytes; 170 to 201 calls and at most 480878 triangles, both builds |
| 15 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 16 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Play pictures of the other breeds at every level
- The pictures were taken on 84804fd (swimming hole: 620493b). dd796fa changes the reach of planted paws and how the shade is computed; a standing golden in the creek differed by at most 2 of 255
- After these checks the project branch 4a08f26 (level scenery, people) was merged: only the build and the proof check ran on that merge

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Silhouettes: the test page paints the dog black at the play camera
