# Proof report: doodles with painted curls, golden eyes, cream golden

Commit: 6f8a26b64b21dc21d931f3ef8de0dc6371642f33
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4doodles/build.log | |
| 2 | River, bluff and trail load with no page errors | PASS | proofs/r4doodles/errors.txt | headless Chromium |
| 3 | Golden: the lid covers the top of the iris, one small light, blink shuts the eye | PASS | proofs/r4doodles/sheet.jpg | top row; blink held shut by script |
| 4 | Three doodles: drawn head, large painted curls, beard, warm apricot, white and bernedoodle; front, three-quarter, side, back, face, sit, run, wade | PASS | proofs/r4doodles/sheet.jpg | judged by eye beside the reference frames, which are not in the repo |
| 5 | Cream and honey golden are told apart on the trail | PASS | proofs/r4doodles/trail.jpg | |
| 6 | Cards under 12,000 triangles, one mesh | PASS | proofs/r4doodles/bake.txt | doodle 5,760 |
| 7 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4doodles/stat.txt | most: 189 calls, 394,616 triangles |
| 8 | Software GPU time on the trail at most 3 percent over the merged build 06cae6a | PASS | proofs/r4doodles/cpu.txt | +2.2 percent (880.6 against 861.9 ms), 10 runs each; port 4973 is the old build, 4963 the new; single runs scatter by about 6 percent |
| 9 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4doodles/oldlooks.jpg | old left, new right, by eye |
| 10 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |

## Skipped
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- River and bluff were not timed. Movement was seen in stills, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script.
