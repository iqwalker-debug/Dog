# Proof report: phone buttons, two and More

Commit: 575e4b20010d451ec51206c8c8738931c9d8f5ab
Date: 2026-12-28
Checked by: Claude, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/touch-more/build.log | |
| 2 | River, trail and swimming hole show two actions and More; Speed, 4K and sound are hidden until More | PASS | proofs/touch-more/taps.txt, proofs/touch-more/phones.jpg | |
| 3 | A tap on More opens the rest, Less closes it, Run or Brisk still sends its key; no page errors | PASS | proofs/touch-more/taps.txt | |
| 4 | Works in Safari on an iPhone | NOT_RUN | | no iPhone in the cloud container |

## Skipped
- Creek and bluff: they use the same call in `world.js` as the river.
- A computer without touch: `touchButtons` returns first, so nothing changes there.

## Mocks and stand-ins
- Headless Chromium as an iPhone 13, software rendering, `?scale=0.5`.
