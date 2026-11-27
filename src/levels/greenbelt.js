// Level 2 (step 14): greenbelt creek station. Painting 2 is the scene, cropped to its upper band (the painted dogs
// in the foreground stay below frame). Real shallow water lies over the painted creek, so the dogs wade near the
// camera and swim where it deepens toward the far bank. Camera is low, like standing knee-deep in the creek.
import { runLevel } from '../world.js';

const EYE = 1.2;
const UP = 0.6 * Math.PI / 180; // far waterline (eye level, ~0.28 of the painting) sits just below the crop centre

runLevel({
  id: 'greenbelt', name: 'Greenbelt Creek', seed: 2,
  helpExtra: 'wade in the shallows, swim where it gets deep',
  fog: ['#cfe0e8', 400, 800],
  groundH: (x, z) => -0.42 - Math.max(0, z - 11) * 0.12, // knee-deep near the camera, deeper toward the far bank
  waterY: 0,
  waterOpts: { w: 90, d: 46, cz: 25, color: '#3a9a88', clear: 0.12, opacity: 0.2 },
  station: {
    image: '/stations/greenbelt.jpg', aspect: 1086 / 1448, cropY: 0.28, horizon: 0.30, band: 0.04,
    fov: 45, pos: [0, EYE, 0], look: [0, EYE + Math.tan(UP) * 10, 10],
    sun: [-5, 15, 4], shadow: 0.45, floorY: -0.03, fill: 0.95, saturation: 1.0, hour: 13, bleed: 0.7,
  },
  bounds: { x0: -4.5, x1: 4.5, z0: 4.5, z1: 16 },
  start: { x: 0.8, z: 6.2, heading: 0.15 },
  player: 'redGolden', buddies: ['doodle'],
  treatSpot: (rnd) => ({ x: -4 + rnd() * 8, z: 5 + rnd() * 10 }),
  build() { return []; },
});
