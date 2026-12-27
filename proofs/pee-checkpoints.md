# Proof report: pee checkpoints, poop and stamina

Commit: a664e7bb5c437798c6fef90d55c89b5cea43f914
Date: 2026-12-27
Checked by: agent, https://claude.ai/code/session_01RTjLHbUtPFmWeyUwsy8WGV

The checks ran on the working tree that became this commit; no source file changed between the checks and the commit.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/pee-checkpoints/build.log | |
| 2 | On river, creek and bluff: stopping at a hydrant or cone saves, moving away does not, R and a reload return to it | PASS | proofs/pee-checkpoints/check.txt | `check.cjs`, headless Chromium |
| 3 | Running lasts 12 s; after poop about 6 s but faster (about 9.4 against 7.0 m/s) | PASS | proofs/pee-checkpoints/check.txt | |
| 4 | On touch a long drag up runs; Start over needs two taps; no page errors | PASS | proofs/pee-checkpoints/check.txt | touch is simulated |
| 5 | Costs 5 to 6 draw calls in the busiest frame | PASS | proofs/pee-checkpoints/cost.txt | |
| 6 | States can be told apart on an upright phone screen (393x852) | PASS | proofs/pee-checkpoints/phone.jpg | river and creek; judged by the agent |
| 7 | The dog lifts a leg beside the object | PASS | proofs/pee-checkpoints/close.jpg | |
| 8 | Bluff phone frames show the final art | NOT_RUN | | proofs/pee-checkpoints/bluff-phone.jpg was taken before the white hydrant caps and the stronger green cloud |
| 9 | 60 fps on an iPhone 17 | NOT_RUN | | no phone in the cloud container |

## Skipped
- Safari, real touch and the sounds by ear: no device here.
- 3840x2160 screenshots and a comparison with a reference painting: the pass was checked at phone size.
- Swimming hole and trail: they do not run on `world.js` and do not have checkpoints.

## Mocks and stand-ins
- Headless Chromium with software rendering. `check.cjs` replaces the render calls with empty functions so the game runs at full speed.
