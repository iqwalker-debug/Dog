# Proof report: faces, motion, coat and swimming of the dogs, round 14 part 2

Commit: 19af76d3a936561ea9b7c0b078428ff47d1a7058
Date: 2026-12-31
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The base is a build of a050a2d: the dogs of 867b7e9 (round 13) with the scenery and people merged since, so that only the dogs differ. `ports.txt` shows which files each port served. In the pictures "round 13" is 867b7e9. "By eye" means the builder alone looked.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-20/build.log | on the tree merged with 552a017 |
| 2 | No loose lock at the rear or flank of golden, cream golden, lab, collie, bernese, husky | PASS | proofs/r4breeds-20/walk-run.jpg | by eye. Start, four walk frames, run |
| 3 | Long tails hang long in the run too | PASS | proofs/r4breeds-20/walk-run.jpg, proofs/r4breeds-20/motion.jpg | by eye, player view. The golden's reaches about the hocks; the collie's is hard to read, black on black. From the side the tail now hangs low where a real galloping dog streams it level |
| 4 | The white tail tip of the bernese has a feathered edge | PASS | proofs/r4breeds-20/walk-run.jpg | by eye |
| 5 | Start views at 1280x720, 1920x1080 and 390x844 are clean, five breeds, creek and bluff | PASS | proofs/r4breeds-20/starts.jpg | by eye |
| 6 | Eyes, lids and brow read clearer; the frenchie's tongue is one shape | PASS | proofs/r4breeds-20/heads-1.jpg, proofs/r4breeds-20/heads-2.jpg | by eye. Clearest on golden, lab and frenchie |
| 7 | Doodle hair falls over brow and muzzle and breaks the outline | FAIL | proofs/r4breeds-20/heads-2.jpg | more at the lip and jaw; from the front the brow and muzzle still read as a smooth ball |
| 8 | Faces at 2 to 3 m no longer read as toys | FAIL | proofs/r4breeds-20/heads-1.jpg, proofs/r4breeds-20/heads-2.jpg | muzzles of golden, lab, husky and doodle are still smooth |
| 9 | Husky visibly better in motion | PASS | proofs/r4breeds-20/motion.jpg | by eye, stills: fuller chest coat, softer tail |
| 10 | White doodle in full sun: warm light, blue-violet shade, still white | PASS | proofs/r4breeds-20/white-doodle.jpg | by eye. A small gap shows in the tail |
| 11 | Swimming: legs fold under the body | PASS | proofs/r4breeds-20/swim.jpg | by eye |
| 12 | Swimming: no ragged coat under water | FAIL | proofs/r4breeds-20/swim.jpg | the golden still has ragged locks at chest, belly and tail |
| 13 | Buddies hide the player dog less | PASS | proofs/r4breeds-20/lane.txt | bluff 18.1 to 6.9 % of frames, river 20.4 to 2.3 %, first 3 s 0 %. Creek was measured in a separate run, base 5.7 %, now 0.9 % |
| 14 | Buddies never cross between lens and player dog in the bluff | FAIL | proofs/r4breeds-20/lane.txt | 6.9 % of frames left |
| 15 | Cost at most +1 % at the upper end of the interval | FAIL | proofs/r4breeds-20/cost.txt | one planned run, 170 paired rounds: median 0.0 %, 95 % -1.35 to +1.06 % |
| 16 | 170 against 201 draw calls is no real difference | PASS | proofs/r4breeds-20/calls.txt | both builds alternate, because shadows redraw every second frame |
| 17 | Trail under 250 calls and 700k triangles, color maps under 200 KB | PASS | proofs/r4breeds-20/calls.txt, proofs/r4breeds-20/size.txt | 201 calls, 482k triangles; largest color map 194028 bytes; `-n` maps up to 246642 |
| 18 | No added flicker | FAIL | proofs/r4breeds-20/flicker.txt | 15 cases: 6 lower, 9 higher by 1 to 10 %; worst bernedoodle at 8 m, 0.99 to 1.09 |
| 19 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4breeds-20/looks.txt | 0 pixels differ, trail and creek after a run |
| 20 | Paws do not slide, sink or float, seven models | PASS | proofs/r4breeds-20/gait.txt | before the last golden bakes; gait code unchanged since |
| 21 | Five levels start without page errors | PASS | proofs/r4breeds-20/levels.txt, proofs/r4breeds-20/merged.jpg | on 19af76d and again on the merged tree |
| 22 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- Cost, flicker, looks, gait and close pictures were not repeated after the merge of 552a017 (scenery only); only the five start views were
- Flicker of the final golden bake (measured one step earlier), and of lab, husky, bernese and frenchie
- 3840x2160 pictures; the count of hidden frames in the swimming hole, where the test cannot reach the buddies
- A saved comparison with the owner's photos: they are style guidance and stay out of the repo

## Mocks and stand-ins
- Headless Chromium with software rendering, fixed clock and fixed random numbers
- Pictures of heads, swimming and running use a test camera, not the player camera. In the golden's running row a buddy crosses that test camera
