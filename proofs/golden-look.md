# Proof report: golden cinematic look on all 7 levels

Commit: 81ad0db144b78514285895ba75efcee61eb178d2 (last code change; claims 2, 3, 4, 5, 6 and 8 ran on e434a51382dd8d9f081dab9be1dee13e0b950000 or the working tree just before it, which differs only in how `?ao=0` finds its depth)
Date: 2026-12-27
Checked by: Claude, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/golden-look/build.log | |
| 2 | All 7 levels load and draw at 3840x2160 with no page errors | PASS | proofs/golden-look/levels-4k.txt | headless Chromium, software rendering |
| 3 | Each level was compared with the watercolor pass and its painting | PASS | proofs/golden-look/watercolor-golden-painting.jpg | `<level>-4k.jpg` holds each full frame; gaps are listed below |
| 4 | K, the button and `?res=4k` set the canvas to 3840x2160; the choice survives a reload | PASS | proofs/golden-look/controls.txt | |
| 5 | Swimming hole keys and drag raise no errors; L visits all 7 levels in order | PASS | proofs/golden-look/controls.txt | checks for errors, not for how it feels |
| 6 | `?look=paint` still draws the watercolor on the river, painted creek and swimming hole | PASS | proofs/golden-look/look-paint.jpg | the playable copy also loads all 7 levels in both looks (controls.txt) |
| 7 | `?ao=0` still draws the golden look with mist | PASS | proofs/golden-look/ao-off.png | river only |
| 8 | Dogs have tapered legs and paws with toes | PASS | proofs/golden-look/dogs.jpg | 4 of 11 breeds, captured before the last water changes |
| 9 | 60 fps at 4K, or in the default mode, on a real GPU | NOT_RUN | | no GPU in the cloud container |
| 10 | Safari and touch | NOT_RUN | | headless Chromium only |

## Biggest visual gaps
1. Dogs: curly coats look like carved clumps close up, bodies are long for their legs, and dark legs keep a slight teal tint under water.
2. Swimming hole: dark water in the foreground, no reflection of the graffiti wall, and none of the painting's people.
3. Trail and bluff: the light shafts hardly show, because leaves or the cliff cover most of the sky.

## Skipped
- Frame rate, Safari and touch: they need Ian's MacBook.
- A new trial merge with PR 24 (game feel and sound).

## Mocks and stand-ins
- Software rendering (SwiftShader) instead of a real GPU, and `?scale=1` in a 3840x2160 window for the 4K frames.
