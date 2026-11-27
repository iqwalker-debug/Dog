// Level loader. No ?level= -> title screen over the painted swimming hole. ?level=<id> loads that level.
import { shell } from './shell.js';
const q = new URLSearchParams(location.search);
const title = !q.get('level') && !q.has('showroom');
const level = q.get('level') || (q.has('showroom') ? 'swimhole' : 'swimstation');
const levels = {
  swimhole: () => import('./levels/swimhole.js'),
  trail: () => import('./levels/trail.js'),
  bluff: () => import('./levels/bluff.js'),
  creek: () => import('./levels/creek.js'),
  river: () => import('./levels/river.js'),
  station: () => import('./levels/station.js'),
  swimstation: () => import('./levels/swimstation.js'),
  greenbelt: () => import('./levels/greenbelt.js'),
  foundry: () => import('./levels/foundry.js'),
};
const id = levels[level] ? level : 'swimstation';
shell.boot(id, { title });
levels[id]();
