// Golden cinematic look (the default): low golden back light, sun shafts, glow, rim light, mist and a soft distance.
// ?look=paint brings back the watercolor (painterly.js PainterlyShader). Every size is set on a 1080-line page.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const CINEMA = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') !== 'paint';
export const SUMMER = CINEMA && new URLSearchParams(location.search).get('look') === 'summer'; // bright midday anime summer, on trial
export const LENS = 50; // degrees tall: a longer lens than the watercolor's 70, so the dogs fill more of the frame
export const SUN = { offset: [-15, 15, -30], color: '#ffc98a', power: 3.6 }; // offset = toward the sun, ahead and left of the start view

if (CINEMA) THREE.ShaderChunk.lights_fragment_end += /* glsl */`
  { float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * saturate(normal.y*0.7 + 0.45); // low sun catches every outline
    reflectedLight.directDiffuse += diffuseColor.rgb * rim * vec3(2.4,1.7,0.95); }`;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = /* glsl */`
  uniform sampler2D tDiffuse, tDepth; uniform vec2 resolution; uniform float near, far, time, flat_, mistY; uniform mat4 unproj; varying vec2 vUv;
  vec3 world(vec2 uv){ vec4 p = unproj*vec4(vec3(uv, texture2D(tDepth, uv).r)*2.-1., 1.); return p.xyz/p.w; }
  float Z(vec2 uv){ float d = texture2D(tDepth, uv).r; return d > 0.99999 ? 400. : near*far/(far - d*(far - near)); }
  float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;

const FINAL = /* glsl */`
  uniform sampler2D tGlow; uniform vec2 sunUv; uniform float sunOn; ${DEPTH}
  #define R 2
  vec3 paint(vec2 uv, vec2 px){ // four-quadrant Kuwahara, turned along the edge under it
    float gx=luma(texture2D(tDiffuse,uv+vec2(2.*px.x,0)).rgb)-luma(texture2D(tDiffuse,uv-vec2(2.*px.x,0)).rgb), gy=luma(texture2D(tDiffuse,uv+vec2(0,2.*px.y)).rgb)-luma(texture2D(tDiffuse,uv-vec2(0,2.*px.y)).rgb);
    float an = noise(uv*resolution/resolution.y*13.)*6.28; vec2 dr = normalize(mix(vec2(cos(an),sin(an)), vec2(-gy,gx)*40., smoothstep(.01,.08,abs(gx)+abs(gy)))+1e-5);
    vec2 ax=dr*px*1.2, ay=vec2(-dr.y,dr.x)*px*.8;
    vec3 m[4]; vec3 s[4]; for(int k=0;k<4;k++){ m[k]=vec3(0); s[k]=vec3(0); }
    for(int j=-R;j<=R;j++) for(int i=-R;i<=R;i++){ vec3 c = texture2D(tDiffuse, uv+float(i)*ax+float(j)*ay).rgb, c2=c*c;
      if(i<=0&&j<=0){m[0]+=c;s[0]+=c2;} if(i>=0&&j<=0){m[1]+=c;s[1]+=c2;} if(i<=0&&j>=0){m[2]+=c;s[2]+=c2;} if(i>=0&&j>=0){m[3]+=c;s[3]+=c2;} }
    float n = float((R+1)*(R+1)), W = 0.; vec3 o = vec3(0);
    for(int k=0;k<4;k++){ vec3 a=m[k]/n, v=abs(s[k]/n-a*a); float w=1./(1e-5+pow(v.r+v.g+v.b,2.)); o+=a*w; W+=w; }
    return o/W; }
  float spark(vec2 uv){ return step(.90, luma(texture2D(tDiffuse, uv).rgb)) * step(.55, hash(floor(uv*resolution/resolution.y*270.))) * step(Z(uv), 60.); }
  float stars(vec2 px){ float g=0.; for(int k=1;k<=10;k++){ float f=float(k)*2.4, a=1.-float(k)/11.; g+=(spark(vUv+vec2(f*px.x,0))+spark(vUv-vec2(f*px.x,0))+spark(vUv+vec2(0,f*px.y))+spark(vUv-vec2(0,f*px.y)))*a*a; } return min(g*.09,1.); }
  void main(){
    float page = resolution.y/1080.; vec2 px = pow(page,.6)/resolution, pos = vUv*resolution/page;
    float z = mix(Z(vUv), 1., flat_), sky = step(399., z);
    vec3 soft = paint(vUv, px*.7), col = texture2D(tDiffuse, vUv).rgb; col = mix(soft, col, .35);
    // soft distance: focus on the dogs, the far bank melts a little
    float blur = smoothstep(22., 120., z)*(1.-sky)*2.6; vec3 acc = col; float W = 1.;
    for(int k=0;k<14;k++){ float a=float(k)*2.4, r=sqrt(float(k)+.5)*blur; vec2 q=vUv+vec2(cos(a),sin(a))*r*px; float ok=step(20.,Z(q)); acc+=texture2D(tDiffuse,q).rgb*ok; W+=ok; }
    col = mix(col, acc/W, smoothstep(0.,1.,blur));
    vec4 g = texture2D(tGlow, vUv);
    vec3 gold = vec3(1.,.70,.38); vec2 asp = vec2(resolution.x/resolution.y, 1.); float ds = length((vUv-sunUv)*asp);
    vec3 air = mix(vec3(.50,.60,.74), gold, exp(-1.6*ds)*sunOn);
    col = mix(col, air, smoothstep(12.,240.,z)*(1.-sky)*.62);                    // warm air
    float h = mix(world(vUv).y, 9., flat_); col = mix(col, air*1.05, smoothstep(3.2,.0,h - mistY)*smoothstep(12.,55.,z)*(1.-sky)*.55*(.6+.8*noise(vec2(vUv.x*14.+time*.03, h*1.7)))); // mist on the water
    col = 1.-(1.-clamp(col,0.,1.))*(1.-min(g.rgb*.32,1.));
    col += gold*g.a*.34*sunOn*(1.-.8*sky);                                        // sun shafts
    col += gold*sunOn*(.34*exp(-7.*ds*ds) + .5*exp(-90.*ds*ds));
    col += vec3(1.,.90,.68)*stars(px*1.2)*step(h - mistY,.1);
    float l = luma(col); col = mix(vec3(l), col, .92);
    col *= mix(vec3(.86,.98,1.14), vec3(1.05,1.0,.92), smoothstep(.10,.60,l));   // cool shade, gold light
    col = clamp(col,0.,1.); col = mix(col, col*col*(3.-2.*col), .55);
    vec2 q = vUv-.5; col *= 1.-dot(q,q)*.7;
    gl_FragColor = vec4(clamp(col,0.,1.), 1.);
  }`;

// quarter-size light buffer: rgb = glow from bright areas, a = shafts marched from the sun over open sky
const BRIGHT = /* glsl */`${DEPTH} uniform vec2 sunUv; uniform float cut;
  void main(){ vec2 px = 4./resolution; vec3 c = vec3(0); for(int j=0;j<2;j++) for(int i=0;i<2;i++) c += texture2D(tDiffuse, vUv+(vec2(i,j)-.5)*px*.5).rgb*.25;
    float shaft = 0.; vec2 st = (sunUv - vUv)/28.; vec2 p = vUv + st*hash(gl_FragCoord.xy);
    for(int k=0;k<28;k++){ vec2 q = clamp(p, .002, .998); shaft += mix(step(399., Z(q)), smoothstep(.62,.9,luma(texture2D(tDiffuse, q).rgb))*step(.55,q.y), flat_)*(1.-float(k)/28.); p += st; }
    gl_FragColor = vec4(c*smoothstep(cut, 1., luma(c)), shaft/14.*smoothstep(1.5,.1,distance(vUv,sunUv))); }`;
const BLUR = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
  void main(){ vec4 s = vec4(0); float W = 0.; for(int k=-6;k<=6;k++){ float w = exp(-float(k*k)/14.); s += texture2D(tDiffuse, vUv+dir*float(k))*w; W += w; } gl_FragColor = s/W; }`;

export class CinemaPass extends Pass {
  constructor() {
    super();
    const shared = { tDiffuse: { value: null }, tDepth: { value: null }, resolution: { value: new THREE.Vector2(1, 1) }, near: { value: 0.1 }, far: { value: 800 },
      time: { value: 0 }, unproj: { value: new THREE.Matrix4() }, sunUv: { value: new THREE.Vector2(0.3, 1.1) }, sunOn: { value: 0 }, tGlow: { value: null }, cut: { value: 0.62 }, flat_: { value: 0 }, mistY: { value: 0 },
      saturation: { value: 1 }, glint: { value: 0 }, bleed: { value: 0 } }; // the last three keep the paint pass's interface
    this.uniforms = shared;
    const quad = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
    this.bright = quad(BRIGHT, shared); this.final = quad(FINAL, shared);
    this.blurU = { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } }; this.blur = quad(BLUR, this.blurU);
    this.a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); this.b = this.a.clone();
    this.sun = new THREE.Vector3(); this.ao = this.camera = null; this.toSun = SUN.offset;
  }
  /** A painted level: the picture has no depth, so shafts come from its own bright sky and the sun has a fixed place on the page. */
  setFlat(x, y) { this.uniforms.flat_.value = 1; this.uniforms.sunOn.value = 1; this.uniforms.sunUv.value.set(x, y); }
  setSize(w, h) { this.a.setSize(w >> 2, h >> 2); this.b.setSize(w >> 2, h >> 2); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.uniforms, cam = this.camera;
    // with ?ao=0 the scene was drawn into the buffer that OutputPass has since swapped away
    u.tDiffuse.value = readBuffer.texture; u.tDepth.value = this.ao ? this.ao.beautyRenderTarget.depthTexture : writeBuffer.depthTexture;
    u.near.value = cam.near; u.far.value = cam.far;
    u.unproj.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    if (!u.flat_.value) { // where the sun is on the page
      this.sun.set(...this.toSun).normalize().multiplyScalar(100).add(cam.position).project(cam);
      u.sunUv.value.set(this.sun.x * 0.5 + 0.5, this.sun.y * 0.5 + 0.5); u.sunOn.value = this.sun.z < 1 ? 1 : 0;
    }
    renderer.setRenderTarget(this.a); this.bright.render(renderer);
    for (const s of [1, 2.6]) for (const [src, dst, x, y] of [[this.a, this.b, 1, 0], [this.b, this.a, 0, 1]]) {
      this.blurU.tDiffuse.value = src.texture; this.blurU.dir.value.set(x * s / src.width, y * s / src.height);
      renderer.setRenderTarget(dst); this.blur.render(renderer);
    }
    u.tGlow.value = this.a.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.final.render(renderer);
  }
}
