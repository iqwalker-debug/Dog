# Proof report: summer people, ninth pass

Commit: 100b6b03deda668e18c70fbba032081e98392cc5
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 081f57a73eee9ec84d361b96a02f2da3614826e1, 293a872eacaefb354899225826d1551e567769c3 and 100b6b03deda668e18c70fbba032081e98392cc5. Base for comparison: e8ee187.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-9/build.log | |
| 2 | Hair lies in large locks with one ring of light; no tuft on the bob | PASS | proofs/people-9/studio.jpg, proofs/people-9/before-after.jpg | by eye, before left and after right |
| 3 | No dotted strand ends | FAIL | proofs/people-9/studio.jpg | gone on the bob, the hiker and the silver hair; a few thin ends of the long hair still break up at about 5 m |
| 4 | Silver hair is neutral grey in shade, not lavender | PASS | proofs/people-9/before-after.jpg | by eye, in the shed; it leans slightly warm |
| 5 | Neck, collar and shoulder are one smooth outline | FAIL | proofs/people-9/studio.jpg | smooth with the arm down; a raised arm still makes a kink in the cloth and stripes at the armpit |
| 6 | Hands have separate, bent fingers | PASS | proofs/people-9/studio.jpg | by eye |
| 7 | Cloth has a few large folds and one shade shape | PASS | proofs/people-9/studio.jpg, proofs/people-9/before-after.jpg | by eye; the folds of the yellow and white shirts are faint in full sun |
| 8 | Hair and cloth sway, and wave and walk do not stretch | PASS | proofs/people-9/motion.jpg | six frames of each, by eye |
| 9 | No page errors on five levels | PASS | proofs/people-9/counts-errors.txt | |
| 10 | Cost at most +1 % on the trail, the only level with these people | PASS | proofs/people-9/cost.txt | mean -2.1 %, standard error 3.0 %, 30 runs each: an estimate, which cannot exclude a small rise; same draw calls, fewer triangles, smaller files |
| 11 | Golden and paint looks unchanged | PASS | proofs/people-9/old-looks.jpg | trail and bluff, by eye; columns: base, base again, new |
| 12 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Golden and paint in the other three levels.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo.
