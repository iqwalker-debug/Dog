# Proof report: black lab, French bulldog, more amber in the golden's eyes

Commit: f4b4d4ef915b3b350fbea605e3fe1bcd05eaf952
Date: 2026-12-28
Checked by: Claude Opus 5.6 agent r4dogs, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4short/build.log | |
| 2 | Trail, bluff, river, creek and swimming hole run with no page errors | PASS | proofs/r4short/errors.txt | headless Chromium, breed keys 4, 5, 1 |
| 3 | Lab: broad drawn head, thick otter tail, short coat without loose locks, large blue-violet sheen shapes | PASS | proofs/r4short/sheet.jpg | rows 1 and 2; judged by eye beside the reference frames, which are not in the repo |
| 4 | Lab shows clear tones from behind in shade | FAIL | proofs/r4short/sheet.jpg | row 2, third picture: on the bluff the rump and legs are almost one flat black |
| 5 | Lab ear joins the head in a clean line | FAIL | proofs/r4short/sheet.jpg | row 2, first picture: a small jagged dark seam at the ear root, seen close up only |
| 6 | Frenchie: compact body, bat ears, folds as a few drawn lines, short coat, harness behind the head | PASS | proofs/r4short/sheet.jpg | rows 3 and 4 |
| 7 | Golden: amber shows in the lower half of the iris from a distance | PASS | proofs/r4short/sheet.jpg | last row |
| 8 | Cards under 12,000 triangles, one mesh | PASS | proofs/r4short/bake.txt | lab 1,092, frenchie 844 |
| 9 | Under 250 draw calls and 700,000 triangles | PASS | proofs/r4short/stat.txt | most: 190 calls (trail), 409,669 triangles (creek) |
| 10 | Software GPU time on the trail at most 2 percent over the merged build 159f153 | PASS | proofs/r4short/cpu.txt | 877.8 against 900.8 ms, 10 runs each; the difference is inside the scatter, so read it as no change |
| 11 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4short/oldlooks.jpg | old left, new right, by eye; the dogs move, so pixels differ between any two runs |
| 12 | 60 fps on iPhone 17 | NOT_RUN | | no iPhone here |

## Skipped
- Real phone and 4K: no such device, and software rendering is too slow at 4K.
- The timed trail pack has no lab or frenchie; both are lighter than the golden (15,520 and 14,854 triangles against 19,062).
- Movement was seen in stills, not in video.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU; the dog was placed and the camera aimed by script.
