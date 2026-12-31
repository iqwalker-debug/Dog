# Proof report: bandits and a fight on river, creek and bluff

Commit: 116d179ba46778b08e3bd552ee2669936f739347
Date: 2026-12-31
Checked by: agent, https://claude.ai/code/session_01RTjLHbdGR3RnNSZ5vLHTaV

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | The build passes | PASS | proofs/combat/build.log | |
| 2 | All three camps of all three levels can be won with the two actions, no page errors | PASS | proofs/combat/fight.txt | real keys, 33 checks |
| 3 | Counter, thief, knock-out, pack attack, on/off switch, save, sign after a mark, King's warning, phone buttons | PASS | proofs/combat/rules.txt | 37 checks |
| 4 | Four faults from the code review fail on the old code and pass on the new | PASS | proofs/combat/review-before-after.txt | old runs show FAIL on purpose; the first "calm" and "king" cases there were bad tests, corrected in the last part |
| 5 | Goals, hints, steering, checkpoints and reach still pass on these levels | PASS | proofs/combat/older-checks.txt | 96 checks |
| 6 | A boss fight adds 8 to 14 draw calls to a frame of about 110 | PASS | proofs/combat/cost.txt | same place, bandits off and on |
| 7 | Bandits, warnings and hearts can be seen on a phone-size picture | PASS | proofs/combat/phone.jpg | looked at by the agent; the banner animation was paused for the picture |
| 8 | 60 fps on Ian's iPhone | NOT_RUN | | no Apple GPU in the cloud container |
| 9 | The fight has the right difficulty for a real person | NOT_RUN | | only an agent played it, at a low frame rate |

## Skipped
- Sounds by ear, Safari, real touch.
- Trail and swimming hole: they have no bandits. They were checked for goals and hints before the last fixes only.
- After these runs the banner moved down by 3% of the screen height (CSS only); only the phone case ran again.

## Mocks and stand-ins
- Headless Chromium with software rendering in place of an iPhone; the dog is put beside a camp instead of walking there.
