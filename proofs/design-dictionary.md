# Proof report: game design dictionary, goals, hints, sniff and menu

Commit: 1be7ea6a172c57ea44b20d773491d29b2096ec8a
Date: 2026-12-31
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHbdGR3RnNSZ5vLHTaV

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `vite build` passes | PASS | proofs/design-dictionary/build.log | |
| 2 | Hints, goals, Menu, Sniff, the end card and Next work by tap on all five levels | PASS | proofs/design-dictionary/check-swimhole.txt, check-trail.txt, check-bluff.txt, check-creek.txt, check-river.txt | 63 checks. The treats are taken by a script that puts the dog on them |
| 3 | Every treat and checkpoint can be reached on foot in the default look | PASS | proofs/design-dictionary/reach.txt | On the bluff 2 of 12 could not be reached before. The trail has no treats |
| 4 | The creek can be finished in the older looks (`?look=golden`, `?look=paint`) | FAIL | proofs/design-dictionary/reach-golden.txt | One treat lies on a slab that the dog cannot climb. Found in review, left open; the default look is not affected |
| 5 | A trembling thumb does not steer, a long drag runs, throws go where the dog looks | PASS | proofs/design-dictionary/controls-river.txt, controls-swimhole.txt, controls-trail.txt | |
| 6 | The mistakes from the code review and the player test are fixed | PASS | proofs/design-dictionary/review-before.txt, review-after.txt | 7 cases failed on e0f67ff; 10 cases pass now, 3 of them written later and not run on the old build |
| 7 | The rules for checkpoints, poop and stamina still hold | PASS | proofs/design-dictionary/pee-river.txt, pee-creek.txt, pee-bluff.txt | 39 checks |
| 8 | The private playable page opens all five levels from the menu | PASS | proofs/design-dictionary/page.txt | Served on this machine, not on claude.ai |
| 9 | Almost no extra drawing | PASS | proofs/design-dictionary/draw-calls.txt | 1.5 draw calls more, only while the paw prints show |
| 10 | It reads well on a phone screen | PASS | proofs/design-dictionary/phone.jpg | Looked at in 390x844 screenshots; the level art is unchanged, so there is no new comparison with the paintings |
| 11 | Speed, Safari and touch on a real iPhone | NOT_RUN | | No iPhone here |
| 12 | The sounds on creek and bluff sound right | NOT_RUN | | Nobody listened |

## Skipped
- Finishing a level from start to end by hand. The player test found first treats, but no one played a whole level.
- A test with real new players. The first-time player was an agent with screenshots at a few frames a second.

## Mocks and stand-ins
- Headless Chromium with software rendering in place of Safari on a phone; touches from Playwright.
- The checks switch the picture off, so that the game runs at full speed.
- The Tab trap, the key let go in another window and the buddy's ball are played with scripted events.
