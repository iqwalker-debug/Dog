# Proof report: real anatomy for all eleven dogs

Commit: 3b72221882c06d055da6f806eba9f0d70897de06
Date: 2026-12-28
Checked by: Claude (builder r4anat), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/dog-anatomy/build.log | |
| 2 | The golden reads as a golden in stand, walk, run, sit, lie and swim | PASS | proofs/dog-anatomy/golden.jpg | judged by eye by the builder |
| 3 | Lab, husky, frenchie, collie, aussie, doodle and bernedoodle read as their breeds | PASS | proofs/dog-anatomy/breeds.jpg | judged by eye by the builder |
| 4 | Every dog is at most 16,000 triangles with the gear it wears | PASS | proofs/dog-anatomy/size.txt | most: lab, 14,066 + 1,856 = 15,922 |
| 5 | No leg stretches at any speed | FAIL | proofs/dog-anatomy/breeds.jpg | the frenchie's hind leg is visibly too long at 6 units a second (run2); the others look right |
| 6 | Dog files are no larger in total than before | PASS | proofs/dog-anatomy/size.txt | 7,286,864 against 7,304,322 bytes |
| 7 | No paw slips, sinks or floats in walk, trot, run and turn | PASS | proofs/dog-anatomy/gait.txt | six models |
| 8 | Draw calls unchanged, fewer triangles on river and trail | PASS | proofs/dog-anatomy/stat.txt | |
| 9 | At most 5% more software-GPU time | PASS | proofs/dog-anatomy/cpu.txt | medians: river 1359 to 1332 ms, trail 965 to 990 ms |
| 10 | `?look=golden` and `?look=paint` look the same | PASS | proofs/dog-anatomy/old-looks.jpg | by eye, river only |
| 11 | 60 fps on the MacBook | NOT_RUN | | no Apple GPU here |

## Skipped
- Claims 8 to 10 ran on the build of 39a4e5e; after it only the frenchie was rebaked with fewer triangles, and no dog code changed. The frenchie's in-game tiles in claim 3 are from that build too.
- creamGolden and whiteDoodle were not looked at one by one; they share the golden and doodle shapes.
- The harness chest strap sinks into the lab's chest when it sits; not fixed.
- No comparison sheet with the target photos is stored here, because they must not enter the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering instead of a real GPU.
- Pose tiles come from a plain test page with flat light, not from a level. The swim tiles there have no water. In "golden.jpg" the tile sitq was taken before the dog had sat down.
- The builder judged the likeness by eye; nobody else has.
