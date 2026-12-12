# Brief

The original design brief and art direction, moved out of CLAUDE.md on 2026-12-11 unchanged.
Read it before any visual, level or dog work.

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
2. ~~Fur shells + swim/shake animations.~~ DONE proof: `proofs/legacy-steps-2-12.md`
3. Remaining dogs, then levels 2–4.
4. Gameplay loop: fetch, swim races, collecting sticks/treats, walk routes.
After each step, screenshot at 3840x2160 with Playwright and compare against
the reference paintings in /reference; list the 3 biggest visual gaps and fix them.
