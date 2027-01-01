# Proof report: speed pass on river, trail, creek and bluff

Commit: fd41dd66913d587af0c4cfe6ca9399348401a779
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/speed-pass/build.log | |
| 2 | Each level at least 20% cheaper standing at the start | PASS | proofs/speed-pass/still.txt | medians of 12 turns, ms of software-GPU time per frame: river 1162 to 781, trail 812 to 585, creek 987 to 779, bluff 810 to 566 |
| 3 | Each level at least 20% cheaper while moving | PASS | proofs/speed-pass/moving.txt | river 1126 to 748, trail 783 to 585, creek 952 to 759 (-20.3%, single runs scatter by 10%, so read it as about 20), bluff 728 to 500 |
| 4 | No visible loss at 590x988 and 1280x720 | PASS | proofs/speed-pass/phone.jpg | left before, right after, the same frame of both; wide window in proofs/speed-pass/wide.jpg; judged by eye. Creek: the light beams were drawn stronger to make up for creases that now show inside them |
| 5 | Trail, bluff and swimming hole: hardly a pixel moves; golden and paint: none | PASS | proofs/speed-pass/pixels.txt | e = summer, g = golden, p = paint (golden and paint on river, trail, swimming hole) |
| 6 | No console errors or warnings on 5 levels in 3 looks | PASS | proofs/speed-pass/console.txt | |
| 7 | 60 fps on a phone while moving | NOT_RUN | | no phone here; software-GPU time does not turn into phone fps |

## Skipped
- Golden and paint pictures of creek and bluff: every change there is gated to summer or draws the same mathematics.
- The capture at 3840x2160.

## Mocks and stand-ins
- Headless Chromium with software rendering, canvas 804x1520 drawn at 0.8, frames stepped by hand, seeded random numbers and, for the pictures, a faked clock.
