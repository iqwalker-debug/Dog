# Proof report: lab and frenchie, painted short hair

Commit: c74551d3a102fabd9bc4a66fb3342f224af1d2b7
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4short-2/build.log | |
| 2 | Five levels run with no page errors | PASS | proofs/r4short-2/errors.txt | breed keys 4, 5, 1 |
| 3 | Lab coat: three blue-grey tones that end in hairs, thin light strands, no hard sheen; the form reads from behind on the bluff | PASS | proofs/r4short-2/sheet.jpg | rows 1 and 2; judged by eye beside the reference frames, which are not in the repo |
| 4 | Lab face: no hard patches or crease, soft muzzle, brow and cheek, warm eyes, even line at the ear | PASS | proofs/r4short-2/faces.jpg | the same three views taken three times |
| 5 | Lab mouth line reads from the side | FAIL | proofs/r4short-2/faces.jpg | clear from the front; from three-quarter it is nearly lost in the dark of the lip |
| 6 | Frenchie: two soft folds in the skin, no hard light patch on the back | PASS | proofs/r4short-2/sheet.jpg | rows 3 and 4 |
| 7 | Bernese, collie, aussie have the newer iris and look otherwise as in proofs/r4breeds-3 | PASS | proofs/r4short-2/irises.jpg | by eye; only their color maps changed, the models are byte for byte the same |
| 8 | Cards under 12,000 triangles | PASS | proofs/r4short-2/bake.txt | lab 2,404, frenchie 1,848 |
| 9 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4short-2/stat.txt | most: 190 calls, 376,074 triangles |
| 10 | No measurable rise in software GPU time on the trail over aa90f20 | PASS | proofs/r4short-2/cpu.txt | mean 1.0 percent lower, median 1.8 percent higher, 10 runs each; single runs scatter by about 10 percent, so a limit of 1 percent cannot be proven either way here |
| 11 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4short-2/oldlooks.jpg | old left, new right, by eye |
| 12 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |

## Skipped
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- Draw counts and the older looks were taken one commit earlier; the last commit changes only one factor in the summer shader of short coats.
- The timed trail pack has no lab or frenchie.
- Movement was seen in stills, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script, except in the four play views.
