# Proof report: dogs climb rock steps in one piece

Commit: 623bf13b1d4d22aeecdd3a2f21e29c7e31d09a2a
Date: 2026-12-31
Checked by: Claude (builder r4swim), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 4347ea1. Every run of the check: walk and run, up, down and sideways, at 60 and 20 frames a second.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/gait-steps/build.log | |
| 2 | The check fails on the present code | PASS | proofs/gait-steps/before.txt | all 12 breeds in all 3 levels, 36 of 36; paw sent up to 3.45 (1 = hip height), leg bone up to 2.06 times its length, joint turn up to 3.14 rad in a frame |
| 3 | The check passes after the fix | PASS | proofs/gait-steps/after.txt | 36 of 36, 197 runs a breed; paw sent to 0.72 at most, bone 1.20, joint 1.94 rad, trunk 0.60 rad |
| 4 | The goldens' tear is there before and gone after, same run | PASS | proofs/gait-steps/goldens-before-after.jpg | rows 1 and 3 base, 2 and 4 new; red golden and cream golden at the run on the bluff |
| 5 | On the reviewer's run over the slab the dogs step up with chest first | PASS | proofs/gait-steps/slab-run-before-after.jpg | by eye; red golden, husky, French bulldog, doodle; each base above new |
| 6 | Gait on flat ground: no slip | PASS | proofs/gait-steps/flat-gait.txt | 0 cm per stride; golden, French bulldog, husky; walk, trot, run, sprint, turn |
| 7 | No planted paw moves on steps | FAIL | proofs/gait-steps/after.txt | up to 14 cm in one frame at the worst place; before up to 16 cm |
| 8 | Golden and paint looks unchanged: 0 px | PASS | proofs/gait-steps/old-looks.txt | five levels, 45 frames with run keys held |
| 9 | No console errors in five levels, three looks | PASS | proofs/gait-steps/console.txt | |
| 10 | Cost not higher | FAIL | proofs/gait-steps/flat-gait.txt | 0.0045 ms more JS a dog and frame; nothing drawn was changed |
| 11 | A knee never swings fast in one frame | FAIL | proofs/gait-steps/after.txt | 1.0 to 1.9 rad at the worst place against 0.5 to 0.8 on flat ground; the paw stays under the hip |

## Skipped
- Trail and swimming hole: not in the check (the trail has no single player dog, the swimming hole belongs to another builder). They share the gait.
- Frames in which a wet dog shakes itself while running: its trunk rolls over planted paws and stretches a leg (seen up to 1.75); that comes from the shake, not from steps.
- Played by hand on a real device: none in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering, a clock ticked by script, dogs placed 1.6 to 9 m before each step, buddies removed. The pictures use a side camera, not the player's.
- The base in claim 2 is 4347ea1 plus two handles that the check reads (`legs` on the gait, `groundH` on `__game`).
