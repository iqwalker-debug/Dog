# Proof report: <what is being called done>

Commit: <full SHA the checks ran against>
Date: <YYYY-MM-DD>
Checked by: <person, or agent + session link>

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/<name>/build.log | |
| 2 | `?level=swimstation` loads with no page errors | PASS | proofs/<name>/levels.txt | headless Chromium |
| 3 | Water line meets the wall base (vs painting 1) | PASS | proofs/<name>/swimstation.jpg | |
| 4 | 60 fps on the MacBook Neo | NOT_RUN | | no Apple GPU in the cloud container |

PASS = checked against the real thing, with a local evidence file in this repo (links do not count).
FAIL = checked and it did not hold. NOT_RUN = not checked, and Notes says why.
"It compiles" or "looks right to me" is not evidence. At least one claim must be PASS.

## Skipped
- <each thing not checked, and why>

## Mocks and stand-ins
- <anything used in place of the real thing: headless Chromium instead of Safari, software rendering instead of a real GPU, `?scale=0.5`, a fixed seed…> or "None"
