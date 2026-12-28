// painterly.js — Watercolor/gouache look for a Three.js dog game
// Drop into Claude Code project. Requires: three (r160+), three/examples/jsm postprocessing.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { N8AOPass } from 'n8ao'; // ambient occlusion (github.com/N8python/n8ao)
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { CINEMA, SUMMER, CinemaPass } from './cinema.js';
import { UpscalePass } from './upscale.js';
import { addMeasure } from './measure.js';
const NOISE = /* glsl */`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;

// 1) PAINTERLY POST PASS — Kuwahara brush strokes + paper grain + pigment edges + 4-point sun glints
export const PainterlyShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 },
    saturation: { value: 1.15 },
    glint: { value: 1.0 },
    bleed: { value: 0.0 }, // watercolor bleed at hard edges (used by painted stations to blend 3D dogs into the painting)
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 resolution; uniform float time, saturation, glint, bleed;
    varying vec2 vUv;
    ${NOISE}
    const int R = 4; // brush size in taps; 3 = faster

    // Oriented Kuwahara: the brush turns to follow the edge under it, and the four quadrants blend by how
    // calm they are, so strokes have soft hand-laid ends instead of square blocks.
    vec3 kuwahara(vec2 uv, vec2 px, vec2 dir){
      vec3 m0=vec3(0),m1=vec3(0),m2=vec3(0),m3=vec3(0);
      vec3 s0=vec3(0),s1=vec3(0),s2=vec3(0),s3=vec3(0);
      vec2 ax = dir*px*1.25, ay = vec2(-dir.y,dir.x)*px*0.75; // long along the stroke, thin across it
      for(int j=-R;j<=R;j++) for(int i=-R;i<=R;i++){
        vec3 c = texture2D(tDiffuse, uv + float(i)*ax + float(j)*ay).rgb;
        vec3 c2 = c*c;
        if(i<=0 && j<=0){m0+=c;s0+=c2;}
        if(i>=0 && j<=0){m1+=c;s1+=c2;}
        if(i<=0 && j>=0){m2+=c;s2+=c2;}
        if(i>=0 && j>=0){m3+=c;s3+=c2;}
      }
      float n = float((R+1)*(R+1));
      m0/=n; m1/=n; m2/=n; m3/=n;
      vec3 v0=abs(s0/n-m0*m0), v1=abs(s1/n-m1*m1), v2=abs(s2/n-m2*m2), v3=abs(s3/n-m3*m3);
      vec4 v = vec4(v0.r+v0.g+v0.b, v1.r+v1.g+v1.b, v2.r+v2.g+v2.b, v3.r+v3.g+v3.b);
      vec4 w = 1.0/(1.0e-5 + v*v); 
      return (m0*w.x + m1*w.y + m2*w.z + m3*w.w)/(w.x+w.y+w.z+w.w);
    }

    float luma(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }

    // a sun glint starts only in about 1 cell of 5, or the crosses on bright ripples pile up into a grid
    float spark(vec2 uv){ return step(0.93, luma(texture2D(tDiffuse, uv).rgb)) * step(0.8, hash(floor(uv*resolution/resolution.y*270.0))); }

    void main(){
      // sizes are set on a 1080-line page, so strokes, grain and glints look the same at any resolution;
      // strokes grow a little slower than the page, so 4K shows finer brushwork instead of an enlarged 1080p
      float page = resolution.y/1080.0;
      vec2 px = pow(page, 0.6)/resolution;
      vec2 pos = vUv*resolution/page;
      vec2 wob = (vec2(noise(pos*0.02), noise(pos*0.02+7.0))-0.5)*px*2.0;
      // stroke direction: along the edge where there is one, a slow drifting angle on flat washes
      float lx = luma(texture2D(tDiffuse, vUv+vec2(2.*px.x,0.)).rgb) - luma(texture2D(tDiffuse, vUv-vec2(2.*px.x,0.)).rgb);
      float ly = luma(texture2D(tDiffuse, vUv+vec2(0.,2.*px.y)).rgb) - luma(texture2D(tDiffuse, vUv-vec2(0.,2.*px.y)).rgb);
      float ang = noise(pos*0.012)*6.28;
      vec2 along = vec2(-ly, lx); float e2 = length(along);
      vec2 dir = normalize(mix(vec2(cos(ang), sin(ang)), along/max(e2,1e-4)*(dot(along,vec2(cos(ang),sin(ang)))<0.?-1.:1.), smoothstep(0.01,0.08,e2)) + 1e-5);
      vec3 col = kuwahara(vUv + wob, px, dir);

      // pigment pooling at edges (watercolor darkening)
      vec3 gx = texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb - texture2D(tDiffuse, vUv-vec2(px.x,0.)).rgb;
      vec3 gy = texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb - texture2D(tDiffuse, vUv-vec2(0.,px.y)).rgb;
      float edge = length(gx)+length(gy);
      col *= 1.0 - smoothstep(0.08, 0.6, edge)*0.22;

      // wet-into-wet bleed: at hard edges, let the colors run into each other a few pixels
      if (bleed > 0.0) {
        vec3 run = (texture2D(tDiffuse, vUv+px*vec2( 2.5, 0.)).rgb + texture2D(tDiffuse, vUv-px*vec2( 2.5, 0.)).rgb
                  + texture2D(tDiffuse, vUv+px*vec2(0., 2.5)).rgb + texture2D(tDiffuse, vUv-px*vec2(0., 2.5)).rgb
                  + texture2D(tDiffuse, vUv+px*vec2( 1.8, 1.8)).rgb + texture2D(tDiffuse, vUv-px*vec2( 1.8, 1.8)).rgb) / 6.0;
        col = mix(col, run, smoothstep(0.15, 0.55, edge) * bleed);
      }

      // 4-point star glints on very bright pixels (sun on water)
      float g = 0.0;
      for(int k=1;k<=10;k++){
        float f = float(k)*2.4;
        float fall = 1.0 - float(k)/11.0;
        g += (spark(vUv+vec2(f*px.x,0.))
            + spark(vUv-vec2(f*px.x,0.))
            + spark(vUv+vec2(0.,f*px.y))
            + spark(vUv-vec2(0.,f*px.y))) * fall*fall;
      }
      col += vec3(1.0,0.97,0.88) * g * 0.06 * glint;

      // saturation + warm summer grade
      float l = luma(col);
      col = mix(vec3(l), col, saturation);
      col *= vec3(1.03, 1.0, 0.95);

      // cold-press paper grain (multiply)
      float paper = noise(pos*0.6)*0.5 + noise(pos*0.09)*0.5;
      col *= mix(0.95, 1.04, paper);

      // soft vignette
      vec2 q = vUv-0.5; col *= 1.0 - dot(q,q)*0.35;

      gl_FragColor = vec4(clamp(col,0.0,1.0), 1.0);
    }`,
};

// 2) RIVERBED MATERIAL — limestone with animated caustics (the gold light net in your art)
export function makeRiverbedMaterial(baseColor = new THREE.Color('#b9a55a')) {
  const mat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.95 });
  mat.userData.uniforms = { uTime: { value: 0 } };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = mat.userData.uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTime; varying vec3 vWPos;
        float nh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
        float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(nh(i), nh(i+vec2(1,0)), f.x), mix(nh(i+vec2(0,1)), nh(i+vec2(1,1)), f.x), f.y); }
        float net(vec2 p, float t){ // thin bright threads where two drifting ripple fields fold
          p = p*2.1 + 0.5*vec2(nn(p*2.1 + t*0.3), nn(p*2.1 - t*0.25 + 9.));
          float a = 1.-abs(2.*nn(p*vec2(1.5,2.3) + t*0.22)-1.), b = 1.-abs(2.*nn(p.yx*vec2(3.1,2.1) - t*0.28 + 5.)-1.);
          return ${SUMMER ? '(pow(a, 24.)*0.40 + pow(b, 24.)*0.34)' : '(pow(a, 14.)*0.42 + pow(b, 14.)*0.36)'} * (0.35 + 0.9*nn(p*0.35 + 3.)) // brighter in some patches,
            * smoothstep(-2.2, -0.3, vWPos.y) * smoothstep(32., 8., distance(vWPos, cameraPosition)); } // gone in deep water and far off`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cs = net(vWPos.xz, uTime) * smoothstep(0.02, -0.18, vWPos.y); // under water only (surface at y = 0)
        totalEmissiveRadiance += vec3(1.0,0.86,0.45) * cs * 0.9;`);
  };
  return mat;
}

// 3) WATER SURFACE — clear turquoise, fresnel, see-through to the bed
export function makeWaterMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#3fa79a', transmission: 0.85, roughness: 0.08, thickness: 1.5,
    ior: 1.33, attenuationColor: new THREE.Color('#1f7f74'), attenuationDistance: 2.5,
    transparent: true, opacity: 0.9,
  });
}

// 4) RENDERER + COMPOSER, tuned for 4K @ 60fps with dynamic resolution
export function createPainterlyRenderer(canvas) {
  const capture = new URLSearchParams(location.search).has('capture'); // for screenshots
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: capture });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the paintings' saturated greens and blues (ACES greyed them)
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const forced = parseFloat(new URLSearchParams(location.search).get('scale'));
  // 4K setting: the canvas is 3840x2160 (or the largest 4K-bounded size for the window's shape); the scene is drawn smaller and upscaled into it
  let uhd = new URLSearchParams(location.search).get('res') === '4k';
  try { uhd ||= localStorage.getItem('dog-4k') === '1'; } catch { /* storage blocked: start in auto */ }
  let scale = 1, inner = [1, 1], outer = [1, 1]; // inner = pixels the scene is drawn at, outer = the canvas
  const composer = new EffectComposer(renderer);
  const painterly = CINEMA ? new CinemaPass() : new ShaderPass(PainterlyShader);
  const upscale = new UpscalePass();

  function setup(scene, camera) {
    composer.passes.length = 0;
    const useAO = new URLSearchParams(location.search).get('ao') !== '0'; // ?ao=0 turns it off
    if (useAO) {
      const ao = new N8AOPass(scene, camera, Math.max(1, innerWidth), Math.max(1, innerHeight));
      Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: 1.0, intensity: SUMMER ? 1.0 : 1.5, gammaCorrection: false, halfRes: true });
      ao.configuration.color = new THREE.Color('#2b2416'); // warm umber shadows, like pigment
      ao.setQualityMode('Medium');
      composer.addPass(ao);
      painterly.ao = ao;
    } else {
      composer.addPass(new RenderPass(scene, camera));
      if (CINEMA) for (const rt of [composer.renderTarget1, composer.renderTarget2]) rt.depthTexture ||= new THREE.DepthTexture(1, 1);
    }
    painterly.camera = camera;
    composer.addPass(new OutputPass()); // tone map + sRGB first, so we paint in display colors
    composer.addPass(painterly);
    composer.addPass(upscale);
    resize(); restart();
    if (!capture) addMeasure({ renderer, scene, camera, draw: () => composer.render(0), passes: [['Light and grade', painterly]], hold: (on) => { held = on; if (!on) acc = -1; }, info: () => `${new URLSearchParams(location.search).get('level') || 'level'} · ${inner.join('×')} · ${uhd ? '4K on' : '4K off'}` });
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = uhd ? Math.min(3840 / w, 2160 / h) : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    outer = [canvas.width, canvas.height]; inner = outer.map((n) => Math.max(1, Math.round(n * scale)));
    composer.setPixelRatio(1); composer.setSize(...inner); upscale.setOuter(...outer);
    painterly.uniforms.resolution.value.set(...inner);
  }
  window.addEventListener('resize', resize);

  const btn = Object.assign(document.createElement('button'), { type: 'button', id: 'res4k', title: 'Draw at 4K (K)', style: 'position:fixed;right:66px;bottom:12px;height:44px;min-width:44px;padding:0 14px;border:0;border-radius:22px;background:#0006;color:#fff;font:600 13px system-ui;cursor:pointer' });
  const label = (fps) => { btn.textContent = uhd ? '4K on' + (fps ? ` · ${Math.round(fps)} fps · drawn at ${inner[0]}×${inner[1]}` : '') : '4K off'; btn.setAttribute('aria-pressed', uhd); };
  const toggle = () => { uhd = !uhd; try { localStorage.setItem('dog-4k', uhd ? '1' : '0'); } catch { /* not saved */ } label(); restart(); };
  btn.addEventListener('click', () => { toggle(); btn.blur(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyK' && !e.repeat) toggle(); });
  label(); document.body.appendChild(btn);

  // dynamic resolution: holds 60 fps by trading inner pixels (timed on the real clock; the game's dt is capped)
  const fit = (mp) => Math.min(1, Math.sqrt(mp * 1e6 / (outer[0] * outer[1]))); // scale that draws mp megapixels
  const phone = matchMedia('(hover: none) and (pointer: coarse)').matches, start = phone ? 1.3 : 1.8, floor = phone ? 0.6 : 0.8; // megapixels: a phone starts where it can hold 60, not above it
  let acc = 0, frames = 0, last = performance.now(), wait = 0, rest = 6, raised = false, held = false; // wait = half seconds until the next try upward
  function restart() { resize(); scale = forced > 0 ? forced : capture ? 1 : fit(start); resize(); wait = rest = 6; raised = false; acc = -1; frames = 0; }
  function render(dt) {
    if (held) return; // measure.js is drawing
    painterly.uniforms.time.value += dt;
    composer.render(dt);
    const now = performance.now(); acc += Math.min((now - last) / 1000, 0.25); last = now;
    if (acc <= 0) return; // settling after a restart
    frames++;
    if (acc > 0.5) {
      const fps = frames / acc, was = scale; label(fps);
      if (!(forced > 0) && !capture) {
        if (fps < 55) { scale = Math.max(fit(floor), scale * Math.max(0.8, Math.sqrt(fps / 60))); rest = raised ? Math.min(rest * 2, 120) : rest; wait = rest; raised = false; }
        else if (--wait <= 0 && fps > 58) { scale = Math.min(1, scale * 1.06); wait = 6; raised = true; }
        if (scale !== was) { resize(); acc = -0.25; frames = 0; return; } // new buffers cost a hitch: do not time it
      }
      acc = 0; frames = 0;
    }
  }

  return { renderer, composer, painterly, setup, render, resize, size: () => inner };
}
