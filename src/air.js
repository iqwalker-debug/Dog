// Life in the summer air: petals, dandelion seeds, butterflies and a far flock of white birds.
// Two instanced draw calls; every position comes from a seed and the clock in the vertex shader, so nothing is stored per frame.
import * as THREE from 'three';
import { brush } from './scenery.js';

const HEAD = /* glsl */`
  attribute vec4 seed; attribute float kind; uniform float uT, uClear; uniform vec3 uEye, uFlock; uniform vec4 uBrush[4]; varying vec2 vP; varying vec4 vC; varying float vK, vBlur;
  vec3 h3(float n){ return fract(sin(vec3(n, n+17.3, n+41.9)*vec3(12.9898,78.233,37.719))*43758.5453); }
  mat3 turn(vec3 a, float t){ float s = sin(t), c = cos(t); vec3 k = a*(1.-c); return mat3(k.x*a+vec3(c,a.z*s,-a.y*s), k.y*a+vec3(-a.z*s,c,a.x*s), k.z*a+vec3(a.y*s,-a.x*s,c)); }
  vec3 wrap(vec3 p, vec3 box, vec3 mid){ return mid + mod(p - mid + box*.5, box) - box*.5; } // endless box of air around the lens`;

// petals (kind 0) and seeds (kind 1): a soft disc of blur grows as they come close to the lens
const MOTE_V = /* glsl */`${HEAD}
  void main(){
    vec3 r = h3(seed.w), box = vec3(26., 6.5, 26.); vK = kind;
    vec3 p = seed.xyz*box + uT*mix(vec3(.75,-.28,.35), vec3(.55,.07,.25), kind)*(.6+.8*r.x);
    p += .22*vec3(sin(uT*.9+r.x*40.), sin(uT*1.3+r.y*40.), cos(uT*.8+r.z*40.));
    p = wrap(p, box, uEye + vec3(0., 1.7, 0.));
    vec4 mv = viewMatrix*vec4(p, 1.); float z = -mv.z;
    vBlur = smoothstep(2.6, .7, z); vP = position.xy*(1. + vBlur*1.2);
    float size = mix(.030, .042, kind)*(.7+.7*r.y); vec3 q = vec3(vP*size, 0.);
    float lit = 1.;
    if (kind < .5) { mat3 m = turn(normalize(r-.5), uT*(1.2+2.*r.z)+r.x*6.28); lit = .72+.38*abs(m[2].y); q = (viewMatrix*vec4(m*q, 0.)).xyz; }
    else { float a = sin(uT*.7+r.x*6.)*.5; q.xy = mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; }
    vec3 col = kind > .5 ? vec3(.95,.97,1.) : r.z < .55 ? vec3(1.,.50,.58) : r.z < .85 ? vec3(1.,.86,.88) : vec3(1.,.74,.16);
    vC = vec4(col*lit, smoothstep(13., 9., z)*smoothstep(.35,.7,z)*mix(1.,.38,vBlur)*(1. - uClear*kind*smoothstep(5., 3.8, z)));
    mv.xyz += q; gl_Position = projectionMatrix*mv;
  }`;
const MOTE_F = /* glsl */`varying vec2 vP; varying vec4 vC; varying float vK, vBlur;
  void main(){
    float r = length(vP), e = mix(.10, .75, vBlur), a;
    if (vK < .5) { float w = .62*sqrt(max(0., 1.-vP.y*vP.y))*(.72+.28*vP.y) + .02; a = smoothstep(e, -e*.3, abs(vP.x)-w)*smoothstep(e, -e*.3, abs(vP.y)-.9+.25*exp(-60.*vP.x*vP.x)*step(0.,vP.y)); }
    else { // a parachute of fine hairs over a small dark seed; out of focus it is a pale ring
      vec2 c = vP - vec2(0.,.25); float d = length(c), an = atan(c.x, c.y);
      float hair = smoothstep(.45,1.,cos(an*13.))*smoothstep(.72,.5,d)*step(-.15,c.y) + smoothstep(.10,.04,abs(d-.6))*step(.0,c.y)*.7;
      float stem = smoothstep(.07,.03,abs(vP.x))*step(-.75,vP.y)*step(vP.y,.25);
      a = mix(max(hair*.8, stem), smoothstep(1.,.8,r)*(.45+.55*smoothstep(.55,.85,r)), smoothstep(.0,.6,vBlur)); }
    a *= vC.a; if (a < .01) discard;
    gl_FragColor = vec4(vC.rgb*(.86+.14*vP.y), a);
  }`;

// butterflies (kind 0) and birds (kind 1): one strip of wing, x = along the span, y = along the body
const WING_V = /* glsl */`${HEAD}
  void main(){
    vec3 r = h3(seed.w), p, q; vP = position.xy; vK = kind; vBlur = 0.; float s = abs(vP.x), sg = sign(vP.x), a, size; vec2 go;
    if (kind < .5) { // each keeps a home patch and loops around it
      float t = uT*(.35+.2*r.x) + r.y*50.; vec3 box = vec3(17., 1., 17.);
      p = wrap(seed.xyz*box, box, uEye*vec3(1.,0.,1.)) + vec3(sin(t)*1.6+sin(t*2.7)*.5, 0., cos(t*1.2)*1.6);
      p.y = uEye.y - .75 + 1.9*seed.y + .28*sin(uT*2.1+r.z*9.) + .12*sin(uT*5.3+r.x*9.);
      for (int i = 0; i < 4; i++) p.y += 1.1*smoothstep(2.6, .6, distance(p.xz, uBrush[i].zw))*smoothstep(.3, 1.2, distance(uBrush[i].xy, uBrush[i].zw)); // up and away from a running dog
      go = vec2(cos(t)*1.6+cos(t*2.7)*1.35, -sin(t*1.2)*1.9); size = (.10+.04*r.y)*smoothstep(4., 5.5, distance(p, uEye)); // never a giant at the lens
      a = .55 + .85*sin(uT*(17.+6.*r.x)+r.z*6.)*(.55+.45*sin(uT*.8+r.y*20.));
      q = vec3(sg*s*cos(a), s*sin(a), vP.y); vC = vec4(r.z < .5 ? vec3(1.,.36,.03) : r.z < .75 ? vec3(1.,.95,.80) : vec3(.16,.42,1.), 1.);
    } else { // the outer half of a bird's wing lags the inner half
      p = uFlock + (seed.xyz-.5)*vec3(34.,9.,26.) + vec3(0., sin(uT*.5+r.x*6.)*1.2, 0.);
      go = vec2(uEye.z-uFlock.z, uFlock.x-uEye.x); size = 1.25+.4*r.y;
      a = .15+.6*sin(uT*(5.+1.5*r.y)+r.z*6.28)*smoothstep(-.6,.3,sin(uT*.45+r.x*20.)); float in_ = min(s,.45), out_ = s-in_, b = a*.2-.25;
      q = vec3(sg*(in_*cos(a)+out_*cos(b)), in_*sin(a)+out_*sin(b), vP.y*.5 - out_*.35);
      vC = vec4(vec3(.98)*(.82+.18*step(a,0.)), 1.);
    }
    go = normalize(go); q = vec3(go.y*q.x + go.x*q.z, q.y, -go.x*q.x + go.y*q.z);
    gl_Position = projectionMatrix*viewMatrix*vec4(p + q*size, 1.);
  }`;
const WING_F = /* glsl */`varying vec2 vP; varying vec4 vC; varying float vK, vBlur;
  void main(){
    float s = abs(vP.x), y = vP.y; vec3 c = vC.rgb;
    if (vK < .5) { // fore and hind wing with a dark rim and veins
      float d = min(length((vec2(s,y)-vec2(.52,.36))*mat2(.86,-.5,.5,.86)/vec2(.56,.36)), length((vec2(s,y)-vec2(.36,-.42))/vec2(.38,.42))), body = max(s/.06, abs(y)/.55);
      if (min(d, body) > 1.) discard;
      c *= mix(1., .32, max(smoothstep(.70,.80,d), smoothstep(.10,.02,abs(fract(atan(y+.02,s)*2.6)-.5)*s)*.7)); if (body < 1.) c = vec3(.03,.025,.03);
    } else if (min(abs(y - .1 + s*.1)/(.34*(1.-s*.85)), length(vec2(s/.09, (y-.05)/.95))) > 1.) discard;
    gl_FragColor = vec4(c, 1.);
  }`;

function swarm(scene, geo, kinds, u, vertexShader, fragmentShader, transparent) {
  const n = kinds[0] + kinds[1], g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.attributes.position = geo.attributes.position; g.instanceCount = n;
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? (i >> 2) + 1 : Math.random())), 4));
  g.setAttribute('kind', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => +(i >= kinds[0])), 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent, depthWrite: !transparent, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}

/** Fills the air around the lens; clear = a seed fades out before it blurs into a pale disc at the lens. Returns update(t, camera, player): call it once a frame. */
export function makeAir(scene, clear = false) {
  const u = { uClear: { value: +clear }, uT: { value: 0 }, uEye: { value: new THREE.Vector3() }, uFlock: { value: new THREE.Vector3() }, uBrush: brush };
  swarm(scene, new THREE.PlaneGeometry(2, 2), [230, 130], u, MOTE_V, MOTE_F, true);
  swarm(scene, new THREE.PlaneGeometry(2, 2, 4, 1), [22, 13], u, WING_V, WING_F, false);
  return (t, camera, player) => {
    u.uT.value = t; u.uEye.value.copy(camera.position);
    const a = 0.02 + t * 0.012; // the flock crosses the far sky on a wide slow circle
    u.uFlock.value.set(player.x + Math.sin(a) * 120, 27, player.z - Math.cos(a) * 120);
  };
}
