# Proof report: a melt without dots, block rocks and farmed hills, the creek's long south slope

Commit: 07ae5054f9df4a92f0e057e067db708f622112ae
Date: 2026-12-29
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 5ecf610, except for the numbers in claim 3 (3eeaded, the end of the last round).

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-11/build.log | |
| 2 | No dot pattern round the dog, on trunks or on rocks | PASS | proofs/r4river-11/phone.jpg | by eye; `grain_()` is gone from the code. River stones open with a torn edge: picture.jpg, east bank |
| 3 | At the limits the dog is seen better than before | PASS | proofs/r4river-11/view.txt | bad views in all four levels 232 before, 168 now, of 952. Swimming hole alone 36 before, 41 now |
| 4 | The dog on the bluff is not half sunk behind the slab | PASS | proofs/r4river-11/phone.jpg | the lens now clears the line to the paws, land and its slabs no longer melt |
| 5 | The view is never blocked | FAIL | proofs/r4river-11/view.txt | 10 of 952 views over 35 % near; 104 with the dog under half seen, mostly in tall flowers |
| 6 | River rock is cut blocks, no blurred flat faces, no cut lime leaf | PASS | proofs/r4river-11/picture.jpg | by eye |
| 7 | River hills carry fields, hedges, woods and farmhouses | PASS | proofs/r4river-11/picture.jpg | by eye |
| 8 | Creek south end is one long-bladed slope with a shaded part | PASS | proofs/r4river-11/picture.jpg | by eye; on the shared grass c391b59 |
| 9 | River within 2 % | PASS | proofs/r4river-11/cost.txt | two runs, 26 rounds: median +0.2 % and +2.4 %, mean of all rounds -0.5 % |
| 10 | Creek and bluff within 2 % | PASS | proofs/r4river-11/cost.txt | creek median -0.3 %, mean +0.4 %; bluff median -4 %, mean -1.5 % (7ab977e) |
| 11 | Swimming hole and trail within 2 % | FAIL | proofs/r4river-11/cost.txt | one run of 8 rounds each: trail median +2.8 %, mean +3.1 %; swimming hole median +2.6 %, mean -0.8 %. The cause was not isolated; the shared grass is the only large change there |
| 12 | The camera does not jump | PASS | proofs/r4river-11/motion.txt | largest step 0.40 m a frame (before 0.40), largest turn 5.5 degrees (before 4.1) |
| 13 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-11/draws.txt | river and creek |
| 14 | No console error or warning in five levels | PASS | proofs/r4river-11/play.txt | |
| 15 | Golden and paint did not change | PASS | proofs/r4river-11/unchanged.txt | five levels, no pixel differs; 10ea0f8 |
| 16 | Boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-11/play.txt | 10ea0f8 |
| 17 | All five levels looked at, the trail included | PASS | proofs/r4river-11/five-levels.jpg | the trail changed only by the shared grass |
| 18 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Checks marked 10ea0f8 were not repeated on the commit above, which only plants fewer cards in the creek.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera is given 60 frames to settle.
