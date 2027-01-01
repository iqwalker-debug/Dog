<!-- Structure follows "Anatomy of an Effective CLAUDE.md" (Dec 2026). The step-by-step build log
     is in docs/agent/history.md and the original brief in docs/agent/brief.md; keep them there. -->

# Dog

A 3D dog-adventure game in Three.js set in Austin in summer. The look is a bright anime summer, set by Ian on
2026-12-27; the bar is Ian's 10 screenshots, described in `docs/agent/brief.md`. The golden cinematic look and the
watercolor after the paintings in `reference/` stay behind flags. Picture quality beats adding features.

## Architecture

- `src/painterly.js` - the rendering foundation: paint filter, paper grain, glints, riverbed
  caustics, water, dynamic resolution, N8AO. Extend it; never replace it.
- `src/cinema.js` - the final picture: sun, lens, glow, grade. `SUMMER` (anime summer) is the default; `?look=golden` and
  `?look=paint` are the older looks
- `src/upscale.js` - draws small and sharpens up to the canvas; `painterly.js` changes the drawn size to hold 60 fps
- `src/flora.js`, `src/air.js`, `src/mirror.js` - summer flowers and grass, petals and butterflies, water mirror
- `src/vista.js` - the painted valley round the trail and the bluff: 3 rings from `tools/blender/vista.py`
- `src/scenery.js` - sky, leaf-card foliage, grass and wind shared by every level
- `src/dog.js` - a dog: body, face, poses, swim/shake; built from `sculpt.js` (SDF shapes ->
  MarchingCubes), `fur.js` (shell fur), `gait.js` (planted paws, 2-bone IK), `breeds.js` (11 breeds)
- `src/dogmesh.js` - summer look: lab and doodles as one skinned mesh from `tools/blender/dogs.py`
- `src/alive.js` - summer look: what a dog does on its own (starts, stops, rest, panting) and how buddies play
- `src/people.js` - summer look: the adults on the trail (`makeAdult`), from `tools/blender/people.py`
- `src/world.js` - shared engine for dog-controlled levels: sky, water, terrain, forest, player,
  buddy AI, treats, fetch
- `src/marks.js` - pee checkpoints, poop and stamina for `runLevel` levels; the rules are the `RULES` numbers at its top
- `src/combat.js` - bandits and the fight (Pounce, Bark, hearts, Bandit King) for levels with `camps`; its numbers are `FIGHT` and `FOES`
- `src/things.js` - named places, digs, leaf piles, a flag race and ducklings for levels with `places` and `things`; numbers in `THINGS`; `src/critters.js` - birds and rabbits that come back (`WILD`)
- `src/levels/places/*.js` - the outer ground, limits and named places of river, creek and bluff (summer look)
- `src/guide.js` - goals, hints, Menu and end card for all five levels; `src/scent.js` - Sniff: paw prints to the nearest treat
- `src/feel.js` - code-made sounds, splash/dust specks; a level opts in with `feel: true` (river)
- `src/levels/pool.js` - the summer swimming hole (scenery, reef water, toys); `swimhole.js` runs it and holds the older looks
- `src/levels/*.js` - one file per level; `station.js` + `swimstation.js` are painted stations
  (the painting is the scene, only the dogs are 3D: the route to reference quality on weak GPUs)
- `src/trees.js` (EZ-Tree oaks), `src/textures.js` (Poly Haven CC0 detail), `public/stations/`
  (station paintings)
- Flow: `index.html` -> `main.js` -> `levels/<?level=>.js` -> `world.runLevel(...)` -> painterly
- `reference/` - the 16 target paintings; `gaitlab.html` - side-view gait test page

## Stack

- Plain JavaScript ES modules (the brief says TypeScript; the code is JS, keep it JS)
- Three.js 0.170, Vite 5, npm; postprocessing, n8ao, @dgreenheck/ez-tree
- Target: 4K at 60 fps on an RTX 3070 / M2 Pro, and playable on Ian's MacBook (A18 Pro, 8 GB)
- Do not add new dependencies without asking; credit any new asset in `CREDITS.md`.

## Commands

- Install: `npm install`
- Dev server: `npm run dev` (open the URL it prints)
- Build: `npm run build` (no tests or typecheck exist; the build is the check)
- Gait test: `gaitlab.html?breed=husky&speed=3.2[&bumpy][&gait=old]`; `window.step(n)` advances
- Proof check: `python3 tools/proof_check.py` (must pass before every commit, next to the build)
- Done means: `npm run build` and the proof check pass, and a proof report in `proofs/` shows the
  changed level's screenshot compared with its reference painting.

## Proof before done

Never call work done without a proof report. Proxies like "it compiles" or a self-report do not count.
- A proof report is a file in `proofs/`, copied from `proofs/TEMPLATE.md`: every claim marked PASS,
  FAIL or NOT_RUN with its evidence file, the commit SHA it was checked against, what was skipped
  and why, and any mock or stand-in used.
- Evidence is a file saved in this repo (log, screenshot, measurement). A link does not count.
- Anything marked done in a Markdown file (`DONE`, struck-out text, a checked box, or "step N" in
  parentheses) carries `proof: proofs/<name>.md` in the same bullet.
- A PR description links its proof report. "Screenshot in PR comment" counts only if the comment exists.

## Debug flags and keys

- `?level=swimhole|trail|bluff|creek|river|station|swimstation`; L cycles levels, T/1 swap
- K, the on-screen button or `?res=4k`: a 3840x2160 canvas (remembered; the drawn size still follows the frame rate)
- `?look=golden`, `?look=paint` older looks; `?scale=0.5` render scale; `?capture` screenshots; `?ao=0`; `?hour=12..17.5` (stations);
  `?gait=old`; F3 FPS, render scale and gait cost;
  the Speed button times the whole picture and each part of it (`src/measure.js`)
- `?showroom[=breed][&face][&pose=lie]` dog line-up and close-ups; keys 1-0 swap breed,
  C cycles poses, V switches POV on the trail, F starts fetch

## How to work

1. Think before coding. State assumptions. If a request has two readings, name both and ask.
   If a simpler approach exists, say so.
2. Simplicity first. Write the minimum code that solves the request. No speculative
   features, single-use abstractions, or config nobody asked for.
3. Surgical changes. Touch only what the task needs. Match existing style. Mention
   unrelated dead code; do not delete it. Remove only the orphans your change created.
4. Goal-driven execution. Turn the task into a check (a screenshot against a painting, a
   gaitlab frame, the build), then loop until it passes. For multi-step work, write
   "step -> verify: check" before starting.
These bias toward caution; on one-line fixes, use judgment instead of asking.

## Conventions (only what the code does not already show)

- After each step: screenshot at 3840x2160 with Playwright, compare with `reference/`, list
  the 3 biggest visual gaps, and fix them.
- Each step adds a section to `docs/agent/history.md` (what, flags, lessons, `proof:` link). Keep
  CLAUDE.md short.
- Painted vertex colors carry the palette; textures add luminance detail only (`addDetail`).
- New dog-controlled levels go through `world.js`, not one-off scenes.

## Boundaries

Always:
- Call `dog.setGround(groundFn)` in a level, or ground is flat at groundY.
Ask first:
- Changing the art direction in `docs/agent/brief.md`; new dependencies or assets.
Never:
- Replace `painterly.js`, or add UnrealBloomPass (it rendered black; glints replace bloom).
- Edit or overwrite the paintings in `reference/`.

## Gotchas

- EZ-Tree's leaf shader ignores `instanceMatrix`: place trees as Mesh clones, not InstancedMesh.
- Stations: the far painting layer must stay inside the sky sphere (radius 320). Camera looks +z,
  so world +x is screen-left. Read eye level where the far waterline meets the wall, then check
  it in a screenshot; guesses were wrong twice.
- `bleed` in painterly.js is 0.7 on stations and 0 elsewhere.
- Skill packs: the `dog` cloud environment's setup script links gstack's skills and installs pstack
  and Matt Pocock's skills as plugins (`.claude/settings.json`); mstack's skills are in
  `.claude/skills/`. Do not run gstack's `./setup` or `/gstack-upgrade` (they add hooks, a usage log
  and update checks); keep gstack's `telemetry: off` and `update_check: false`.

## Docs map (read the relevant file before working in that area)

- Art direction, dog list, levels, performance targets: `docs/agent/brief.md`
- What each step built and learned (fur, faces, poses, gait, stations): `docs/agent/history.md`
- Which painting is which: the `reference/` list in `docs/agent/history.md`
- Asset licenses: `CREDITS.md`
- Proof reports and their template: `proofs/` (start from `proofs/TEMPLATE.md`)
