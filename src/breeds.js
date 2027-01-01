// Breed library, tuned to Ian's reference paintings (reference/painting-*.png).
// Dog-local space: +z forward, +y up, origin = torso center.
// mark(p, part) returns 0..1 = how much of the secondary color shows at point p.
// paint(p, part, c) optionally edits that color c for a third tone; sheen = sky light on black coats.
// model = the Blender model of the summer look (tools/blender/dogs.py); breeds without one are built in code.
import * as THREE from 'three';

const under = (p, y0 = -0.08, soft = 0.08) => THREE.MathUtils.smoothstep(-p.y, -y0 - soft, -y0 + soft);

export const BREEDS = {
  golden: {
    model: 'golden', name: 'Golden Retriever', honey: true, size: 1.0, legH: 0.68, width: 1.0, snout: 0.17, ears: 'flop', tail: 'feather',
    coat: '#dca866', second: '#f3dcae', furLen: 0.07, curl: 0.15, shells: 20,
    mark: (p, part) => (part === 'body' ? under(p, -0.12) * 0.8 : part === 'head' ? 0.15 : 0.3),
    gear: { type: 'collar', color: '#b7e34a' },
  },
  redGolden: {
    model: 'golden', name: 'Red Golden', honey: true, size: 1.02, legH: 0.68, width: 1.0, snout: 0.18, ears: 'flop', tail: 'feather',
    coat: '#cc7c4c', second: '#ecbd8e', furLen: 0.08, curl: 0.2, shells: 20,
    mark: (p, part) => (part === 'body' ? under(p, -0.1) * 0.7 : part === 'tail' || part === 'tailTip' ? 0.45 : 0.2),
    gear: { type: 'harness', color: '#26272b' },
  },
  creamGolden: {
    model: 'golden', name: 'Cream Golden', size: 0.98, legH: 0.66, width: 1.0, snout: 0.16, ears: 'flop', tail: 'feather',
    coat: '#ecd0a0', second: '#fbf0da', furLen: 0.075, curl: 0.15, shells: 20,
    mark: (p, part) => (part === 'body' ? under(p, -0.1) : part === 'tail' || part === 'tailTip' ? 1 : 0.4),
    gear: { type: 'harness', color: '#d8364a' },
  },
  doodle: {
    model: 'doodle', name: 'Red Goldendoodle', honey: true, size: 0.95, legH: 0.66, width: 1.0, snout: 0.14, ears: 'flop', tail: 'pom',
    coat: '#c67f50', second: '#e5b184', furLen: 0.11, curl: 0.9, shells: 22,
    mark: (p, part) => (part === 'head' && p.z > 0.08 ? 0.6 : 0.2), // paler muzzle
    gear: { type: 'harness', color: '#2f63c9' },
  },
  whiteDoodle: {
    model: 'doodle', name: 'White Doodle', size: 0.95, legH: 0.64, width: 1.0, snout: 0.14, ears: 'flop', tail: 'pom',
    coat: '#efe6cf', second: '#fff8e8', furLen: 0.12, curl: 0.9, shells: 22,
    mark: () => 0.3, gear: null,
  },
  husky: {
    model: 'husky', name: 'Husky', size: 1.0, legH: 0.66, width: 1.0, snout: 0.17, ears: 'erect', tail: 'plume',
    coat: '#33343a', sheen: '#38425a', second: '#fbf8f4', furLen: 0.08, curl: 0.05, shells: 20,
    mark: (p, part) => {
      if (part === 'body') return Math.max(under(p, -0.02, 0.06), THREE.MathUtils.smoothstep(p.z, 0.3, 0.5) * under(p, 0.12));
      if (part === 'head') {
        const mask = p.y < -0.01 || (p.z > 0.13 && p.y < 0.04) ? 1 : 0; // white muzzle, cheeks, jaw
        const spectacles = Math.hypot(Math.abs(p.x) - 0.065, p.y - 0.035) < 0.03 && p.z > 0.05 ? 1 : 0;
        const stripe = Math.abs(p.x) < 0.018 && p.z > 0.05 ? 1 : 0;   // white forehead blaze
        return Math.max(mask, spectacles, stripe);
      }
      return part === 'leg' || part === 'paw' || part === 'tailTip' ? 1 : 0;
    },
    gear: { type: 'collar', color: '#2aa6a0' },
  },
  lab: {
    model: 'lab', name: 'Black Lab', size: 1.0, legH: 0.66, width: 0.95, snout: 0.18, ears: 'flop', tail: 'otter',
    coat: '#20232b', sheen: '#4a566e', second: '#3a3f4c', furLen: 0.034, curl: 0, shells: 14,
    mark: () => 0, gear: { type: 'harness', color: '#7b3fb0' },
  },
  bernedoodle: {
    model: 'doodle', name: 'Bernedoodle', size: 1.0, legH: 0.68, width: 1.0, snout: 0.15, ears: 'flop', tail: 'pom',
    coat: '#26262b', sheen: '#38425a', second: '#f8f4ec', furLen: 0.11, curl: 0.85, shells: 22,
    mark: (p, part) => {
      if (part === 'body') return THREE.MathUtils.smoothstep(p.z, 0.32, 0.5) * under(p, 0.1);
      if (part === 'head') return p.z > 0.12 || (Math.abs(p.x) < 0.03 && p.y > 0.0) ? 1 : 0;
      if (part === 'paw') return 1;
      return part === 'tailTip' ? 1 : 0;
    },
    gear: { type: 'harness', color: '#5d6b4a' },
  },
  frenchie: {
    model: 'frenchie', name: 'French Bulldog', honey: 0.4, size: 0.7, legH: 0.34, depth: 1.0, width: 1.25, snout: 0.035, ears: 'bat', tail: 'stub',
    coat: '#e2b17a', second: '#352c2a', furLen: 0.024, curl: 0, shells: 11,
    mark: (p, part) => (part === 'head' ? THREE.MathUtils.smoothstep(p.z - Math.max(0, p.y) * 1.2, 0.07, 0.1) : 0), // black mask on muzzle
    gear: { type: 'harness', color: '#2f63c9' },
  },
  collie: {
    model: 'collie',
    name: 'Border Collie Mix', size: 0.9, legH: 0.64, width: 0.9, snout: 0.17, ears: 'flop', tail: 'feather',
    coat: '#23242a', sheen: '#38425a', second: '#f8f4ec', furLen: 0.07, curl: 0.1, shells: 18,
    mark: (p, part) => {
      if (part === 'body') return THREE.MathUtils.smoothstep(p.z, 0.35, 0.5) * under(p, 0.2);
      if (part === 'head') return Math.abs(p.x) < 0.035 || p.z > 0.14 ? 1 : 0;
      return part === 'paw' || part === 'tailTip' ? 1 : 0;
    },
    gear: null,
  },
  aussie: {
    model: 'collie',
    name: 'Merle Aussie', size: 0.9, legH: 0.64, width: 0.95, snout: 0.16, ears: 'flop', tail: 'feather',
    coat: '#8d95a3', sheen: '#2a3140', second: '#fbf7f0', furLen: 0.08, curl: 0.1, shells: 18, blueEye: true,
    mark: (p, part) => {
      if (part === 'body') return THREE.MathUtils.smoothstep(p.z, 0.33, 0.45) * under(p, 0.24);
      if (part === 'head') return Math.abs(p.x) < 0.03 || p.z > 0.13 ? 1 : 0;
      return part === 'leg' || part === 'paw' || part === 'tailTip' ? 1 : 0;
    },
    paint: (p, part, c) => {
      const blot = Math.sin(p.x * 23 + 2 * Math.sin(p.z * 11)) + Math.sin(p.z * 17 + 2 * Math.sin(p.y * 13));
      if (part === 'body' || part === 'ear' || (part === 'head' && p.y > 0.05)) { if (blot > 0.5 && c.r < 0.6) c.set('#2b2e38'); } // merle blotches
      else if (part === 'head' && c.r < 0.6) c.set('#b9713c'); // copper cheeks
    },
    gear: null,
  },
  bernese: {
    model: 'bernese', name: 'Bernese Mountain Dog', size: 1.06, legH: 0.68, width: 1.08, snout: 0.16, ears: 'flop', tail: 'feather',
    coat: '#26262b', sheen: '#38425a', second: '#f8f4ec', furLen: 0.08, curl: 0.15, shells: 20,
    mark: (p, part) => {
      if (part === 'body') return THREE.MathUtils.smoothstep(p.z, 0.32, 0.5) * under(p, 0.1);
      if (part === 'head') return p.z > 0.12 || (Math.abs(p.x) < 0.02 && p.y > 0) ? 1 : 0;
      return part === 'paw' || part === 'tailTip' ? 1 : 0;
    },
    gear: { type: 'collar', color: '#d8443c' },
  },
  // the bandits (combat.js): they stand on the dogs' rig, but no number key picks them
  raccoon: {
    model: 'raccoon', name: 'Bandit', size: 0.72, legH: 0.338, depth: 0.95, width: 1.15, snout: 0.10, ears: 'bat', tail: 'brush',
    coat: '#7f7980', second: '#efe9e4', furLen: 0.08, curl: 0.1, shells: 16,
    mark: (p, part) => (part === 'head' ? (p.y < 0 || p.y > 0.085 ? 1 : 0) : part === 'body' ? under(p, -0.12) * 0.6 : 0.2),
    paint: (p, part, c) => { if (part === 'leg' || part === 'paw' || part === 'tailTip' || (part === 'tail' && p.z < -0.05) || (part === 'head' && p.z > 0.02 && Math.abs(p.y - 0.045) < 0.03)) c.set('#26222a'); }, // mask, rings, dark hands
    gear: null,
  },
  skunk: {
    model: 'raccoon', name: 'Skunk', size: 0.66, legH: 0.31, depth: 0.95, width: 1.1, snout: 0.10, ears: 'bat', tail: 'brush',
    coat: '#232027', sheen: '#38425a', second: '#f6f1ec', furLen: 0.09, curl: 0.1, shells: 16,
    mark: (p, part) => (part === 'body' ? (p.y > 0.1 && Math.abs(Math.abs(p.x) - 0.08) < 0.04 ? 1 : 0) : part === 'head' ? (Math.abs(p.x) < 0.015 || (p.z < 0 && p.y > 0.06) ? 1 : 0) : part === 'tailTip' ? 1 : 0),
    gear: null,
  },
};
BREEDS.king = { ...BREEDS.raccoon, name: 'Bandit King', paintOf: 'raccoon', size: 1.18, legH: 0.554 }; // the same bandit, larger than a golden

export const BREED_ORDER = ['golden', 'doodle', 'husky', 'lab', 'frenchie', 'redGolden', 'bernedoodle', 'creamGolden', 'whiteDoodle', 'collie', 'aussie', 'bernese'];
