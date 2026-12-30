# Proof report: crisp pool bed and river bed

Commit: 9bcdc56f1dffe4f1fd4e7ff742c575b009460d45
Date: 2026-12-30
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Base" is af5ad96. In the before and after sheets the base is on the left.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-crisp/build.log | |
| 2 | Pool: plates with a cut edge, dark gaps, a floor in depth steps, also when the dog turns round | PASS | proofs/swimhole-crisp/pool-wide.jpg | by eye, by the agent that built it |
| 3 | River: the same, at the start, looking back and at the south end | PASS | proofs/swimhole-crisp/river-wide.jpg | by eye; most of the floor there is deep blue, the pale step shows only in places |
| 4 | Broken foam lines on the plate rims in both levels | PASS | proofs/swimhole-crisp/river-wide.jpg | by eye; clear on the river, finer in the pool (pool-wide.jpg) |
| 5 | It holds at 390x844 and 1920x1080 | PASS | proofs/swimhole-crisp/phone.jpg | large.jpg for 1920x1080 |
| 6 | Pool cost within 2 % of the base | PASS | proofs/swimhole-crisp/cost.txt | +0.1 % and +0.6 % (error 0.3), 36 paired rounds each; software rendering. The version before read +2.7 % and was trimmed |
| 7 | River cost within 2 % of the base | PASS | proofs/swimhole-crisp/cost.txt | medians of 6 starts 1250 and 1246 ms; single starts spread by 20 %, so this is a weak measurement |
| 8 | Pool under 250 draw calls and 700k triangles | PASS | proofs/swimhole-crisp/stat.txt | at most 180 calls, 238k triangles; no mesh was added in either level |
| 9 | Golden and paint unchanged in both levels | PASS | proofs/swimhole-crisp/looks.txt | 1280x720, one frame each |
| 10 | No console errors, 3 looks, both levels | PASS | proofs/swimhole-crisp/console.txt | |
| 11 | Pool: swim, climb out, ring, splash, steps, deck, jumping stone still work | PASS | proofs/swimhole-crisp/play.txt | real keys, one build earlier; after it only two texture-read conditions in the shader changed |
| 12 | The south lawn of the pool is in the sun | FAIL | proofs/swimhole-crisp/pool-wide.jpg | still in tree shade; the trees belong to other work |
| 13 | Score from an independent reviewer | NOT_RUN | | |
| 14 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape. Play test and draw-call count on the river (only its water shader changed).

## Mocks and stand-ins
- Headless Chromium with software rendering; seeded random numbers and a faked clock for the pictures.
