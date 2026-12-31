# Proof report: paws that hold on steps, whole stones at the creek, a calm lens on quick turns, more life in walk, run and landing

Commit: c968fd0bbb1d42402b51a98adf131a7482d73a5e
Date: 2026-12-31
Checked by: Claude (builder r4swim), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: a5ee32ead4238e7430147987cecd66ae5722d974.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/motion-lens/build.log | |
| 2 | Legs hold together on steps in all five levels, also while the dog shakes itself | PASS | proofs/motion-lens/step-check.txt | 12 breeds in bluff, creek, river and swimming hole, the pack of 4 on the trail. Longest leg bone 1.20 times its length (limit 1.25); base 1.51 while shaking |
| 3 | A planted paw near the ground moves at most 5 cm in a frame | PASS | proofs/motion-lens/step-check.txt | worst 5 cm (trail, 20 fps), 4 cm in the other levels; base up to 10 cm |
| 4 | No slip on flat ground in walk, trot, run, sprint and turn | PASS | proofs/motion-lens/gait-flat.txt | 0 cm; red golden, husky, French bulldog, lab |
| 5 | No splinter of rock is left at the creek, phone and wide | PASS | proofs/motion-lens/creek-phone-before-after.jpg, proofs/motion-lens/creek-wide-before-after.jpg | by eye, 6 headings at one spot; every stone is whole and the dog's head is seen. Near the lens a whole stone can now fill the right edge (creek_W_h2) |
| 6 | Quick left and right turns (every 0.4 s): the lens turns half as fast and without jerks | PASS | proofs/motion-lens/lens.txt | creek and bluff, wide and phone: 95 % of the time below 0.91 rad/s, base 1.77; largest change in 1/60 s 0.60 rad/s, base 2.70 |
| 7 | Turns every 0.8 s: the lens no longer crosses behind the dog | PASS | proofs/motion-lens/lens.txt | 0 to 2 side changes a minute, base 38 to 72 |
| 8 | Half circles (1.6 s one way): fewer side changes | FAIL | proofs/motion-lens/lens.txt | 35 a minute before and after: the lens follows a real turn. It lags further, 1.06 rad at most, base 0.82 |
| 9 | Walk: shoulders roll against the hips; run: more back flex | PASS | proofs/motion-lens/trunk.txt, proofs/motion-lens/gaits-before-after.jpg | chest roll 0 to 5.8 degrees in the walk, 4.1 in the trot; back flex 34 to 46 degrees in the run |
| 10 | The body gives after a step down | PASS | proofs/motion-lens/step-down-before-after.jpg, proofs/motion-lens/gait-flat.txt | 35 cm step at 4.5 m/s: hips fall to 63.8 cm after landing, base 66.8 |
| 11 | Golden and paint looks unchanged: 0 px | PASS | proofs/motion-lens/old-looks.txt | five levels, run keys held |
| 12 | No console errors in five levels, three looks | PASS | proofs/motion-lens/console.txt | |
| 13 | Start views keep their composition, 1280 x 720 and 390 x 844 | PASS | proofs/motion-lens/start-views.txt, proofs/motion-lens/start-views.jpg | dog and lens stand in the same place; up to 1.9 % of pixels differ, by eye in dogs, water and clouds that move |
| 14 | Dogs on the phone's trail stay as clear of the buttons as before | PASS | proofs/motion-lens/trail-buttons.txt | same figures as proofs/sight-camera/trail-buttons.txt; steering left still puts a dog behind a button 1.3 % of the time |
| 15 | Within 250 draw calls and 700k triangles, and the same as the base | PASS | proofs/motion-lens/cost.txt | start views of creek, bluff, swimming hole; creek 246 calls |
| 16 | Cost not higher | NOT_RUN | proofs/motion-lens/cost.txt | measured, but too noisy to decide: creek frame +1.7 % +- 1.6 %; gait code 0.0272 and 0.0275 ms |

## Skipped
- Ears and tail: they already lag through springs in dogmesh.js, which another builder owns; not changed.
- Base step check: only 3 breeds, without river and swimming hole.
- Cost while walking: the two builds then look at different views. Frame rate on a real GPU: none here.
- Comparison of the gaits with film of real dogs: by knowledge and by eye only, no film was at hand.
- Creek stones were looked at from one spot; other spots only in the usual views.

## Mocks and stand-ins
- Headless Chromium with software rendering and a clock ticked by script; `tools/gait_lab.html` for the strips.
- The player is a script that holds keys.
