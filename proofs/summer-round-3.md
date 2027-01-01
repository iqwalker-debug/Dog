# Proof report: summer look, round 3 (deeper grade, open ground filled, dogs stand right)

Commit: 0720c4dae10d8d841633f66689cc45ce62e320bb
Date: 2026-12-28
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/summer-round-3/build.log | |
| 2 | River, trail, creek, bluff and swimming hole load at 590x988 with no page errors | PASS | proofs/summer-round-3/levels.jpg | headless Chromium |
| 3 | A taut leash no longer lifts the trail dogs (it stretched their legs) | PASS | proofs/summer-round-3/stretched-legs.txt | heights measured before and after |
| 4 | The swimming hole and the creek hold up beside the reference photos | FAIL | proofs/summer-round-3/levels.jpg | swimming hole: plain far bank, wall lettering; creek: flat green near ground, busy leaves |
| 5 | 60 fps on an iPhone 17 | NOT_RUN | | no phone here; last reading by Ian (older build): 32 moving, high 50s standing |

## Skipped
- Safari, touch, 4K capture and a real GPU: none in the cloud container. Sky, valley, motion, touch and speed have their own reports.

## Mocks and stand-ins
- Headless Chromium with software rendering. The reference photos are style guidance and are not stored in the repo.
