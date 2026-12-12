# Proof report: step 13, Violet Crown Trail arch station (painting 8)

Commit: b2708c46ed81eb2c6a9cdddfaa080b344b1737b1 (colour fix; layout claims first checked at 22d0079)
Date: 2026-12-12
Checked by: Claude Code, session https://claude.ai/code/session_01RTjLHeUfKhtv5Cmx6EaepJ

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/step-13-arch-station/build.log | ends `build_exit=0` |
| 2 | `?level=archstation` loads with a canvas and 0 page errors, at 1280x720 and 3840x2160 | PASS | proofs/step-13-arch-station/levels.txt, proofs/step-13-arch-station/archstation-3840.jpg | |
| 3 | The other stations and two dog levels still load with 0 errors | PASS | proofs/step-13-arch-station/levels.txt | station, swimstation, swimhole, trail; 3D levels keep ACES and the grade (L reloads the page) |
| 4 | The frame matches painting 8's layout: sign, arch legs, walker, meadow in place; painted dogs out of frame | PASS | proofs/step-13-arch-station/compare.jpg | top: game at 3840x2160; bottom: painting 8 crop |
| 5 | 3D doodle (blue harness) screen-left and husky screen-right, on the path, as in the painting | PASS | proofs/step-13-arch-station/compare.jpg, proofs/step-13-arch-station/archstation-1280.jpg | |
| 6 | The player walks the path at the same rate as on the existing creek station | PASS | proofs/step-13-arch-station/walk.txt | headless 2 fps, so both move slowly |
| 7 | The dog can walk through the arch to the far path | NOT_RUN | | at 2 fps the walk would take minutes of real time; bounds are set from measurements, not walked |
| 8 | Colours match the painting | PASS | proofs/step-13-arch-station/colour.txt, proofs/step-13-arch-station/stations-before-after.jpg, proofs/step-13-arch-station/compare.jpg | sky inside the arch: blue minus red was -0.028 (grey) before, +0.149 after, +0.139 in the painting; whole-frame saturation within 0.02 and brightness within 5% on all three stations. Cause: ACES tone mapping plus a second paper grade; stations now skip both |
| 9 | 60 fps on the MacBook Neo | NOT_RUN | | no Apple GPU in the cloud container |

## Skipped
- Walking through the arch and playing fetch: too slow at 2 fps in headless Chromium.
- Frame rate: no real GPU here.

## Mocks and stand-ins
- Headless Chromium (Playwright), software rendering; the 3840x2160 shot uses `?scale=0.5`.
- `vite preview` of the production build on localhost.
- Colour numbers: `python3 proofs/step-13-arch-station/measure.py after` and `sky.py` read screenshots from the session scratchpad; edit the paths to re-run.
- Re-run: `npm run build && npx vite preview --port 4173`, then `node proofs/step-13-arch-station/shot.cjs "?level=archstation" out.jpg 3840 2160`.
