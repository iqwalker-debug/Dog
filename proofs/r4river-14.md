# Proof report: layered limestone, a painted valley, larger bed plates, the 20 worst dog views

Commit: 26fd17335f3f570ebd2bf3844e9b5389a532701c
Date: 2026-12-30
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is e8ee187.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-14/build.log | |
| 2 | Rock: uneven beds, overhangs, fallen blocks, green caps, sun side and shade side | PASS | proofs/r4river-14/picture.jpg | by eye, second and third row |
| 3 | Hills: three drawn ridges with round trees, hedges, white roads and warm roofs, each paler | PASS | proofs/r4river-14/picture.jpg | by eye, first row; one mesh |
| 4 | River bed: large plates with turquoise channels instead of camouflage | PASS | proofs/r4river-14/picture.jpg | by eye, second to fourth row; some plates are still olive |
| 5 | Each of the 20 worst dog views got better | PASS | proofs/r4river-14/worst20.txt | |
| 6 | Each of those 20 shows at least 60 % of the dog | FAIL | proofs/r4river-14/worst20.txt | 3 reach it, 17 end between 39 and 59 %: paws and lower legs in flowers, the bluff bench, water edges |
| 7 | Fewer blocked views, no new one | PASS | proofs/r4river-14/view.txt | 123 before, 35 now of 2,056 (under 60 % seen, or over 35 % of the picture blocked near the lens) |
| 8 | The camera moves as before | PASS | proofs/r4river-14/motion.txt | same steps, turns and tilts |
| 9 | Start and turned views at 1920x1080 and 390x844 | PASS | proofs/r4river-14/shapes.jpg | by eye |
| 10 | Cost at most 1 % more | PASS | proofs/r4river-14/cost.txt | medians: river start +0.8 %, hills -3.1 %, rock -0.8 % (paired), creek -2.2 %, bluff -1.0 %, pool -6.3 %. Other programs shared the machine: read these as "no clear change" |
| 11 | No console error or warning in five levels | PASS | proofs/r4river-14/play.txt | |
| 12 | Golden and paint did not change | PASS | proofs/r4river-14/unchanged.txt | five levels, no pixel differs |
| 13 | Boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-14/play.txt | |
| 14 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Claims 7 to 9, and the costs except the rock, were checked on 89bc66b. After it only `src/props.js` changed: drawing order, cheaper pebbles and rain stains, fewer grass tufts on the rocks. On the final code: build, console, play, river golden and paint, rock pictures and rock cost.
- Seven of 257 spots moved up to 0.8 m in the "now" run, because boats and prickly pears stop the dog there now: river 12 and 45, pool 3 and 24, creek 11, 90 and 93. Six of the 20 worst views (pool 3.2, creek 90.2, river 12.3, wide and phone) are at such spots, so part of their gain is the new place.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
