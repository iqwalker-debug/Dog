# Proof report: black coats and friendlier faces

Commit: 6f919e6b72c62daca83bf554357e954fc5ab925e
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-3/build.log | |
| 2 | Black sides show blue-grey tones and long strands, also in shade: bernese, collie, bernedoodle | PASS | proofs/r4breeds-3/bernese.jpg | also proofs/r4breeds-3/collie.jpg and proofs/r4breeds-3/bernedoodle.jpg; by eye |
| 3 | Bernese and collie look friendly from the front | PASS | proofs/r4breeds-3/collie.jpg | also proofs/r4breeds-3/bernese.jpg; by eye |
| 4 | Bernese muzzle is shorter, deeper and blunter; the tail has one white tip | PASS | proofs/r4breeds-3/bernese.jpg | by eye |
| 5 | A black dog reads on the trail at play distance | PASS | proofs/r4breeds-3/trail.jpg | the bernedoodle, seen from behind only |
| 6 | Bernedoodle face looks friendly | FAIL | proofs/r4breeds-3/bernedoodle.jpg | the front view still frowns; its face was not part of this task |
| 7 | Trail costs at most 1 % more | PASS | proofs/r4breeds-3/cost.txt | -1.4 % over 40 swapped rounds, interval -4.3 to +0.9 %; the first version cost +2 % and was replaced |
| 8 | Golden bake is byte-identical and `?look=golden` is pixel-identical | PASS | proofs/r4breeds-3/golden.txt | picture check in proofs/r4breeds-3/looks.txt |
| 9 | Paws do not slide, sink or float: bernese, collie, bernedoodle | PASS | proofs/r4breeds-3/gait.txt | |
| 10 | Color maps under 200 KB | PASS | proofs/r4breeds-3/size.txt | |
| 11 | They match the quality of the reference people and cats | NOT_RUN | | a matter for the owner's eye; references are not copied here |
| 12 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- `?look=paint` was opened without errors, but not compared with the older build

## Mocks and stand-ins
- Headless Chromium with software rendering, 640x480 pictures; fixed seed and clock for the cost
