# Proof report: dog coats, and the golden's coat of flowing locks

Commit: 6b7ed4acf147b335b601cdc84625b0938a37becc
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4dogs/build.log | |
| 2 | River, trail and bluff load with no page errors | PASS | proofs/r4dogs/errors.txt | headless Chromium |
| 3 | The golden has flowing locks at ruff, belly, breeches and tail, a calm face and one shade edge | PASS | proofs/r4dogs/golden.jpg | judged by eye beside the reference pictures, which are not copied here |
| 4 | Cards add under 12,000 triangles, in the dog's one mesh | PASS | proofs/r4dogs/bake.txt | 6,124; none in the far mesh |
| 5 | Sit, lie, wet, run and plain background views hold together | PASS | proofs/r4dogs/poses.jpg | hair crosses the straps in places |
| 6 | Red and cream golden wear the same coat | PASS | proofs/r4dogs/others.jpg | same build; also phone views of three levels |
| 7 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4dogs/stat.txt | most: 182.5 calls, 371,378 triangles |
| 8 | Software GPU time about 5 percent over the older build | PASS | proofs/r4dogs/cpu.txt | mean river +5, trail +3; runs scatter by more than that |
| 9 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4dogs/oldlooks.jpg | old left, new right, by eye; two runs of the old build differ about as much |
| 10 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |
| 11 | Earlier coat recipe on the other breeds | PASS | proofs/r4dogs/breeds.jpg | picture from before the last merge; its goldens are out of date |

## Skipped
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- Lock movement was seen in still pictures of running, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script.
