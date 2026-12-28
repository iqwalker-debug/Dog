# Proof report: the Speed button

Commit: 478acfc8bbe6196623a7544f375d635a3f7f8b28
Date: 2026-12-28
Checked by: Claude, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/speed-button/build.log | |
| 2 | The button lists the whole picture and each part, on a phone-size window | PASS | proofs/speed-button/river.png, proofs/speed-button/trail.png | the game runs on afterwards; no page errors |
| 3 | The numbers are right on a real phone | NOT_RUN | | no phone here |

## Skipped
- The times in the pictures: this machine has no graphics chip and was busy, so parts scatter by tens of ms between runs.

## Mocks and stand-ins
- Headless Chromium with software rendering, drawn at 156x264.
