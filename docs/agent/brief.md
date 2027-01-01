# Brief

The design brief and art direction, moved out of CLAUDE.md on 2026-12-11. The look was changed by Ian on 2026-12-27.
Read it before any visual, level or dog work.

Build a 3D dog-adventure game in Three.js (Vite + TypeScript) whose every frame
looks like a frame of an anime summer film set in Austin, TX (it began as a watercolor; see the looks below).
Use /src/painterly.js as the rendering foundation (post pass, riverbed caustics,
water material, dynamic-res renderer). Do not replace it; extend it.

THE LOOK OF THE GAME SINCE 2026-12-27: ANIME SUMMER (Ian: "That anime summer and all the reference photos is how the
game needs to look"; "The reference photos here are the bar nothing else is acceptable")
- The bar is Ian's 10 screenshots of an anime summer account. They are someone else's work: compare with them, never copy
  them into the repo or use them as textures. They are not `reference/` (that is the older watercolor set).
- Sky: cobalt overhead to azure at the horizon, one giant bright cumulus with blue-gray undersides, small torn clouds, birds.
- Light: high midday sun with a small star flare. Shade is blue-violet and stays readable, never black.
- Water: still and clear, mirrors clouds and dogs, thin ripple rings, turquoise where it is shallow.
- Plants: the foreground is full of flowers, grass and leaves at natural sizes; greens run from warm olive to fresh lime, not neon.
- Finish: fine drawn detail everywhere, soft shading on the characters, distance fades to pale blue. No plastic shine, no heavy bloom.
- Judge ordinary play frames, on a desktop and on a phone held upright, not only a chosen best view.
- Frame rate comes first when the two collide: 60 fps, or a steady 30 on weak devices.

OLDER LOOK: GOLDEN CINEMATIC (`?look=golden`)
- Light: low sun ahead and to the left (#ffc98a), light shafts, warm rim light, cool shade.
- Air: low mist over water, soft far distance, gentle glow. Clear water with a glitter path and foam behind moving dogs.
- Surfaces: stone relief from the photo detail, dark and shiny at the waterline.
- Camera: 50 degree lens on the levels, 58 on the trail, instead of 70.
- No storm, night or ocean unless Ian asks. The watercolor rules below apply to `?look=paint`;
  dogs, levels, gear and performance targets apply to both looks.

OLDER LOOK: WATERCOLOR (`?look=paint`)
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
2. ~~Fur shells + swim/shake animations.~~ DONE proof: `proofs/legacy-steps-2-12.md`
3. Remaining dogs, then levels 2–4.
4. Gameplay loop: fetch, swim races, collecting sticks/treats, walk routes.
After each step, screenshot at 3840x2160 with Playwright and compare against
the reference paintings in /reference; list the 3 biggest visual gaps and fix them.
