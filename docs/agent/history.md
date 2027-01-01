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


## Genesis standalone pilot • 2026-12-12
Isolated static workspace under genesis/public. Keep case data fictional and payment groups separate from visits. No game flags or game changes. proof: proofs/genesis.md

## Genesis access pilot • 2026-12-12
Local encrypted workspaces, aggregate-only database adapter. No game changes. proof: proofs/genesis-access.md

## Vercel team staging • 2026-12-12
Added server checks and isolated pilot package. Never bootstrap a first visitor as owner. proof: proofs/genesis-team.md

## Genesis CI and audit • 2026-12-12
Tests and the game build run in GitHub Actions; pushes to genesis/audit-pilot deploy to Vercel staging only. Owner revocation now works at the storage cap. Audit in genesis/AUDIT.md. Lesson: prove a risk with a script before fixing it. proof: proofs/genesis-ci.md

## Genesis visuals • 2026-12-12
Count-up stat tiles and quick page-entry motion, off under reduced motion; ASCII panel dropped at merge in favour of the orbit canvas. proof: proofs/genesis-fx.md

## Genesis sign-in • 2026-12-12
Default to the team form, separate enrollment and isolate the rotated pilot store. No game changes. proof: proofs/genesis-rotation.md

## Genesis motion • 2026-12-12
Animated sign-in and audit card, reduced motion, responsive theme and explicit TEST-01 owner verification. proof: proofs/genesis-motion.md

## Genesis owner access • 2026-12-12
Add owner passkey and single-use recovery on the stable staging hostname. Keep team key and local access separate. proof: proofs/genesis-owner.md

## Genesis first sign-in • 2026-12-12
Check for registered credentials before offering passkey sign-in. Support a direct tap retry. proof: proofs/genesis-first-signin.md

## Business operations and bounded claims • 2026-12-12
Five business tabs, formal bound checks, paired measurement uncertainty, new stores and simulated providers. proof: proofs/genesis-business.md

## Genesis Axiom AI • 2026-12-12
Add research briefs, dated evidence and measured outcomes. proof: proofs/genesis-research.md

## Genesis standards fixes • 2026-12-12
What: fixed the WCAG 2.2 AA, OWASP ASVS L1 and Core Web Vitals audit findings S1-S6 (see genesis/AUDIT.md).
Lessons: axe can flag contrast mid-fade; wait for animations before a scan. Lighthouse simulated throttling scales host task times, so an adaptive check alone did not help it; phones now start at lower detail.
proof: proofs/genesis-fixes.md

## Genesis R&D • 2026-12-12
Add owner vision, surveys, blind scoring and outcome reviews. proof: proofs/genesis-rd.md

## Profit desk • 2026-12-12
Connect weekly evidence, scenarios, comparison methods, previews and small operations models. proof: proofs/genesis-profit.md

## Owner pilot • 2026-12-12
Add browser checks, standalone trial, file mappings and editable Axioms. proof: proofs/genesis-owner.md

## Genesis agent harness • 2026-12-12
What: stop gate, rules and memory files, fence (deny list, ask before push, edit guard), read-only verifier for genesis/.
Lessons: project hooks load at session start, so the session that adds them cannot test them live.
proof: proofs/genesis-harness.md

## Genesis top-tier pass 1 • 2026-12-13
What: Business map with a status legend, 24 px targets, and ChatGPT's owner map served at /map/ under a strict CSP.
Lessons: compare Lighthouse with compression on; the map scored 83 uncompressed and 97 compressed.
proof: proofs/genesis-top.md

## Genesis repo tools • 2026-12-13
What: gitleaks in CI and pre-commit; Sentry error reports with no SDK (off without SENTRY_DSN); a Venmo statement reconciler in the audit page that flags Venmo-paid Day Trips missing from bookings and checks the 7-seat van; Renovate config for Genesis only.
Lessons: the gitleaks release download is blocked here, so CI builds it from the Go module proxy (checksum database verifies it). An unquoted "$1,020.50" splits a CSV row, so the reconciler refuses rows with the wrong column count. The audit page inherited the sign-in screen's full-height #gate style.
proof: proofs/genesis-tools.md

## Genesis: sound cut from the owner map • 2026-12-13
What: /map/ no longer ships the 52 mp3 cues; build-time edits remove the Listen buttons and the tour's Listen step. /map/ went from 1.57 MB to 0.44 MB.
Lessons: replacing `x.querySelector(...).onclick=` with a statement that starts with `(` needs a leading `;`, or JavaScript joins it to the line before (the globe broke until fixed). Each edit asserts its match count so a new pilot version fails the build instead of shipping sound.
proof: proofs/genesis-tools.md

## Genesis: CI on main • 2026-12-21
What: genesis.yml runs on pushes to main (tests, build, secret scan; no deploy), and Renovate targets main.
Lessons: a workflow limited to a pilot branch goes silent when the pilot merges. Update branch filters in the same PR as the merge.
proof: proofs/genesis-main-branch.md

## 4K look pass • 2026-12-27
What: every level repainted toward its painting. New `src/scenery.js` (sky, leaf cards, grass, wind), brush strokes that follow edges and stay the right size at 4K, neutral tone mapping, depth-tinted water with one shared light net, smoother dogs, an Aussie (`?showroom=aussie`), buddies kept out of the camera's view.
Flags: K, the on-screen button or `?res=4k` draw at 3840x2160 and show live fps.
Lessons: ACES tone mapping greyed the paintings' greens. Effects sized in pixels shrink at 4K, so size them on a 1080-line page. Glint crosses on bright ripples pile up into a grid at 4K unless their sources are thinned. Fur is the largest share of the triangles.
proof: proofs/look-4k.md

## Golden cinematic look • 2026-12-27
What: new default look in `src/cinema.js` on all 7 levels, chosen by Ian from three trials. Low golden sun, light shafts, glow, mist, longer lens, stone relief and wet edges, foam behind moving dogs, water that stays clear over their legs. Dogs got tapered legs and paws with toes; short coats show fur.
Flags: `?look=paint` brings back the watercolor. Painted stations use `setFlat` (the picture has no depth) and default to hour 17.
Lessons: clamp color before a contrast curve, or bright leaves turn cyan. A strongly orange sun plus a contrast curve turns fur neon; tint the sun lightly and lower saturation. A low sun behind the graffiti wall hides it, so there the light comes from the side while the shafts come from ahead.
proof: proofs/golden-look.md

## Game feel and sound: Golden River • 2026-12-27
What: `src/feel.js` makes every sound in code (no audio files): river bed, footsteps on sand and in water, paddling, throw, splash, thud, catch, treat, win, shake. Paws throw droplets or dust, a catch pauses the world for 0.07 s, and running widens the view from 70 to 77 degrees. Reduced motion turns off the pause and the wider view. A level opts in with `feel: true`; only river has it.
Flags: M or the corner button mutes; the choice is saved.
Lessons: GL points are square, which reads as confetti at 4K; a round alpha-tested dot fixed it. Band-passed noise loses most of its level, so measure each cue offline (footsteps were 15x quieter than the splash). Shift alone does not unlock browser audio.
proof: proofs/feel-river.md

## Summer plants from Blender • 2026-12-27
What: `tools/blender/plants.py` models and bakes the plants of `?look=summer` on Golden River: far trees and meadow clumps are one card each, near trees are heaps of baked leaf clumps, flowers are low-triangle meshes with baked petals. `src/flora.js` draws them.
Lessons: turn cards toward the lens, so one card does the work of three crossed ones. Keep each picture 2% inside its atlas cell and bleed its edge color outward, or small mipmaps draw dotted lines. Light belongs in the picture of a whole clump; light per leaf reads as noise.
proof: proofs/summer-plants.md

## Summer dogs from Blender • 2026-12-27
What: `tools/blender/dogs.py` models, grooms, paints and exports the lab and the doodle; `src/dogmesh.js` skins one mesh to the joints of `dog.js` and solves a real leg (shoulder, elbow, wrist; hip, knee, hock) from the paw the gait planted. The full mesh is used within 9 m, a light one beyond, in shadows and in the mirror. Other breeds, and golden and paint, keep the built dogs.
Flags: `?look=summer`. Rebuild with `python tools/blender/dogs.py lab|doodle public` (needs the bpy module, two minutes each).
Lessons: paint in 3D per texel and no seam shows. Open shells need their winding checked, or the eye vanishes and the lid shows instead. Skin the straps with the coat's weights, or the shoulder pokes through. Black coats need a wide soft sheen; a hard band reads as a patch.
proof: proofs/blender-dogs.md

## Anime summer look: trees, sky, water, grade • 2026-12-27
What: tree crowns in code are camera-facing boughs with painted light (`boughs()` and `clumpAtlas()` in `src/scenery.js`); `NATURAL` moves the greens of the baked plants to blue shade, olive and lime; `tools/sky_bake.c` makes wind-torn small clouds; the last pass adds pale blue air per distance; the mirrored sun is a group of glints.
Lessons: choose leaf color from a ramp (crown light + bough light + shadow) instead of lighting each leaf, which reads as noise. A mirror camera hangs upside down, so camera-facing cards need `sign(viewMatrix[1][1])`. A wall that ends above the water shows sky in the mirror.
proof: proofs/anime-look.md

## Anime summer in the other levels • 2026-12-27
What: swimming hole, trail, creek and bluff take the summer light, mirror water, Blender plants and phone camera; `src/levels/anime.js` holds what they share. The trail has a strip with ruts and one baked picture (color, relief, ragged grass edge). The bluff now climbs to the right and leaves the sky open.
Lessons: aim the start view at the cloud tower (azimuth -6 degrees) before planting. A still pool shows the sun's mirror image as a white blob on an upright phone; break it with noise. Sand in blue sky light turns gray: give it a little warm bounce light.
proof: proofs/summer-levels.md

## Dogs in the anime summer style • 2026-12-27
What: the light in `src/dogmesh.js` now draws two clean groups (warm sun, blue-violet shade) whose border breaks along the locks, a slow turn inside each, a thin rim and almost no outline; the paint is nearly flat. The skin keeps the normals of the smooth body, so locks show in the outline and at the border only. Each dog build is one file in `tools/blender/dogs/`, and a breed opts in with `model:` in `src/breeds.js`. `tools/dog_sheet.cjs` takes the close-ups.
Lessons: contrast in the paint reads as clay; put it in the light. Neutralize the sun's color on black and white coats, or they turn brown and cream. A UV angle limit over about 65 degrees folds islands and prints the eye socket on the brow. Straps need weights blurred along the loop.
proof: proofs/anime-dogs.md

## River shoreline, cloud towers and the water mirror • 2026-12-27
What: the water depth picture has a second, finer channel that is signed around the waterline; `src/mirror.js` cuts a ragged, lapping edge from it with a foam line. The bank has small coves. Cloud lobes in `tools/sky_bake.c` are large and smooth in shade, small in sun. Trunks darken into the crown.
Lessons: a mirror picture fits only the camera it was drawn with. Move the camera through `camera.lookAt`, before the mirror is drawn (`tools/dog_sheet.cjs` does), and fade to a water color outside the picture instead of repeating its edge. Blend by distance to a dog; a yes/no test draws a box.
proof: proofs/river-shore.md

## Dogs move like dogs • 2026-12-27
What: `src/gait.js` picks walk, trot or gallop by Froude number (short legs change sooner) and eases between them; stride length follows Alexander's rule. The trunk rises, tips and sways in step. `src/dogmesh.js` splits the one trunk bone into chest, trunk and pelvis when a model loads, so the loin bends in the gallop and in turns; it puts each paw exactly where the gait planted it, sideways too; ears and tail are springs. Standing dogs breathe, shift weight and look around.
Check: `tools/gait_lab.cjs` prints footfall order, paw slip and JS cost and saves strips.
Lessons: never average the footfalls of two gaits: halfway between walk and trot both hind legs landed together. Drive nods and heave from the stride phase, not from a clock. A reach limit in the two-bone leg drags planted paws; let the skinned leg stretch instead.
proof: proofs/dog-motion.md

## Scenery reacts to the dogs • 2026-12-27
What: `brush` in `src/scenery.js` holds up to 4 dogs, each with a point trailing about 0.5 s behind; `brushed()` leans summer plants off that line in the vertex shader. On Golden River the boat and dock are damped springs (`rock()` in `src/levels/river.js`) that `deckH` follows, so paws stay on deck. Running paws kick up petals off the path; butterflies rise near a running dog.
Lessons: one vec4 per dog carries both place and trail, and how far along the trail a plant stands is the time since the dog passed, so the swing back needs no stored state. Capture motion by holding `requestAnimationFrame`; a screenshot takes several frames.
proof: proofs/touch.md

## Layered sky panorama • 2026-12-28
What: `tools/sky_bake.c` was rewritten. It paints the sky in layers: blue, cirrus strokes, rows of small heaps, banks, towers with nearer heaps against them, torn shreds. Each cloud is a relief of balls in five sizes; light is marched over it, heads toward the sun bubble white, the others stay calm blue. The picture covers 180 degrees and repeats, 4096x2048. The drawn sun star stands lower than the light (`STAR` in `src/cinema.js`), so a phone sees it.
Check: `tools/sky_bake.sh 900 900 out.jpg -28 20 42 -4` previews the hero tower in a minute; the full bake takes five.
Lessons: detail everywhere reads as noise; keep most of a cloud calm and put the small lobes only where the sun hits. Paint in true degrees, because `skyUV` stretches the low sky. Check who owns a port before you trust a capture.
proof: proofs/sky-panorama.md

## The painted valley behind the trail and the bluff • 2026-12-28
What: `tools/blender/vista.py` builds a hill-country valley whole (lake with limestone islands, river, fields, white road, villages, sails, three blue ridges), traces it from one hilltop and cuts it by distance into three rings in one picture. `src/vista.js` hangs the rings round the camera; each follows it a little less the nearer it is, so they slide against each other and no edge can come into view. The trail now runs down a hillside that is open on the left; the bluff's creek bed is a shelf over the valley, and the far tree lines and hills are gone.
Lessons: a valley shows only if the ground in front falls away; open the terrain first, then paint. Spend the pixels where the player looks (20 to the degree ahead, 5 behind). Light the picture from the side even when the game's sun stands ahead: every crown and roof needs a light and a dark side. Noise that follows the angle alone draws streaks down a slope; use metres. The full bake takes 25 minutes on 4 shared cores and 4 GB; `--fast` takes 2 minutes.
proof: proofs/vista.md

## Cheaper levels • 2026-12-28
What: `matte()` in `src/textures.js` is Lambert plus the sheen of a rough standard material; `addDetail` reads one picture where a surface faces one way; `storedNoise()` in `src/levels/anime.js` reads noise from a small picture; the sky is drawn last; soft shadows stop after 8 reads when all agree; `tiled()` cuts wide ground so only the tiles in view are drawn. Trail and bluff skip N8AO's two see-through passes.
Lessons: `textureGrad` cost more than the two reads it saved. Time the CPU of the GPU process and alternate builds. three.js draws a random number for every object it makes, so give its ids their own numbers before you compare pictures.
proof: proofs/level-speed.md

## Summer look, round 3 • 2026-12-28
What: the summer grade darkens leaves and middle tones and leaves the sky azure (`src/cinema.js`). The trail path is two ruts with a grassy crown. The bluff has turf in the hollows of its slabs: `turf()` in `bluff.js` and the same formula in its shader. Buddies keep 1.2 m from other dogs.
Lessons: `p.copy(hand).add(d).setY(p.y)` keeps the hand's height, because `p` is already overwritten; it lifted leashed dogs and stretched their legs. A look problem on a dog can be a position bug: print heights before you touch the model.
proof: proofs/summer-round-3.md

## Real anatomy for the dogs • 2026-12-28
What: `tools/blender/dogs.py` builds each dog from breed landmarks (`SM`, overridden by `at` in `tools/blender/dogs/*.py`): trunk, throat, limbs, skull and jaw, almond eyes under real lids, draped ears, hanging tufts (`fringe_locks`). `fit()` in `src/dogmesh.js` moves the joints of `src/dog.js` onto the model's bones, so the model is the only source of joint positions.
Lessons: give each body region its own triangle budget, or the decimator eats the trunk. Loose wisps read as shards; let clumps and tufts in the shape make the outline. GLTFLoader renames a second node called `body`, and pelvis and chest had no weights until that was handled. Let a pose settle before you photograph it. Open: the frenchie's hind leg stretches at top speed.
proof: proofs/dog-anatomy.md

## Creek, round 4 • 2026-12-28
What: the creek runs along a shelf and spills over its end; behind it stands the valley of `vista()`, raised by `lift: 6`. The far hills are gone. `leafMass()` in `src/flora.js` builds the oak from dark boughs and loose sunlit sprigs (drawn in code) and puts sprigs on the rims of the near trees. Path, turf soil and rock beds are drawn in the shaders of `creek.js`; the path there repeats the formula of `pathX`.
Lessons: across level ground the valley hides behind the near edge; raise the rings a few degrees. A solid clump picture makes trees look like broccoli; single leaves with sky between them at the rim fix it. Thick turf cost half as much again as the whole level: read the shadow per card (`rootShade`), draw near chunks first and the ground last. Give a hand-composed tree its own random numbers, or each planting change reshapes it.
proof: proofs/creek-round-4.md

## Swimming hole, round 4 • 2026-12-28
What: the summer level is now `src/levels/pool.js`: flower banks on three sides, the lettered wall as weathered stone with vines, and beside it a low lip where the water runs over and the painted valley opens (`vista()` with `lift`). `tools/blender/swimhole.py` makes one picture: wall on top, reef below, its alpha marking where foam gathers. Two swim rings and a ball drift off when a dog bumps them; dogs climb the flower rock. The camera steps closer before a crown fills the lens. Golden and paint keep the old scenery in `swimhole.js`.
Lessons: a far view needs a gap in the near edge, not a taller hill. Ground is most of the frame in a pool: read pictures outside branches with `texture2D`, keep anisotropy at 2 and skip the light net in deep water; that took a third off its cost. A ground mesh over 20,000 indices is left out of the mirror, so banks looked like floating trees; `tiled()` puts it back. Never let a shader treat ground beyond a waterfall as under water: test the place, not only the height.
proof: proofs/swimhole-round-4.md

## Speed button • 2026-12-28
What: `src/measure.js` times the whole picture, then the picture without one part at a time (dogs, plants, water, sky, ground, grade, shadows, mirror), on the player's own device.
Lessons: time the whole picture again next to each part; one timing at the start drifts. Press it after the dogs have loaded.
proof: proofs/speed-button.md

## Summer people on the trail • 2026-12-28
What: `tools/blender/people.py` makes three adults (`hat`: straw hat and long skirt; `pack`: shorts and backpack; `bob`: loose shirt and rolled jeans) from soft shapes and lofts, and paints one 1024 picture for all; its alpha holds the folds. `src/people.js` has `makeAdult()`: two-tone light whose border the folds shift, a dark line from pushed-out back faces, and a walk solved from planted feet. `makePerson` in `trail.js` returns it in the summer look; golden and paint keep the capsule people. The swimming hole has no people; `makeAdult({ model, ground })` would put one there.
Lessons: one fold function must move the surface and paint the relief, or the two disagree. The player sees walkers against the sun, so turn the light toward the lens or their backs are one flat tone. Look the shadow up 0.7 m toward the sun, so trees shade a person but the body does not blotch itself. Roll a foot over the toe joint, not over the ground below it: that took the slide from 20 mm to 0. Cloth shells need two cells of thickness or the reduction tears the hem.
proof: proofs/people.md

## Summer people, second pass • 2026-12-28
What: the short-haired adults wear loose tapering locks (`swept()`, `strays()` in `tools/blender/people.py`) over a shorter cap. The yellow shirt has a yoke seam, folds set one by one (`BACK`, `drawn()`), sleeves in two rolls and a hem the wind takes. Eyes, lashes and the shadow under the nose are drawn line by line. The skirt panels lean with a gust in `src/people.js`.
Lessons: noise makes crumpled paper; a dozen placed fold strokes read as cloth. Paint folds in the picture and take the normals from the shape without them, or a light mesh shows facets. Flutter outward from the body's middle, not along the normal: normals pull thin tips open and push the two sides of a cloth through each other.
proof: proofs/people-2.md

## Trail and bluff, round 4 • 2026-12-28
What: in the summer look the trail is an old railway down a hillside above a bay (`oldRailway()` in `trail.js`; it replaces the two ruts), with a crossing sign whose lamps blink when you come near. The bluff has cracked limestone, plants in its joints and a swing that wind and dogs move. `vista(scene, { coast: true })` shows the coast from `tools/blender/vista.py --coast`: three rings of land over a live sea with glitter and a bowed horizon; the creek uses it too. `src/roadside.js` holds the man-made things from `tools/blender/roadside.py`. Golden and paint are unchanged.
Lessons: one NaN pixel from `flatShading` on a far sliver triangle became a white box through the glow blur; compute normals instead. `THREE.smoothstep` with its edges reversed gives a wrong value, use `1 - S(d, lo, hi)`. Measure a plant chunk's distance from its middle and its own ground height, or blooms on a slope never show (`middle` in `plantMeadow`). The full bake needs about 6 GB; it saves each sector, so run it again after a crash.
proof: proofs/r4trail.md

## River as a coral reef • 2026-12-28
What: the river's water has its own branch in `src/mirror.js` (`REEF`, only this level): coral plates in emerald, olive and gold over turquoise sand and cobalt drops, foam lines, sun glitter, and no water inside the boat. `reefMap()` in `src/props.js` draws the plan of the reef; `tools/reef_bake.py` makes the coral texture. `tools/blender/river_backdrop.py` bakes the skyline, two headlands with houses and a bridge; `tools/blender/river_props.py` bakes warmer stone and a planked boat and dock. Grass seed heads, green-topped rocks and a planted hummock fill the bank. A level can raise the upright-phone camera with `lift`.
Cost: the deep bed is a plain dark mesh under opaque water, the noise is stored in a picture, and fine noise is read only where it shows.
Lessons: a texture read inside a shader `if` picks a wrong mip along the border and draws a one-pixel line; use `textureLod`. In a glitter grid, let both distance terms run the same way, or cells stretch into spindles where they cancel. Playwright's `waitForFunction` polls with `requestAnimationFrame`, so it hangs once a test freezes that; poll with `evaluate`.
proof: proofs/r4river.md

## Trees with dark shade and a sunlit rim • 2026-12-28
What: `tools/blender/trees.py` grows trunks, limbs and pads of leaves for 16 far trees and bushes and 5 near kinds (`public/models/trees.glb`). `trees.webp` and `leaf.webp` now hold light, not color: red = how sunlit, green below red = bark, blue below red = blossom. `leafLight()` in `src/flora.js` turns that into color, so one picture serves a dark oak, a gold tree and a tree in shade. Treelines stand in groups of like kinds with a few strays; kind and hue come from the place (`luck()`), so a level's own random row stays as it was.
Lessons: put the sun behind the crown in the bake: the face goes dark and only the rim lights up. Shade needs a floor and a few lit boughs, or a near tree is a black blob. Cap red over green at 1.8, or gold clips to peach. Bushes need leaves twice as large for their size, or they read as clipped hedges. A full far bake takes 6 minutes on shared cores.
proof: proofs/r4trees.md

## River, second pass: coral up to the bank • 2026-12-28
What: coral plates and a winding blue channel now start at the bank (`reefMap()` in `src/props.js`). Lace foam lies on the rims of the plates and along the bank. Cloud reflections close to the player are half as strong and broken up. 700 fine glints replace 220 stars, with a few stars left. The lower left bank has stones, tufts, `roots()` and leaf shade.
Lessons: `src/levels/pool.js` edits the text of the water shader in `src/mirror.js`; keep the lines it looks for and read the console of the swimming hole after every change. Reuse the noise a pixel already has before you read more.
proof: proofs/r4river-2.md

## Trail and bluff, second pass • 2026-12-28
What: the summer trail runs down a ridge (`GRADE`) with both sides falling away, and bends left in the first view, so the bay lies open. `vista()` takes `bow: [fall, shift]` for the horizon's curve; the sea has one patch of sun and a line of haze. `makeSky({ streaks: true })` draws thin cloud round the lone tower. The coast picture has higher cliffs, wider surf, darker woods. The bluff's big slabs have two worn steps (`steps()`), the same in the ground the dogs walk on and in the mesh.
Lessons: a far picture looks small when the near ground hides it; tilt the ground before you paint the picture again. Give each band of a ledge its own points, or shared normals melt the edge. Sides of the coast picture hold only 5 pixels to the degree: put real trees in front of them.
proof: proofs/r4trail-2.md

## Swimming hole water • 2026-12-28
What: the reef picture now shows up to the wall, with ledges, sand pockets and coral heads painted on a nearly flat bed; only the wall lies in its own reflection. Foam is two reads of the light net cut by a threshold, so it stays in threads. Below `DEEP` in `pool.js` the bed is drawn unlit, and the lit shader fades into it. `bankMesh()` takes a cut depth. Shake drops are round in summer.
Lessons: a slope seen from the side smears a picture laid on it from above; paint the steps instead. `bankMesh()` leaves out ground below its cut, which showed as flat navy with no console error: look at pictures after a merge. Measure the merged branch alone before you blame your own change for the cost.
proof: proofs/swimhole-water.md

## River, third pass, and creek: light on every surface • 2026-12-28
What: the reef map (`tools/reef_bake.py`, blue channel) holds sun and shade for each coral head; the water shader reads the map a second time towards the sun, so plates get a lit and a shaded edge. A net of light lies on shallow ground. Flowers, boat, trees and dogs keep their own color in the mirror. `wetShine()` in `src/textures.js` darkens stone and wood near the water and mirrors a sky made in the shader (dock, boat, rocks, creek limestone). `pool` in `src/cinema.js` stops the drawn line at the water surface, so hidden legs have no outline. Far bank: six kinds of tree with ragged rims, side sun, more air at the foot of the towers. Sky: grey-blue undersides, bright thin rims, small low puffs, long streaks. Creek: `shafts()` draws light through the leaves in one call; the right bank has half as many clumps again.
Lessons: flat facets mirror the sky in white shards: smooth the normals of a wet stone first. Trees read as balls because of one build and one color, not for lack of leaves: scale and tint a few copies. Measure cost with both builds open, a fixed clock and turns of five frames; separate runs differ by more than the change.
proof: proofs/r4river-3.md

## Swimming hole, third pass • 2026-12-28
What: the reef is a painted map (plates, channels, tone, foam) whose edges the coral picture tears, so they stay crisp near and far (`reefAt()` in `pool.js`). The coast of `vista()` stands behind the lip. The wall is lit stone with cracks and vines between the words, and the water finds its mirror by following the ray to the wall. Stones (`wetStone()`) and sand mirror the sky at the waterline.
Lessons: N8AO's `transparencyAware` draws every see-through mesh again; turning it off for the summer pool saved more than all shader cuts before it. Skip the mirror read where the mirror is 1% strong. Time builds side by side with frames stepped by hand; free-running frames made earlier numbers worthless.
proof: proofs/swimhole-round-5.md

## Trail and bluff, third pass • 2026-12-28
What: `vista.py --coast` lights the coast from the side and paints cracked cliffs (`crags()`); the sea has one glitter patch. The trail's left bank rises with conifers (`kind: 4` in `nearTrees`), the rails mirror the sky (`steelMat`), the ground has grass strokes where no plant stands. The bluff has a tall back meadow, trees on both far slopes and thin broken cracks. In `people.js` a person who is set down elsewhere as a foot lands no longer keeps the old foothold.
Lessons: scene fog plus the air in `cinema.js` made trees at 40 m pale ghosts; start the fog later. Self-shadow stripes on slopes that face away from the sun need a larger `normalBias`. Cracks look like snakes when their path bends too much and runs down the sides. A rising bank near the camera costs more than any new shader.
proof: proofs/r4trail-3.md

## Trail and bluff, fourth pass: the views a player reaches • 2026-12-28
What: the summer sky dome is drawn round the camera (`makeSky`), so clouds stay for the whole trail. Bluff: `rockFace()` is one modelled face with strata, every tree card is footed on the ground, meadows reach the walk limits, and a wooded spur closes the left. Trail: slopes curve away instead of ending in a cut, and `conifers()` in `src/trees.js` gives four shapes.
Lessons: a start view hides most faults; put the dog at every limit and look back. A row of cards between two points floats on curved ground: foot each card. `mistY` also limits the cloud shadow and draws a hard line at that height; keep it below the ground. The far picture is sharp only ahead, so close its sides with trees and dark ground, not bare slope.
proof: proofs/r4trail-4.md

## River and creek, fourth pass: the play views, and the light for all levels • 2026-12-28
What: open shade in `flora.js` and `cinema.js` is a readable blue-green with sun flecks, and tree lines step into blue air from about 34 m. Creek: the player stays within 13 m of the water, models with bark stand at 17 to 22 m, bushes hide their feet, the turf grows where the player can go. River: the reach behind the start ends in a planted meadow, the wall breaks up into boulders (`GAPS`), half the foam, still patches in the water, towers with floors and balconies.
Lessons: judge the views after walking, turned round and at every limit; the start view hides the worst. A far picture and flat tree cards need a limit on where the player can walk, not more detail. Flowers in the creek's mirror cost 16 draw calls and 5 percent for something nobody sees. A comment in the middle of a shader line silently removes the rest of the line.
proof: proofs/r4river-4.md

## Dog coats: drawn hair, soft locks, sky light • 2026-12-28
What: `dog-BUILD-n.webp` is no longer a normal map: red holds tufts that break the light border, green holds pen strokes that follow the hair, blue holds soft shade. `LIGHT` in `src/dogmesh.js` keeps broad planes calm, gathers strokes where light meets shade, gives the shade side a lilac tint and a sky-blue rim, and draws the sheen of black coats out of hairs. `blades()` in `tools/blender/dogs.py` sets hair off the outline: pointed locks in the feathers and wool, short hairs elsewhere (vertex alpha: 1 coat, 0.5 root, 0 tip). From far away the hairs lie down. The drawn line in `src/cinema.js` skips strands that have a drop on both sides.
Rebuild: `python tools/blender/dogs.py all public` (six builds, two to four minutes each). The hair picture is painted at 2048 and stored at 1024, quality 78: beside 1536 it looked only a little softer, at half the size.
Lessons: hair thinner than a pixel turns into dots, and a depth outline then inks each dot; lay it down with distance. Bend the normal of loose hair toward the viewer, or the fringe goes black. Contrast over the whole coat reads as dirt; put it at the light border.
Golden, red golden and cream golden (one build) have a coat of cards instead (`fur='tufts', cards=(locks, fine short hairs, tail, ears and cheeks)` in `tools/blender/dogs/golden.py`): `tools/blender/tufts.py` draws the picture `dog-tufts.webp` and plants about 350 tapered locks where the coat hangs (chest, belly, leg backs, tail, ears, cheeks) and 480 fine short hairs that break the outline, gone beyond 4 m, on whatever shape the build has, so a new head only needs `python tools/blender/dogs.py golden public`. The cards are part of the one skinned mesh and carry the smooth normals of the body. `furMaterial` in `src/dogmesh.js` gives them one shade edge, a sheen band, back light, and sway with wind and running; the tips move most. The far mesh has no cards.
Light and color of that coat: the head is lit with the normals of one round form (`HEADW` in `dogs.py`), so one clean shade falls over the face; the shade keeps the color of the fur and goes blue only in the deepest places; a darker honey layer lies between the locks (second UV of the skin); neighbouring locks bend to one tip and share a tone; one sheen band runs along back and ruff; straps are drawn a little nearer to the camera than the hair; the skin sways by the vertex alpha of the shape. All of it is made by the bake, so a new head needs no hand work.
Card lessons: lift every corner of a card out of the skin or most of it sinks; thin separate strokes on a calm back read as scratches, wide flat locks do not; hair must stop short of a collar; a card that comes out on the other side of a leg shows as a dark mark; put the cards before the skin in the mesh, so hidden skin is not lit. Cut each card to the outline of its lock (`outline()`): 45 % of it was clear, and clear pixels cost as much as hair. The dogs load late: wait for all of them before timing a level. Drawn fur is paint first: broad strokes in three close tones and fine hairs over them (`marks_on`, painted into the color map, and into green of the `-n` map, where they break the edge of the light), combed by `comb()` in the breed file. Flat one-tone cards read as torn paper; a lock needs strands inside, roots at uneven heights, and the mean color of the coat round it. glTF turns v over: in the shader the locks are at v over .5.
proof: proofs/r4dogs.md

## Golden, drawn like the people of the film • 2026-12-28
What: `tools/blender/dogs/golden.py` draws the head and jaw as a loft: `HEAD` and `JAW_` are cross-sections from neck to nose, skinned by `loft()` in `dogs.py` and melted into the neck; plus `locks()`: about 60 large locks laid on the skin by `flow()` in `dogs.py` for ruff, belly, breeches, feathers and plume. Almond eyes with a thin amber ring; the body is 8 % shorter. `flat=True` leaves out strokes and hairs, so another coat can go on top.
Sway channel, for the coat: vertex alpha of the skin runs from 1 (still) to .91 (free tip of a lock, lower ear). In the vertex shader: `float sway = color.a < 0.9 ? 0. : (1. - color.a)/0.09;`. Under .9 stays loose hair (.5 root, 0 tip). `furMaterial` in `src/dogmesh.js` reads it.
Lessons: wet fur is pulled in by 1.6 cm in the vertex shader; on the face that left eyes and nose standing off the skin, so it now stops where vertex green is 1. Look at a dry dog and a wet one. A ray that starts too far out finds the wrong leg, so give `flow()` a short `far`. One triangle without area gave NaN texels, which turned the empty part of the map black and tripled its size.
proof: proofs/golden-shape.md

## Border collie and aussie, and a second pass on husky and Bernese • 2026-12-28
What: `collie.py` draws one head and body for both paints; `ear='tipped'` now folds over flat. The merle is noise bent and turned off its grid, or it shows squares. Options in `SPEC`: `gap` keeps hair clear of a collar, `tip` shortens the last tail locks, `clean=True` folds away short hairs that cross a marking and checks every paint of the build for seams. Black (`INK`) is near black; its blue comes from the lit sheen in `furMaterial`.
Lessons: cut head from neck at half weight, a smooth bone weight paints a smear. Two paints on one build must share the borders of their markings, or a lock finds no texel that suits both. Time two builds with a fixed clock: with a real one the dogs stand elsewhere and the same code differs by 6 %.
proof: proofs/r4breeds-2.md

## Speed pass • 2026-12-28
What: software-GPU time down 20 to 33% on river, trail, creek and bluff with the same picture. The upscaler stops early on flat areas and is written out without arrays; glow blurs in 7 reads; N8AO's `transparencyAware` is off on every summer level; shadows are drawn every second frame on dry levels too; crowns draw their outer leaves first (`outerFirst()` in `flora.js`); river flowers read the shadow at the card corners.
Lessons: the upscaler was the largest single cost on the trail, and no one had timed it: profile the passes, not only the meshes. Draw the same frame in both builds (seeded, faked clock) and subtract: it finds a loss the eye skips. A see-through card with alpha 1 used to switch N8AO off behind it.
proof: proofs/speed-pass.md

## River and creek, fifth pass: calm water, a boathouse, drifts • 2026-12-28
What: the river is a mirror wherever the eye skims it (`low` in `mirror.js`, from about 7 m out) and shows its reef only near and below; reef plates are twice as large, lighter turquoise. The far bank has two wooded points (`bankR`), a boathouse with a landing (`tools/blender/river_house.py`), boats, a second dock and an uneven wood. `beds()` in `flora.js` grows meadows in drifts of one color with open grass between, used by river and creek. A tall hedge behind the creek's trunks hides the sea.
Lessons: blend by view angle, not by distance and noise: mixing reef and mirror pixel by pixel is what made the marbling. Skipping the reef where the mirror wins pays for the new bank. Draw the mirror 7 percent wider than the view, or its edge smears while you turn. An empty `BatchedMesh` that shares a material with one that has colors turned the other white from some places only.
proof: proofs/r4river-5.md

## Swimming hole, play views • 2026-12-28
What: views away from the start now hold up. Steep ground is limestone painted from the side (`rockAt()`, `steep()` in `src/levels/pool.js`), the hill beside the lip is planted and falls to the sea past its last flowers, sand has two fading lays of ripples, woods are lighter, and no spruce stands where dogs walk.
Lessons: turn the camera round before you call a level finished. Find what a bad patch is by marching a sight line through `groundHeight()`: the "mound" was slope 30 m behind the planting, so more flowers could not hide it. A spruce skirt fills the lens.
proof: proofs/swimhole-play.md

## Trail and bluff, fifth pass: trees, a varied line, the rock face • 2026-12-28
What: `conifers()` in `src/trees.js` grows bent fans of needles from the trunk (three shapes). The trail passes a wood, a flower cutting, a halt and an open bend (`WOOD`, `CUT`, `HALT` in `trail.js`, metres along the line). At the halt, stop and press Space: the dogs sit and the signal clears. `rockFace()` on the bluff has rounded beds, cracks and planted ledges. `vista.py --coast` gives the woods old and young stands, patches of tone and blue air.
Lessons: tiers of cards that face the lens read as a pagoda; boughs fixed to the trunk at odd heights read as a tree. Crowns that fill the screen cost more than anything else: sort trees nearest first, keep them off the lens, and let shadow cards make their shade. The walk ends at s 154, so a test spot beyond it repeats the last view.
proof: proofs/r4trail-5.md

## Husky and Bernese, drawn like the golden • 2026-12-28
What: `husky.py` and the new `bernese.py` draw the head from sections (`HEAD`, `JAW_`, `LIP`); without its own `head()`, a build with `HEAD` takes the shared ones in `dogs.py`. The Bernese runs `golden.py` and broadens it; it is a new entry in `breeds.js` without a number key. `SPEC['iris']` scales the iris in the eye; `bare(q)` names head places where no hair may cross a marking. In `furMaterial`, `cool` gives white, grey and black coats blue shade, and `ink` lays blue-violet sheen shapes on black.
Lessons: warm shade and warm shine turn black fur into grey plates and white fur brown. A lock takes one blurred texel at its root, so near a seam or a marking it gets a wrong color: the bake now moves it to a clean texel. Hair cards write alpha 0.5 as a mark for the ink line, so a page that draws a dog straight to its canvas shows white locks as grey; judge color in a level. Time two builds in swapped order: twelve rounds in a fixed order said +8 %, 34 swapped ones -1 %.
proof: proofs/r4breeds.md

## Swimming hole, calm water and boathouse • 2026-12-28
What: the pool follows the river: a clear bed near the dog, a mirror where the eye skims the water (`low`, set in `reefWater()`). `reefAt()` reads the reef map blurred, so shapes are large and soft, and fades to blue with the length of water in the way. Trees use the river's light. The river's boathouse stands on the right shore; `footing()` in `pool.js` gives the dogs its steps and deck, while `groundHeight()` stays the bare ground for mesh and water.
Lessons: the brighter leaves made for the old dark shade turned lime once the shared shade was fixed: undo a workaround when its cause is gone. Bed and water see the same sight line, so the bed can skip its reef where the mirror wins. A camera inside a house shows it from behind: list the house in `crowded()`, and lower the lens as it moves in.
proof: proofs/swimhole-calm.md

## Motion check: 40 frames in a row, five levels • 2026-12-28
What: each level was stepped with a fixed clock and neighbouring frames compared. Fixed: creek light beams filled the page and went out in 3 frames as the camera crossed them (`vNear` in `creek.js`); the sun star switched on through leaves (one kept pixel, `SUN_OPEN` in `cinema.js`); whole flower beds popped in at 11 m (blooms now grow between 11 and 9 m, each at its own moment, and the last cards of a thinning meadow sink: `flora.js`); lone bright dots twinkled in grass and foam (`smoothEdge`); two far tree cards that cross showed a straight seam that slid along (`oneDepth`). The river's boathouse can be climbed (`porch`, `way` in `river.js`; friends find the steps through the new `cfg.way` hook in `world.js`), the first treat waits on its deck, and a closed row of bushes stands behind the start.
Lessons: flip through frames of a walk; stills hide all of this. A beam that fades by the distance to its corners does not fade when the camera stands in its middle: measure to the whole line. FXAA leaves a single bright pixel alone, because it has no direction. A plane that always faces the camera needs one depth for the whole card.
proof: proofs/r4river-6.md

## Doodles with painted curls, softer golden eyes • 2026-12-28
What: `coat='wool', fur='tufts'` in a breed file now gives curls (`CURLS` in `tools/blender/dogs.py`): about 750 S-shaped clumps from one field, `curl_at()`. The field lifts the skin and also paints it (dark gap, one tone per clump, one light shape on the crest), so creases and shade always meet. About 480 wavy cards carry the outline, ears, beard and tail. The doodle has a drawn head (`HEAD` in `dogs/doodle.py`). The golden's upper lid is lower with a flat shade; the cream golden is pale cream, so the trail pair no longer look like twins. `CURL` in `src/dogmesh.js` lets the curls break the sheen.
Lessons: clumps under about 5 cm read as stripes; make them large and few. A card that swings too far to the side turns into a zigzag. Clamp marking masks to a hard edge or black, rust and white blur into each other. Check which folder a port serves before timing: a neighbour's server gave a false 20 percent gain.
proof: proofs/r4doodles.md

## Black coats and friendlier faces • 2026-12-28
What: `shine=(mid, high)` in a breed's paint lays blue-grey shapes and long strands into black hair; the sheen in `furMaterial` now also draws a quiet shape in the shade. Bernese and collie have rounder eyes, raised inner brows and a bigger catch light (`SPEC['glint']`). `SPEC['bob']` keeps loose locks off the tail end, so a tip can be one shape.
Lessons: a second sheen line in the shader cost 2 % on the trail; one line that blends its direction and strength by `sun` cost nothing. An eye opening above about .70 shows stray squares over the eye. Keep the shine grey: navy strands look like plates.
proof: proofs/r4breeds-3.md

## Trail and bluff, sixth pass: level horizon, no jumps • 2026-12-28
What: the bend of sea and coast (`BOW` in `vista.js`) is now slight by default (0.012), centred, and scaled by the frame's shape, so an upright phone bends no more than a wide screen. Friends (`world.js`) and the pack (`trail.js`) turn at most 4.5 rad/s instead of taking the direction of travel at once. The tail wag in `dog.js` is summed frame by frame. The last two are for the summer look only.
Lessons: a bend that is off centre reads as a tilted sea. A dog that seems to jump may have stood still and flipped round: log the heading, not only the place. Never write `sin(time * speed)` when the speed can change; after 100 s a small change moves the phase by whole turns.
proof: proofs/r4trail-6.md

## Buttons for phones • 2026-12-28
What: `src/touch.js` puts one round button per action at the right edge on touch screens (`?touch` shows them anywhere). A button sends the key the level already listens for, so a level only lists its actions. `Digit11` and `Digit12` reach the aussie and the Bernese, which have no key.
Lessons: a second finger gives no `click` while the first one steers, so act on `pointerdown`. A phone player could do nothing but steer until now, and no picture showed it: go through the controls list on every screen type.
proof: proofs/touch-buttons.md

## Black lab and French bulldog redrawn • 2026-12-28
What: `coat='short', fur='tufts'` in a breed file gives a smooth painted coat (`SHORT` in `tools/blender/dogs.py`): broad calm strokes and only short outline hairs, no locks. In the shader, `SLEEK` makes the sheen on a short coat larger and its edges cleaner. Both dogs have drawn heads (`HEAD`), and `marks()` paints light planes on the lab and mask, pink ears and fold lines on the frenchie. New breed keys: `smile`, `yoke` and `pad` (place of the harness). The golden's iris shows amber in its lower half.
Lessons: a harness part that is measured against the whole dog climbs onto a large head; measure it against neck and body (`BODY_ONLY`). On a black coat, light brown eyes glare: use a deep brown. Sheen edges broken by fine strokes look scratched on short hair.
proof: proofs/r4short.md

## Bernedoodle and husky faces • 2026-12-28
What: the three doodles share a rounder eye with a raised inner corner and a higher fringe; the bernedoodle also has slanted brow strokes and light lids. The husky's eyes slant a little less and its inner brow is higher.
Lessons: on a black face a dark upper lid reads as a frown; paint it lighter than the coat. After a change in `dogs.py`, bake every breed once into a scratch folder and compare, or old bakes hide the change.
proof: proofs/r4breeds-4.md

## Short hair painted in three tones: lab and frenchie • 2026-12-28
What: the `SHORT` branch of the paint in `tools/blender/dogs.py` now lays small hairs in three tones. `form()` ranks how light each place is (what bulges is light, what is hollow is dark), and each hair takes the tone at its root, so a tone ends in hairs and not in a line. Long thin strands lie on the light places. `SLEEK` in `furMaterial` no longer enlarges the sheen of short coats; it only fades it on the face. The frenchie has two soft folds (hollow and lit roll). Bernese, collie and aussie were baked again for the newer iris.
Lessons: a large sheen with a clean edge on smooth black reads as vinyl; put the light into the paint and let the hairs break the sheen. On a black face keep the stroke contrast very low, or the edge of the light looks like a scar. A pen line on a forehead reads as string; a fold needs a soft hollow and a lit roll.
proof: proofs/r4short-2.md

## River and creek: grass that closes over the ground • 2026-12-28
What: `turf()` in `tools/blender/plants.py` bakes a meadow from straight above (`public/bake/turf.webp`, 2.4 m wide, tiles): three layers of blades, clover, small flowers, dry stalks, earth with stones. `turfed(shader)` in `src/flora.js` gives any ground shader `turf(xz, noise, distance, lod)`; `bedMaterial` (river) and `PATH` (creek) use it. `beds()` leaves no bare spots: low grass and daisies between the drifts. `plantMeadow({ own: true })` thins each card by its own distance, so the bank is thick round the dog and thin far off, where the picture carries it. River foam is now thin broken lines that follow the shallow edge (`net` in `mirror.js`), and the ground rises under the wood behind the start.
To use it on trail, bluff or swimming hole: call `turfed(sh)` in the ground material, take `turfLod(xz)` outside any branch, mix `turf(...)` where grass grows, and set the card `tone` near the picture's green.
Lessons: tufts look separate when the ground is smooth and darker than they are; a ground of the same light and grain joins them, and costs far less than more cards. Bare earth must fade with distance, or the tile shows as regular brown flecks. Thinning by chunk distance makes a wide bank fill up in ten frames as you run into it.
proof: proofs/r4river-7.md

## Dogs close up: gaze, whiskers, fur edges • 2026-12-28
What: every baked dog now looks at something (`choose()` and the gaze lines in `src/dogmesh.js`): a thrown ball (`dog.watch(point)`), the camera within 6 m, another dog within 4 m, or a glance ahead. The iris slides in the shader (`uGaze`), its light stays with the eye, and the head follows part of the way. New breed keys in `tools/blender/dogs.py`: `whisk` (whisker length), `whisker` (their color) and `fuzz` (number of short fur cards along cheeks, chin and ears); all are off by default. Collie and aussie have folded triangle ears, the bernese has smaller brows and a hair-edged border at the jaw, the lab has light lips.
Lessons: on short coats fuzz on the skull reads as speckles; keep it on cheeks, jaw and lower ear rims. A blurred mask between head and neck smears color over the jaw. Before timing, compare a served file with git by md5: a taken port silently served another agent's build.
proof: proofs/r4breeds-5.md

## Summer people, third pass: drawn faces, flowing hair, meetings • 2026-12-28
What: `face_paint` has large calm eyes and the head is lit as one round form (`CALM`). `flow()` and `hair()` in `tools/blender/people.py` build hair from tapering locks; each carries its own paint (`lock_paint`) and wind phase (vertex alpha), and blue marks skin for a rosy shade. Folds on blouse and tee are placed by hand (`placed`). The body is slimmer and the head 12% larger. In play (`meet` in `trail.js`, summer only) walkers step aside, look at the dogs, wave and go on; the hiker comes towards you; one adult sits at the halt. `update(dt, speed, hold, { look, wave, sit })` in `src/people.js`.
Lessons: arms modelled close to the body fuse with the shirt and pull a wing when they lift; model them well out. Clear hair from the arm where it hangs in the game, not where it is modelled. Wind that changes smoothly round the head gives a mass of hair; random wind gives twigs. A blue tint on yellow cloth turns green.
proof: proofs/people-3.md

## Dogs at play distance: one light, one shade • 2026-12-28
What: `FUR` in `src/dogmesh.js` now draws each coat as one lit area, bleached by the sun, and one cool shade shape, with a thinner and brighter rim and a deeper belly. Strokes fade as a pixel covers more of the coat. Short black hair (`SLEEK`) takes blue light from the sky, so the lab's face and mouth read. The doodles' curls are painted with less contrast and their eyes are level; the frenchie has a smile and pale whiskers. Whiskers carry the way to their own side in their vertex color, and the shader keeps them about a pixel wide (`uPx`), then hides them.
Lessons: on tan coats a shade only 40 percent darker disappears in the grade; judge the light from play distance, from behind. A painted "deeper back" cancels the sun. Eyes whose outer corner hangs, and brows that fall outward, look sad. Cards and skin must cross from light to shade at nearly the same angle, or the face gets freckles. The frenchie's dark cheek specks were its own thin dark whiskers.
proof: proofs/r4breeds-6.md

## Summer people, fourth pass: room, a beard, a fourth adult • 2026-12-28
What: `clear()` in `trail.js` keeps dogs 0.95 m and leashes 0.36 m from everyone, dogs pass on the near side of a person, and walkers step 2.4 m aside (1.9 m at the halt) from 14 m off. The hiker has a longer face (`unstretch`) and a beard. New model `bun` (silver hair in a bun, striped top) sits at the halt, so the player's body (`bob`) is the only one of its kind; the halt's sign stands to the hill side (`SIGN`). Hair blades taper from the middle and carry no ink line at the ends. Cloth with `flap` now fills outward on the wind.
Lessons: twigs came from the ink line round thin tips, not only from their width. Let cloth sway outward only, or the body shows through. Trousers must be slimmer than the top under its hem. Measure closeness over a whole walk; a picture of two teleported figures misleads.
proof: proofs/people-4.md

## River and creek: a wild meadow, a wood floor, a curved wake • 2026-12-28
What: `wild()` in `tools/blender/plants.py` bakes 12 plant cards of mixed height and kind plus a strip of drawn bark into `public/bake/wild.webp` (`CELLS=8,10` bakes single cards again). `beds()` in `src/flora.js` spreads them in loose drifts and, under the trees, as ferns, shade grass and mushrooms. Each plant has its own light, and the tips glow against the sun. `lensBlooms()` lets soft blooms pass low in front of the lens. `barked(shader)` gives any trunk the drawn bark with moss; the creek oak also has ivy and roots. The creek ground has leaf litter under the trees and warm patches where the light beams land. A bell tower marks the way down the creek.
Wake: `wakeTrail(scene, y, ground)` in `src/mirror.js` lays a ribbon through the places a dog passed, so the V widens, curves with the turn and fades. River and creek have it. For the swimming hole, pass `wake: true` to `makeWater`.
Lessons: a card with one striking flower group shows as a repeat at once; use many small heads and few large ones. Leaflets need an outline that reads at 200 pixels, or a fern turns into a net. Fade ripples out before the edge of their ribbon, or the edge shows as a straight line. A ring under a swimming dog breaks the V: a dog that trails makes no rings.
proof: proofs/r4river-8.md

## Swimming hole: colored reef, rough stones, depth, wake • 2026-12-28
What: `src/levels/stones.js` makes the stones, coral and weed: `stoneYard()` gives two batches, 'stones' above the water and 'reef' below it. The reef has its own simple light, no shadow, and grows as you come near (`REACH`). `REEF_SKIN` holds the hues, the light net and the blue of deep water, shared with the bed in `pool.js`. In `reefAt` the bed height sets the color: pale sand, teal, blue. The banks use the shared `turfed` ground and wild cards, the dogs the shared wake; `wakes()` in `mirrorWater` moves it every frame, because the pool redraws its mirror only every fourth. The face showroom took a neck joint by its exact z, which the dog models change; it now takes the first part.
Lessons: bump from `dFdx` shows 2x2 blocks wherever the color behind it jumps, so blend, never switch. Time two builds in turn, flip the order each round and take 36 rounds or more: with fewer, the same build differed by 3 % from itself.
proof: proofs/swimhole-reef.md

## Trail and bluff, seventh pass: old wood, broken rock, a sharp valley • 2026-12-28
What: every built thing on the trail and the swing on the bluff now come from `tools/blender/halt.py` (`halt.glb`, `halt.webp`): shelter with tin roof, bench, clock, timetable and things people left, name board, fence, signal, two cabinets, crossing sign, swing. `placeProps(scene, build, 'halt', true)` draws them in one call; `live` moves the signal arm and the swing seats. On the bluff `crag()`/`broken()` step the ground down to the sea in blocks, `fallen()` adds boulders, `surf()` draws the water at the cliff foot. `coast.webp` is painted anew with small crowns, fields, houses and more pixels ahead (its window is -100 to 50 degrees; `COAST.u` in `src/vista.js` must match). The halt shows from before the wood: `open()` in `summerWood()` keeps plants out of that line of sight.
Lessons: bake each object into a picture the size of its tile, not into the whole atlas (minutes became seconds). Water near the viewer cannot come from the far sea, which is seen from 400 m up: lay a local sheet and fade it into the painting. Moss that depends only on "faces up" covers a whole floor.
proof: proofs/r4trail-7.md

## Trail and bluff, eighth pass: the shared painted meadow • 2026-12-28
What: the ground of both levels now takes its green from `turf()` in `src/flora.js`, on the bluff also for the patches on top of the rocks. The trail measures the picture along the bank (`x - y*0.9`), so it does not stretch down it, and more grass stands on the left bank, thickest at the start. `halt()` of the seventh pass gives `halt.seat`, and its name board stands nearer the hill, so the person on the bench shows from the track.
Lessons: laid on top of the rock shader the meadow cost 7 to 9% more. The rock is now worked out only where rock shows and the meadow only where something grows, which paid it back. Extra plants need their own numbers: drawing from the level's random row moves every stone after them.
proof: proofs/r4trail-8.md

## Honey in the shade, one shade shape per face • 2026-12-28
What: `honey: true` in `breeds.js` gives golden, red golden, red doodle and frenchie their own shade in `FUR` (`uWarm`): deeper and rosier in two tones, sky only on what looks up, warm ground light on what looks down, a wider sun rim. Every head is lit as one round form (`vFace`, from `model.head`), so a face holds one soft shade shape. The frenchie's mask stays under the eyes. Whiskers are taken out of the body when the model loads (`whiskers()`) and drawn as their own see-through mesh: three a side when small, and fainter instead of dotted.
Lessons: one cool multiply for all coats turns orange into khaki; a warm coat needs a shade with at least its own saturation. Measure it: hue and saturation of the shade beside the old build. Threshold tricks on a bumpy face only move the blotches; replace the normal. A line thinner than a pixel needs transparency, not more width.
proof: proofs/r4breeds-7.md

## River and creek: a village under the tower, a clear lens, a mixed meadow • 2026-12-28
What: `tools/blender/belltown.py` bakes the creek's landmark (stone tower, tiled roof, church, 13 houses, trees, valley air) into `public/bake/belltown.webp`; `bellTower()` in `creek.js` stands it up as one card. In `treeMat(bark)` the boughs and leaves of a tree melt away when the camera stands in its crown; the foot of the trunk stays. `makeAir(scene, true)` (level option `clearAir`, river and creek) fades a dandelion seed before it blurs into a grey disc. Wild cards lean, mirror and vary in height, and their spikes come in blue, violet, rose and pale blue (`GLOW`). The creek's far bank and the end of the pool are meadow. `lensBlooms()` draws round petals in two rows. Wake lines are hair thin, broken and softer with distance; with `wake`, a mirrored cloud lies softer on the water at your feet (`CLOUD` in `mirror.js`).
Cost: a card is cut to the height its plant reaches (`TOPS` in `flora.js`), so fewer empty pixels are read.
Lessons: the line pass in `cinema.js` traces the plants behind anything soft that writes no depth; leave about half an alpha there to keep it off (`lensBlooms`). The normals of a thin branch shrink between its corners, so a test like `dot(n, n) > 0.5` misses half of it; use a small threshold. Look at the crown view while the camera still travels, not only when it has settled. Bare ground can be the end of a planting range (`z1`), not thin planting: count the plants first.
proof: proofs/r4river-9.md

## Swimming hole: flowers back, a jumping stone, coral under water • 2026-12-28
What: `wild()` in `pool.js` takes the shared `beds()` and turns half of the plain grass into the color of its drift or a tall head. In the south-west corner a ramp of flat stones (`JUMP`, kind 'slab') leads 1.2 m over deep water; `footing` carries the dog, and `leap` in `swimhole.js` flies it off the end. Its side is a wall from below. Two cloths (`banners`) say JUMP! and WOOF, so each far end of the pool has a landmark. Coral and weed have a lit and a blue side, shiver, and take on the color of the water at foot and edge. The `pool` height of the picture filter is now set here too: no drawn line below the water.
Lessons: `full` decides if a far shore has flowers at all: at 13 m a bank 20 m off is bare. A rim color must be the color behind it, or it draws an outline. Hang nothing over a path: the camera follows 5 m behind the dog and looks through it. Time the view that changed, not only the start. Shared plant colors can shift under a level: look at every shore after a merge.
proof: proofs/swimhole-shore.md

## Phone: two buttons and More • 2026-12-28
What: `touch.js` shows the first two actions of a level and "More", which opens the other actions with Speed, 4K and sound. The buttons are clear glass with a white line, not gray discs. Put the two actions a player needs most first in `touchButtons([...])`.
proof: proofs/touch-more.md

## Swimming hole: painted stone, worn steps, cloths on poles • 2026-12-29
What: `public/bake/rock.webp` from `tools/rock.py` replaces `reef.webp` in the pool: brush lumps, torn threads and slow patches. Every channel of `reef.webp` is a cell pattern, and that was the net on boulders, bed and foam. Boulders have cut planes, a lit and a shaded side, a few long cracks, lichen, moss and a wet foot. The boathouse steps and the wall's right end are blocks from `stones.js`. The cloths have poles, ropes and folds. Flowers use the shared `beds` only, so a change in `flora.js` reaches the pool.
Lessons: hang nothing where the follow camera backs into it at a limit. Look at the limits from the dog's side in both shapes; flowers used to end just behind the bank.
proof: proofs/swimhole-stone.md

## Summer people, fifth pass: faces from afar, parted legs, jobs • 2026-12-29
What: `parted()` in `tools/blender/people.py` keeps a gap between the legs of shorts, jeans and trousers. `face_paint` draws larger eyes with a strong lash line, a brow, blush, a small open smile and the shade of fringe or brim; `wash()` and more `placed()` folds break up the shirts. In `src/people.js` the face takes one tone (its normal is turned forward in the shader), the picture is read a little sharper (`-0.9`), `LIDS` draws the blink, and `doing` knows `pick` and `photo`; `hat` carries flowers, `pack` a phone. In `trail.js` `spots` gives the flower picker and the photographer own places along the line; the third rests at the halt.
Lessons: two shapes that touch become one skin, and a skin between two legs tears in the walk: count the triangles across the middle. A hand waves with its palm: twist it about the line of the arm. Features at 7 m are a matter of size and dark lines, not of detail. A knee through a skirt: draw the leg a little further back in depth (`under()`), as the ink line already is.
proof: proofs/people-5.md

## Dog faces and bodies: thin lips, deep eyes, waist and haunch, wet fur • 2026-12-29
What, faces (`dogs.py`): `features()` draws a thin brown lip line that tapers and rises at the corner; `modelled()` gives pale muzzles soft shade, short hairs and pink by the nose; the eye tile is deep brown with a low glow and a shade under the lid. A shut eye is painted on the eyeball itself (`uShut` in `dogmesh.js`), not on a lid in front of it. Chest locks are shorter and lie in layers. `short` muzzle for the golden; the bernese keeps the old sections (`HEAD0`). Doodles carry no whiskers.
What, bodies: `built()` adds shoulder blades that ride on the legs, thighs, and a tail that grows out of the spine; loins are narrower. `hollow`/`bulge` paint the body's own form (how far a place stands out over its surroundings). In `dogmesh.js`: `milk` keeps cream coats cream under a lilac shade, wet hair clumps and shines in lines, `vSink` turns what is under `WET` toward the color of the water, and shoulders and pelvis move more.
Lessons: in a palette for a cream coat even the darkest tone must stay warm, or the shader takes it for a white coat and paints it blue. Orange mixed with blue gives grey stone; under water multiply first, then add the water. `exec` with two dictionaries hides names from lambdas and comprehensions: hand them in as arguments. `grey=False` drops grey roots, so never use it on a grey dog.
proof: proofs/r4breeds-8.md

## Trail and bluff, ninth pass: open edge, drifts, a lighthouse • 2026-12-29
What: `drifts(x, z, r)` in `src/flora.js` plants one colour to a patch some 6 m wide, with quiet grass between; a spot's `hue` picks the colour of its spikes. The flat loose blooms (`daisy`, `cosmos`) are gone from both levels. On the bluff no tree stands within reach of the lens except two high crowns, and the walk ends sooner (`bounds`). `FEET` paints soil and moss under every plant. The cliff has beds and blocks of uneven size; its paint is `STONE` in `levels/anime.js`, shared with the cape past the end of the trail (`capeH`), where a lighthouse built in code stands. `vista({ air })` makes far greens cooler and hazier. The timetable at the halt is ruled lines (`printed()` in `tools/blender/halt.py`).
Lessons: a texture made when a file loads takes numbers from `Math.random`, so it changes the older looks in a seeded test: make it only in the look that needs it. To choose where a pattern of drifts falls in the first view, search for an offset by script, from where the walk really starts (s 6). Drawn bark with melting boughs costs more on every tree: use it only where a dog can walk up to one. Two grounds that meet must be the same height up to the edge of the upper one, or it shows as a cut.
proof: proofs/r4trail-9.md

## Trail and bluff, tenth pass: a headland, clear dogs, a place to rest • 2026-12-29
What: `capeH` in `trail.js` is now a long low headland (`HEAD`, `headAxis`) with coves, broken ledges, fallen rocks and surf (`surfMat()`, moved from `bluff.js` to `vista.js`); the lighthouse stands lower and smaller on it. `uniforms.beyond` in `src/cinema.js` gives everything past a line in z the deep blue haze of the painted coast; its default changes nothing. In `src/flora.js` a spot with a `hue` mixes deep, clear and pale tones, green buds and 12 % companion flowers. On the bluff the start is kept low so that all dogs show (`low`), trodden paths lead (`WALKS`), and three things have a job: `LOOK`, a rock to climb with a treat on top; `BOWL`, where dogs drink; `REST`, a bench under a red parasol with a whirligig that turns with the wind and with dogs that run past (`tools/blender/rest.py`). The bark is the river pass's.
Lessons: haze lives in two places, the scene fog and the "blue air" of `cinema.js`; a pale ghost with a hard edge came from the second. No backticks inside a shader's template string, not even in a comment. A test that takes the last mesh of a name breaks when another part adds a mesh of the same name: pick it by where it stands.
proof: proofs/r4trail-10.md

## Swimming hole: a painted coral garden • 2026-12-29
What: `public/bake/coral.webp` from `tools/coral.py` is the bed seen from above, 8 m wide: one height field of overlapping heads and plates, lit once, with shadows in the blue gaps. Alpha is a rank per head, so `reefAt` in `pool.js` leaves out whole heads where the reef is thin. `stones.js` has table corals and paints every sunken stone from the same picture. The light net is thinner and drawn once. Banks use the shared `drifts`.
Lessons: tinting noise never gives a reef; the outlines have to be in the picture. Strong fine relief reads as leather or a net: big forms first, grain only in places. Read names off a sheet, not its row order: a blocked view was first fixed in the wrong place.
proof: proofs/swimhole-coral.md

## Dog coats like the cats': strokes that show in the sun, hair rim, folds, tipped ears, wet coats • 2026-12-29
What, coats: `dogs.py` lays three sizes of strokes on long and on short hair (`broad`, `mid`, `fine`) and strands along every curl. In `FUR` (`dogmesh.js`) a dark stroke now takes the deeper color of the under coat and a light one is a paler hair tip; pale coats sit a third lower, so the sun no longer bleaches them flat. The rim has a hot core: warm hair tips, only where the sun stands behind the dog and only above water.
What, shapes: `blade` in a breed's SPEC sizes the shoulder blade; husky, collie, lab and bernese have wider hips and a narrower loin, and black coats carry the light of blade and hip in hairs. The frenchie has smaller eyes set wider, `FOLDS` cut as grooves and painted, thick bat ears with a shaded inside, a broad chest and narrow hips. A `tipped` ear folds at half its height and has a feathered edge.
What, wet: a soaked coat is darker and quieter, curls clump, and pale coats keep their color.
Lessons: if strokes do not show, first look at the light: bleaching hides any texture. A stroke must be about a pixel wide at play distance (6 mm at 3 m), or the smaller mips average it away. `front()` in `frenchie.py` finds how deep the face lies, for a groove. Showing the fine hair cards beyond 4 m cost about 2 % of the trail and added little: the strokes on the skin carry the distance.
proof: proofs/r4breeds-9.md

## The dog is always in view: `src/sight.js`; planting on the shared drifts • 2026-12-29
What: `src/sight.js` serves every level the player steers (`world.js`, and `swimhole.js` with its own loop). `clearWay` lifts the camera over a hillside behind the dog, or pulls it in to 45 % of its distance, a level lists trunks too thick to melt as `posts` (the creek's oak: the lens stays on the dog's side), and `keepIn` turns the lens so the dog stays in the frame. Whatever stands on the line from lens to dog melts: `tube()` opens rocks, posts and walls (`openSight` adds it to every solid material, also of models that load late), `crown()` opens a tree over that line, `stem()` takes a trunk whole or leaves it whole, `stoop()` lowers a plant, `hem()` frays leaves over water. On the trail, which has its own camera, all of it stays off. The dog slides along a rock or bank instead of sticking to it.
At the merge: `new THREE.Vector4()` starts with w = 1, so the fix was on in the trail (which never steers by it) and flattened the plants toward the world origin. It now starts at 0, 0, 0, 0. Lesson: look at the level a shared change should not touch.
What, picture: bark in `wild.webp` is long broken ridges of uneven width (`CELLS=bark ... plants.py wild` bakes only the bark). `beds()` now stands on the same pattern as `drifts()`: call it as it is and pass `hue` on, or the drifts are lost. Pink cards stay pink (`GLOW` recolours only what is bluer than red). Creek rock has few uneven beds instead of even lines. Wakes are softer, and rings bend a mirrored cloud less (`soft` in `mirror.js`).
Lessons: measure the view by script, not by eye: at every limit of a level, in 4 directions and both shapes, count how much of the dog is hidden and how much of the frame is near. A measuring camera must see layer 1 (`UNSEEN`). A dot pattern shows on big leaves against the sky: fold leaves by scale, and open a painted tree by noise of leaf size (`leafy`). What looked like torn clouds at the lens was the reef's foam and the steep rings. Never hide a dog's obstacle by squashing it: the boat still hid the dog.
proof: proofs/r4river-10.md

## Dogs: clumps, quiet strokes, slim muzzles, color under water • 2026-12-29
What: curls are painted as clumps with a lit upper side (`dogs.py`, `curl_at`); each short hair takes its tone from a point a little up or down the coat, so a clump ends in hair tips. Lock cards (`tufts.py`) are one calm mass with short hairs, no line from root to tip. The rim uses the true turn of the skin, not the round light normal of the head, which had bleached whole brows. `uCream` keeps cream coats out of the blue shade. Whiskers are off (`whisk=0`).
Lessons: the water is drawn over the dog and takes the red, so the coat gives the red back first (`vSink` in `dogmesh.js`). A calm lock shows every tone step against the coat: match its base color first. A jaw loft thinner than about 5 mm makes loose lumps in the air. Clumps with a hard edge look like cobbles.
proof: proofs/r4breeds-10.md

## Swimming hole: broken reef plates and sand channels • 2026-12-29
What: `tools/plates.py` draws one map of the whole pool (`plates.webp`: distance to a plate's edge, hue, light, depth) and a tile of brush marks (`dabs.webp`); they replace the coral carpet. `reefAt` in `pool.js` cuts the rim with the brush marks, so it is sharp at any distance, and reads the top of a plate a little nearer than the sand. Foam threads follow the rims of the ochre plates. `pastRails` swings the lens along the deck when the line to the dog crosses it. A dog slides along what blocks it.
Lessons: a repeating tile of similar patches is a carpet, whatever it shows: lay out the place itself, a few big shapes first, channels cut through them, crumbs along the broken edges. Under a blue veil dark brown turns blue: keep the shade side light. Gate a picture read by what is already known (noise, distance): two reads saved were worth 8 % of the frame.
proof: proofs/swimhole-plates.md

## Tree crowns: limbs that carry clumps, sky between them • 2026-12-29
What: `tools/blender/trees.py` grows fewer, thicker limbs (`BROAD`), each ending in one full clump with loose sprays round it; the solid pads in the heart of a crown are gone. The leaf pictures are tufts that share their light, with forking twigs, gaps and a few loose leaves on the rim. Quads run from shade at the bottom to sun at the top, also the bushes of `leafMass`. In `src/flora.js` the shade steps of `RAMP` are greener, and `treeMat` runs the bark along level limbs. The bluff's swing tree stands lighter (`k`). Near trees have a third fewer triangles; the hooks of `src/sight.js` are untouched.
Lessons: a crown closes through overlap, not through leaf density: count the pads on one line of sight first. A dark heart must be small and not black, or a far tree shows a flat stain. Light a crown by clump (top against underside); light per leaf averages to one dark green at 20 m.
proof: proofs/trees-crowns.md

## Summer people, sixth pass: shoulders, folds, the seated wave • 2026-12-29
What: in `tools/blender/people.py` a sleeve begins inside and below the joint (`ROUND`) and melts wider into the trunk; `drawn()` gives folds a soft profile. In `src/people.js` a seated person waves with the arm away from the one who is greeted (`waver`), reaching forward.
Lessons: the shader cuts a hard border out of the drawn light, so the picture must hold a soft slope there; a hard edge in the picture turns into stairs. Check a wave from three sides, not only from the front.
proof: proofs/people-6.md

## Doodles: round curls in shape and paint • 2026-12-29
What: `curl_at` in `dogs.py` places round clumps of four sizes, large first, and blends neighbours, so height, light side and tone run into each other. The same field lifts the skin and paints it. Most tufts on back, topknot and tail stand on edge (`tufts.py`) and show at the outline. `SOFT` in `dogmesh.js` widens the light edge: fully on curls, partly on the goldens.
Lessons: judge a coat at 3 to 6 m first; calm paint alone made the doodles look carved. Turning the light side strongly inside a clump makes blotches, a slight turn is enough. Tufts on edge need less rim light, or they look like pale horns.
proof: proofs/r4breeds-11.md

## Doodles: curls in large groups, as a painter draws them • 2026-12-30
What: `clumps()` in `dogs.py` now makes two sets of places. `SMALL` lifts the skin, so the outline is curly; `LARGE` (stretched along the hair) carries the paint: one soft shade per group, which ends on the lit top of the next. The small curls cut that edge into scallops and show only near it. The skin's bumps hardly turn the light any more. Fewer lock cards on the body, a set of their own on the lower legs.
Lessons: shape for the outline and paint for the inside are two jobs; one field for both gives cobbles. Crisp shade patches per group read as spots of a cow: let the dark run out softly and keep one crisp side only. A lock card on a calm coat looks pasted on: use few. On a black coat the group shade is hard to see.
proof: proofs/r4breeds-12.md

## Shared grass and the bluff's rocks: one slope, few crags, gravel • 2026-12-29
What: cells 6 and 7 of `wild.webp` are `sward()` in `tools/blender/plants.py`: long blades that lie across each other. `plantMeadow` in `src/flora.js` draws two cards in three, up to 1.75 times as wide near the lens, tilts them with the ground, and keeps a card narrow at the edge of the green or beside a step (`lie`). `swath()` runs broad bands of colour over ground and blades alike; `turf()` is dark near the lens, lit far off. On the bluff `CRAGS` names the few places where rock breaks through and `grown()` closes the meadow over the rest; stones have straight broken faces (`cutRim`), flat shading and the cliff's paint (`stone`); gravel lies on every bare place up to the lens. Rocks are named `ground`, so they never melt round the dog. No plant stands taller than a dog where dogs walk.
Lessons: tufts on a carpet are cured by the ground, not by more tufts: take the light out of it and give blades and ground the same bands. A wide card needs a green, even place under its whole width, or its foot shows as a straight line. A shader that fails leaves the ground bare without any crash: read the console before judging a picture. Cost follows the area of the cards near the lens: widen them and draw fewer. One browser start differs from the next by up to 4 %, so measure with many starts, not many rounds.
proof: proofs/r4trail-11.md

## A melt without dots; river blocks and farms; the creek's south slope • 2026-12-29
What: in `src/sight.js` a solid thing now opens with one torn edge that stands still in the world (`gone()`), a trunk goes within 8 cm of its limit, and land with its slabs (any plain mesh wider than 14 m) never melts: `clearWay` lifts the lens until the line to the paws is clear. `crags()` in `props.js` makes cut limestone blocks, painted in the shader from `rock.webp`; the river's stacks and the fallen parts of its wall use them. The hills behind the river are fields with hedges (`farm` in `bedMaterial`) and houses (`farms()`). The creek south of z = 39.5 is long grass, with ferns in the shade (`quiet`).
Lessons: `group.position.y` of a dog is its hips, not its feet, so a line "from the dog" hid the legs. With grass cards twice as wide, a quarter fewer cards look the same and pay for the rocks. A side the sun only grazes shows shadow speckle: turn its normal away from the sun, so it is plain shade. A script that waits with `pgrep -f` for a name finds itself.
proof: proofs/r4river-11.md

After the merge the slab at the bluff's start had a smeared brown side: `stone()` got `x - z` as its coordinate, and that is constant along a side that runs diagonally. It now takes x or z, whichever the side runs along, with thin beds. The passes were each good alone; look at the start view again after every merge.

The painted wall of the swimming hole lost its reflection to a gray box at 1920 x 1080 (not at 1280 x 720): the stone core stood 2.5 cm behind the picture, too little for the mirror's depth. The core now stands 27 cm behind. Look at the levels at more than one size.

## Pool and river bed: cut edges, dark gaps, depth steps, foam on the rims • 2026-12-30
What: `reefAt` in `src/levels/pool.js` and the `REEF` branch in `src/mirror.js` now draw flat tones with clean borders: plate tops in three tones with a pale rim, a dark gap round each plate, a floor that falls in steps from pale turquoise to deep blue. Foam breaks on the plate rims; in the pool it is looked up where the line of sight meets the bed, so it lies on the edge you see. `dabs.webp` has rounder marks.
Lessons: measure what blurs before repainting: in the pool it was the mip level (chosen for the length of a pixel on the ground, not its width) and the blue veil; refraction and mirror hardly mattered. Edges need a soft width that grows with distance, not a fixed one. Read a second texture only where it can change the pixel: that paid for the foam.
proof: proofs/swimhole-crisp.md

## Dogs: light grey whites, short hair on the curls, calmer faces, legs that read • 2026-12-30
What: the violet came mostly from the cloud tint in `SUMMER_FINAL` (`cinema.js`), less from the coat. The coat now marks itself in alpha (.75 skin, .5 loose hair) and gets a greyer cloud tint; white and cream shade in `dogmesh.js` goes from warm below to cool above. In `dogs.py` the curls carry two layers of short hairs and their group edges break into hair; heads have painted brow and cheek planes; eyes and noses are smaller with weaker glints. The husky's hind leg is dark to the hock outside; doodle legs are slimmer with less curl height. `ruff` repaints a dark lock that hangs over a white chest.
Lessons: measure a color at one spot in sun, plain shade and cloud before changing the coat: the three have different owners. A white leg against a white belly has no knee, however good its shape; a marking gives it back. Smaller glints calm a face more than a smaller eye.
proof: proofs/r4breeds-13.md

## Trees of many shapes, people with loose hair • 2026-12-30
What: `BROAD` and `broad()` in `trees.py` give each kind its own stems, lean, hanging strands and brush round the foot; `mixedTreeline` sets spots in clusters and multiplies heights by .62 to 1.3. Near spruces have fewer boughs, in tiers. The hedge at the creek's south end is taller, which hides most of the sea between the stems.
Lessons: variety comes from the outline (stems, lean, lowest bough), not from leaf noise. Leaf cards wider than the gap between tiers close a spruce into a cone. A pointed bush that repeats looks like topiary: give it two uneven heads.
proof: proofs/trees-variety.md

What: `loose()` and `tufts()` in `people.py` add single strands and short standing locks; `drawn()` makes folds wide and soft; cloth has a soft light border and skin a warm one (`people.js`). `tools/posters.py` draws the posters of the halt (`posters.webp`), without lettering.
Lessons: locks that all start near the crown make a plume; spread their roots. Thin strands break into dots at their ends: keep them at least 5 mm wide. A straight scalp edge needs short locks over it at the nape.
proof: proofs/people-7.md

## The horizon stays in the picture; far fields in blue air; chipped river rock • 2026-12-30
What: `clearWay` in `src/sight.js` ends its lift where the sky would leave the picture (`tilt`, `high`), and `keepIn` never looks steeper than that. Where a steep bank would hide the dog's back, the lens steps round it, at most 1 radian a second. Plants on the line of sight bow to the dog's paws (`stoop`). In `props.js` the far fields are uneven cells of one soft tone, `farms()` has small pale houses, both fade into `AIR`; hedgerows in `river.js` stand between them. `crags()` paints chips, worn edges, pebbles and stains with hard borders, without moss.
Lessons: the lift was divided by the distance to the obstacle, so a low stone at the dog's heels asked for metres. Give every camera correction a limit in the picture, not in metres. Stepping round every stone brought plants into the view: do it for banks only. A dark line round each field reads as cracked earth, and dark blotches read as camouflage: let real bushes draw the borders. Check that the port you measure serves your own build.
proof: proofs/r4river-12.md

## People close up; the bluff's wood in layers • 2026-12-30
What: `tee()` in `people.py` is a straight tube with short wide sleeves, and `sewn()` paints seams, hems and collar. `lock_paint()` gives hair a calm mass with one soft sheen band; the silver hair starts at the hairline. Beard, nose, lips and blush are softer.
Lessons: a shirt shaped after the body balloons; a straight tube hangs. Gray patches on the forehead were the coarse edge of the skull cap: set the cap back and start the locks at the hairline. Stripes in light hair come from dark partings, so keep them close to the main tone.
proof: proofs/people-8.md

What: `mixedTreeline` takes `lit`, `veil` and `hole`; the bluff's east wood is dark trunks, a sunlit middle and pale trees behind, with two sky gaps. `shafts()` moved from `creek.js` to `flora.js` and serves both levels.
Lessons: depth comes from the light and air color of each row, not from more trees. Beams that start above the crowns show as stripes on the sky. A new row that uses `rnd` moves everything planted after it: give it its own seed and burn the old number of calls. Count draw calls over four frames, because the pool's mirror draws every fourth.
proof: proofs/bluff-wood.md

## Dogs: drawn heads for lab, frenchie and goldens, black that is black • 2026-12-30
What: new cross-sections in `lab.py` and `frenchie.py` (narrower skulls, clear stop, tapering muzzle, lip pads, bat ears set high), a narrower skull in `golden.py`, a nape that carries the head. These three have real lids (`lids`), an almond opening that faces forward (`eye_yaw=.36` to `.40`), a lighter iris, and in `features()` a fold over the upper lid. The frenchie is fawn with a dark mask (`honey: 0.4`: a number now, how much of the honey shade it takes). Black: most of the navy was the open shade in `SUMMER_FINAL`; it now skips coats, and `SLEEK` coats get a warm sheen. From play distance on, the short hairs of the curls melt into their groups (mip bias in `furMaterial`).
Lessons: look at the head as grey clay from four sides before painting it: a minute per try instead of a bake, and wrong widths show at once. A skull as wide as it is long is a hamster. A lid fold that runs on toward the nose is a frown: leave it open there. The bernese starts from the golden's `SPEC`, so it pins its own eye values.
proof: proofs/r4breeds-14.md

## A valley in three depths; rock with sky light and foam; the lens over the pool's lip • 2026-12-30
What: `farH` in `river.js` adds a second and a third ridge behind the start, `hamlet()` sets houses of five kinds in groups, `AIR` rises in three steps, and `hazed()` in `props.js` joins all far bush rows into one draw call with that air. The wood behind the start opens on the valley. Far houses are not in the mirror. `crags()` has blue light on top faces, warm light near the water, long cracks and a foam line. The moored boats, the second dock and the outer boulders of the river stop the dog. In `swimhole.js` the lens may back out over the waterfall's lip.
Lessons: walk to the limits again before a camera test: 6 of 54 river spots, with the worst view of all, were places a dog can no longer reach, and the new limits showed a real fault, a dog out of the picture at the lip. A thing in the mirror whose ground is not mirrored floats as a box. A comment put into a line of code swallows the rest of that line. A texture read behind a test costs only where it shows.
proof: proofs/r4river-13.md

## Dogs: five more black coats, heads of their own, a lit muzzle • 2026-12-30
What: collie, aussie, husky, bernese and the doodles have the lids and almond eyes of the goldens, each with its own skull (`HEAD` in the breed files). Their ink ramps are neutral, and so are sky, hair tips and sheen on black in `dogmesh.js`. A head is lit only 55 % as one round form (it was 85 %), so the muzzle has a light side. The lab gets a cool rim and light on the bridge, the frenchie a longer muzzle with a light lip. Golden locks go from dark roots to light ends, and the honey marks no longer break up stroke by stroke.
Lessons: navy came from four places (ramp, `shine`, lid ramp, shader), and one that stays blue is enough to see. A step that repaints dark locks over white must skip the head, or it leaves white tears in a black cheek. Leopard spots on a golden come from adding the random number of each stroke to a mask. Pale flecks on dark hair were the hot rim light: go by how dark the hair is, not by `ink`, which fades on warm blacks.
proof: proofs/r4breeds-15.md

## Dense meadows from the lens out, tiny far, cloud shade aslant • 2026-12-30
What: `drifts` and `beds` in `src/flora.js` take `rich` (bluff, creek, trail): half to nine tenths of the plants are flowers, other colours stand in every drift and some in the grass between. In the wild meadow's shader a flower shrinks to half its size at 42 m, plants in the strip between the lens and the dog stand lower while those to both sides stay tall, and grass turns and leans more freely, so no rows form. Single large blooms stay low there too. `clouds` in `src/cinema.js` (strength, place; 0 = as before) draws few large shades aslant over the land, weak within 6 m; rock, sand and blooms keep a warm shade (`bare`). The place is chosen so each start view is lit for the first minute. Rock on the bluff has flakes, cracks and grit within 7 m; in the strip outside the bluff's walk flowers stay low.
Lessons: a first try with wide quiet slopes made the meadow poor and showed the grass as combed furrows: the photos are dense from the lens outwards, quiet only far off. Compare the true start view, not only spots a script puts the dog on. After moving where plants grow, run the test at the limits again: a sunflower landed in front of the lens. A cool cloud shade turns limestone blue. Small sheets show patterns that are not there; look at full size before changing anything.
proof: proofs/r4trail-12.md

## Flowers at the lens on the bluff, cut rocks, five lit minutes at the creek • 2026-12-30
What: `lensBlooms` on the bluff gets a fixed band for the start view, one set for a wide lens and one for a phone, whose lens stands further back. The sand at the swing is smaller and holds worn grass, roots, petals and stones in three sizes. `PLANES` in `anime.js` (`facet`, `plane`) paints cut rock by the direction of each facet; `cutSlab` in `creek.js` cuts the creek's rocks with chipped edges and a flake on top; `wetShine` takes `band`, so only the waterline is wet. Tufts stand at the foot of the rocks. The large cloud shades use noise without a sine (`slow` in `cinema.js`): the old one gives other numbers on other graphics chips, so a start lit here could lie in shade there.
Lessons: white "foam" slabs were a sky mirror over the whole top. `plantMeadow` with `counts: 0` and only `extra` plants needs `middle: true`, or its distance is measured from nowhere and nothing is drawn: the bluff's big corner blooms had never shown, and the ferns on the cliff ledges still do not. A plant list that uses another list's random numbers moves everything after it. Discard empty parts of a large soft card before the costly lines.
proof: proofs/r4trail-13.md

## Layered limestone, a painted valley, larger bed plates; plants and solids open wider on the dog • 2026-12-30
What: `limestone()` in `props.js` builds broken beds of rock with an overhanging cap; `crags()` takes these `stacks` and returns the ledges where `river.js` plants grass. `valley()` shows `bake/valley.webp`, painted by `tools/valley.py`, on three curved cards behind the start: change `HILLS` there and the cards together. `reefMap()` has larger plates and wider channels. In `sight.js` plants bow lower and wider (`stoop`), solids open wider and nearer to the ground (`tube`). Boats stop the dog as ellipses, prickly pears on the creek stop it too.
Lessons: a plant bows by the height you tell it: the sunflower model is 1.36 high, not 1, so it stayed in the lens. The dog inside a boat or a cactus is a missing wall, not a camera fault. The rock's extra cost was its grass, 180 to 330 triangles a tuft, not its shader: count triangles before tuning a shader. A failed build leaves the old one on the port: check the build line first.
proof: proofs/r4river-14.md

## People in large locks; the bluff's south wood • 2026-12-30
What: hair in `people.py` is fewer, wide locks (`flow`) with one ring of light with a pointed edge (`lock_paint`); `tufts()` is gone. `collar()` lofts a neck band, `split()` moves the shoulder with the arm without a wing, `placed()` sets 4 or 5 large folds per cloth, `hand_f` has separate, bent fingers. In `people.js` hair writes alpha .5, as loose dog hair does, and silver hair shades to neutral grey.
Lessons: alpha .5 stops both the lavender and the second ink line, which made the dots at strand ends. Loose strands need 1 cm of width and an end that closes late. The box that samples a cloth cuts the cloth where it is too small: print the open edges after each bake. After smoothing hair, push it off the body again. Look at the back of a walking figure in the wind; jeans came through the shirt only there.
proof: proofs/people-9.md

What: `summerWoods` in `bluff.js` plants the south wood as a dark near row, a low hedge, a sunlit row and a pale one, with two sky gaps. Rows that never filled more than .03 % of the picture are gone; `skip()` burns their random calls, so later plants keep their places. `join()` merges short rows that are seen together.
Lessons: one merged row round the whole level is never culled and raised the draw calls; join only what is seen together. Hide each row in turn and count the changed pixels from many places to learn which ones nobody sees. Try a few seeds before moving trees by hand. No light beams where the sun is behind the viewer.
proof: proofs/bluff-south.md

## Dogs: heads by silhouette, coats in large shapes, collie ears right side out • 2026-12-30
What: `golden.py` draws its own flat-topped `HEAD` with a muzzle that is wider below, two lips and a slimmer neck; `HEAD0`, `JAW0`, `LIP0` keep the old one for the bernese. The doodle has a high topknot, a beard and longer ears. SPEC `hair` scales the hair of face and ears, `hose` the breeches. Long coats keep long locks only at neck, breast, breeches and tail; painted streaks on the trunk are damped (`still`). In `dogmesh.js` the color map is read blurred from play distance, and black takes a softer sheen.
Lessons: judge a head in plain black in the game as well as in clay: the clay had a neck, the game had a column, because the ruff was as wide as the head. A muzzle stops being a disc when its widest place is low and the lips hang. Blender's "make normals consistent" turned the folded collie ear inside out; check that the volume is positive. Card colors are snapped to a clean texel: "dark locks over white" also hit the nape, and a raised head showed white chips. New plants behind the dog raise the flicker number of an unchanged dog, so compare in one scene.
proof: proofs/r4breeds-16.md

## People hold at a raised arm; a calm bed under the dog at the pool • 2026-12-30
What: the backpack strap moves with the cloth (`split`), the standing wave keeps the upper arm low, and stripes end in a seam under the arm. `placed()` has two or three wide folds; `LIGHT` in `people.js` gives pale cloth one clear fold shade, and white cloth writes alpha .75. In the vertex shader the hair ends open to both sides and upward by about 1.5 drawn pixels (`uDot`).
Lessons: white in full sun saturates, so a fold needs a strong shade that does not depend on the sun term. The hair's normals all lean out from the head: pushing along them moves a strand instead of widening it. A strand that the wind lays flat loses its width, so widen it upward too. Look at walking frames enlarged four times; a small sheet hides dots.
proof: proofs/people-10.md

What: `uCalm` in `pool.js` lays pale sand with a light net behind the dog as the lens sees it, and sunk corals shrink there; `tools/plates.py` has a wide sand channel at the start. South trees stand farther back over a brighter lawn. `reefWater` has two broken foam lines along the shore. The garden above the wall is nine pale rocks with tufts and rings of one flower each.
Lessons: calm the bed behind the dog on the screen, not under its feet. Look at a rock's ground from the side, or a slope turns a group into a floating stack. Rocks between the viewer and the sun stay grey, however pale the paint.
proof: proofs/pool-calm.md

## The lens steps past boats, bench and rocks; one-mass limestone; a built city shore • 2026-12-30
What: a level lists its low solids in `low` (`LOW` in `pool.js`): `veiled()` in `sight.js` says when one stands between lens and dog, `stepAside()` picks the smallest free angle, and the lens swings there at 1 radian a second at most. Where a solid still opens, `gone()` is a soft round dither instead of a torn edge. `stack()` in `props.js` builds each river rock as one mass on a broad foot. `tools/shore.py` paints quay, arches, stairs and gate towers into `horizon.webp`; run it once on a fresh picture from `tools/blender/river_*.py`. `reefMap()` has no navy floor and no olive plates; bare stone and wood keep a warm shade under clouds in every level (`bare` in `cinema.js`).
Lessons: gray far rocks were the cloud shade of the final grade, not the shadow map. Speckle that looks like stone at 5 m reads as straw at 20 m: fade it with distance. A sum over 1 written into a byte map wraps round to 0, and the wrong pale patch went unnoticed. One more texture read on all deep water cost 5 % of a frame; a noise already read gives light lines for nothing. 14 paired rounds called that 0 %, 30 rounds showed it: small samples hide a cost.
proof: proofs/r4river-15.md

## Lens blooms removed, one stone colour, worn creek slabs • 2026-12-30
What: `lensBlooms` is gone from `flora.js` and from the bluff, creek, river and trail: large blurred blooms read as stickers. The bluff's start has small mixed meadow plants in the lower corners instead, one set placed for a phone. Its rocks have one stone colour, a light top, a cool side and moss only at the edge of a step (`aMoss`, set where the rock is built). `wornSlab` in `creek.js` replaces `cutSlab`: five broken outlines, half of the stones turned round, blunt edges, at most one step and that off centre.
Lessons: soil, lichen and turf patches laid over a small rock read as camouflage; keep them for ground and cliff. Rings of one outline, each smaller than the last, read as a stacked platform. Look at the start in full size on both screens. The cost of one bluff build came out anywhere from -1 to +2 % between runs: take 40 pairs or more. The ferns on the cliff ledges do not show even when they are drawn at a real distance; most likely they stand inside the rock.
proof: proofs/r4trail-14.md

## Dogs: light and shade in every curl, flowing ruff, golden ear gap • 2026-12-30
What: in `dogs.py` each middle-sized clump of a curly coat is light on top and darkens to its lower edge, where the next begins; clumps on the head are smaller, and quieter on the muzzle. SPEC `ruff` gives longer, narrower chest locks; `ear_gap` paints a deep shade in front of a flop ear and on its near edge. In `dogmesh.js` `round_` bends the light normal across each lock, so it has a light and a shade side; it fades with distance.
Lessons: a flat patch on an ear was a lock whose root was multiplied by brown: keep the root near the coat's own color. A white ramp needs one even red-to-blue ratio, or the shader's warm and cool whites meet in patches. Shade above an ear reads as a ring. Locks must not take their color from shaded skin. The dither on the alpha test helps only where a card is small on the screen; close up it frays the edge.
proof: proofs/r4breeds-17.md

## Wooden barrels, clean cutaways, planted shore, calmer rocks • 2026-12-31
What: `river_house.py` builds barrels from staves, hoops and a lid, bakes at 2048 and paints the wood brown against the warm house tint. `parts()` in `sight.js` finds the loose parts of a model at load; in `PART_VERT` a part on the line from lens to dog folds away whole. Walls, hulls, canopies and rocks open in one round window with a clean edge, no dots. `seedGrass(..., soft)` draws slim ears for plants at the lens. In `mirror.js` the reef has a soft net of light under the sun instead of sparks, and no foam within 4 m of the lens. `tools/shore.py` adds ivy, stains, trees and slow patches of damp. `crags()` reads its noise larger and blurred.
Lessons: tie the pieces of one object together with a hidden triangle to its axis, or its hoops stay in the air when the staves fold; `parts()` hands a band or a cap to its post. Give the fold the dog's width, not only its chest: boards in front of a swimming dog hid it. A blur bias on the noise takes the crumbs off hard color borders without another texture read.
proof: proofs/r4river-16.md

## Dogs from behind: a barrel on four legs, not a post • 2026-12-31
What: `broad()` in `dogmesh.js` makes trunk, hips and legs 12 to 18 % wider when a model loads (`WIDE`), the head keeps its size. In `gait.js` the paws stand farther apart, and on a step the legs above it fold (`fold`), so the back stays nearly level. In `world.js` a dog that stops half on a stone steps down (`offStep`), and it halts 0.4 m before a wall (`steep`). A long low tail flies (`perk`), the neck goes in line with the back on the move (`bow`). `vNook` and `low` are gray shade planes that hold in full sun: far legs, between the legs, belly, behind the ears. The frenchie has wider, shorter ears and fuller hips, the lab a broader head.
Lessons: the post was a posture, not a mesh: a dog with half its paws on a stone was pitched 28.6 degrees and showed its whole back; measure the pitch before widening anything. Hind legs were stretched to twice their length over steps. The purple rim round the lab's eyes was the harness color, read from the next tile of the map. A wide stance puts the outer paws out of reach in a tight turn: run the gait test after every change of `narrow`. A raised tail points at the lens, so a plumed tail with a white tip shortens to a round stub from straight behind.
proof: proofs/r4breeds-18.md

## Swimming hole: reef plates with height, broken steps and rocks • 2026-12-31
What: `tools/plates.py` now models the reef as a height field (plates, shelves on plates, coral heads) and bakes its light and its shadow on the sand; `reefAt` in `src/levels/pool.js` draws the side of a plate wherever the line of sight passes its rim (`HIGH`), so each plate shows a top, a side and a shadow. `crag()` in `src/levels/stones.js` makes rocks from two hulls with worn faces; the garden above the wall and the large shore stones use it. The boathouse steps have six block shapes with chipped corners; moss and stains differ from stone to stone.
Lessons: an equal dark outline round a shape makes it a cut-out; height needs a lit rim on one side and a shadow on the other. A flat face looks cheap up close until it is divided and worn. Plates with baked light do not need the moving net of light as well: leaving it out there paid for the rest. New stones need a plain version for the distance, the mirror and the shadows, or they cost more than the shader.
proof: proofs/swimhole-relief.md

## Joined drifts, a shaded band on the bluff, paler creek stones • 2026-12-31
What: `spill` in `bluff.js` lets the meadow run over the near slab, `cover` says where anything grows, and ground, rock and plants all ask it, so no tuft stands on bare stone. `dusk` (and `DUSK`, the same line in the shader) lays a broad shade across the slope: `tuft` puts long grass in it and larger flowers in the sun; 3D daisies and cosmos stand in the drifts away from the start. The cliff has one stone colour of its own; the ledge ferns are deleted. In `creek.js` `slabTop` follows the drawn top of a stone, so paws stand on it, and the stones are paler. `FOLD` in `flora.js` also measures from the flower's head.
Lessons: hard grass edges on rock came from one plant list that skipped the ground test. An even meadow needs a change of kind and light over 20 m, not more flowers. A dog that rests on the rim of a stone tips over the edge, and the stone hides it: which shape lies there, and which way round, decided it; lowering all stones did not. A tall flower's root can be far from the lens while its head touches it.
proof: proofs/r4trail-15.md

## Trees in dark masses with gaps and steps; folds, strands and stubble on people • 2026-12-31
What: `masses()` in `trees.py` lights a far crown by the clump: one in five that nothing covers toward the sun stands bright, most stay dark. Leaves are about 40 % smaller and twice as many, pads smaller, and `stray()` sends thin twigs out of the outline. `leaf.webp` has the same split for near trees. In `flora.js` `skyline()` lowers or raises all rows in one direction from the middle of a level, so the sky comes down through all of them; heights go in clear steps, and near trees differ in width. Rebuild with `python trees.py leaf glb far` in one run. In `people.py` stubble is a faint shade with single hairs, shirts have more folds, and more `loose()` strands leave the head.
Lessons: gaps set per row are filled by the row behind; set them by direction. Light set per leaf averages to one mid green at 20 m, light set per clump stays. A new crown shape changes what hangs before the lens: check every tree near a path from a phone and turn it, and keep its place, because ground shaders hold the same coordinates.
proof: proofs/trees-broken.md

## The lens goes round rocks; broken rock tops; whole rails; a mirror without large pixels • 2026-12-31
What: `clearWay()` in `sight.js` first tries to go round a rock or a thick trunk behind the dog at full distance (`round`); only where no side is free does it come nearer, which looks down and loses the sky. `stack()` in `props.js` ends lower and carries five broken blocks (`slab(seed, chops)`: planes cut the corners and tilt the top); moss grows only where aO says dirt collects, in the gaps and joints. `whole()` marks each block, so a small one in the way folds as a whole; only the big mass still opens, in a smaller hole with a broken edge (`userData.window`). `RAILS` hands `parts()` the boxes of the two deck rails, so a rail hides with its posts. The reef water reads the first mipmap of the mirror (`SOFT`). `leafy()` in `tools/shore.py` cuts quay trees, shrubs and ivy out of the leaves of the painted hill.
Lessons: a grid that only counts tilts over 25 degrees never sees a lens whose limit is 17 or 22: count the distance to the dog and the share of sky too. A mirror drawn 2.8 times smaller than the picture is magnified, so a blur bias under 1.5 does nothing. A fixed margin in a scaled model shrinks with it: divide it by the scale. Check which build a port serves before you measure.
proof: proofs/r4river-17.md

## Painted light on the cliff, a grass mass on the slab, islands of big flowers, a pebble shore • 2026-12-31
What: in `bluff.js` `rockFace` paints its own sun: vertex colour goes from warm to violet by the side a face looks to, and `aFace.z` (metres under the ledge above) lets the shader draw shade below each ledge. `softGrass` in the ground shader replaces the leaf picture near the lens. `tuft` makes islands of large flowers with quiet grass between, and `dusk` is darker with a harder edge. No seed heads grow between the start camera and the dogs. In `creek.js` `PATH` draws sand, pebbles, a wet edge and foam between -0.3 and 0.45 m, and short grass is planted along the lip.
Lessons: a wall reads as clay when every face has one hue; warm against violet did more than any crack. Leaf pictures with deep shade between the blades turn to clippings up close; keep the blades, lift the dark. Four extra noise reads per ground pixel cost 5 %; reuse the ones already read. A thin stem drops out before a dark coat and leaves only its pale seeds. After a build, look for "built" in the output: a failed build leaves the old game in `dist`, and pictures of it look like a result.
proof: proofs/r4trail-16.md

## People: combed locks, cooler skin, larger shade on cloth, hands that hold • 2026-12-31
What: in `people.js` `LOCKS` combs each hair blade in the shader: fine strands, and from a third of its length pointed tips with air between them (`vLock`: across and along, stored in the red and blue vertex color of hair). The light band is now drawn there, in strokes. `FOLDS` adds creases at armpit and knee that grow with the bend (`uBend`); `grasp()` bends the fingers round a leash handle or flowers (`uGrip`). In `people.py` `planes()` paints one large shade under the arms, `OPEN` gives the yellow shirt and the blouse an open collar, and all skin is lighter and rosier. In `flora.js` the wood of a near tree stays whole; only its leaves open.
Lessons: gaps cut in the shader give a broken outline without triangles; end a tip by its distance to the lens, not by its width on the screen, or pieces float loose when a lock turns edge on. A light rim on hair turns flying ends grey. Hair that is fixed to the head shows the bare neck when the person looks down: let it hang back. For cost, open both builds at once, draw in turns and compare inside a session; other jobs on the machine still move single sessions by 5 % or more.
proof: proofs/people-11.md

## Dogs: the long tail hangs behind the player again • 2026-12-31
What: in `dogmesh.js` a long low tail hangs in idle, walk and run (`perk` is gone), and `slope` takes the steady climb or fall of the ground out of the bounce that moves tail and ears. In `dogs.py` the locks of the tail lie on the tail only (`on_tail`), the locks of the breeches never on the tail (`skinT`) and none grow on the inside of the thighs. `even` in `tufts.py` leaves out a lock whose pieces are drawn out or pressed together.
Lessons: a tail held level points at the lens and shortens to a stump, so judge it only from the player camera. The pale strip was one hair card that jumped from hip to thigh over the place where the tail starts. A dog that walks downhill falls at a steady speed; read as a bounce, that lifts the tail and the ears, and it shows on the bluff but not in the creek.
proof: proofs/r4breeds-19.md

## Rock form on the bluff cliff, islands of mixed flowers, a clear line to the dogs • 2026-12-31
What: in `bluff.js` `rockFace` shifts its gullies from bed to bed (`jog`), varies their width, cuts broken corners at the left outline (`CORNERS`) and keeps normals hard only at real corners; `uCast` holds the shadows of the ledge bushes; shade is paler and stains are gray-brown. `isle` says where flowers of mixed colours stand, `tuft` puts long blades between, `fill` closes bare lawn and `big` adds open blooms near the lens. `mass` stands blades on the slab. `clearOf` drops or shrinks every plant whose tip would cross the line from the start lens (wide and phone) to the paws.
Lessons: shade of one width and one hue reads as ink stripes; moving it at each ledge did more than softening it. A clear line to the middle of a dog is not enough: dogs stand across the view, so paws reach half a metre nearer and further, and plants stoop sideways; aim below the paws and take the strip wider. Check the paws enlarged at each size, more than once, for the pack moves. A wide grass card shows its straight cut end when nothing stands beside it.
proof: proofs/r4trail-17.md

## Glades in the river woods, cool and warm rocks, rings round rocks and dogs • 2026-12-31
What: `GLADES` in `river.js` parts all rows of trees on both banks at the same places, wider toward the back, so sky and hills stand in the gap and lie on the water; `shafts()` lets light fall into them. The far wood behind the boathouse is lower and its back rows lighter. `stack()` in `props.js` cuts the big rocks with flat sides; their shader has three broad values, warm planes in the sun, violet ones in the shade, a dark wet band and moss above it, and no large drawn cracks. In `mirror.js` `ROCKS` (river only) adds torn foam lines and rings at the foot of rocks and round swimming dogs, broad steps of depth and more mirrored cloud. The stone bar downstream is solid now (`BAR`), so nobody swims through a stone. `clearWay()` gathers speed and slows down when it swings round a rock.
Lessons: opening the wood did more for the water than any change of the water shader: a mirror is as good as what stands behind it. A loop over uniforms for every pixel of water cost 2.7 % of the frame at the hills; the same four distances as one vec4 cost nothing that could be measured. A tree that is left out must still take its rolls, or everything planted after it moves.
proof: proofs/r4river-18.md

## Dogs: flat ruffs, a long tail in the run, hair on the doodle's lip, buddies out of the lane • 2026-12-31
What: in `dogs.py` `flank` lays the ruff flat on the shoulder, `keep` leaves the gap between the hind legs free, `nook_` starts no long lock in the shade under an ear, `CARD_EAR` keeps ear color off the locks; doodles have a longer fringe and moustache, the bernese a feathered white tip. In `dogmesh.js` a long tail also hangs in the run. In `world.js` a buddy between lens and player dog goes straight out to its own side, and changes sides only round the front.
Lessons: find a bad lock by its numbers (root, tone, length) before you change colors; guessing cost three bakes. A call count from one frame says little: it alternates between 170 and 201 because shadows redraw every second frame. Compare with a base that holds the same merged scenery. Still open: smooth muzzles, the golden's ragged coat under water, flicker of the bernedoodle at 8 m.
proof: proofs/r4breeds-20.md

## Open woods in the pool and the creek; people with one light band, solid locks and shaded limbs • 2026-12-31
What: `glade()` in `flora.js` says in which directions, seen from the middle of a level, the wood stands open. A row with `open: true` (`mixedTreeline`) plants no trees there and only a low hedge; near crowns leave too, and in `creek.js` `lawn` turns the forest floor to grass. `CREST` lights the head of a far tree and darkens its foot, and each card is mirrored so that its lit side is toward the sun. In `people.js` the light band on hair lies at one height of the head, so it shows from every side; `LOCKS` cuts one or two broad points per lock. `limb` lights arms and legs from the sun, faces more from the lens. In `people.py` each shirt has two or three large folds with soft edges.
Lessons: a wall of trees opens only when rows, hedge and near crowns all leave the same direction. What stood behind the wall then shows: check the ground and its colour there. Take the random rolls of a tree you leave out, or the rest of the level moves. A crown that ends in a straight line is a card narrower than its picture: compare the half width in `TREES` with the picture. An empty row (0 instances) breaks the shader. A light that leans to the lens makes limbs one tone. For a 0 px check hold the clock, the random numbers and the frame count, and run the base twice.
proof: proofs/people-12.md

## Pee checkpoints and poop • 2026-12-27
What: hydrants and cones on river, creek and bluff are checkpoints (`src/marks.js`). Stop beside one: the dog lifts a leg, the level is saved in this browser and stamina refills. R or the button goes back to the last one. Running now costs stamina. Poop gives 30 s of more speed and half the stamina. The swimming hole and trail have their own engines and do not have this yet.
Lessons: a sign over the object must write depth, or outlines draw through it. Hide empty speck pools and far signs: that cut the cost from 9-20 draw calls to 3-6. Pick spots by a screenshot; rocks, plants and the bluff swing hid some. `inSight` in `flora.js` keeps plants short round every hydrant, cone and poop, in any level.
proof: proofs/pee-checkpoints.md

## Game design dictionary: goals, hints, sniff, menu • 2026-12-31
What: 11 published glossaries checked against the game in `docs/agent/design-dictionary.md` (built, left open, left out). New on all five levels: three goals worth a paw each, one hint at a time, a Menu that pauses and opens every level, an end card (`src/guide.js`). Sniff (Q) floats paw prints to the nearest treat (`src/scent.js`). The first 10 px of a sideways drag do nothing, a long drag up runs everywhere (`src/touch.js`), a throw goes where the dog looks. Creek and bluff have sounds and specks.
Lessons: treats rolled without a look at the bounds made the bluff impossible to finish and nobody saw it; `reach.cjs` now walks to each one. A hint that waits for an answer blocks the ones behind it: after 10 s it must give way. The button that has the focus when a card opens gets the key the player still holds. An arrow in the text must turn with the dog, or it lies after the first step. White text over the sun needs a dark plate. The page host refuses to share a script that holds an AVIF picture (three's GLTFLoader has one): the page build takes pictures out of the scripts. Open: in the older looks one creek treat lies on a slab the dog cannot climb.
proof: proofs/design-dictionary.md

## Dogs climb rock steps in one piece • 2026-12-31
What: in `gait.js` the trunk of a skinned dog now looks ahead by the time its springs lag (`soon`) and holds a height in the world, so it is up when the paws reach the step. If a paw is still less than `ROOM` under its hip, the shoulders or the hips go up with it (`need`); `solve` cuts what is left, also sideways. A paw moves to a new landing place at no more than 12 m/s, and a dog that slides along a wall steps the way it goes (`crab`).
Check: `node tools/step_check.cjs URL [levels] [breeds] [spots]` drives every breed over steps of the real levels and measures paw height, bone length, joint turn and tilt from the drawn skeleton.
Lessons: the paws were sent to the new ground half a stride ahead while the body rose behind two springs, so the target passed the hip and the two-bone leg turned over the back. It was never a fault of the goldens: all breeds did it, long hair only shows it more. Capping the target alone leaves the body lying on the rock; lift the body first. With a faked clock, Playwright's `waitForFunction` needs `polling`, or it waits for a frame that never comes.
proof: proofs/gait-steps.md

## No round hole, a lens beside the dog's back, trail dogs clear of the buttons • 2026-12-31
What: `sight.js` opens stones with `pane()`: narrow, only in front of the dog, with a broken edge. Once the player has walked a few metres (`away`, `setOff`) the lens rests 0.36 rad to one side and 0.3 m higher (`rest`, `LEAN`), stones within 2 m of it open and plants fold sooner (`NEAR` in `flora.js`). The view a level starts with keeps its flowers and its angle. Broad leaves are green, not lime. Trail on an upright phone: narrower lanes that follow the walker, the lens turned a little to the right, and a sniffing dog keeps moving.
Check: `node tools/trail_buttons.cjs URL` walks the trail at 390 x 844 and counts dogs behind buttons.
Lessons: noise read on the stone itself leaves splinters, noise read where the line of sight passes the dog leaves fewer. The lime leaf looked like a lens problem but stood 5.4 m away: measure the distance first. Most dogs behind the buttons were sniffing dogs the walker had overtaken.
proof: proofs/sight-camera.md

## Bandits and a fight • 2026-12-31
What: three camps each on river, creek and bluff (`camps` in the level, `src/combat.js`): raccoons that lunge and steal the camp's treat, a skunk that sprays a circle, the Bandit King with a slam. Pounce (Space) jumps at the nearest one, at a "!" it is a counter; Bark (B) stuns; a full yellow bar makes Bark a pack attack. 5 hearts; a dog without hearts wakes up at its checkpoint and keeps its treats. Chasing off all three camps is the fourth paw. Menu has an on/off switch. Trail and swimming hole have no bandits.
Also fixed: since the design dictionary step, the green tick, the sound and "Checkpoint saved" after a mark did not run; they stood behind a `//` on the same line.
Lessons: 39 passing checks did not see the missing tick, so `rules.cjs` now looks for the text. Low cameras hide small enemies behind the player's own dog and tall flowers: in a fight the camera goes up, looks toward the bandits, and `trodden` in `flora.js` keeps plants short there. Hide the buttons a fight does not need. A fresh player won by blind tapping, so three hits in a row now need a rest and a counter takes 3. Every reset path (R, switch, knock-out) must clear every flag of a camp.
Check: `node proofs/combat/fight.cjs URL OUT levels...` and `node proofs/combat/rules.cjs URL OUT cases...`
proof: proofs/combat.md

## Warm planes on the river rocks, a solid tree by the boathouse, stones under the shallows • 2026-12-31
What: the big rocks (`crags()` in `props.js`) have warm sand on planes that face the river or the sky and violet only on those turned away; `fold_` lays two or three broad planes over each face, and the hard bumps that drew dark flecks are gone; close by, small stains with a sharp edge took the place of drawn cracks. In `river.js` the tall far cards behind the boathouse, washed out by haze, gave way to lower rows and one oak close by; left bank rows and the points are lower too, and `GLADES` are wider. In `mirror.js` shallow sand steps from deep blue to pale, and shaded stones lie on it within 13 m of the lens; near flowers show more in the mirror.
Lessons: a far tree card taller than its row shows as a ghost, because haze takes its trunk and the sky stands behind it: put the tall tree near. The sun of this level stands ahead of the start view, so every rock there shows its shaded side: warmth must come from a plane's direction, not from the sun alone. A test spot inside a moored boat reports a hidden dog that nobody can meet: check spots against `blocked` first.
proof: proofs/r4river-19.md

## Dogs: drawn heads, real-size eyes, curls over the doodle's brow, streaming tails • 2026-12-31
What: `planes` in a breed's `SPEC` turns on the drawn head in `dogs.py`: `pads()` (whisker pads, lips), `hollows()` (cuts before the eye and beside the bridge), the mouth corner, whisker dots, softer lids. New head sections for golden, lab, husky, doodle, collie and bernese; `fringe()` lays curls over the doodle's brow after the eye has found its place. In `dogmesh.js` the gaze slides less and the eye corner is dark, the nose is duller, long tails stream higher in the run, black coats have a cool rim, and hair tips draw together under water.
Lessons: planes before paint: a muzzle reads as a pipe until the shape has a stop and a flat bridge. Trace the shape as a quick picture before a bake of 20 minutes. Curls that end lowest at the inner corner make a dog scowl; let them fall outward. A hair card has the one color of its root, so none may start in a shaded hollow. The flicker tool measured the dog before when a breed had no key in its table: look at one frame of each case. Still open: the nose, two points of wet hair at the breeches, flicker of the bernese at 8 m, the frenchie's old head.
proof: proofs/r4breeds-21.md

## Sunlit crowns and broad reef plates for the creek and the pool; a planted south lawn; people, fourteenth pass • 2026-12-31
What: `SUNNY` and `CLUMPS` in `flora.js` (creek and pool only: `nearTrees(..., sunny)`, rows with `open`) light the planes of a crown that face the sun and its rim, make the shade violet-green, put lit clumps in the dark half and cut sky holes. `tools/plates.py` draws fewer and larger plates; `reefAt` in `pool.js` has less brush contrast on them. The south lawn has a trodden path (`trod`, drawn by the ground shader), drifts, two groups of bushes and three stones; the JUMP banner stands at the trees. In `people.py` the yellow shirt is a tube that hangs from the shoulders, `lining` warms the inside of a collar, stubble is one soft shade, the wrist narrows into the hand, eyes have a dark rim and a light lower half, and `throat` is the head's shade on the neck.
Lessons: a blotchy bed came from the map, not from the shader: hundreds of small pieces and folds under half a metre melt together on a phone. Lit clumps on a crown that is already lit burn out to flat lime: add them only where the picture is dark. A chunk of `plantMeadow` that holds only `extra` plants needs `middle`, or it counts as 10 km away and is never drawn. The grey in a collar was the inside of the shirt, not the collar.
proof: proofs/people-creek-pool-13.md

## Paws that hold on steps, whole stones at the creek, a calm lens, more life in walk, run and landing • 2026-12-31
What: in `gait.js` a planted paw the leg can no longer hold steps off instead of being dragged (`HOLD`, `bent`), a paw keeps more room under the hip (`ROOM`), and the shaking roll reaches the gait as `twist`, so paws stay down. `lean` rolls the shoulders against the hips, the gallop bends more, and `sink` lets the body give after a step down. In `sight.js` `folding()` makes a creek stone between lens and dog go whole or stay whole; `follow` waits out turns up to 0.25 rad and `steady` keeps the lens on the dog.
Check: `tools/step_check.cjs` now covers the trail pack, the swimming hole, shaking and paw slip; `node tools/lens_check.cjs URL` runs zigzags and measures the lens; `tools/gait_lab.html?drop=0.35` has a step down.
Lessons: a hole cut into a stone always leaves a thin arch somewhere, whatever its edge or depth; decide for each stone, not for each pixel. `dog.js` sets the roll of the trunk last, so a new roll belongs in `api.bank`. Test the French bulldog: its short legs break limits that every other breed keeps. A level that looks beside the dog's way (a fight) keeps that angle through `clearWay`.
proof: proofs/motion-lens.md

## Real blades on the bluff slab and beside the rails, a rich cliff again, three places kept open • 2026-12-31
What: `sward.js` (new) builds blades, clover, small flowers, big heads and half-buried stones as geometry; one use stands still (`tiled`), the other is a tile that goes with the lens (`follow`) and reads the ground from a small map. `bluff.js` uses both, adds a dirt path (`SLABWAY`, `wayD`), lets stone show through the green in patches, lowers the contrast of the printed grass, and gives `rockFace` its blue-grey, ochre and lichen back, with leaning joints and stronger bush shadows. `OPEN` lists three places [x, z] with no stones, no big blooms and short grass within 5 m, for play. `trail.js` stands blades beside and between the rails and gives the rocks a limestone shader with moss. `underPaws` puts the paw shade under the paws in a dark neutral colour. Ground, cliff and track are drawn after plants and dogs (`renderOrder` 1).
Lessons: ground drawn first is shaded everywhere and then hidden; drawn last it costs less and no pixel changes, and that paid for the blades. A seeded list that others draw from must keep its length: hide an old plant, do not drop it. The paw shade is made late, so a one-time change misses it. Rock texture mapped by its normal swirls; map it by position.
proof: proofs/r4trail-18.md

## Fuller, bigger river, creek and bluff: places, digs, piles, a race and ducklings • 2026-12-31
What: `src/levels/places/{river,creek,bluff}.js` hold the new ground, its real edge (hedge, wall, cliff, water) and 7 or 8 named places each. Walkable land: river 829 to 3,143 m², creek 2,144 to 7,869 m², bluff 2,932 to 6,633 m². `src/things.js` reads `places` and `things` from a level: places show their name once, 6 digs, leaf piles, a flag race, 5 ducklings that walk in the dog's own steps; 4 more goals, saved per level under `dog-things-<level>`. Summer look only; the older looks keep the old maps. In `world.js` a buddy with something in its way walks the player's own steps (`findVia`), and one lost for 8 s and 11 m away comes from behind the camera.
Lessons: a bigger map breaks followers that walk in a straight line: test the pack on real routes, not only the player. The middle of a place can be a tree, so a place counts from its circle. A check that puts the dog down by hand must first ask `inBounds`, or it reports the game for its own mistake. The creek's `groundH` is about 10 times slower than the bluff's: ask it once and keep the answer. A fresh phone player found 12 faults that 180 passing lines had not: buttons on top of each other, a dog that stops dead at a narrow stone, signs that hide each other. A build that failed left an empty server and 90 s time-outs: look at the build line before the test lines.
Open: a swimmer cannot pass under the creek footbridge (stakes show it); things are saved by their place in the list, so add new ones at the end.
Check: `node proofs/levels/things.cjs URL OUT levels [cases]`, `node proofs/levels/pack.cjs URL level x,z ...`, `node proofs/levels/edges.cjs URL OUT level count`, `node proofs/levels/player.cjs URL OUT [level]`
proof: proofs/levels.md

## The bluff rolls down to a near valley, landmarks along the trail, plain corners filled • 2027-01-01
What: `vista(scene, { near })` lifts the near land of the far picture toward the horizon, so fields, roads and the bay stand large (0 = as before). `bluff.js`: `hill` closes the left and falls away before Windy Ledge, `mixed` gives every flowering tuft its own colour, `brow` keeps plants low where the slope begins. `trackside.js` (new) builds the trail's landmarks in code, one mesh for each place, at `SITES` (metres along the line): washing, handcar, stone bridge, signal hut with a cat, lookout, flower boxes; `kit` and `worn` (timber, stone) serve `places/nooks.js` (new) too: rose gate, beehives, stone lantern in gaps of the hedge. Duck Spring mirrors trees and sky by the direction of the reflected ray.
Lessons: outer ground that another file corrects (`wide.shape`) is a contract: a term taken out of `land` made a cliff at the hedge, and a deeper slope sank the lens behind the brink at (-25, -21); run the limits check after every change of `land`. A negative colour before the last passes becomes white blocks: clamp it. Grain on built pieces needs the two axes of each face, or end faces smear.
proof: proofs/r4trail-19.md

## Dogs: leather noses, clean brows, layered coats, round rumps, running tails held up • 2027-01-01
What: in `dogs.py` a new nose tile, the `tress` layer (locks in two sizes and three tones on neck and chest), larger leaves of hair on back and flank (`bold`), less hollow shade on long coats, curls on the doodle's bridge, the frenchie on the drawn head. `dock` in a breed's `SPEC` (golden, bernese) keeps the rump and the skin under the tail from following it. In `dogmesh.js` a duller nose, `step3` for the tones along a lock (they run together from far away), and a limit for low tails in the run. `DOG_R=1024` bakes a half-size paint for a quick look.
Lessons: brown blots came from the gaps between locks, shaded three times over: save the paint layers once and try the mix on them in seconds, instead of one bake of 20 minutes per guess. A point that sticks out of a dog can be skin, not hair: ask the running game which vertices lie on those pixels and which bones they follow. Flicker of two builds compares only when the breeds are shot in the same order. Still open: bernese at 8 m, smooth doodle muzzle from the side and flat doodle chest, a red speck of tongue under the chin of collie and aussie.
proof: proofs/r4breeds-22.md

## The swimming hole's land goes on: valley, gate, rock slide, towels; sun on three creek spots • 2027-01-01
What: `farmland()` in `vista.js` hangs a painted valley (fields, hedges, lane, farm, village, low coast; `tools/blender/farmland.py`) on an arc round the pool's lawn; `vale()` in `pool.js` lets the lawn fall toward it. Three single trees took the place of the leaf wall, a gate and a lane lead out, and the dog may now walk to x 31, z 25.5. `beach()` adds towels that dry the dog, a cooler with a lid, a rope swing, a rock slide (`SLIDE`, `sliding`) and five flower beds. Creek: `SPOTS` takes shade off the ground at three plain places and plants clumps, daisies and cosmos there. Sunny crowns use `trees-open.webp` with real gaps. The walker has separate fingers, the lady in the hut silver strands with a knot. The sea's glitter in `vista.js` is bent by `chop`, so its noise cells no longer show as squares.
Lessons: bands on a trunk were a mapping fault: on trunks with an odd number of sides one face had the same u on both edges (`proofs/pool-edges-14/bark.py` counts such faces). The pool's mirror plane must end with the lawn, or it shows as a strip under land that falls away. A coast with even bays looks like a map; let the bays crowd toward the horizon. A thing the dog should use must lie inside `canGo`: test by walking there, not by placing the dog.
The lens sees a parasol cut in half when it is under it: hide it whole.
Open: the valley is a quick bake and a little soft; far tree cards look ragged close to the lens; plain green behind the flowers past x 33.
proof: proofs/pool-edges-14.md

## The rope hangs from a leaning oak • 2027-01-01
What: `leaningTree()` in `flora.js` bends the oak of `trees.glb` while it loads (`leaned`) and gives the place on its limb where a rope hangs; it stands at `LEANER` by the beach. The bare mast at the start view's left is gone (its model is still in `beach.glb`, unused).
Lessons: always look at the untouched start view at 1280, 1920 and on a phone: ten other views had missed a log across the sky.
proof: proofs/pool-rope-tree-15.md

## River rocks painted along their form, gardens on them, life on the water • 2026-12-31
What: `stack()` in `props.js` breaks every bed along its own sides, chips edges and evens out neighbours; `rock()` rounds soft bends and keeps real breaks (`toCreasedNormals`). `crags()` bends the normal with the two noises (`paint_`), and that one normal drives sun, sand and violet, so tones meet in dabbed edges; beds, cracks and pale worn edges follow the stone. The rocks show in the mirror now (`userData.mirrored`; they had grown past its size limit). `floats()` adds lily pads, drifting petals, fish shadows and current lines in two draw calls; a dog pushes pads aside. In `river.js`: plants on the ledges, reeds, flower drifts and low bushes on the long left bank, lower rocks downstream, and `OPEN`: three places kept clear for the game.
Lessons: straight tone edges on rock came from thresholds on flat triangles, and the blocks in the water from two causes: value noise shows its cells where a hard edge is cut from it (`waves(round)` uses crossing waves), and so does the small mirror picture (near the lens it is read at dabbed places, `MASK` cuts softer). `plantMeadow` without `rootShade` does not compile here; look at the console, the picture only shows nothing. Give new plants their own dice: 105 old rolls had to stay, or the grass at the start changed shape. A plant on a rock must fold on the line to the dog (`seedGrass(..., yields)`), or the rock opens and the plant still hides the dog; and the water must not know the hump that `bedH` puts under a rock (`open`), or the gap shows a dark blue hole.
Open: the rock view costs about 6 % more; meadow tufts on a rock only flatten, so a few leaves hang in the gap; the far shore lawn is still plain.
proof: proofs/r4river-20.md

## Dogs that feel alive: starts, stops, rest, buddies that play, hips and tail from behind; the steady lens back • 2027-01-01
What: `src/alive.js` (summer look, skinned dogs). `makeAlive` is one per dog: the head turns before the body, a start leans forward and a stop sits back (smoothed acceleration on a spring), it pants by how hard it ran, and at rest it breathes, looks round, flicks an ear, shifts, sniffs, sits, lies down, each on its own random clock; `busy` (fight, knock-out, race), sniffing, peeing, barking or any input ends it. `makePals` is for the buddies: greet, look, play bow, chase, settle, wait at the water's edge. They stop for a fight, a ball or when they lag behind. In `gait.js`: `hind` and `hips` per gait (hind paws land narrower, the rump goes over the paw that carries it), two paws at a time when a dog turns on the spot, a change of gait that begins softly (that was the pop), and `body`, what `alive.js` adds to the trunk. A paw in the air that the leg cannot reach steps shorter (the skin pulled it up: 0.76 on the bluff rock), and a dog that shakes itself shifts over its paws. In `world.js` the player's turn eases in.
Also fixed: a local `clearWay` in `runLevel` (way finding of the pack) hid the camera's `clearWay` of `sight.js`, so the steady lens, the lean to the side and the way round rocks were off in river, creek and bluff since the two branches were joined; it is `noWall` now. In a fight the look toward the bandits eases, it used to jump when one dropped out.
Lessons: a merge without conflicts can still switch a function off, when one side declares a local name that the other side imports: run the lens check after every merge. Measure a pop as the largest change of speed of muzzle, chest, hips and tail tip against the steady gallop. A wider dead zone or a slower lens does not lower the 35 side changes a minute of half circles: the dog really turns round each time; `FREE` stays 0.25.
Check: `node tools/alive_check.cjs URL [levels] [breed]` (pop, rest, buddies, two dogs in step, manners in a fight), `node tools/motion_strips.cjs URL OUT [breed]` (strips of 8 frames from the side, from behind and from the player's lens).
Open: in the swimming hole the buddies still swim circles and only look at the player. At the river they can stand in the boat.
proof: proofs/alive.md

## Birds and rabbits that come back; the creek stops the dog at its hedge • 2027-01-01
What: `src/critters.js` (numbers in `WILD`) gives river, creek and bluff flocks that fly up when the dog runs in, and rabbits that run off: touch one within 8 s for energy, or a heart. Both come back after 25 s when the dog is further than 16 m, so a finished level still answers. Spots are `birds` and `rabbits` in the level's `things`. On the creek a dog now goes 0.4 m into the edge, to where the hedge grows.
Lessons: small animals vanish in the flowers: white, larger, and hopping above them. A test that switches off `R.render` still draws the water mirror 60 times a second; after 90 s the software graphics queue is full and the page freezes, which looks like a fault of the game: switch off `water.render` too.
Check: `node proofs/levels/gaps.cjs URL level`, `node proofs/levels/stops.cjs URL level GAPS.json OUT`, `node proofs/levels/wild.cjs URL level`
proof: proofs/wild.md

## The trail's landmarks answer, a train over the bay, a flower mass at the swings • 2027-01-01
What: six things beside the trail do something when the pack comes near, calls (Space) or stands still, and the goal "Wake the line" counts them: washing blows up, the handcar's bell rings, doves leave the bridge, the cat watches and runs to the roof of the hut, the signal clears, the lighthouse flashes. All but the count go back to rest. At 162 m a buffer stop under a gate with pennants ends the line: its lamp turns green when the pack arrives. Near the signal the walker keeps away from the right side, so the cabinet does not fill the lens. `trackside()` returns `{ found, state, train, tick }`. `train.js` (new) runs a small train over a viaduct left of the lighthouse: after 20 s, then 45 s after each run, or when the signal clears. `feel.js` has the cues bell, meow, toot, horn, flap and call. `bluff.js`: a mixed bed between the lens and the swings, a low one on the slab, a wreath round the swings; `dusk` lets light through in patches (the shader's `DUSK` is the same formula: change both) and the shade has ferns and flowers.
Lessons: project a far object on the screen from several places before building it: the first viaduct stood behind the flower bank in every view. The painted rings hide whatever lies more than about 245 m from the lens. A train longer than its hill comes out of the other side: fold what is past the tunnel's mouth in the vertex shader. New flower cards at the lens cost 3 % on a phone: take out the older ones they cover. A low `seen` in the limits check can be a buddy before the dog: look at the picture first.
Check: `node proofs/r4trail-20/life.cjs URL OUT`
proof: proofs/r4trail-20.md
