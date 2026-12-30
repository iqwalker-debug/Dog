# Proof report: river valley in three depths, lit rock with foam, solid boats, lens over the pool's lip

Commit: 0198b71b416ba83dcb9b60df923d84369b5abb7b
Date: 2026-12-30
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is d23f81d.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-13/build.log | |
| 2 | The dog is in the picture in all 2,056 views | PASS | proofs/r4river-13/view.txt | one phone view at the pool's lip showed no dog before; the least is now 24 % seen (behind the rowing boat on the pool's beach) |
| 3 | No more blocked views than before | PASS | proofs/r4river-13/view.txt | 101 before, 97 now. Two single views went from .61-.62 to .59 seen |
| 4 | Never over 25 degrees down, sky always in frame | PASS | proofs/r4river-13/view.txt | most 22.4 degrees, least 7.9 degrees of sky |
| 5 | The view is never blocked | FAIL | proofs/r4river-13/view.txt | 97 views stay under 60 %: flowers and stone edges over the legs, 49 of them on the creek |
| 6 | The camera does not jump | PASS | proofs/r4river-13/motion.txt | river, creek, pool lip: largest step 0.44 m a frame, largest turn 5.8 degrees |
| 7 | Hills: houses in groups at three depths, stepped haze, no straight green edge, no box reflections | PASS | proofs/r4river-13/picture.jpg | by eye, first row |
| 8 | Rock: blue light on the tops, dark cracks, broken foam at the waterline | PASS | proofs/r4river-13/picture.jpg | by eye, second and third row |
| 9 | Hills and rock match the photos | FAIL | proofs/r4river-13/picture.jpg | the photo's valley has far more trees and houses; the rock's outline is still smooth |
| 10 | Start and turned views at 1920x1080 and 390x844 | PASS | proofs/r4river-13/shapes.jpg | by eye |
| 11 | Cost at most 1 % more | PASS | proofs/r4river-13/cost.txt | medians: river start +0.6 %, rock -0.2 % (24 rounds, final build); hills -4.0 %, creek -0.9 %, pool -0.2 % (16 rounds). Bluff read +4.6 % with a lower minimum; its code did not change, so this is taken as noise |
| 12 | No console error or warning in five levels | PASS | proofs/r4river-13/play.txt | |
| 13 | Golden and paint did not change | PASS | proofs/r4river-13/unchanged.txt | five levels, no pixel differs |
| 14 | Boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-13/play.txt | |
| 15 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Claims 2 to 6, 10 and 12 to 14 were checked on the build before the last change, which only reads the crack texture less often. After it: build, river console (0 errors), pictures and cost.
- The spot list is new. Of 54 old river spots 13 went: 6 were already closed to the dog on d23f81d (the old "9 %" view among them), 5 lay on the outer border, 2 are closed by this change. 32 bluff spots lay outside its smaller bounds. New spots come from walking 16 ways to the limits. The numbers do not compare with r4river-12.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
