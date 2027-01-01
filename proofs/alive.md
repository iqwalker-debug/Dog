# Proof report: dogs that feel alive (starts, stops, rest, buddies, back half), the steady lens back, a paw that stays low downhill

Commit: 963c6f32bece17a0bb4d229c7b21d19620bddae7
Date: 2027-01-01
Checked by: Claude (builder r4swim), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 71b8368497dab5f6d3375eaf3abd4786c94f15c4 ("Dogs round 16"), merged into the commit above. After the checks 0723b8f was merged too (5a7427f6932897bd329c648c2e6b2eabf9722636); what was run again there is claim 21.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/alive/build.log | merged tree |
| 2 | No pop between gaits | PASS | proofs/alive/alive-after.txt, proofs/alive/alive-before.txt | largest change of speed against the steady gallop, limit 1.25: at most 1.03; base 1.68 (muzzle, gallop to trot), 2.13 (stop from a gallop) |
| 3 | Start, stop, turn on the spot, trot to gallop, stop from a gallop: head first, lean, sitting back | PASS | proofs/alive/start-stop.jpg, proofs/alive/spot-gallop.jpg, proofs/alive/brake-walk.jpg | by eye, 8 frames each from the side, from behind and from the player's lens, before and after. The effect is mild: a trunk pitch of about 0.2 rad at most |
| 4 | At rest the dog sits and later lies down, at random times | PASS | proofs/alive/alive-after.txt, proofs/alive/rest-bow.jpg | sat after 7.7 and 11.9 s, lay down about 8 s later (bluff, creek). At the river's start the player stands in water and stays standing on purpose |
| 5 | Any input ends the rest: on its feet in 0.67 s from lying | PASS | proofs/alive/alive-after.txt | base 1.0 s with W; with a turn key it never got up |
| 6 | Never two dogs in step | PASS | proofs/alive/alive-after.txt | twins 0 in three levels; base also 0 |
| 7 | Buddies greet, look, bow, chase, settle, wait at the water's edge, shake | PASS | proofs/alive/buddies.jpg, proofs/alive/alive-after.txt | the pictures of claims 3, 4 and 7 are from cb52562, one commit earlier; that commit acts only while a dog shakes itself |
| 8 | Buddies keep out of the player's view | PASS | proofs/alive/alive-after.txt | in the way 0.1 % of frames at most; base 0.7 % |
| 9 | No resting, bowing or playing in a fight | PASS | proofs/alive/alive-after.txt | 0 frames in about 11 s of fight, in each of three levels |
| 10 | Fight, places, digs, race, ducklings, pack and checkpoints work as before | PASS | proofs/alive/play-checks.txt | on an earlier build river camp 1 was not cleared once in the time given, with three pages at a time; twice alone and in this final run it was |
| 11 | From behind: hips sway, hind paws land narrower, tail follows late | PASS | proofs/alive/brake-walk.jpg | by eye |
| 12 | No slip on flat ground, also raccoon, skunk and Bandit King | PASS | proofs/alive/gait-flat.txt | 0 cm for 7 breeds in walk, trot, run, sprint and turn |
| 13 | Step check green in all five levels, limits unchanged | PASS | proofs/alive/step-check.txt, proofs/alive/step-check-before.txt | all 12 breeds, and the trail pack. Paw at most 0.66 (base 0.76 frenchie, 0.75 collie on the bluff) |
| 14 | The steady lens works again in river, creek and bluff | PASS | proofs/alive/lens.txt | creek without bandits, turns every 0.4 s: 0.46 rad/s, base 1.75; side changes 0, base 128 a minute |
| 15 | The lens does not snap in a fight | PASS | proofs/alive/lens.txt | largest turn 3.0 rad/s in the creek, base 8.2; 3.7 in the bluff, where the base was not measured |
| 16 | Half circles (1.6 s): fewer side changes | FAIL | proofs/alive/lens.txt | 35 a minute as before. A dead zone of 0.45 and 0.7 and a slower lens were tried: still 35, and the lens lagged up to 1.56 rad, so the old value stays. Logs of the tries were not kept |
| 17 | Golden and paint looks unchanged: 0 px | PASS | proofs/alive/old-looks.txt | five levels, run keys held |
| 18 | No console errors or warnings in five levels, three looks | PASS | proofs/alive/console.txt | |
| 19 | Start views and trail buttons as before, 1280 x 720 and 390 x 844 | PASS | proofs/alive/start-views.txt, proofs/alive/start-views.jpg, proofs/alive/trail-buttons.txt | dog and lens in the same place to 0.1 m; buttons: same figures |
| 20 | Cost within +1 % | PASS | proofs/alive/cost.txt | creek frame 0.0 % (14 pairs, software rendering). One dog's own update 0.027 to 0.033 ms. Calls and triangles same or lower; the creek on a wide screen has 261 calls, over the limit of 250, base 262 |
| 21 | After merging 0723b8f: legs in the swimming hole, alive check in the creek | PASS | proofs/alive/after-merge.txt | 3 breeds |
| 22 | Frame rate on a real GPU | NOT_RUN | | none in the cloud container |

## Skipped
- After the last merge only claims 1 and 21 were run again; its changes lie in the swimming hole, the creek's plants and the people.
- No comparison with film of real dogs: by knowledge and by eye.
- The swimming hole's buddies still swim circles and only look at the player. At the river buddies can stand in the boat.

## Mocks and stand-ins
- Headless Chromium with software rendering, a clock ticked by script and a fixed seed; the player is a script that holds keys.
- `tools/gait_lab.html` for the side and back strips; the black edge under some lens strips is the cutting window past the end of the picture.
