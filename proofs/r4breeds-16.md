# Proof report: golden and doodle heads by silhouette, coats in large shapes from behind, calmer black

Commit: 4a58664429818935330a2924207e175349270818
Date: 2026-12-30
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a build of 2f97a79, the project branch that this branch has merged.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-16/build.log | |
| 2 | Golden from the front: flat-topped skull wider than the muzzle, ears beside the cheek at eye level, neck narrower than the head, muzzle wider below than above with two lips, no disc | PASS | proofs/r4breeds-16/heads.jpg | by eye, builder only. The dark gap beside the ear is clear on the shade side and weak on the sun side |
| 3 | Golden and doodle can be told apart in plain black from the front, three-quarter and side | PASS | proofs/r4breeds-16/heads.jpg, top row | by eye, builder only, who knew which was which; no blind test |
| 4 | From behind, golden, bernese, collie and husky show one light side, one shade side and a sheen instead of streaks | PASS | proofs/r4breeds-16/backs.jpg, proofs/r4breeds-16/play.jpg | by eye, builder only. The doodle changed little: it still shows flat brown patches |
| 5 | The broad flat tail locks of the golden are gone | FAIL | proofs/r4breeds-16/play.jpg | narrower and calmer, but some flat locks can still be seen in the tail close to the camera |
| 6 | Bernese and collie backs in sun: less grey streaking | PASS | proofs/r4breeds-16/black.txt | spread of brightness on one flank patch: bernese 24.5 to 19.0, collie 22.7 to 15.9 |
| 7 | Black under cloud about +5 blue minus red | PASS | proofs/r4breeds-16/black.txt | bernese +9.0 to +4.2, husky +6.7 to +5.5, bernedoodle +6.3 to +4.4, collie +6.4 to +2.3 (nearly neutral) |
| 8 | White doodle at 3 m flickers no more than e8ee187 (0.87) | PASS | proofs/r4breeds-16/flicker.txt | 0.84 in the older scene. The project branch's new plants raised the reading for the old dog as well: there 1.27 before, 1.20 after. The doodles are equal or lower in all 9 cases |
| 9 | Checked in five levels, start view and run, 1280x720 and 390x844 | PASS | proofs/r4breeds-16/play.jpg, proofs/r4breeds-16/play-phone.jpg, proofs/r4breeds-16/levels.txt | golden, doodle, bernese and collie in four levels; the trail has a fixed pack. No page errors |
| 10 | Collie and aussie ears are right side out, and no white chips on the collie's nape | PASS | proofs/r4breeds-16/backs.jpg | |
| 11 | Trail cost: upper end of the interval at most +1 % | FAIL | proofs/r4breeds-16/cost.txt | 170 rounds: +0.3 %, 95 % interval -0.2 to +1.1 %. One run, not repeated to get a better number. Served builds checked: proofs/r4breeds-16/ports.txt |
| 12 | `?look=golden` and `?look=paint` are unchanged on the trail | PASS | proofs/r4breeds-16/looks.txt | 0 pixel difference, fixed clock |
| 13 | Paws do not slide, sink or float, all seven models | PASS | proofs/r4breeds-16/gait.txt | |
| 14 | Color maps under 200 KB, trail under 250 calls and 700k triangles | PASS | proofs/r4breeds-16/size.txt | at most 202 calls both; at most 486966 triangles before, 482525 after |
| 15 | The dogs match the cats and people in the photos | NOT_RUN | | for the independent reviewer |
| 16 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Play pictures of the other eight dogs at every level

## Mocks and stand-ins
- Headless Chromium with software rendering; cost is CPU time of the software GPU
- Sun and cloud pictures: the test page forces the shader's shadow and cloud terms, so that both show one spot and one camera
- Silhouettes: the test page paints the dog black in the game itself
- The golden, doodle and bernese play pictures and most face pictures were taken up to two commits earlier; since then only the collie's model and two shader numbers for black coats changed. The collie was photographed again in a run of its own, so it stands elsewhere than in its "before" picture
