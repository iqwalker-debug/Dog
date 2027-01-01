# Proof report: summer river shoreline, clouds, trunks and water mirror

Commit: f36deac2cd1639c5a7df700e7a4206d19dd2d3a5
Date: 2026-12-27
Checked by: the "look" agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/river-shore/build.log | |
| 2 | The waterline is irregular with a soft foam line, no straight edge | PASS | proofs/river-shore/river.jpg | row 2, before left, after right; upright phone size in phone.jpg |
| 3 | Clouds have smoother, paler shade and fewer equal bumps | PASS | proofs/river-shore/river.jpg | judged by eye against the 10 screenshots |
| 4 | Cloud tops are as wind-torn as in the 10 screenshots | FAIL | proofs/river-shore/phone.jpg | still rounder and less broken |
| 5 | Bare trunks no longer read as pale stumps | PASS | proofs/river-shore/river.jpg | trail start in levels.jpg |
| 6 | No near-black water and no hard box beside a dog, near the bank and in deeper water | PASS | proofs/river-shore/mirror.jpg | rows 1-2 before, 3-4 after with a mirror picture from another camera (worst case), 5-6 after with its own camera |
| 7 | Far waterline slivers are gone | PASS | proofs/river-shore/river.jpg | row 4 |
| 8 | Draw calls and triangles are not higher | PASS | proofs/river-shore/cost.txt | river and trail |
| 9 | Golden and paint river unchanged | PASS | proofs/river-shore/looks.txt | three runs per build: old against new differs as much as old against old (trees, tails and rings vary per run). One earlier single capture read about twice as high; its cause was not found and it did not repeat |
| 10 | Trail, creek, swimming hole, bluff and swim station load with no page errors | PASS | proofs/river-shore/levels.txt | |
| 11 | Frame rate on a real GPU | NOT_RUN | | software rendering only; near a dog the water reads the mirror twice instead of once |

## Skipped
- Swimming motion and a fast turning camera: only still views in deeper water were taken.
- 3840x2160: pictures are 1280x720, 590x988 and 640x480.
- mirror.jpg was taken from the same source just before the commit.

## Mocks and stand-ins
- Headless Chromium with software rendering (SwiftShader) instead of a real GPU.
