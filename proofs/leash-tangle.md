# Proof report: leash tangle risk on the trail

Commit: d0c04d3e66075153c4894d7ee05607e1e37636de
Date: 2026-12-27
Checked by: Claude, https://claude.ai/code/session_01RTjLHe4s74AWyaaG83wsdp

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/leash-tangle/build.log | |
| 2 | Frame-stepped: brisk walking fills the meter, slow walking drains it | PASS | proofs/leash-tangle/check.txt | run with proofs/leash-tangle/check.cjs |
| 3 | The same check fails with the fill rate at 0 | PASS | proofs/leash-tangle/check-fill-0.txt | 8 checks fail, exit code 1; run at 598048f, before the help-text and dog-crowding changes |
| 4 | A full meter stops the pack for 3 seconds, then the walk goes on | PASS | proofs/leash-tangle/check.txt, proofs/leash-tangle/hd-tangled.jpg | |
| 5 | The round ends with its time and tangle count, and can start again | PASS | proofs/leash-tangle/check.txt, proofs/leash-tangle/hd-end.jpg | |
| 6 | Rushing is slower than managing the meter | PASS | proofs/leash-tangle/check.txt | scripted players: always slow 122.5 s, always brisk 128.1 s with 17 tangles, managed 93.6 s with none |
| 7 | `?tune` sliders change speed limit, fill rate and drain rate | PASS | proofs/leash-tangle/check.txt | |
| 8 | The old trail froze before its end; the new one does not | PASS | proofs/leash-tangle/old-trail-freeze.txt, proofs/leash-tangle/check.txt | on main at 521d801, after 115.4 s of normal or 74.8 s of brisk walking |
| 9 | Script time per frame is about the same as the old trail | PASS | proofs/leash-tangle/script-cost.txt | medians 0.79 and 0.78 ms, drawing off; single runs vary far more than 5% |
| 10 | Frame rate within 5% of the old trail | NOT_RUN | | no graphics chip in the cloud container |
| 11 | People replay it more than the old trail | NOT_RUN | | Ian's three-person playtest, due 2027-01-31 |

Compared with painting 14: proofs/leash-tangle/beside-painting-14.jpg. Three biggest gaps, all older than this change: open lawn where the painting has dense woods, a grey sky, and rocks and shrubs that are smooth blobs. Draft PR 25 repaints this level.

## Skipped
- The three visual gaps: the task allows no art changes.
- Safari and real touch screens. Drag was tested with a mouse.
- The other six levels: only `src/levels/trail.js` changed.

## Mocks and stand-ins
- Headless Chromium with software rendering. The clock and frame callback are replaced so time moves in fixed steps; drawing is off in the logic checks.
- Scripted players in claim 6, not people.
- The playtest page (first version checked in proofs/leash-tangle/playtest-page.txt) runs the old trail with the freeze fix from claim 8 added. Later versions combine this branch with PR 25 in a scratch build.
- The pictures and script-cost.txt were made before the dogs crowded in; that change is one line of arithmetic.
