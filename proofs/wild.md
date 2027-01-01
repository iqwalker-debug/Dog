# Proof report: birds and rabbits that come back, and the creek's edge

Commit: 7715f3672999d742f72109bdeae59ed203e0382c
Date: 2027-01-01
Checked by: agent, https://claude.ai/code/session_01RTjLHbdGR3RnNSZ5vLHTaV

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | The build passes | PASS | proofs/levels/wild-build.txt | |
| 2 | Less ground has nothing to do within 7.5 m: river 26 to 9%, creek 35 to 13%, bluff 33 to 7% | PASS | proofs/levels/gaps.txt | counts treats, digs, ducklings, leaf piles, the race start, the mother duck, checkpoints, camps, birds, rabbits; not the named places |
| 3 | After everything is collected: river 57 to 15%, creek 63 to 21%, bluff 67 to 16% | PASS | proofs/levels/gaps.txt | only what comes back |
| 4 | All 51 flocks fly up and come back; rabbits stay on dry open ground, every chase ends, tags are saved and Start over clears them | PASS | proofs/levels/wild.txt | |
| 5 | A rabbit can be tagged, but not every time: 32 of 54 | PASS | proofs/levels/wild.txt | a script that turns as fast as the keys do and reacts after 0.25 s; the limit was 40 to 90% for each level |
| 6 | Every stop inside the land stands on something one can see | PASS | proofs/levels/stops.jpg | 167 pictures, looked at by the agent, taken on 299c106; stops made by steep ground were not photographed |
| 7 | Older checks still pass | PASS | proofs/levels/wild-older-checks.txt | the full set ran before the last join; on this commit: reach, goals and player on river, things on river and creek, the pack, the top row |
| 8 | Birds and rabbits can be seen | PASS | proofs/levels/wild.jpg | looked at by the agent; in the densest flowers a rabbit shows mostly when it hops |
| 9 | 60 fps on Ian's iPhone | NOT_RUN | | no Apple GPU in the cloud container; the new code costs about 0.3 ms a frame in Chromium and 3 draw calls |
| 10 | A real person likes the chase | NOT_RUN | | only a script played it |

## Skipped
- Sounds by ear (`flap` is new), Safari, real touch.

## Mocks and stand-ins
- Headless Chromium with software rendering; `wild.cjs` and `gaps.cjs` switch the drawing off, `wild.cjs` also the water mirror. The dog is put beside each animal instead of walking there.
