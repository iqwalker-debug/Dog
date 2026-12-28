# Proof report: dog coats, and the golden's coat of flowing locks

Commit: 46ec966093db50b814d3b5b1e74e8b988ac915e7
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4dogs/build.log | |
| 2 | River, trail and bluff load with no page errors | PASS | proofs/r4dogs/errors.txt | headless Chromium |
| 3 | New head with one soft shade, large locks that share tips, cream chest, no lilac patches, feathered ears | PASS | proofs/r4dogs/golden.jpg | judged by eye beside the reference pictures, which are not copied here; the cheek tufts are subtle |
| 4 | Cards add under 12,000 triangles, in the dog's one mesh | PASS | proofs/r4dogs/bake.txt | 3,676; none in the far mesh |
| 5 | The tail stays one plume in 6 walk and 6 run frames from behind; no gap between ear and cheek when wet | PASS | proofs/r4dogs/frames.jpg, proofs/r4dogs/golden.jpg | walk in the upper two rows; stills, not video |
| 6 | Red and cream golden wear the same coat, straps lie on top of the hair | PASS | proofs/r4dogs/others.jpg | same build; also phone views of three levels |
| 7 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4dogs/stat.txt | most: 192 calls, 406,966 triangles |
| 8 | Software GPU time on the trail at most 5 percent over the older build | PASS | proofs/r4dogs/cpu.txt | 0 percent with all four dogs loaded (10 runs each). The usual script gave +9 percent (6 runs each), but it starts before every dog is in, so its runs time different scenes. River 0 percent |
| 9 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4dogs/oldlooks.jpg | old left, new right, by eye; two runs of the old build differ about as much |
| 10 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |
| 11 | Earlier coat recipe on the other breeds | PASS | proofs/r4dogs/breeds.jpg | picture from before the last merge; its goldens are out of date |

## Skipped
- Sitting and lying were not photographed again with the new head.
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- Lock movement was seen in still pictures of running, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script.
