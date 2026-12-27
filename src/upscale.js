// Draws the finished low-resolution picture at the full canvas size: edge-following 12-tap upscale, then contrast-limited sharpening.
// The same two ideas as AMD FSR 1 (EASU and RCAS), written small. It runs last, so every other pass costs only the inner pixels.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const UP = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 inner; varying vec2 vUv;
  float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  vec3 at(vec2 p){ return texture2D(tDiffuse, (p + .5)/inner).rgb; }
  void main(){
    vec2 q = vUv*inner - .5, i = floor(q), f = q - i;
    vec3 c[12]; float l[12]; // 0-3 the middle square, 4-11 the ring around it
    c[0]=at(i); c[1]=at(i+vec2(1,0)); c[2]=at(i+vec2(0,1)); c[3]=at(i+vec2(1,1)); c[4]=at(i+vec2(0,-1)); c[5]=at(i+vec2(1,-1));
    c[6]=at(i+vec2(-1,0)); c[7]=at(i+vec2(2,0)); c[8]=at(i+vec2(-1,1)); c[9]=at(i+vec2(2,1)); c[10]=at(i+vec2(0,2)); c[11]=at(i+vec2(1,2));
    for (int k = 0; k < 12; k++) l[k] = luma(c[k]);
    vec2 g = mix(mix(vec2(l[1]-l[6], l[2]-l[4]), vec2(l[7]-l[0], l[3]-l[5]), f.x), mix(vec2(l[3]-l[8], l[10]-l[0]), vec2(l[9]-l[2], l[11]-l[1]), f.x), f.y);
    float m = length(g), e = smoothstep(.02, .25, m); vec2 n = m > 1e-4 ? g/m : vec2(1,0), t = vec2(-n.y, n.x);
    vec3 s = vec3(0), lo = min(min(c[0],c[1]),min(c[2],c[3])), hi = max(max(c[0],c[1]),max(c[2],c[3])); float W = 0.;
    for (int k = 0; k < 12; k++) {
      vec2 o = k==0?vec2(0):k==1?vec2(1,0):k==2?vec2(0,1):k==3?vec2(1):k==4?vec2(0,-1):k==5?vec2(1,-1):k==6?vec2(-1,0):k==7?vec2(2,0):k==8?vec2(-1,1):k==9?vec2(2,1):k==10?vec2(0,2):vec2(1,2);
      vec2 d = o - f; float r = dot(d,n)*mix(1.,1.15,e), a = dot(d,t)*mix(1.,.62,e), x = min(r*r + a*a, 4.); // long along the edge, short across it
      float b = .4*x - 1., w = .25*x - 1.; w = (25./16.*b*b - 9./16.)*w*w; s += c[k]*w; W += w;
    }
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
