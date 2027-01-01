// The final picture pass. Default: bright midday anime summer (SUMMER). ?look=golden: low golden back light, shafts, mist.
// ?look=paint brings back the watercolor (painterly.js PainterlyShader). Every size is set on a 1080-line page.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const CINEMA = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') !== 'paint';
export const SUMMER = CINEMA && new URLSearchParams(location.search).get('look') !== 'golden'; // bright midday anime summer: the look of the game (Ian, 27 Dec 2026)
export const LENS = 50; // degrees tall: a longer lens than the watercolor's 70, so the dogs fill more of the frame
export const SUN = SUMMER ? { offset: [12.17, 32.68, -48.82], color: '#fff4e2', power: 4.1 } // 60 m out at azimuth 14, elevation 33 degrees
  : { offset: [-15, 15, -30], color: '#ffc98a', power: 3.6 }; // offset = toward the sun, ahead and left of the start view
const STAR = [7.6, 25.4, -53.8]; // summer: the drawn star hangs a little lower and nearer the cloud tower (azimuth 8, elevation 25), so an upright phone sees it

if (CINEMA && !SUMMER) THREE.ShaderChunk.lights_fragment_end += /* glsl */`
  { float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * saturate(normal.y*0.7 + 0.45); // low sun catches every outline
    reflectedLight.directDiffuse += diffuseColor.rgb * rim * vec3(2.4,1.7,0.95); }`;

// Soft shadows read 16 texels per pixel. Summer reads the middle four and the corners first and stops there when all eight agree, which is nearly everywhere.
if (SUMMER) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/(uv -= f \* texelSize;\s*)(shadow = \([\s\S]*?\* \( 1\.0 \/ 9\.0 \);)/, (_, a, all) => {
  const tap = (x, y) => `texture2DCompare( shadowMap, uv + vec2( ${x}., ${y}. ) * texelSize, shadowCoord.z )`;
  return `${a}shadow = ( ${[[-1, -1], [2, -1], [-1, 2], [2, 2], [0, 0], [1, 0], [0, 1], [1, 1]].map((q) => tap(...q)).join(' + ')} ) / 8.0;\nif ( shadow > 0.0 && shadow < 1.0 ) { ${all} }`;
});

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
  float spark(vec2 uv){ if (hash(floor(uv*resolution/resolution.y*270.)) < .55 || luma(texture2D(tDiffuse, uv).rgb) < .90) return 0.; return step(Z(uv), 60.); } // cheapest test first
  float stars(vec2 px){ float g=0.; for(int k=1;k<=10;k++){ float f=float(k)*2.4, a=1.-float(k)/11.; g+=(spark(vUv+vec2(f*px.x,0))+spark(vUv-vec2(f*px.x,0))+spark(vUv+vec2(0,f*px.y))+spark(vUv-vec2(0,f*px.y)))*a*a; } return min(g*.09,1.); }
  void main(){
    float page = resolution.y/1080.; vec2 px = pow(page,.6)/resolution, pos = vUv*resolution/page;
    float z = mix(Z(vUv), 1., flat_), sky = step(399., z);
    vec3 soft = paint(vUv, px*.7), col = texture2D(tDiffuse, vUv).rgb; col = mix(soft, col, .35);
    // soft distance: focus on the dogs, the far bank melts a little
    float blur = smoothstep(22., 120., z)*(1.-sky)*2.6;
    if (blur > 0.) { vec3 acc = col; float W = 1.;
    for(int k=0;k<14;k++){ float a=float(k)*2.4, r=sqrt(float(k)+.5)*blur; vec2 q=vUv+vec2(cos(a),sin(a))*r*px; float ok=step(20.,Z(q)); acc+=texture2D(tDiffuse,q).rgb*ok; W+=ok; }
    col = mix(col, acc/W, smoothstep(0.,1.,blur)); }
    vec4 g = texture2D(tGlow, vUv);
    vec3 gold = vec3(1.,.70,.38); vec2 asp = vec2(resolution.x/resolution.y, 1.); float ds = length((vUv-sunUv)*asp);
    vec3 air = mix(vec3(.50,.60,.74), gold, exp(-1.6*ds)*sunOn);
    col = mix(col, air, smoothstep(12.,240.,z)*(1.-sky)*.62);                    // warm air
    float h = mix(world(vUv).y, 9., flat_); col = mix(col, air*1.05, smoothstep(3.2,.0,h - mistY)*smoothstep(12.,55.,z)*(1.-sky)*.55*(.6+.8*noise(vec2(vUv.x*14.+time*.03, h*1.7)))); // mist on the water
    col = 1.-(1.-clamp(col,0.,1.))*(1.-min(g.rgb*.32,1.));
    col += gold*g.a*.34*sunOn*(1.-.8*sky);                                        // sun shafts
    col += gold*sunOn*(.34*exp(-7.*ds*ds) + .5*exp(-90.*ds*ds));
    if (h - mistY <= .1) col += vec3(1.,.90,.68)*stars(px*1.2);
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

// summer: the same curve in 7 reads, each between two pixels, so the chip blends the pair
const BLUR7 = (() => { const w = (k) => Math.exp(-k * k / 14), all = 1 + 2 * [1, 2, 3, 4, 5, 6].reduce((s, k) => s + w(k), 0), f = (n) => n.toFixed(5);
  return `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv)*${f(1 / all)}${[1, 3, 5].map((k) => { const W = w(k) + w(k + 1), o = f(k + w(k + 1) / W); return ` + (texture2D(tDiffuse, vUv+dir*${o}) + texture2D(tDiffuse, vUv-dir*${o}))*${f(W / all)}`; }).join('')}; }`; })();

// ---- summer: a crisp midday page. No paint, no mist, no distance blur; clean edges, clean color, a star with lens ghosts. ----
const SUN_OPEN = /* glsl */`uniform sampler2D tDepth; uniform vec2 sunUv, resolution; uniform float ease; // how much of the sun is clear: a ring of depth taps
  void main(){ vec2 c = clamp(sunUv, .01, .99); float open = 0.;
    for(int k=0;k<12;k++){ float a = float(k)*2.4, r = .004*sqrt(float(k)); open += step(.99999, texture2D(tDepth, clamp(c + vec2(cos(a)*resolution.y/resolution.x, sin(a))*r, .005, .995)).r); }
    gl_FragColor = vec4(open/12., 0., 0., ease); }`; // blended into one kept pixel, so the haze swells and fades as leaves cross the sun; it used to flash on and off in 3 frames
const SUMMER_VERT = /* glsl */`uniform sampler2D tOpen; uniform vec2 sunUv; uniform float sunOn, flat_; varying vec2 vUv; varying float vSun;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.);
    vSun = sunOn*(1.-flat_)*texture2D(tOpen, vec2(.5)).r*smoothstep(.75, .0, length(max(abs(sunUv-.5)-.5, 0.))); }`;
const SUMMER_FINAL = /* glsl */`
  uniform sampler2D tGlow; uniform float pool, beyond; uniform vec2 clouds; ${DEPTH}
  float lot(vec2 p){ vec3 q = fract(p.xyx*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); } // no sine: every graphics chip gives the same number, so a level's lit start is lit on all of them
  float slow(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(lot(i), lot(i + vec2(1,0)), f.x), mix(lot(i + vec2(0,1)), lot(i + vec2(1,1)), f.x), f.y); }
  vec3 T(vec2 uv){ return texture2D(tDiffuse, uv).rgb; }
  vec3 smoothEdge(vec2 uv, vec2 px){ // FXAA: the scene has no multisampling, and the paint filter that hid the stairs is gone
    vec3 m = T(uv); float a = luma(T(uv-px)), b = luma(T(uv+vec2(px.x,-px.y))), c = luma(T(uv+vec2(-px.x,px.y))), d = luma(T(uv+px)), l = luma(m), lo4 = min(min(a,b), min(c,d)), hi4 = max(max(a,b), max(c,d)), lo = min(l, lo4), hi = max(l, hi4);
    if (hi-lo < max(.04, hi*.10)) return m*(1. + (l - (a+b+c+d)*.25)*.5); // flat enough: sharpen instead
    vec2 dir = vec2(c+d-a-b, a+c-b-d); dir = clamp(dir/(min(abs(dir.x),abs(dir.y)) + max((a+b+c+d)*.03125, .008)), -6., 6.)*px;
    vec3 A = .5*(T(uv-dir/6.)+T(uv+dir/6.)), B = A*.5 + .25*(T(uv-dir*.5)+T(uv+dir*.5)); float lb = luma(B); if (lb >= lo && lb <= hi) A = B;
    float over = max(l - hi4, lo4 - l), la = luma(A); return A*mix(1., (a+b+c+d)*.25/max(la, .02), .7*smoothstep(.05, .20, over)); } // a lone bright or dark dot in leaves and foam twinkles as it moves: pull it to its neighbours
  void main(){
    vec2 px = 1./resolution, w = px*max(resolution.y/1080., 1.);
    vec3 col = smoothEdge(vUv, px); float z = mix(Z(vUv), 400., flat_), mark = texture2D(tDiffuse, vUv).a, coat = step(.4, mark)*step(mark, .85); vec3 P = world(vUv); // a dog's coat writes alpha .75, and .5 where it is loose hair
    if (z < 22. && P.y > pool && abs(mark - .5) > .2) { // no line round tuft hair, which writes a half alpha
      // drawn line on the near side of a depth step; none on what is under water
      vec2 A = vec2(Z(vUv+vec2(w.x,0)), Z(vUv+vec2(0,w.y))) - z, B = vec2(Z(vUv-vec2(w.x,0)), Z(vUv-vec2(0,w.y))) - z, far = max(A, B) - 2.*max(min(A, B), 0.); // a strand has the drop on both sides: no line, or a dog's loose hair turns to ink dots
      float gap = max(A.x, B.x) > max(A.y, B.y) ? min(far.x, far.x + min(far.y, 0.)) : min(far.y, far.y + min(far.x, 0.));
      col = mix(col, col*vec3(.50,.46,.66), smoothstep(.10, .35, gap/z)*smoothstep(22., 6., z)*.6*(1. - smoothstep(.0, .10, col.g - max(col.r, col.b)*.95))); } // not on leaves, where lines read as ink specks
    float shade = 0.; if (z < 399.) { float up = P.y - mistY; // cloud shadows cross the land, not the water
      if (up > .02) { float big = (clouds.x > 0. ? slow(vec2(P.x*.82 + P.z*.57, P.z*.82 - P.x*.57)*vec2(.021,.050) + time*vec2(.007,.004) + clouds.y) : noise(P.xz*.035 + time*vec2(.030,.012)))*.8 + .09*clouds.x; // clouds = strength and place of large shapes that lie across the meadow, thin where the dogs are
        if (big > .32) shade = (big > .60 ? 1. : smoothstep(.52, .60, big + (clouds.x > 0. ? slow(P.xz*.13 + time*.03) : noise(P.xz*.13 + time*.03))*.2))*smoothstep(.02, .3, up)*mix(1., .3, smoothstep(2.5, 6., up)*(1. - clouds.x)); } } // the small noise only where it can matter
    float bare = smoothstep(.06, .0, col.g - max(col.r, col.b)); // rock, sand and blooms keep their warm colour in a cloud's shade
    col *= mix(vec3(1.), mix(mix(mix(vec3(.60,.68,.86), vec3(.90,.88,.88), bare), mix(vec3(.50,.63,.80), vec3(.82,.79,.80), bare*clouds.x), clouds.x), vec3(.71,.745,.83), coat), shade*mix(1., mix(.3, 1., smoothstep(6., 20., z)), clouds.x)); // on a coat a cloud only takes light: white hair under blue shade went violet
    if (z < 399.) col = mix(col, mix(vec3(.50,.73,.95), vec3(.21,.45,.72), smoothstep(beyond, beyond - 30., P.z)), .30*(1. - exp(-max(z - 14., 0.)*.012)) + .26*smoothstep(34., 120., z)); // blue air: each row of trees a step lighter, clearly so from 40 m; past "beyond" it is the deep blue of the painted coast
    float l = luma(col), leafy = smoothstep(.04, .30, col.g - max(col.r, col.b)), teal = smoothstep(.08, .40, min(col.g, col.b) - col.r);
    col = max(mix(vec3(l), col, 1.08 + .25*shade*(1. - coat) - .24*leafy - .16*teal), 0.)*1.03; col.r += .055*leafy*l; // greens lean to olive, never neon
    col += mix(vec3(.026,.038,.085), vec3(.0165,.0168,.0185), coat)*pow(1. - min(l, 1.), 6.);                         // open blue-violet shade; not on a coat, where it turned black hair navy
    col *= mix(vec3(.97,.98,1.06), vec3(1.012,1.,.985), smoothstep(.10,.60,l));
    col = clamp(col, 0., 1.); col = mix(col, col*col*(3.-2.*col), .20); col -= .10*max(col - .82, 0.); // soft shoulder
    float k = z > 399. ? 0. : .20 + .08*leafy; col *= pow(clamp(luma(col), .10, 1.), k*.5); col = pow(col, vec3(1. + k*.6)); // the photos' values: deep shade, but still readable in leaves; whites kept
    col *= 1. - .12*smoothstep(.45, .85, col.b-col.r);                            // exposure lifts the zenith and its reflection to azure: bring the cobalt back
    col += (1.-col)*min(texture2D(tGlow, vUv).rgb, 1.);                           // bloom and sun flare
    vec2 q = vUv-.5; col *= 1.-dot(q,q)*.10;
    gl_FragColor = vec4(clamp(col,0.,1.), 1.);
  }`;
const SUMMER_BRIGHT = /* glsl */`${DEPTH} // only the near-whites of clouds and wet glints glow, not pale stones or fur
  void main(){ vec2 px = 1./resolution; vec3 c = vec3(0); for(int j=0;j<2;j++) for(int i=0;i<2;i++) c += texture2D(tDiffuse, vUv+(vec2(i,j)*2.-1.)*px).rgb*.25;
    float ok = max(step(399., Z(vUv)), step(world(vUv).y - mistY, .1)); gl_FragColor = vec4(c*smoothstep(.90, .99, luma(c))*ok, 0.); }`;

const SUMMER_FLARE = /* glsl */`uniform sampler2D tGlow; uniform vec2 sunUv; varying float vSun; ${DEPTH} // over the blurred glow, still at quarter size
  float disc(vec2 p, vec2 c, float r, float soft){ return smoothstep(r, r*(1.-soft), length(p-c)); }
  void main(){ vec3 col = texture2D(tGlow, vUv).rgb*.30;
    if (vSun > 0.) {
      vec2 asp = vec2(resolution.x/resolution.y, 1.), d = (vUv-sunUv)*asp, c = (vUv-.5)*asp, s = (sunUv-.5)*asp; float r = length(d), an = atan(d.y, d.x); vec2 u = d/max(r, 1e-4);
      float q = r*resolution.y*.25, ray = pow(abs(cos(an*3.+.4)), min(90., .1*q*q))*.9 + pow(abs(cos(an*7.+1.1)), min(60., .018*q*q))*.4; // never thinner than a small-buffer pixel
      vec3 fl = vec3(1.,.99,.96)*(1.6*exp(-pow(r/.012, 2.)) + .4*exp(-r/.024) + ray*exp(-r/.060)*.7);     // the star
      fl += vec3(.62,.80,1.)*(.20*exp(-r/.18) + .06*exp(-r/.6) + .30*pow(noise(u*9. + 7.), 4.)*exp(-r/.8));           // soft halo and long faint rays
      float k = (an + 1.15)*20.; fl += clamp(vec3(1.-abs(k+.7), 1.-abs(k), 1.-abs(k-.7)), 0., 1.)*vec3(1.,.8,1.)*.26*exp(-r/.6); // one ray split into a rainbow
      fl += vec3(.35,1.,.75)*disc(c, s*.42, .030, .35)*.10 + vec3(1.,.45,.55)*disc(c, s*.20, .016, .5)*.13 + vec3(.45,.65,1.)*disc(c, -s*.18, .055, .25)*.055
          + vec3(1.,.40,.75)*disc(c, -s*.34, .024, .4)*.10 + vec3(.55,1.,.55)*disc(c, -s*.46, .085, .15)*.035; // ghosts lie on the line through the page centre
      col += fl*vSun; }
    gl_FragColor = vec4(col, 1.); }`;

export class CinemaPass extends Pass {
  constructor() {
    super();
    const shared = { tDiffuse: { value: null }, tDepth: { value: null }, resolution: { value: new THREE.Vector2(1, 1) }, near: { value: 0.1 }, far: { value: 800 },
      time: { value: 0 }, unproj: { value: new THREE.Matrix4() }, sunUv: { value: new THREE.Vector2(0.3, 1.1) }, sunOn: { value: 0 }, tGlow: { value: null }, cut: { value: 0.62 }, flat_: { value: 0 }, mistY: { value: 0 }, pool: { value: -1e4 }, beyond: { value: -1e4 }, clouds: { value: new THREE.Vector2() }, tOpen: { value: null }, ease: { value: 1 },
      saturation: { value: 1 }, glint: { value: 0 }, bleed: { value: 0 } }; // the last three keep the paint pass's interface
    this.uniforms = shared;
    const quad = (fragmentShader, uniforms, vertexShader = VERT) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
    this.bright = quad(SUMMER ? SUMMER_BRIGHT : BRIGHT, shared); this.final = quad(SUMMER ? SUMMER_FINAL : FINAL, shared); if (SUMMER) { this.flare = quad(SUMMER_FLARE, shared, SUMMER_VERT); this.open = quad(SUN_OPEN, shared); this.open.material.transparent = true; this.last = 0; }
    this.blurU = { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } }; this.blur = quad(SUMMER ? BLUR7 : BLUR, this.blurU);
    this.a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); this.b = this.a.clone(); if (SUMMER) this.one = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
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
      this.sun.set(...(this.toSun === SUN.offset && SUMMER ? STAR : this.toSun)).normalize().multiplyScalar(100).add(cam.position).project(cam);
      u.sunUv.value.set(this.sun.x * 0.5 + 0.5, this.sun.y * 0.5 + 0.5); u.sunOn.value = this.sun.z < 1 ? 1 : 0;
    }
    renderer.setRenderTarget(this.a); this.bright.render(renderer);
    for (const s of SUMMER ? [1.8] : [1, 2.6]) for (const [src, dst, x, y] of [[this.a, this.b, 1, 0], [this.b, this.a, 0, 1]]) {
      this.blurU.tDiffuse.value = src.texture; this.blurU.dir.value.set(x * s / src.width, y * s / src.height);
      renderer.setRenderTarget(dst); this.blur.render(renderer);
    }
    u.tGlow.value = this.a.texture;
    if (SUMMER) {
      u.ease.value = 1 - Math.exp(-3 * Math.min(Math.abs(u.time.value - this.last), 0.1)); this.last = u.time.value;
      const clear = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(this.one); this.open.render(renderer); renderer.autoClear = clear; u.tOpen.value = this.one.texture;
      renderer.setRenderTarget(this.b); this.flare.render(renderer); u.tGlow.value = this.b.texture;
    }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.final.render(renderer);
  }
}
