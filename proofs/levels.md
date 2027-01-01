# Proof report: fuller, bigger river, creek and bluff

Commit: 23b35fdbc2d43a05b537acf3b6b905b2eb04198f
Date: 2026-12-31
Checked by: agent, https://claude.ai/code/session_01RTjLHbdGR3RnNSZ5vLHTaV

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | The build passes | PASS | proofs/levels/build.log | |
| 2 | Places, digs, piles, race, ducklings, checkpoints, knock-out and menu work on all three levels, and every spot can be reached | PASS | proofs/levels/things.txt | |
| 3 | The pack is with the player after long walks | PASS | proofs/levels/pack.txt | 15 s after the player stops; routes over walkable ground; bandits off |
| 4 | The faults found by a fresh phone player are gone | PASS | proofs/levels/player.txt | one check for each fixed finding that a script can judge |
| 5 | Fights, goals, hints, steering, checkpoints and reach still pass | PASS | proofs/levels/older-checks.txt | |
| 6 | The edge of the map is a hedge, wall, cliff or water | PASS | proofs/levels/edges.jpg | 42 points, looked at by the agent; one of them (creek -31,24) stops in flowers beside the bench; taken before the last fixes |
| 7 | The places look like places on a phone | PASS | proofs/levels/places.jpg | looked at by the agent |
| 8 | Drawing cost against the last playable copy | PASS | proofs/levels/cost.txt | start views: 6 fewer to 16 more draw calls and 16 to 23% more triangles; other views up to 64% more triangles; accepted, no limit was set |
| 11 | The top row keeps clear of the energy bar at 320 to 1280 px | PASS | proofs/levels/row.txt | added 1 Jan 2027, checked on the commit after 9c54eca; the old code fails at 320 and 390 px |
| 9 | 60 fps on Ian's iPhone | NOT_RUN | | no Apple GPU in the cloud container |
| 10 | A real person finds enough to do | NOT_RUN | | only agents played it |

## Skipped
- Sounds by ear, Safari, real touch.
- Trail and swimming hole did not change here; only their goals and hints were checked.
- Older looks (`?look=golden`, `?look=paint`) keep the old maps.
- From the player's list, not changed: the spring on the bluff looks flat, the dog drifts from the middle in a fight, the first Sniff trail on river and bluff leads into a fight after 10 to 20 m, and one creek leaf pile is open from the east only.

## Mocks and stand-ins
- Headless Chromium with software rendering in place of an iPhone. The dog is put beside a thing instead of walking there; `reach` and claim 2 prove that it can walk there.
