# Proof report: noses, brows, layered coats, rumps and running tails of the dogs, round 16

Commit: e522407e6354bd3475c344d7754df1cb4f5b6faf
Date: 2027-01-01
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

All checks ran on the tree merged with 1427a0b. The base is that same tree with the dogs of 85016fe (models, paints and the dog-round lines of `dogmesh.js`), so that only the dogs differ. `ports.txt` shows which files each port served. "By eye" means the builder alone looked.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-22/build.log | |
| 2 | Every dog file is whole after the disk was full | PASS | proofs/r4breeds-22/whole.txt | declared length equals real length, every picture decodes |
| 3 | Nose smaller, warm grey-brown, groove, nostrils, small light | PASS | proofs/r4breeds-22/heads-1.jpg, proofs/r4breeds-22/heads-2.jpg | by eye; `nose_size` .76 to .88 |
| 4 | Golden: no dark smudge at the brow, a lighter patch over each eye | PASS | proofs/r4breeds-22/heads-1.jpg | by eye |
| 5 | Neck, chest and back: layered locks along the body, no brown blots | PASS | proofs/r4breeds-22/body.jpg | by eye, golden, red golden, cream golden, collie, aussie, bernese, husky. Under the golden's chin some brown strokes are left |
| 6 | The same for the doodles' chest | FAIL | proofs/r4breeds-22/heads-2.jpg | still broad smooth areas |
| 7 | Husky and collie cheeks clean | PASS | proofs/r4breeds-22/heads-1.jpg, proofs/r4breeds-22/heads-2.jpg | by eye |
| 8 | Lab lip dark and thin | PASS | proofs/r4breeds-22/heads-2.jpg | by eye |
| 9 | Doodle muzzle curly, no smooth balloon left | FAIL | proofs/r4breeds-22/heads-2.jpg | better from the front; the bernedoodle from the side is still smooth |
| 10 | Bernedoodle: no white specks | PASS | proofs/r4breeds-22/heads-2.jpg | by eye |
| 11 | Frenchie has its own short muzzle on the drawn head | PASS | proofs/r4breeds-22/heads-2.jpg | by eye |
| 12 | Running tails never lower than 40 degrees below level | PASS | proofs/r4breeds-22/tails.txt | lowest 35 golden, 32 collie, 35 bernese; base 77, 68, 78 |
| 13 | Golden under water: no pointed locks at the breeches | PASS | proofs/r4breeds-22/swim.jpg | by eye; top row now, bottom left before |
| 14 | Back view better than the base | PASS | proofs/r4breeds-22/player.jpg | by eye, golden: clear gain. Collie, bernese and husky: small gain only |
| 15 | Player views at 1280x720, 1920x1080 and 390x844 are clean | PASS | proofs/r4breeds-22/player.jpg, proofs/r4breeds-22/phone.jpg | by eye; player.jpg: top base, middle now, bottom 1920 |
| 16 | Collie flicker within 10 % of 85016fe | PASS | proofs/r4breeds-22/flicker.txt | +7, +3, +5 % at 3, 5, 8 m |
| 17 | Bernese flicker within 10 % of 85016fe | FAIL | proofs/r4breeds-22/flicker.txt | +4, +5 %, but 0.90 to 1.06 (+18 %) at 8 m; most of it lies on the outline of the head. Husky at 3 m is +35 %: there its tail swings into the measured window |
| 18 | Cost at most +1 % at the upper end of the interval | PASS | proofs/r4breeds-22/cost.txt | one planned run, 300 paired rounds: median -0.34 %, 95 % -0.78 to +0.22 % |
| 19 | Trail under 250 calls and 700k triangles, color maps under 200 KB | PASS | proofs/r4breeds-22/calls.txt, proofs/r4breeds-22/size.txt | 220 calls, 603k triangles; largest color map 189210 bytes; `-n` maps up to 251142 |
| 20 | `?look=golden` and `?look=paint` are unchanged | PASS | proofs/r4breeds-22/looks.txt | 0 of 576000 pixels differ in four pairs |
| 21 | Paws do not slide, sink or float, seven models | PASS | proofs/r4breeds-22/gait.txt | 35 cases, all 0 |
| 22 | Five levels start without page errors | PASS | proofs/r4breeds-22/levels.txt | |
| 23 | Raccoon and skunk load and look the same | PASS | proofs/r4breeds-22/bandits.jpg | 0.12 to 0.40 % of pixels differ by more than 16 of 255; per pair left base, right now. Files not touched |
| 24 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- Raccoon and skunk were not baked again with the changed `dogs.py`; their next bake will change them
- Swimming was looked at for golden and doodle only; 3840x2160 pictures
- A saved comparison with the owner's photos: they are style guidance and stay out of the repo

## Mocks and stand-ins
- Headless Chromium with software rendering, fixed clock and fixed random numbers; cost is CPU time of that software GPU, with other programs running on the machine
- Pictures of heads, bodies, bandits and swimming use a test camera, not the player camera
- The second table in `flicker.txt` (inside the dark coat only) was chosen after the planned measure and decides no claim

## After the merge into the project branch

- FAIL: step check, 11 breed and level pairs (bluff 8, creek 3): 9 pass; collie and frenchie on the bluff lift one paw 0.76 (limit 0.75), only at 20 fps, on the rock at (15, -19.5). Evidence: `proofs/r4breeds-22/steps-merged.txt`.
- The check now clears the bandits first. Before that all pairs failed, with a "slip" of 24 m: a knocked-out dog wakes up at its last checkpoint. The limits are unchanged.
