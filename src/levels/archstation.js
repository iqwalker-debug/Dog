// Level 11 (step 13): Violet Crown Trail arch station. Painting 8 is the scene, cropped to the band from the arch's
// sign (0.17) down to just above the painted doodle's head (0.55), so the 3D doodle and husky take the painted dogs'
// place walking the crushed-granite path toward the rusty arch. The horizon (0.36) sits at screen centre: the camera
// looks level. With a 1.6 m eye and 45° FOV the arch base lands ~5.8 m out and the arch is ~5 m wide.
import { runLevel } from '../world.js';

runLevel({
  id: 'archstation', name: 'Violet Crown Trail arch (painted)', seed: 8,
  helpExtra: 'painted station: walk the trail through the arch · ?hour=12 for noon',
  fog: ['#cfe0e8', 400, 800],
  groundH: () => 0, waterY: null, water: false,
  station: {
    image: '/stations/arch.jpg', aspect: 1086 / 1448, cropY: 0.355, horizon: 0.36, band: 0.04,
    fov: 45, pos: [0, 1.6, 0], look: [0, 1.6, 10],
    // painted shadows fall away from the viewer and to screen-left: the sun is behind the camera, screen-right
    sun: [-4, 15, -6], shadow: 0.6, fill: 0.9, saturation: 1.0, hour: 15.5, bleed: 0.7,
  },
  // walkable: the path from the bottom of the frame to the arch (z ≈ 5.8), then the narrower path beyond it.
  // (camera looks +z, so world +x is screen-left; the arch legs stand at x ≈ +2.7 and -1.6)
  bounds: { x0: -1.1, x1: 2.3, z0: 3.6, z1: 13 },
  // beyond the arch the painted path is centred at x ≈ 1.0, ~3 m wide at z 6.4, narrowing to ~1.5 m by z 13
  blocked: (x, z) => z > 6.4 && Math.abs(x - 1.0) > 1.4 - (z - 6.4) * 0.1,
  // painting 8: doodle (blue harness) on the left, husky on the right. Buddies spawn 1.6 m to the player's +x
  // (screen-left), so the husky is the player and the doodle its buddy, both on the path.
  start: { x: -0.3, z: 4.0, heading: 0 },
  player: 'husky', buddies: ['doodle'],
  treatSpot: (rnd) => ({ x: 0.1 + rnd() * 1.4, z: 4 + rnd() * 7 }),
  build() { return []; },
});
