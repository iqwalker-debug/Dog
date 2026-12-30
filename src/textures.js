// Real-world surface detail from Poly Haven CC0 textures (public/textures/), applied as
// triplanar luminance detail so our painted vertex colors stay in charge of the palette.
import * as THREE from 'three';
import { CINEMA, SUMMER } from './cinema.js';

const loader = new THREE.TextureLoader();
const cache = new Map();
export const WET = { value: -1e4 }; // water height: golden look, stone just above it is dark and shiny
export const TEX = {
  boulder: 'rock_boulder_dry', riverbed: 'dry_riverbed_rock', forest: 'forest_ground_04', pebbles: 'river_small_rocks',
};

export function detailTexture(name) {
  if (cache.has(name)) return cache.get(name);
  const t = loader.load(`${import.meta.env.BASE_URL}textures/${name}_diff_1k.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = SUMMER ? 4 : 8;
  cache.set(name, t);
  return t;
}

if (SUMMER) THREE.ShaderChunk.lights_lambert_pars_fragment = '#ifdef MATTE\nfloat matteA = 1.0;\n#endif\n' + THREE.ShaderChunk.lights_lambert_pars_fragment.replace('irradiance * BRDF_Lambert( material.diffuseColor );', `$&
  #ifdef MATTE // the faint sheen of a MeshStandardMaterial at roughness 1, its formula with everything that cancels left out; matteA < 1: a wet band with its full highlight
    vec3 mH = normalize( directLight.direction + geometryViewDir ); float mV = saturate( dot( geometryNormal, geometryViewDir ) ), mG = dotNL + mV, mD = 1.0;
    if ( matteA < 1.0 ) { float a2 = matteA * matteA, nh = saturate( dot( geometryNormal, mH ) ), k = nh * nh * ( a2 - 1.0 ) + 1.0; mD = a2 / ( k * k ); mG = dotNL * sqrt( a2 + ( 1.0 - a2 ) * mV * mV ) + mV * sqrt( a2 + ( 1.0 - a2 ) * dotNL * dotNL ); }
    reflectedLight.directDiffuse += irradiance * RECIPROCAL_PI * mD * 0.5 / max( mG, 1e-3 ) * F_Schlick( vec3( 0.04 ), 1.0, saturate( dot( geometryViewDir, mH ) ) );
  #endif`);
/** Rough stone, soil, wood. Summer: the cheaper Lambert shader plus that sheen, which looks the same. The older looks keep the full material. */
export const matte = ({ roughness = 1, ...o } = {}) => (SUMMER ? Object.assign(new THREE.MeshLambertMaterial(o), { defines: { MATTE: '' } }) : new THREE.MeshStandardMaterial({ roughness, ...o }));

/** Wet stone and planks, summer look: the first hand's breadth over the water is dark and mirrors sky, trees and sun; higher up only patches do. y = GLSL for the height of the water, splash = how much of the higher part is wet. */
export function wetShine(sh, { y = '0.', splash = 0.6, band = [0.16, 0.24] } = {}) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 wP = cameraPosition - (vec4(vViewPosition, 0.)*viewMatrix).xyz; float over = wP.y - ${y}; if (over > -0.02 && over < 1.1) {
      float n = 0.5 + 0.5*sin(wP.x*5.1 + 1.3*sin(wP.z*3.7))*sin(wP.z*4.3 + 1.7*sin(wP.x*2.9)), wet = max(smoothstep(${band[0].toFixed(2)} + ${band[1].toFixed(2)}*n, ${band[0] > 0.1 ? '0.03' : '0.0'}, over), ${splash.toFixed(2)}*smoothstep(0.56, 0.74, n)*smoothstep(1.1, 0.45, over));
      if (wet > 0.) { vec3 wV = normalize(cameraPosition - wP), wN = normalize((vec4(normal, 0.)*viewMatrix).xyz), wR = reflect(-wV, wN); float f = 0.05 + 0.95*pow(1. - max(dot(wV, wN), 0.), 4.);
        vec3 sky = mix(vec3(0.05,0.12,0.04), mix(vec3(0.30,0.60,0.95), vec3(0.04,0.22,0.72), smoothstep(0.15, 0.7, wR.y)), smoothstep(0.02, 0.22, wR.y)); sky = mix(sky, vec3(1.), 0.35*smoothstep(0.3, 1., 0.5 + 0.5*sin(wR.x*7. + 2.*sin(wR.y*9.) + 2.*n))*smoothstep(0.1, 0.3, wR.y)); // blue, treetops below, a few clouds
        outgoingLight = mix(outgoingLight, outgoingLight*0.52, wet) + wet*(sky*min(f*1.5 + 0.10*max(wN.y, 0.), 0.72) + vec3(1.,0.96,0.86)*(0.35 + 1.1*n)*pow(max(dot(wR, vec3(0.203,0.545,-0.814)), 0.), 80.)); } } }
    #include <opaque_fragment>`);
}

/**
 * Add triplanar texture detail to any MeshStandard/Phong material (works with instancing and
 * with materials that already have onBeforeCompile, e.g. the caustic riverbed).
 * scale = texture repeats per meter, strength 0..1.
 */
export function addDetail(material, name, { scale = 0.35, strength = 0.85 } = {}) {
  const map = detailTexture(name);
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(material, sh, r);
    sh.uniforms.uDetail = { value: map };
    sh.uniforms.uDetailScale = { value: scale };
    sh.uniforms.uDetailStrength = { value: strength }; sh.uniforms.uWetY = WET;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDW; varying vec3 vDN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 dw = vec4(transformed, 1.0);
        mat3 dn = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          dw = instanceMatrix * dw; dn = dn * mat3(instanceMatrix);
        #endif
        vDW = (modelMatrix * dw).xyz;
        vDN = normalize(dn * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; uniform float uDetailScale, uDetailStrength, uWetY; varying vec3 vDW; varying vec3 vDN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw = pow(abs(normalize(vDN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec3 tx = texture2D(uDetail, vDW.zy * uDetailScale).rgb * bw.x
                + texture2D(uDetail, vDW.xz * uDetailScale).rgb * bw.y
                + texture2D(uDetail, vDW.xy * uDetailScale).rgb * bw.z;
        float lum = dot(tx, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb *= mix(1.0, clamp(lum / 0.42, 0.45, 1.6), uDetailStrength);`);
    if (CINEMA) sh.fragmentShader = sh.fragmentShader // relief from the photo's light and dark, and a wet band at the waterline
      .replace('vec3 bw = pow', 'float wetK = vDW.y > uWetY + 0.45 ? 0.0 : smoothstep(uWetY + 0.30, uWetY + 0.04, vDW.y + 0.12*sin(vDW.x*1.7)*sin(vDW.z*2.3)); diffuseColor.rgb *= 1.0 - 0.45*wetK;\nvec3 bw = pow')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.28, wetK * step(uWetY, vDW.y));');
    if (SUMMER) sh.fragmentShader = sh.fragmentShader // one fetch where the surface faces one way, not always three
      .replace('pow(abs(normalize(vDN)), vec3(4.0));', 'abs(normalize(vDN)); bw *= bw; bw = max(bw*bw - 0.02*dot(bw, bw), 0.0);')
      .replace(/vec3 tx = texture2D[\s\S]*?bw\.z;/, `vec3 tx = vec3(0.0); // an edge where the mip level is unsure falls where the weight is still nearly 0
        if (bw.x > 0.0) tx += texture2D(uDetail, vDW.zy * uDetailScale).rgb * bw.x;
        if (bw.y > 0.0) tx += texture2D(uDetail, vDW.xz * uDetailScale).rgb * bw.y;
        if (bw.z > 0.0) tx += texture2D(uDetail, vDW.xy * uDetailScale).rgb * bw.z;`);
    if (SUMMER) sh.fragmentShader = sh.fragmentShader.replace('vec3 bw = abs', `
        #ifdef MATTE
          matteA = mix(1.0, 0.28, wetK * step(uWetY, vDW.y)); matteA *= matteA;
        #endif
        vec3 bw = abs`);
    if (CINEMA && !SUMMER) sh.fragmentShader = sh.fragmentShader // the height is read two mip levels down: at full detail the slopes broke into 2x2 pixel blocks
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 soft = texture2D(uDetail, vDW.zy*uDetailScale, 2.).rgb*bw.x + texture2D(uDetail, vDW.xz*uDetailScale, 2.).rgb*bw.y + texture2D(uDetail, vDW.xy*uDetailScale, 2.).rgb*bw.z; float hl = dot(soft, vec3(.299,.587,.114));
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hs = 0.035*uDetailStrength/uDetailScale*0.4 * smoothstep(40., 8., length(vViewPosition));
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
          vec3 grad = sign(det)*(dFdx(hl)*r1 + dFdy(hl)*r2)*hs; float gl = length(grad)/max(abs(det), 1e-9);
          normal = normalize(normal - grad/max(abs(det), 1e-9)*min(1., 1.1/max(gl, 1e-5))); }`);
  };
  material.customProgramCacheKey = () => 'detail-' + name + (prev ? '-chain' : '');
  material.needsUpdate = true;
  return material;
}
