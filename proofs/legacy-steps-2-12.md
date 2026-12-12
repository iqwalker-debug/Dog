# Proof report: steps 2–12 (re-checked after the fact)

Commit: 95fbcd6f2a4bd0ae38aec2007076e86493c33120
Date: 2026-12-11
Checked by: Claude Code, session https://claude.ai/code/session_01RTjLHbuSFjz6xp1KmPWh3x

Steps 2–12 were marked done before proof reports existed. Their PRs (#4–#14) list checks in prose, but no
evidence was saved. This report re-checks what can still be checked today and marks the rest NOT_RUN.
It proves the game builds and every level renders without page errors. It does not prove the
step-specific claims (gait numbers, fur look, frame rate).

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/legacy-steps-2-12/build.log | ends `build_exit=0` |
| 2 | `?level=swimhole` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/swimhole.jpg | |
| 3 | `?level=trail` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/trail.jpg | |
| 4 | `?level=bluff` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/bluff.jpg | |
| 5 | `?level=creek` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/creek.jpg | |
| 6 | `?level=river` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/river.jpg | |
| 7 | `?level=station` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/station.jpg | |
| 8 | `?level=swimstation` loads, renders, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/swimstation.jpg | |
| 9 | `?showroom` and `?showroom=golden&face` load, render, 0 page errors | PASS | proofs/legacy-steps-2-12/levels.txt, proofs/legacy-steps-2-12/showroom.jpg, proofs/legacy-steps-2-12/showroom-golden-face.jpg | |
| 10 | Paw-slip and float numbers in PR #10 (step 8) | NOT_RUN | | measured at the time, not saved; re-measuring was out of scope |
| 11 | Look matches the reference paintings (steps 9–12) | NOT_RUN | | screenshots were said to be in PR comments, but those comments do not exist |
| 12 | Frame rate on the MacBook Neo / 3840x2160 @ 60 fps | NOT_RUN | | no target GPU in the cloud container |
| 13 | Controls (walk, swim, shake, fetch, poses, leashes) behave as described | NOT_RUN | | no input was driven; pages were only loaded |

## Skipped
- Step-specific behaviour (gait, fur, faces, poses, leashes, fetch): pages were loaded and watched for 6 s, not played.
- Visual comparison against `reference/`: not done; the screenshots are here for that.
- Frame rate: no real GPU here.
- PRs #11–#14 each say a screenshot is "in PR comment". None of those PRs has any comment, so that evidence never existed.

## Mocks and stand-ins
- Headless Chromium (Playwright) at 1280x720, scale 1, with software rendering instead of a real GPU.
- `vite preview` of the production build on localhost instead of the deployed site.
- "Renders" means a canvas exists and the screenshot shows the scene (checked by eye in `contact.jpg`), not a pixel comparison.
- How to re-run: `npm run build && npx vite preview --port 4173`, then `node proofs/legacy-steps-2-12/levels.cjs` from that folder.
