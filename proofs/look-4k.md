# Proof report: 4K look pass over all 7 levels

Commit: 3e2b1fb8a9c162caf6460c63dd17b3855d0f3222 (last code change; claims 4 to 6 ran on bae5fa4, one shader tweak earlier)
Date: 2026-12-27
Checked by: Claude, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/look-4k/build.log | |
| 2 | All 7 levels load and draw at 3840x2160 with no page errors | PASS | proofs/look-4k/levels-4k.txt | headless Chromium, software rendering |
| 3 | Each level was compared with its painting | PASS | proofs/look-4k/before-after-painting.jpg | `<level>-4k.jpg` holds each full 4K frame; gaps are listed below |
| 4 | K, the button and `?res=4k` set the canvas to 3840x2160; the choice survives a reload | PASS | proofs/look-4k/controls.txt | |
| 5 | Swimming hole keys and drag raise no errors; L visits all 7 levels in order | PASS | proofs/look-4k/controls.txt | checks for errors, not for how it feels |
| 6 | The branch merges with PR 24 (game feel and sound) and Golden River still loads | PASS | proofs/look-4k/controls.txt | two small text conflicts, solved by hand in a throwaway copy |
| 7 | Buddies block the player's dog less often on the river and bluff | PASS | proofs/look-4k/view-lane.txt | one run per cell; measured on an earlier commit of this branch |
| 8 | 60 fps at 4K, or in the default mode, on a real GPU | NOT_RUN | | no GPU in the cloud container |
| 9 | Safari and touch | NOT_RUN | | headless Chromium only |

## Biggest visual gaps
1. Dogs: lower legs look like tubes, curly coats smear close up, and dark legs turn flat teal under water.
2. Water: noisy at middle distance. The swimming hole has a dark foreground, no wall reflections and none of the painting's people.
3. Leaves and rocks: canopies are smoother than painted, boulders are rounder and leaf litter is sparse.

## Skipped
- Frame rate, Safari and touch: they need Ian's MacBook.
- A new view-lane run on the final commit.

## Mocks and stand-ins
- Software rendering (SwiftShader) instead of a real GPU, and `?scale=1` in a 3840x2160 window for the 4K frames.
- "Before" frames were captured at 960x540 with dynamic resolution, so they also look softer than the old game did at full size.
