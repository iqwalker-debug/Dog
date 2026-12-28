# Proof report: golden retriever shape, drawn head (flat paint)

Commit: 78f26b3ecdd2b55715f5b51aa5f1e94c58cd4692
Date: 2026-12-28
Checked by: agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/golden-shape/build.log | |
| 2 | The model shows in the river level with no page errors | PASS | proofs/golden-shape/golden.jpg | the head in clay, in plain light and in the river: proofs/golden-shape/face.jpg |
| 3 | Paws do not slide, sink or float from walk to sprint and in a turn | PASS | proofs/golden-shape/gait.txt | |
| 4 | Legs stretch at most 1.10 | PASS | proofs/golden-shape/gait.txt | 1.07 in a turn; 1.01 or less straight ahead |
| 5 | Sit and lie hold together | PASS | proofs/golden-shape/poses.jpg |  |
| 6 | Color maps under 200 KB | PASS | proofs/golden-shape/size.txt | |
| 7 | Sway is stored in vertex alpha, .91 to 1 | PASS | proofs/golden-shape/sway.txt | no shader reads it yet |
| 8 | Looks as good as the people and cats in the reference | NOT_RUN | | for the owner to judge, with the coat on |
| 9 | Frame cost and 60 fps | NOT_RUN | | no real GPU here; to be measured with the coat |
| 10 | The wet-fur change in `src/dogmesh.js` leaves another long-coated breed whole | PASS | proofs/golden-shape/husky.jpg | husky only; other breeds not photographed |

## Skipped
- Other breeds were not rebaked. `dogs.py` changed for all of them, so their next bake needs a look.
- `?look=golden` and `?look=paint` were not photographed; `src/dogmesh.js` is used by the summer look only.

## Mocks and stand-ins
- Headless Chromium with software rendering, 640x480 pictures.
