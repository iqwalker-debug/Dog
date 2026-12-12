# Build history

What each step built, the flags to see it, and what was learned. Moved out of CLAUDE.md on
2026-12-11 unchanged; add a section per new step. Read the section for an area before changing it.

- `src/painterly.js` — rendering foundation (paint filter, paper grain, glints, riverbed caustics, dynamic resolution). Extend, don't replace.
- `src/main.js` — Level 1 prototype (swimming hole, graffiti wall, dam, oaks, ripples, 2 AI dogs)
- `src/dog.js` + `src/fur.js` + `src/sculpt.js` + `src/breeds.js` — DONE (steps 2–3): proof: `proofs/legacy-steps-2-12.md`
  sculpted one-piece bodies/heads (blended SDF shapes -> MarchingCubes), breed markings painted
  into the fur via vertex colors, two-segment legs, breed ears (flop/erect/bat) and tails
  (feather/plume/otter/pom/stub), collars/harnesses, shell fur with wet clumping, swim/walk/run/shake.
  10 breeds in breeds.js; keys 1–0 swap the player's breed; `?showroom` lines them all up,
  `?showroom=husky` gives a close-up. Faces (step 4): carved eye sockets, brows, cheeks, lips/flews, Frenchie wrinkles,
  nose with nostrils, iris/pupil/catch-light eyes with lids (blink, happy squint, eyes-closed
  bliss when idle on land), hinged jaw that pants with tongue out, short muzzle fur via aLen.
  `?showroom=golden&face` = portrait camera.
- Poses (step 5): dog.setPose('auto'|'sit'|'lie'|'stand') — auto sits after 4s idle, lies after 12s; proof: `proofs/legacy-steps-2-12.md`
  dog.sniff(on) lowers head with nose twitch; C cycles poses in level 1; `?showroom=x&pose=lie`.
- Levels: `src/main.js` loads `src/levels/<name>.js` from `?level=`. swimhole (default, level 1),
  trail (level 5: pack walk, 4 dogs on verlet-rope leashes, sniff breaks, NPC walkers, oak canopy
  dapple, wildflowers, leaf litter; V = POV/3rd person). T in level 1 -> trail, 1 in trail -> back.
- `src/world.js` (step 6): shared engine for dog-controlled levels — runLevel({groundH, waterY, build, ...}) proof: `proofs/legacy-steps-2-12.md`
  gives sky/sun/water/terrain/forest/scatter helpers, player dog (swim when deep, wade + wet when shallow),
  buddy AI (follow, wander, sniff, chase ball, bring it back), 12 treats per level, fetch race (F / double-tap),
  L cycles levels: swimhole -> trail -> bluff -> creek -> river.
  Levels 6 bluff (boulders are part of the ground — hop them), 7 creek (stepping slabs, pool, prickly pear,
  susans, caustics), 8 river (golden shallows, heavy glints, far wall, skyline).
  Next: levels 2–4 (greenbelt creek, off-leash park, Violet Crown arch), swim races, painted texture detail
  on trunks/leaves, migrate swimhole onto world.js.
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
- Graphics upgrade (step 7, see CREDITS.md): proof: `proofs/legacy-steps-2-12.md`
  - `src/trees.js`: EZ-Tree real branching oaks/aspens/bushes (6 shared variants, leaf wind sway,
    cut-out leaf shadows). Its leaf shader ignores instanceMatrix, so placements are Mesh clones, not
    InstancedMesh. `forest.tree()` / `forest.bush()` in world.js use it; blobs remain for distant hills.
  - `src/textures.js`: Poly Haven CC0 textures as triplanar luminance detail (`addDetail(mat, TEX.x)`) so
    the painted vertex colors keep the palette. Chains with existing onBeforeCompile (caustics).
  - N8AO ambient occlusion in painterly.js (warm umber, half-res). `?ao=0` disables it.
- Grounded gait (step 8): `src/gait.js` — paws plant and stay put; stride advances by distance moved proof: `proofs/legacy-steps-2-12.md`
  (not time), so no foot sliding. Walk (4-beat) / trot (diagonal) / gallop (rotary) footfall patterns blend
  by speed; 2-bone IK (hip+knee) per leg; body height/pitch follow fore/hind ground via critically damped
  springs; banks into turns; paws step around when turning in place. Levels must call
  `dog.setGround(groundFn)` (world.js, swimhole, trail do) or ground is flat at groundY. Swim and sit/lie fade
  IK out. `?gait=old` = previous sine gait for comparison; F3 shows gait cost in ms.
  `gaitlab.html?breed=husky&speed=3.2[&bumpy][&gait=old]` = side-view test page (window.step(n) advances frames).
- Painted station (step 9): `src/levels/station.js` + `cfg.station` in world.js. The route to the reference proof: `proofs/legacy-steps-2-12.md`
  quality on weak GPUs (Ian's MacBook Neo, A18 Pro, 8 GB): the scene IS one of the paintings (fixed camera where
  the painter stood, painting on a camera-attached backdrop plane, ShadowMaterial floor for the dogs' shadows,
  warm fill light, saturation 1.0), and only the dogs are 3D. `?level=station` = hill-country creek (painting 15,
  `public/stations/creek.jpg`); walkable bounds/blocked map the painted path (camera looks +z, so world +x is
  screen-left). Next stations: swimming hole (painting 1), Violet Crown arch (8).
- Painted fur (step 10): fur.js strands taper to points, dark roots -> warm tips, warm fresnel rim (`rim` option); proof: `proofs/legacy-steps-2-12.md`
  density 58 (40 curly) so the paint pass softens instead of blocking; coats warmed to the paintings. Curly
  breeds (`wool` = curl > 0.5) read as solid wool: near-full strand coverage, fatter strands, half the curl
  scatter, fur-column legs, long wavy ears, teddy head. References: `reference/dog-doodle-side.png` / `-front.png`
  (red goldendoodle, the fur target). Compare with `gaitlab.html?breed=doodle&speed=0.001`.
- Station light + camera (step 11): the painting is two world-space layers (far 150 m: whole image; near 40 m: proof: `proofs/legacy-steps-2-12.md`
  ground below `horizon`, faded in over `band`) so the slowly drifting camera gets parallax; FOV pushes in 2.5° when
  the dog runs; sun = SpotLight with an animated leaf-dapple cookie (`dapple: false` to turn off) + a shadowless warm
  fill; `?hour=` (or `station.hour`) sets sun height and warmth (12 noon .. 17.5 golden hour). painterly.js gained a
  `bleed` uniform (wet-into-wet run at hard edges; stations set 0.7, other levels 0) to melt the dogs' outline into the
  painting. Trail POV (V) has a walking head bob. Keep the far layer inside the sky sphere (radius 320).
- Swimming hole station (step 12): `src/levels/swimstation.js` (`?level=swimstation`, painting 1 as proof: `proofs/legacy-steps-2-12.md`
  `public/stations/swimhole.jpg`). `station.cropY` shows a portrait painting's upper band (0.34 here keeps the painted
  husky out of frame); real water (`makeWater`, new `opacity` option, 0.36) sits over the painted pool and ends at the
  painted wall base (~16 m), so dogs swim, ripple and shake. Camera 1.6 m, tilted up 6°. `floorY` drops the shadow floor
  under the water. Calibration lesson: read the painting's eye level from where the far waterline meets the wall, then
  test the water's far edge against it in a screenshot; two guesses were wrong before the third fit.

- Violet Crown arch station, step 13, IN PROGRESS (colours fixed; walking through the arch not yet verified, see proof): `src/levels/archstation.js` (`?level=archstation`, painting 8 as
  `public/stations/arch.jpg`). proof: `proofs/step-13-arch-station.md`
  The portrait painting can't fit 16:9 whole: the arch spans 0.10-0.48 of its height and a filled 16:9 screen shows
  ~38%, so `cropY` 0.355 keeps the sign and arch legs and cuts the ring's crest and the painted dogs (head at 0.565).
  Horizon (0.36) is at screen centre, so the camera looks level; arch base ~5.8 m out, ~5 m wide. Buddies spawn at the
  player's +x (screen-left), so the husky is the player and the doodle the buddy to match the painting. Lesson:
  headless Chromium runs the stations at 2 fps and dt is capped at 0.05 s, so walking tests there move ~10x slower.
  Colour fix (all stations): ACES tone mapping greyed the paintings' skies (sky inside the arch went from blue to grey),
  and the paint pass laid a second warm grade, paper grain and vignette over a painting that already has them (~10%
  darker). Stations now use `NoToneMapping` and the new painterly `grade` uniform at 0; 3D levels keep both. Lesson:
  measure a region you can name (the sky patch), not just the whole frame: whole-frame saturation hid the grey sky.
  Open gaps: 3D fur softer than the painted dogs; the arch walk-through is unverified at headless 2 fps.
