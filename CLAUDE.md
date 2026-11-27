# Dog — painted 3D dog game

## Run
- `npm install` then `npm run dev` (open the URL it prints)
- `?scale=0.5` forces internal render scale; `?capture` enables screenshots; F3 shows FPS
- `npm run build` must pass before every commit
- `npm run shot -- <level> [<level>...] [--size=1920x1080] [--wait=6] [--q="hour=17.5"] [--hud]` renders levels headless
  (default 3840x2160) into `shots/` (gitignored) and exits non-zero on page errors. This is the feedback loop:
  shoot, compare with `reference/`, fix, shoot again (2–3 passes).
- Shared tool permissions live in `.claude/settings.json`; personal notes go in `CLAUDE.local.md` (gitignored).

## Current state
- `src/painterly.js` — rendering foundation (paint filter, paper grain, glints, riverbed caustics, dynamic resolution). Extend, don't replace.
- `src/main.js` — Level 1 prototype (swimming hole, graffiti wall, dam, oaks, ripples, 2 AI dogs)
- `src/dog.js` + `src/fur.js` + `src/sculpt.js` + `src/breeds.js` — DONE (steps 2–3):
  sculpted one-piece bodies/heads (blended SDF shapes -> MarchingCubes), breed markings painted
  into the fur via vertex colors, two-segment legs, breed ears (flop/erect/bat) and tails
  (feather/plume/otter/pom/stub), collars/harnesses, shell fur with wet clumping, swim/walk/run/shake.
  10 breeds in breeds.js; keys 1–0 swap the player's breed; `?showroom` lines them all up,
  `?showroom=husky` gives a close-up. Faces (step 4): carved eye sockets, brows, cheeks, lips/flews, Frenchie wrinkles,
  nose with nostrils, iris/pupil/catch-light eyes with lids (blink, happy squint, eyes-closed
  bliss when idle on land), hinged jaw that pants with tongue out, short muzzle fur via aLen.
  `?showroom=golden&face` = portrait camera.
- Poses (step 5): dog.setPose('auto'|'sit'|'lie'|'stand') — auto sits after 4s idle, lies after 12s;
  dog.sniff(on) lowers head with nose twitch; C cycles poses in level 1; `?showroom=x&pose=lie`.
- Levels: `src/main.js` loads `src/levels/<name>.js` from `?level=`. swimhole (default, level 1),
  trail (level 5: pack walk, 4 dogs on verlet-rope leashes, sniff breaks, NPC walkers, oak canopy
  dapple, wildflowers, leaf litter; V = POV/3rd person). T in level 1 -> trail, 1 in trail -> back.
- `src/world.js` (step 6): shared engine for dog-controlled levels — runLevel({groundH, waterY, build, ...})
  gives sky/sun/water/terrain/forest/scatter helpers, player dog (swim when deep, wade + wet when shallow),
  buddy AI (follow, wander, sniff, chase ball, bring it back), 12 treats per level, fetch race (F / double-tap),
  L cycles levels: swimhole -> trail -> bluff -> creek -> river.
  Levels 6 bluff (boulders are part of the ground — hop them), 7 creek (stepping slabs, pool, prickly pear,
  susans, caustics), 8 river (golden shallows, heavy glints, far wall, skyline).
  Next: levels 2–4 (greenbelt creek, off-leash park, Violet Crown arch), swim races, painted texture detail
  on trunks/leaves, migrate swimhole onto world.js.
- Game shell (step 13): `src/shell.js` — title screen (no `?level=`; painted swimming hole runs behind it), level select
  with thumbnails (`public/thumbs/<id>.jpg`, regenerate from `npm run shot`) and stars, Esc pause (levels check
  `shell.paused` at the top of tick), intro card + iris transition after the first frame, styled HUD (`shell.setTreats`,
  `setFetch`, `toast`), level-complete banner, localStorage save (`dogdays.v1`). `shell.LEVELS` owns order + names; L = next.
  `src/audio.js` — all-synth WebAudio: per-level ambience (water/cicadas/birds/wind), generative music, sfx (`sound.step`,
  `splash`, `bark`, `treat`, `fanfare`…). M mutes. UI hidden with `?capture` / `?showroom`.
- Step 14: `src/levels/greenbelt.js` (`?level=greenbelt`, painting 2 → `public/stations/greenbelt.jpg`) = brief level 2 as a
  station. Calibration: camera tilt shifts the painting too, so solve cropY and tilt together from where the far waterline
  sits in the image (0.28 here → cropY 0.28, tilt 0.6°). Paintings 7/8 can't be stations at 16:9: their clean band
  above the painted dogs is too thin (arch crown or path gets cut).
  `grassTuftGeometry()` + `swayMaterial()` in world.js replace cone grass (wind-swayed, no dark undersides); used in
  creek + bluff. Wading dogs stand (no auto sit/lie when water > 15 cm), get idle ripples and a waterline foam ring.
  Pass `waterY = -1e9` to `dog.update` on dry levels.
- Step 15 — The Ninth Bell (`src/levels/foundry.js`, `?level=foundry`, target `reference/ninth-bell.png`): flooded bell
  foundry. Stone causeway + bollards + sagging ropes, brick arcade (ExtrudeGeometry bays; arch holes must sit fully
  inside the shape or triangulation fails) with waterwheels/falls, iron-glass vault whose glazing bars and vine canopy
  cast the dapple (alpha-tested, `customDepthMaterial` needed or the vault shadows as one solid sheet), giant verdigris
  bell (LatheGeometry profiles must run bottom->top or normals point inward and it renders black), lit workshop,
  aqueduct + hill town. Ring 8 bells (`cfg.collect`: custom collectibles that stay in the world) and the ninth tolls.
  Brief: chase 2.1 m to the hindquarters, 65° horizontal lens (`cfg.chase.hfov`), low dog-level eye
  (`chase.ground: true` measures heights from the ground, not the body), `chase.orbit` swings round to the dog's right.
  Canter: 3-beat pattern in gait.js between trot and gallop, stride cycle-locked to 0.67 s, fore/hind rocking.
  Gear: `createDog({ breed, gear: { type: 'scarf', color, bag } })` — scarf tails are verlet ribbons, bag has a swinging
  brass bell. `mergeStatic(scene, before)` in world.js merges static meshes per material (`userData.dynamic` opts out).
  `sound.bell(n)` / `sound.greatBell()` = inharmonic bell partials.
- `reference/` — Ian's 16 target paintings. Compare screenshots against these.
  - 1–8: swimming hole, greenbelt creek, off-leash park, Violet Crown Trail arch
  - 9: French bulldog (fawn, black mask, blue harness) + red doodle lounging on granite boulders
  - 10: golden retriever (eyes closed, tongue out) + red doodle in sunflower bandana on creek rocks
  - 11: walker with 5 leashed dogs on a shaded trail (husky, black/white bernedoodle, red golden, cream golden, doodle)
  - 12: dogs crossing a dry limestone creek bed under a layered limestone bluff
  - 13: wet red golden retriever on limestone ledges (target for wet-fur look)
  - 14: POV of walking 4 leashed dogs up a rocky trail toward a walker
  - 15: hill-country creek landscape: oak canopy, prickly pear, black-eyed susans, limestone slabs
  - 16: black lab, white doodle, red doodle wading shallow golden-bottom river with sun sparkle
- Note: UnrealBloomPass rendered black in testing; glints in the paint pass replace it.
- Graphics upgrade (step 7, see CREDITS.md):
  - `src/trees.js`: EZ-Tree real branching oaks/aspens/bushes (6 shared variants, leaf wind sway,
    cut-out leaf shadows). Its leaf shader ignores instanceMatrix, so placements are Mesh clones, not
    InstancedMesh. `forest.tree()` / `forest.bush()` in world.js use it; blobs remain for distant hills.
  - `src/textures.js`: Poly Haven CC0 textures as triplanar luminance detail (`addDetail(mat, TEX.x)`) so
    the painted vertex colors keep the palette. Chains with existing onBeforeCompile (caustics).
  - N8AO ambient occlusion in painterly.js (warm umber, half-res). `?ao=0` disables it.
- Grounded gait (step 8): `src/gait.js` — paws plant and stay put; stride advances by distance moved
  (not time), so no foot sliding. Walk (4-beat) / trot (diagonal) / gallop (rotary) footfall patterns blend
  by speed; 2-bone IK (hip+knee) per leg; body height/pitch follow fore/hind ground via critically damped
  springs; banks into turns; paws step around when turning in place. Levels must call
  `dog.setGround(groundFn)` (world.js, swimhole, trail do) or ground is flat at groundY. Swim and sit/lie fade
  IK out. `?gait=old` = previous sine gait for comparison; F3 shows gait cost in ms.
  `gaitlab.html?breed=husky&speed=3.2[&bumpy][&gait=old]` = side-view test page (window.step(n) advances frames).
- Painted station (step 9): `src/levels/station.js` + `cfg.station` in world.js. The route to the reference
  quality on weak GPUs (Ian's MacBook Neo, A18 Pro, 8 GB): the scene IS one of the paintings (fixed camera where
  the painter stood, painting on a camera-attached backdrop plane, ShadowMaterial floor for the dogs' shadows,
  warm fill light, saturation 1.0), and only the dogs are 3D. `?level=station` = hill-country creek (painting 15,
  `public/stations/creek.jpg`); walkable bounds/blocked map the painted path (camera looks +z, so world +x is
  screen-left). Next stations: swimming hole (painting 1), Violet Crown arch (8).
- Painted fur (step 10): fur.js strands taper to points, dark roots -> warm tips, warm fresnel rim (`rim` option);
  density 58 (40 curly) so the paint pass softens instead of blocking; coats warmed to the paintings. Curly
  breeds (`wool` = curl > 0.5) read as solid wool: near-full strand coverage, fatter strands, half the curl
  scatter, fur-column legs, long wavy ears, teddy head. References: `reference/dog-doodle-side.png` / `-front.png`
  (red goldendoodle, the fur target). Compare with `gaitlab.html?breed=doodle&speed=0.001`.
- Station light + camera (step 11): the painting is two world-space layers (far 150 m: whole image; near 40 m:
  ground below `horizon`, faded in over `band`) so the slowly drifting camera gets parallax; FOV pushes in 2.5° when
  the dog runs; sun = SpotLight with an animated leaf-dapple cookie (`dapple: false` to turn off) + a shadowless warm
  fill; `?hour=` (or `station.hour`) sets sun height and warmth (12 noon .. 17.5 golden hour). painterly.js gained a
  `bleed` uniform (wet-into-wet run at hard edges; stations set 0.7, other levels 0) to melt the dogs' outline into the
  painting. Trail POV (V) has a walking head bob. Keep the far layer inside the sky sphere (radius 320).
- Swimming hole station (step 12): `src/levels/swimstation.js` (`?level=swimstation`, painting 1 as
  `public/stations/swimhole.jpg`). `station.cropY` shows a portrait painting's upper band (0.34 here keeps the painted
  husky out of frame); real water (`makeWater`, new `opacity` option, 0.36) sits over the painted pool and ends at the
  painted wall base (~16 m), so dogs swim, ripple and shake. Camera 1.6 m, tilted up 6°. `floorY` drops the shadow floor
  under the water. Calibration lesson: read the painting's eye level from where the far waterline meets the wall, then
  test the water's far edge against it in a screenshot; two guesses were wrong before the third fit.

## Game concept (Ian, step 16)
You are **Misty**, a messenger dog (black lab, red scarf, leather saddlebag with a brass bell). Levels are errands:
carry messages and parcels between villagers, solve small problems, navigate obstacles (swim, jump gaps, bark to get
help). Misty is the player in every world.js level (a level's old `player` breed joins as a companion).
- Engine (world.js): Space jump (falls off edges, 0.2 s coyote jump, lands on anything below the paws), `ctx.game` hooks for
  levels: `onBark(fn)`, `onTick(fn)`, `waypoint(v)`, `blockCamera(...meshes)` (chase camera pulls in when they block it).
- `src/npc.js` `makeVillager({...})`: capsule villagers that watch Misty, wave, gesture while talking, marker `!` / `mail`.
- shell: `say([{who, text}], onDone)` typed dialogue (Enter skips, non-blocking), `setObjective(text, carry)`,
  `waypoint()` edge arrow, `complete(title, msg)`. Optional collectibles: `collect.optional`.
- Foundry errand: Ada (letter) → swim to Old Tam's ledge → gear pin → jump the broken causeway (or swim round) → bark at
  the signal bell → Wren lowers the gangway → deliver → the ninth bell rings. Bells are optional.

## Brief
Build a 3D dog-adventure game in Three.js (Vite + TypeScript) whose every frame
looks like a hand-painted watercolor/gouache illustration of Austin, TX in summer.
Use /src/painterly.js as the rendering foundation (post pass, riverbed caustics,
water material, dynamic-res renderer). Do not replace it; extend it.

ART DIRECTION (non-negotiable)
- Look: Studio-Ghibli-adjacent painted realism. Saturated summer palette:
  turquoise/jade water, golden limestone, yellow-green live oaks, cerulean sky
  with cotton clouds. Paper grain and visible brush strokes on everything.
- Light: high sun, warm key (#fff1d0), cool sky fill. Dappled leaf shadows
  (animated cookie/gobo texture on the directional light). Gold caustics on the
  riverbed. 4-point star glints where sun hits water.
- Water must be clear enough to see rocks underneath; ripple rings around
  swimming dogs; wake spray particles; waterfall foam at the dam.
- Camera: low, near water level, slight wide-angle (FOV 70) — dog's-eye POV.
  Optional 3rd-person over-the-shoulder like walking two dogs on leashes.

DOGS (the hero)
- Breeds: golden doodle (curly), husky (black/white, plume tail), black lab,
  Australian shepherd (merle, heterochromia), shih-tzu mix, golden retriever,
  red golden, cream golden, French bulldog (fawn, black mask, bat ears),
  black/white bernedoodle, white doodle, black/white border collie mix.
- Gear: colored harnesses (blue, black, red, purple), bandanas, leashes in mint/orange/red/black.
- Poses: lounging on rocks, sitting with eyes closed, wading, sniffing.
- Fur via shell texturing (24–32 shells, noise-driven strand mask, curl for
  doodles) + fin silhouettes. Wet-fur state darkens and clumps fur when swimming.
- Animation: walk, trot, run, swim (head above water, paddle), shake-off,
  sniff, tongue-out pant. Procedural tail wag + ear physics (spring bones).
- Harnesses and leashes as rope physics (verlet).

LEVELS (stylized, not photoreal replicas)
1. Spring-fed swimming hole with graffiti retaining wall, low dam waterfall,
   chain-link fence, light poles, pavilion.
2. Wide shallow greenbelt creek, rocky banks, people wading, skyline far away.
3. Fenced off-leash park, grass with tiny white wildflowers.
4. Rusty steel arch trailhead with wildflower meadow and crushed-granite path.
5. Shaded oak trail with dappled light: pack walk with 4–5 leashed dogs (POV + 3rd person).
6. Dry limestone creek bed under a layered limestone bluff; boulder hopping.
7. Hill-country creek: oak canopy, prickly pear, black-eyed susans, limestone stepping slabs.
8. Shallow golden-bottom river wading with heavy sun sparkle.

PERFORMANCE TARGET: 3840x2160 @ 60fps on a desktop GPU (RTX 3070 / M2 Pro+)
- Keep the dynamic-resolution loop in painterly.js (internal 0.5–1.0 scale);
  the paint filter hides upscaling.
- Instanced trees/grass/rocks, LOD (3 levels), frustum culling,
  KTX2/Basis textures, Draco-compressed GLBs, shadow map 2048 with cascades only near camera.
- Fur shells drop to 8 at distance. Kuwahara radius 4 at >0.8 scale, 3 below.
- Show an FPS + internal-resolution debug overlay (toggle F3).

DELIVER IN ORDER, running after each step:
1. Level 1 graybox + painterly pipeline + water + caustics, one husky swimming.
2. ~~Fur shells + swim/shake animations.~~ DONE
3. Remaining dogs, then levels 2–4.
4. Gameplay loop: fetch, swim races, collecting sticks/treats, walk routes.
After each step, screenshot at 3840x2160 with Playwright and compare against
the reference paintings in /reference; list the 3 biggest visual gaps and fix them.
