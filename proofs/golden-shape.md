# Proof report: golden retriever shape, second round (flat paint)

Commit: 47fe3982fc96a7e6ef6ee910ba4318c64165cff4
Date: 2026-12-28
Checked by: agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/golden-shape/build.log | |
| 2 | The model shows in the river level with no page errors | PASS | proofs/golden-shape/golden.jpg | face at about the chase camera's downward angle: proofs/golden-shape/face.jpg |
| 3 | Paws do not slide, sink or float from walk to sprint and in a turn | PASS | proofs/golden-shape/gait.txt | |
| 4 | Legs stretch at most 1.10 | PASS | proofs/golden-shape/gait.txt | 1.07 in a turn; 1.01 or less straight ahead |
| 5 | Sit and lie hold together | PASS | proofs/golden-shape/poses.jpg | taken at c015ce9, before the brow and elbow change |
| 6 | Color maps under 200 KB | PASS | proofs/golden-shape/size.txt | |
| 7 | Sway is stored in vertex alpha, .91 to 1 | PASS | proofs/golden-shape/sway.txt | read at c015ce9; no shader reads it yet |
| 8 | Looks as good as the people and cats in the reference | NOT_RUN | | for the owner to judge, with the coat on |
| 9 | Frame cost and 60 fps | NOT_RUN | | no real GPU here; to be measured with the coat |

## Skipped
- Other breeds were not rebaked. `dogs.py` changed for all of them, so their next bake needs a look.
- `?look=golden` and `?look=paint` were not photographed; no file in `src/` changed in this round.

## Mocks and stand-ins
- Headless Chromium with software rendering, 640x480 pictures.
