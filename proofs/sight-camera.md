# Proof report: no round hole, a lens beside the dog's back, nothing at the lens, trail dogs clear of the buttons

Commit: 501dd8345e09bb17a2fcd5404cb45ceae52f42b0
Date: 2026-12-31
Checked by: Claude (builder r4swim), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 92ae98d. All claims but the build were checked on 95d8116654dc7a885e1d686e7ee85b5c568ddc24; the commit above adds only the merge of 2 lines about treats in src/world.js.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/sight-camera/build.log | on the commit above |
| 2 | Rocks no longer open in a round hole; the dog stays seen | PASS | proofs/sight-camera/wide-before-after.jpg, proofs/sight-camera/phone-before-after.jpg | by eye; creek_W_h2, creek_W_h4, creek_P_h2 |
| 3 | No loose splinter of rock is left beside the gap | FAIL | proofs/sight-camera/phone-before-after.jpg | creek_P_h2: a small one hangs left of the dog's head |
| 4 | From behind, head, back and tail read apart in bluff, creek, river and swimming hole, wide and 390 x 844 | PASS | proofs/sight-camera/wide-before-after.jpg, proofs/sight-camera/phone-before-after.jpg | by eye |
| 5 | Start views unchanged at 1280 x 720 | PASS | proofs/sight-camera/start-views.txt | at most 0.08 % of pixels differ (bluff); the phone start of the trail changes on purpose (claim 7) |
| 6 | The lime leaf and the blurred stone at the phone's lens are gone | PASS | proofs/sight-camera/phone-before-after.jpg | creek_P_p270, creek_P_t270. The leaf stood 5.4 m away and was too pale: it is green now. The edge of a stone still shows at the right of creek_P_t270 |
| 7 | Trail at 390 x 844: all dogs stay clear of the buttons | FAIL | proofs/sight-camera/trail-buttons.txt, proofs/sight-camera/trail-buttons-before-after.jpg | right-hand dog behind a button in 0.6 % of samples, by 8 px at most, before 83 %; steering left 1.3 % (before: 88.6 % for the third dog); Menu never |
| 8 | Golden and paint looks unchanged: 0 px | PASS | proofs/sight-camera/old-looks.txt | five levels, 45 frames with run keys held, 1280 x 720 |
| 9 | No console errors in five levels, three looks | PASS | proofs/sight-camera/console.txt | |
| 10 | Gait on steps still holds | PASS | proofs/sight-camera/step-check.txt | bluff, creek, river; red golden, husky, French bulldog |
| 11 | Cost not higher | NOT_RUN | proofs/sight-camera/cost.txt | measured, but too noisy to decide: creek +1.5 % +- 3.0 %, swimming hole -2.5 % +- 3.4 %, start views only |

## Skipped
- Draw calls and triangles: not counted; no object was added.
- Cost while walking: the two builds then look at different views.
- Played by hand on a real phone: none in the cloud container.
- The reference photos were compared by eye and are not in the repo.
- On the trail, stones near the lens do not open (that view has no single dog); only plants fold.

## Mocks and stand-ins
- Headless Chromium with software rendering and a clock ticked by script.
- Trail buttons: dogs are boxes of 0.9 x 0.32 x 0.75 m, 900 samples from 6 m to 154 m. The Menu button is a rectangle at its place on the gameplay branch; Sniff, Throw and More take the same three places as Call, Brisk and More.
