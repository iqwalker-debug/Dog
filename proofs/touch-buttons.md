# Proof report: on-screen buttons for phones

Commit: f7eac8ea8585a2f098c44ba069f94df2650e2156
Date: 2026-12-28
Checked by: Claude, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/touch-buttons/build.log | |
| 2 | On an emulated phone the buttons show, do not cover each other, Speed, 4K, sound or the score, upright and sideways | PASS | proofs/touch-buttons/phone.jpg | river, trail, swimming hole upright; river sideways |
| 3 | Each pressed button sends its key; no page errors | PASS | proofs/touch-buttons/keys.txt | |
| 4 | Run works while the other finger steers | PASS | proofs/touch-buttons/keys.txt | creek and river |
| 5 | Works on a real iPhone in Safari | NOT_RUN | | no iPhone here |

## Skipped
- Desktop shows no buttons by the same media query that hides the key list on phones; not captured.
- The two painted stations share `world.js` and were not opened.

## Mocks and stand-ins
- Headless Chromium with iPhone 13 emulation and SwiftShader, `?scale=0.4` (so the pictures are coarse).
