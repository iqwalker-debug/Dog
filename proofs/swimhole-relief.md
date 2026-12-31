# Proof report: reef plates with height, broken steps and rocks

Commit: 25d78d379099f1656b4a9b57d95447088047fbe3
Date: 2026-12-31
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Base" is a52a6b7. In the sheets the base is on the left of each pair.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-relief/build.log | |
| 2 | The bed has height: lit tops, dark sides toward the lens, shadow on the sand, mixed ochre, olive and teal | PASS | proofs/swimhole-relief/bed.jpg | by eye, by the agent that built it; phone in phone.jpg |
| 3 | The boathouse steps are blocks of different width, height, turn, color and moss | PASS | proofs/swimhole-relief/stones.jpg | by eye, first row |
| 4 | The rocks behind the wall have broken faces, cracks and hard shade | PASS | proofs/swimhole-relief/stones.jpg | by eye, second row; the large shore stones too, third row |
| 5 | Cost within 1 % of the base | PASS | proofs/swimhole-relief/cost.txt | start +0.2 % (error 0.5, median +1.1 %, paired median +0.4 %), south -1.1 % (error 0.3); software rendering. The first version read +3.5 % and was trimmed |
| 6 | Under 250 draw calls and 700k triangles; each bake under 1 MB | PASS | proofs/swimhole-relief/stat.txt | 5422 is this work, 5423 the base; sizes in sizes.txt |
| 7 | Golden and paint unchanged | PASS | proofs/swimhole-relief/looks.txt | 1280x720, one frame each |
| 8 | No console errors in 3 looks | PASS | proofs/swimhole-relief/console.txt | |
| 9 | Swim, climb out, ring, splash, steps, deck, jumping stone still work | PASS | proofs/swimhole-relief/play.txt | real keys |
| 10 | Score from an independent reviewer | NOT_RUN | | |
| 11 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.

## Mocks and stand-ins
- Headless Chromium with software rendering; seeded random numbers and a faked clock for the pictures.
