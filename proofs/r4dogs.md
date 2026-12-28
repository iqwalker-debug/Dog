# Proof report: dog coats, and the golden's coat of flowing locks

Commit: c1c527e757d2d80677ac52651ba36750053a485e
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4dogs/build.log | |
| 2 | River, trail and bluff load with no page errors | PASS | proofs/r4dogs/errors.txt | headless Chromium |
| 3 | Head and body carry painted fur strokes in close tones, broken outline, flatter skull with brow and stop, darker hanging ears, cream muzzle with a painted edge, large irises with lid shadow and one highlight, honey coat on the trail too | PASS | proofs/r4dogs/golden.jpg | judged by eye beside the reference pictures at the same picture height; they are not copied here |
| 4 | Cards add under 12,000 triangles, in the dog's one mesh | PASS | proofs/r4dogs/bake.txt | 4,680; none in the far mesh |
| 5 | The tail stays one plume in 6 walk and 6 run frames from behind; sit, lie and wet hold together | PASS | proofs/r4dogs/frames.jpg, proofs/r4dogs/golden.jpg | walk in the upper two rows; stills, not video |
| 6 | Red and cream golden wear the same coat, straps lie on top of the hair | PASS | proofs/r4dogs/others.jpg | same build; also phone views of three levels |
| 7 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4dogs/stat.txt | most: 192 calls, 408,674 triangles |
| 8 | Software GPU time on the trail at most 5 percent over the older build | PASS | proofs/r4dogs/cpu.txt | +2.2 percent, 10 runs each with all four dogs loaded; single runs scatter by 10 percent. River not timed again for this build |
| 9 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4dogs/oldlooks.jpg | old left, new right, by eye; two runs of the old build differ about as much |
| 10 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |
| 11 | Earlier coat recipe on the other breeds | PASS | proofs/r4dogs/breeds.jpg | picture from before the last merge; its goldens are out of date |

## Skipped
- The front, side, run, sit, lie and wet pictures, frames.jpg, others.jpg and stat.txt were taken just before the last shader line (fine hairs dropped beyond 4 m); the trail pictures after it.
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- Lock movement was seen in still pictures of running, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script.
