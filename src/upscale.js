// Draws the finished low-resolution picture at the full canvas size: edge-following 12-tap upscale, then contrast-limited sharpening.
// The same two ideas as AMD FSR 1 (EASU and RCAS), written small. It runs last, so every other pass costs only the inner pixels.
import * as THREE from 'three';
import { SUMMER } from './cinema.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const RING = [[0, 0], [1, 0], [0, 1], [1, 1], [0, -1], [1, -1], [-1, 0], [2, 0], [-1, 1], [2, 1], [0, 2], [1, 2]]; // 0-3 the middle square, 4-11 the ring around it
const read = (k) => `vec3 c${k} = at(i + ivec2(${RING[k]})); `, bright = (k) => `float l${k} = luma(c${k}); `, each = (f, a = 0, b = 12) => RING.map((_, k) => k).slice(a, b).map(f).join(''); // written out line by line: arrays and loops cost a third more
const UP = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 inner; varying vec2 vUv;
  float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  vec3 at(ivec2 p){ return texelFetch(tDiffuse, clamp(p, ivec2(0), ivec2(inner) - 1), 0).rgb; }
  void main(){
    vec2 q = vUv*inner - .5, i_ = floor(q), f = q - i_; ivec2 i = ivec2(i_);
    ${each(read, 0, 4)} vec3 lo = min(min(c0,c1),min(c2,c3)), hi = max(max(c0,c1),max(c2,c3));
    ${SUMMER ? 'vec3 step_ = hi - lo; if (max(step_.r, max(step_.g, step_.b)) < .03) { gl_FragColor = vec4(mix(mix(c0,c1,f.x), mix(c2,c3,f.x), f.y), 1.); return; } // flat here: the ring would not show' : ''}
    ${each(read, 4)} ${each(bright)}
    vec2 g = mix(mix(vec2(l1-l6, l2-l4), vec2(l7-l0, l3-l5), f.x), mix(vec2(l3-l8, l10-l0), vec2(l9-l2, l11-l1), f.x), f.y);
    float m = length(g), e = smoothstep(.02, .25, m); vec2 n = m > 1e-4 ? g/m : vec2(1,0);
    vec2 A = n*mix(1.,1.15,e), B = vec2(-n.y, n.x)*mix(1.,.62,e); // long along the edge, short across it
    vec3 s = vec3(0); float W = 0., x, w, b; vec2 d;
    ${each((k) => `d = vec2(${RING[k]}) - f; x = dot(d,A); w = dot(d,B); x = min(x*x + w*w, 4.); b = .4*x - 1.; w = .25*x - 1.; w = (25./16.*b*b - 9./16.)*w*w; s += c${k}*w; W += w;\n`)}
    gl_FragColor = vec4(clamp(s/W, lo, hi), 1.);
  }`;
const SHARP = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 outer; uniform float amount; varying vec2 vUv;
  void main(){ vec2 p = 1./outer; vec3 e = texture2D(tDiffuse,vUv).rgb, b = texture2D(tDiffuse,vUv-vec2(0,p.y)).rgb, d = texture2D(tDiffuse,vUv-vec2(p.x,0)).rgb, f = texture2D(tDiffuse,vUv+vec2(p.x,0)).rgb, h = texture2D(tDiffuse,vUv+vec2(0,p.y)).rgb;
    vec3 lo = min(min(b,d),min(f,h)), hi = max(max(b,d),max(f,h)), v = max(-lo/(4.*hi + 1e-4), (1. - hi)/(4.*lo - 4. - 1e-4)); // never past black or white
    float w = clamp(max(v.r, max(v.g, v.b)), -.1875, 0.)*amount;
    gl_FragColor = vec4((e + (b+d+f+h)*w)/(1. + 4.*w), 1.); }`;

export class UpscalePass extends Pass {
  constructor() {
    super();
    const quad = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
    this.upU = { tDiffuse: { value: null }, inner: { value: new THREE.Vector2(1, 1) } }; this.up = quad(UP, this.upU);
    this.mid = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.sharpU = { tDiffuse: { value: this.mid.texture }, outer: { value: new THREE.Vector2(1, 1) }, amount: { value: 0.5 } }; this.sharp = quad(SHARP, this.sharpU);
  }
  setSize(w, h) { this.upU.inner.value.set(w, h); } // the composer's inner size
  setOuter(w, h) { this.mid.setSize(w, h); this.sharpU.outer.value.set(w, h); this.sharpU.amount.value = 1.1 - this.upU.inner.value.x / w; } // the more it stretches, the more it sharpens
  render(renderer, writeBuffer, readBuffer) {
    this.upU.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.mid); this.up.render(renderer);
    renderer.setRenderTarget(null); this.sharp.render(renderer);
  }
}
