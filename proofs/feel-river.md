# Proof report: game feel and sound in the Golden River level

Commit: ea3edd6c4bde2fe2789ec9353be05d0ab5643043
Date: 2026-12-27
Checked by: Claude, https://claude.ai/code/session_01RTjLHc8Yo6C6rsBhDeeVgm

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/feel-river/build.log | |
| 2 | Wade, step, paddle, shake, throw, splash, catch, treat and win cues fire on their events | PASS | proofs/feel-river/checks.txt | counts read from the running game; the dog was moved to the ball, treats, deep water and beach by script |
| 3 | Every cue makes a non-silent signal and a sample mix does not clip | PASS | proofs/feel-river/sounds.txt | rendered offline; mix peak below 1.0 |
| 4 | M and the button mute, and the choice survives a reload | PASS | proofs/feel-river/checks.txt | checks the mute state, not speaker output |
| 5 | Reduced motion keeps the view at 70 degrees while running | PASS | proofs/feel-river/checks.txt | the catch pause uses the same switch and was not tested separately |
| 6 | The other six levels load with no page errors and no sound button | PASS | proofs/feel-river/other-levels.txt | |
| 7 | Droplets are small, white and at the paws (vs reference/painting-16.png) | PASS | proofs/feel-river/run-4k.jpg, proofs/feel-river/splash.jpg | judged by eye |
| 8 | The sounds are pleasant and well balanced | NOT_RUN | | Ian replied "good" to the sound sample on 2026-12-27; no listening test in play |
| 9 | 60 fps on the MacBook | NOT_RUN | | no Apple GPU in the cloud container |

Three biggest gaps to painting 16, all older than this change: cottonwoods are brown, not golden yellow; the water lacks blue sky reflection and strong sun sparkle; a buddy dog can block the view of the player.

## Skipped
- The three gaps above: outside this task.
- `run-4k.jpg` was taken one commit earlier; since then only the run zoom formula changed, with the same 70 to 77 degrees here.
- The thud cue in play (the test ball landed in water); it was only rendered offline.
- Safari, touch screens and real speakers.

## Mocks and stand-ins
- Headless Chromium with software rendering, at `?scale=0.5`; scripted dog positions as noted in claim 2.
