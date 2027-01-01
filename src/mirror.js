// Summer look water: a true planar reflection over clear turquoise shallows and a cobalt channel, with slow wobble and ripple rings.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const RINGS = 8, UNSEEN = 1; // objects on layer UNSEEN are drawn by the main camera only

const FRAG = /* glsl */`
  uniform float uTime; uniform sampler2D uDepth, tMirror; uniform vec4 uArea, uRings[${RINGS}]; uniform vec3 uToSun, uDogs[4]; uniform vec2 uWake[4]; uniform mat4 uMirrorM; varying vec3 vW;
  float w_h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  #ifdef REEF
  #define CLEAR 0.3, 1.0
  #define SOFT , 2.3 // the mirror is drawn 3 times smaller than the picture (level -1.6): this reads its first mipmap, so leaves melt into soft masses instead of a staircase of large pixels
  uniform sampler2D uWaves, uReef, uCoral; uniform vec4 uReefBox, uHull; float glit = 0.;
  #ifdef ROCKS
  uniform vec4 uRocks[3]; // of four rocks: x, z, how far their rings reach (squared)
  #endif
  vec3 w_d(vec2 p){ vec3 t = texture2D(uWaves, p/16.).rgb; return vec3(t.x, (t.yz - 0.5)*4.); } // the same noise, stored. Not inside an if: the mip level goes wrong along its border
  float foot; vec3 w_n(vec2 p, float k){ vec3 t = textureLod(uWaves, p/16., log2(max(foot*k*16., 1.))).rgb; return vec3(t.x, (t.yz - 0.5)*4.); } // for use inside an if: k = the scale of p, foot = metres of water in a pixel
  #else
  #define CLEAR 0.35, 1.35
  #define SOFT
  vec3 w_d(vec2 p){ // noise value and its slope in one go
    vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), du=6.*f*(1.-f);
    float a=w_h(i), b=w_h(i+vec2(1,0)), c=w_h(i+vec2(0,1)), k=a-b-c+w_h(i+vec2(1,1));
    return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y, du*(vec2(b-a,c-a)+k*u.yx)); }
  #define w_n(p, k) w_d(p)
  #endif
  vec2 w_oct(vec2 p, mat2 m, vec2 v, float a){ return w_d(m*p + v*uTime).yz*m*a; }
  vec3 w_mirror(vec3 V, float reach, vec2 sway){ // the picture where the mirrored ray is after reach metres; beyond its edge, the color of far bank and sky
    vec3 hit = vW + vec3(-V.x, V.y, -V.z)*reach; vec4 q = uMirrorM*vec4(hit.x, -hit.z, V.y*reach, 1.); vec2 uv = q.xy/q.w + sway, over = abs(uv - 0.5);
    return mix(texture2D(tMirror, clamp(uv, 0.002, 0.998) SOFT).rgb, vec3(0.16,0.36,0.42), q.w > 0. ? smoothstep(0.5, 0.55, max(over.x, over.y)) : 1.); }
  void main(){
    vec2 p = vW.xz; vec3 toCam = cameraPosition - vW, V = normalize(toCam); float dist = length(toCam);
    #ifdef REEF
    { vec2 h = p + V.xz*(uHull.w/V.y) - uHull.xy; float c = cos(uHull.z), n = sin(uHull.z), t = dot(h, vec2(c, -n))/1.63, e = 1. - pow(abs(t), 2.6); // no water inside the boat: the sight line passes under the rim (hull() in river_props.py)
      if (e > 0. && abs(dot(h, vec2(n, c))) < max(0.60*mix(e, 0.62*e + 0.38*sqrt(e), step(0., t)), 0.29*(1. - (t + 1.)/0.35)) - 0.02) discard; }
    #endif
    #ifdef REEF
    foot = max(length(dFdx(p)), length(dFdy(p)));
    #endif
    #ifdef REEF
    float d2 = texture2D(uCoral, p.yx*0.047).r, calm = smoothstep(0.42, 0.56, d2); // still patches, where the mirror wins
    #endif
    float low = 0.; // 1 where the eye skims the water: there it is all mirror
    #ifdef REEF
    low = smoothstep(0.31, 0.15, V.y + 0.05*(d2 - 0.4));
    #endif
    // surface slope: a slow swell and a finer shiver, both nearly still
    vec2 s = w_oct(p, mat2(0.30,0.12,-0.08,0.62), vec2(0.05,0.16), 0.0075) + w_oct(p, mat2(0.9,-0.5,0.3,1.9), vec2(-0.10,0.30), 0.0028);
    float ripple = 0.; if (dist < 16.) { mat2 m = mat2(2.6,1.2,-0.8,6.1); vec3 w6 = w_n(m*p + vec2(0.25,-0.55)*uTime, 6.); ripple = w6.x; s += w6.yz*m*0.0011*smoothstep(16., 5., dist); }
    s /= 1. + dist*0.05;
    #ifdef REEF
    s *= (1. - 0.65*calm)*(1. - 0.45*low);
    #endif
    float crest = 0.;
    for (int i = 0; i < ${RINGS}; i++) { // expanding rings: xy = centre, z = birth, w = strength
      float age = uTime - uRings[i].z; if (age > 5. || uRings[i].w <= 0.) continue;
      vec2 q = p - uRings[i].xy; float r = length(q), x = r - 0.05 - age*0.45, wd = 0.26 + age*0.11; if (abs(x) > wd*2.5) continue;
      float wave = sin(x*(34. - age*2.5))*exp(-x*x/(wd*wd))*smoothstep(0., 0.25, age)*exp(-age*0.55)*smoothstep(5., 4., age)*uRings[i].w*smoothstep(34., 10., dist);
      s += q/max(r, 1e-3)*wave*0.13; crest += pow(max(wave, 0.), 2.); }
    float lap_ = 0.; // where the water breaks round a rock or a dog that stands in it
    #ifdef ROCKS
    vec4 kx = p.x - vec4(uDogs[0].x, uDogs[1].x, uDogs[2].x, uDogs[3].x), kz = p.y - vec4(uDogs[0].z, uDogs[1].z, uDogs[2].z, uDogs[3].z), kk = kx*kx + kz*kz; // all four at once: a loop costs 2 % of the frame
    vec4 rx = p.x - uRocks[0], rz = p.y - uRocks[1], rr = rx*rx + rz*rz; bvec4 on_ = lessThan(rr, uRocks[2]);
    if (any(on_)) { vec4 one = vec4(on_); vec2 q = vec2(dot(rx, one), dot(rz, one)); float r = length(q), x = r - (sqrt(dot(uRocks[2], one)) - 2.4) + 0.10*sin(uTime*0.9 + p.x*1.3 + p.y) + 0.35*(d2 - 0.42), wide_ = 0.0025*dist; // rings that leave the foot of a rock and die out within 2 m
      s += q/max(r, 0.1)*sin(x*8. - uTime*1.5)*0.030*smoothstep(2.4, 0.2, x)*(0.4 + 0.6*d2); lap_ = max(smoothstep(0.13 + wide_, 0., abs(x - 0.10)), 0.62*smoothstep(0.05 + wide_, 0., abs(x - 0.52 - 0.5*(d2 - 0.42)))); }
    float dog2 = min(min(kk.x, kk.y), min(kk.z, kk.w)); if (dog2 < 3.4) { vec4 one = vec4(equal(kk, vec4(dog2))); if (dot(one, vec4(uDogs[0].y, uDogs[1].y, uDogs[2].y, uDogs[3].y)) < 0.1) { float r = sqrt(dog2), x = r - 0.36;
      s += vec2(dot(kx, one), dot(kz, one))/max(r, 0.1)*sin(x*13. - uTime*2.6)*0.050*smoothstep(0.25, 0.60, d2)*smoothstep(1.5, 0., x)*smoothstep(-0.36, 0.1, x); lap_ = max(lap_, 0.62*smoothstep(0.05 + 0.0025*dist, 0., abs(x - 0.10 - 0.3*(d2 - 0.42)))); } }
    #endif
    vec3 N = normalize(vec3(-s.x, 1., -s.y));
    vec2 bed = texture2D(uDepth, (p-uArea.xy)/uArea.zw).rg; float n1 = w_d(p*0.6).x, n4 = 0.5;
    #ifdef REEF
    n4 = w_d(p*3.7).x; bed = mix(bed, vec2(1.), smoothstep(-104., -110., p.y)); // open water past the end of the banks
    #else
    if (bed.g < 0.8) n4 = w_d(p*3.7).x;
    #endif
   
    float shore = bed.g - 0.5 - 0.02 - 0.10*n1 - 0.03*n4 + 0.010*sin(uTime*0.8 + p.y*0.7 + n1*6.), wade = smoothstep(0., 0.10, shore); // metres of water at a ragged edge that laps in and out
    float dep = bed.r, reef = dep + (n1 - 0.5)*0.6*smoothstep(0.15, 0.5, dep);
    // mirror: a tilted facet moves the picture along the view, much less across it
    vec2 vd = -V.xz/length(V.xz), rel, soft = s/(1. + 14.*length(s)), sway = vec2(dot(soft, vec2(-vd.y, vd.x))*mix(0.6, 0.12, low), dot(soft, vd)*1.3); // soft: the steep rings round a dog bend a mirrored cloud, they do not tear it into zigzags
    #ifdef ROCKS
    if (dist < 11.) sway += vec2(0.007, 0.011)*smoothstep(11., 5., dist)*(w_n(p*vec2(5.3, 4.1) + 0.3*uTime, 5.).yz + vec2(n4 - 0.5, n1 - 0.5)); // the mirror is small: its large pixels show wherever a hard edge is cut from it, so near the lens the picture is dabbed, not copied
    #endif
    float near = 0., sum = 0., reach = 0.;
    // the picture may be a frame old: look it up where the mirrored ray lands (the far bank, blending into a dog in its way), so it does not swim as the camera moves
    for (int i = 0; i < 4; i++) { rel = uDogs[i].xz - p; float along = dot(rel, vd), t = max(along, 0.); if (along < -1.1 || abs(rel.x*vd.y - rel.y*vd.x) > 1.3) continue;
      float w = smoothstep(1.3, 0.5, abs(rel.x*vd.y - rel.y*vd.x))*smoothstep(1.5, 0.9, t*V.y/length(V.xz))*smoothstep(-1.1, -0.3, along); near = max(near, w); sum += w; reach += w*t; }
    vec3 refl = w_mirror(V, 30., sway); if (near > 0.) refl = mix(refl, w_mirror(V, reach/sum, sway), near);
    float c = max(dot(V, N), 0.), fres = max(0.03 + 0.93*pow(1. - c, 3.6), 0.94*smoothstep(0.38, 0.10, c)), nearDog = 1.; // clear underfoot, a full mirror from about 12 m out
    vec3 body = mix(mix(vec3(0.07,0.70,0.66), vec3(0.0,0.34,0.58), smoothstep(0.18, 0.55, reef)), vec3(0.004,0.07,0.33), smoothstep(0.5, 1.0, reef));
    float thick = mix(0.20, 0.93, smoothstep(0.04, 0.90, reef));
    #ifdef ROCKS
    kk = smoothstep(CLEAR, sqrt(kk)); nearDog = kk.x*kk.y*kk.z*kk.w;
    #else
    for (int i = 0; i < 4; i++) nearDog *= smoothstep(CLEAR, distance(p, uDogs[i].xz));
    #endif
    float foam = 0., net = 0.; // net = the reef's own foam, torn already
    #ifdef REEF
    float bright = smoothstep(0.20, 0.62, dot(refl, vec3(0.25, 0.60, 0.15)));
    if (low < 1.) { vec2 q = p - V.xz/max(V.y, 0.12)*0.30*smoothstep(0.1, 0.6, dep), uv = (q - uReefBox.xy)/uReefBox.zw; // the reef lies under the surface: it slides against the mirror as you move
      vec4 r = texture2D(uReef, uv + s*0.02); vec3 d = texture2D(uCoral, q*0.2 + s*0.35).rgb; float slope = r.r - texture2D(uReef, uv + vec2(0.30, -0.26)/uReefBox.zw).r; // slope = the edge of a plate that faces the sun (+) or hides from it (-)
      if (dist < 16.) { vec2 f = textureLod(uCoral, q*0.61 + 0.3, log2(max(dist*0.4, 1.))).rb; float k = smoothstep(16., 9., dist); d.r = mix(d.r, d.r*0.45 + f.x*0.62, k); d.b += (f.y - 0.5)*0.45*k; } d = mix(vec3(0.45, d.g, 0.5), d, vec3(1. - 0.45*calm, 1., smoothstep(45., 12., dist)*(1. - 0.4*calm))); 
      float u = 0.008 + 0.0016*dist, edge = r.r + (d.r - 0.45)*0.30*smoothstep(50., 10., dist) + (d2 - 0.42)*0.14, top = smoothstep(0.49 - u, 0.49 + u, edge), lip = smoothstep(0.36, 0.45, edge), sunny_ = clamp(0.5 + slope*2.6, 0., 1.), open = smoothstep(0.02, 0.13, dep); // top = a coral plate with a cut edge, lip = the dark gap round it
      vec3 floor_ = vec3(0.); if (top < 1.) { float z = r.a + (d2 - 0.42)*0.45 + (d.r - 0.45)*0.12 - 0.25*smoothstep(0.35, 0.15, dep), w = 0.02 + 0.003*dist; // the floor falls in clear steps: pale, turquoise, blue, deep
      floor_ = mix(vec3(0.16,0.90,0.84), vec3(0.02,0.62,0.76), smoothstep(0.34 - w, 0.34 + w, z)); floor_ = mix(floor_, vec3(0.0,0.37,0.74), smoothstep(0.50 - w, 0.50 + w, z)*open); floor_ = mix(floor_, vec3(0.0,0.14,0.48), smoothstep(0.70 - w, 0.70 + w, z)*open)*(0.80 + 0.45*d.r);
      floor_ = mix(floor_, vec3(0.0,0.09,0.25), lip*0.90*open); }
      r.g = clamp(r.g + (d2 - 0.42)*0.55, 0., 1.); vec3 coral = vec3(0.); if (top > 0.) { coral = r.g < 0.5 ? mix(vec3(0.02,0.42,0.36), vec3(0.05,0.36,0.18), r.g*2.) : mix(vec3(0.05,0.36,0.18), vec3(0.16,0.46,0.22), r.g*2. - 1.); // emerald to a light sea green
      float lit = d.b*0.6 + d.r*0.4 + (sunny_ - 0.5)*0.5, w = 0.015 + 0.004*dist; coral = mix(mix(coral*TONE_LO + vec3(0.0,0.05,0.05), coral, smoothstep(0.36 - w, 0.36 + w, lit)), coral*TONE_HI + vec3(0.07,0.07,0.01), smoothstep(0.56 - w, 0.56 + w, lit)); // three flat tones with clean borders
      coral = mix(coral, vec3(0.62,0.70,0.38), smoothstep(0.050, 0.02, edge - 0.49)*smoothstep(0.45, 0.70, sunny_)*0.7*smoothstep(3., 8., dist)); } // the pale growing rim on the sunny side
      if (dep < 0.42 && dist < 16.) { float net_ = textureLod(uCoral, q*0.31 + 0.02*sin(uTime*0.5 + q.yx*1.7) + vec2(0.006,0.010)*uTime, log2(max(dist*0.5, 1.)) + 1.).g; net_ = smoothstep(0.45, 0.95, net_)*smoothstep(0.42, 0.10, dep)*smoothstep(16., 8., dist); coral += vec3(0.20,0.30,0.16)*net_; floor_ += vec3(0.08,0.34,0.30)*net_; } // the net of light the ripples throw on shallow ground
      #ifndef ROCKS
      if (dep > 0.10 && dist < 12.) { float net_ = 0.55*smoothstep(0.13, 0.02, abs(ripple - 0.5))*smoothstep(0.10, 0.42, dep)*smoothstep(12., 5., dist); coral += vec3(0.20,0.30,0.16)*net_; floor_ += vec3(0.08,0.34,0.30)*net_; } // on deep ground its lines come from the ripple itself, at no cost
      #endif
      
      #ifdef ROCKS
      { float shoal = 0.55*n1 + 0.45*d2, w = 0.02 + 0.002*dist; vec3 tone_ = mix(vec3(0.42,0.60,0.80), vec3(0.80,0.88,0.95), smoothstep(0.36 - w, 0.36 + w, shoal)); tone_ = mix(tone_, vec3(1.02,1.0,1.0), smoothstep(0.46 - w, 0.46 + w, shoal)); tone_ = mix(tone_, vec3(1.9,1.16,1.02), smoothstep(0.58 - w, 0.58 + w, shoal)); floor_ *= tone_; coral *= mix(tone_, vec3(1.), 0.6);
        if (dist < 13. && top < 0.5) { vec2 g = q*1.25 + 0.25*(d.rb - 0.45), c0 = floor(g), o = fract(g) - 0.5; float h0 = w_h(c0), h1 = fract(h0*57.3); o -= (vec2(h1, fract(h0*91.7)) - 0.5)*0.46; float rad = 0.10 + 0.20*h1*h1, e = length(o*vec2(1., 1.25)) - rad, on_ = step(0.36, h0)*smoothstep(13., 8., dist);
          floor_ *= 1. - 0.60*on_*smoothstep(0.09, 0., length((o - vec2(0.05, 0.09))*vec2(1., 1.25)) - rad); // its shadow on the sand
          floor_ = mix(floor_, mix(vec3(0.02,0.19,0.27), mix(vec3(0.08,0.35,0.38), vec3(0.34,0.58,0.48), smoothstep(-0.04, 0.02, -o.y - 0.35*o.x - 0.35*rad)), smoothstep(-0.10, -0.02, -o.y - 0.3*o.x + 0.3*rad))*(0.75 + 0.55*d.r), on_*smoothstep(0.012, -0.012, e)); } } // broad pools and shoals: the depth never stays one color
      #endif
      float lay = max(top*mix(0.80, 1., open), open); body = mix(body, mix(floor_, coral, top), max(top, open)); body = mix(body, vec3(0.03,0.50,0.60), 0.80*low); thick = max(thick, 0.97*lay*mix(0.62, 1., smoothstep(0.06, 0.30, dep))); // far off the reef melts into one blue-green
      float away = smoothstep(4., 13., dist), rim = smoothstep(0.10, 0., abs(edge - 0.43))*smoothstep(0.32, 0.42, d2)*open*away, lap = smoothstep(0.34, 0.03, shore)*smoothstep(0.30, 0.55, n1), pr = max(r.b*0.95, max(rim*0.45, lap*0.84)); // where foam may lie: the breakers, the rims of the plates, the wash along the bank
      if (pr > 0.05) { // near the lens no rims and little lace: a line that closes on itself there reads as a small ring; thin curved lines that follow the shallow edge, broken by soft gaps; clear water between
        float e = pr*(1. + 0.10*sin(uTime*0.55 + p.y*0.21) + 0.06*sin(uTime*1.3 + p.y*0.9)) + ((d2 - 0.42)*0.50 + (n4 - 0.5)*0.16 + (d.r - 0.45)*0.20)*mix(0.30, 1., away), wd = 0.030 + 0.0022*dist;
        float gaps = smoothstep(0.44, 0.62, 0.55*n1 + 0.30*n4 + 0.35*d.g), far = smoothstep(26., 60., dist);
        net = max(smoothstep(wd, 0.2*wd, abs(e - 0.66)), max(0.55*smoothstep(wd, 0., abs(e - 0.46)), 0.4*smoothstep(wd, 0., abs(e - 0.86))))*gaps*mix(0.60, 0.85, far)*(1. - low)*mix(0.10, 1., smoothstep(5., 14., dist)); } // at the lens these lines are pulled into long white ribbons: they fade there
      net = max(net, 0.80*smoothstep(2.3*u, 0.5*u, abs(edge - 0.465))*smoothstep(0.50, 0.60, 0.55*n1 + 0.45*n4)*open*(1. - low)*smoothstep(40., 20., dist)); // the water breaks along the rims in short torn lines
      fres *= mix(0.40, mix(CLOUD, 1., max(smoothstep(9., 40., dist), 0.75*calm*smoothstep(0.25, 0.55, dep)*smoothstep(5., 13., dist))), bright); fres = max(fres, 0.24*calm*smoothstep(0.25, 0.55, dep));
      float solid = SOLID_K*(1. - smoothstep(MASK, refl.b - max(refl.r, refl.g)))*(1. - bright); fres = max(fres, solid*(0.34 + 0.40*smoothstep(SOLID, n4*0.60 + d.r*0.50))*smoothstep(0.02, 0.10, dep)); } // boat, trees, flowers and dogs show their own color, cut by ripples; clouds and towers stand on the water; the reef shows through the dark of the picture
    { float az = atan(V.x, V.z) - atan(-uToSun.x, -uToSun.z); az -= 6.2832*floor(az/6.2832 + 0.5); // sun glitter: a grid in angle and distance, so a glint is as wide near as far; a few cells in the column under the sun are lit, each on its own beat
      float col_ = smoothstep(0.34, 0.04, abs(az))*smoothstep(9., 26., dist);
      if (col_ > 0.) { vec2 g2 = vec2(az*120., 130.*V.y - 13.*log2(dist)), c2 = floor(g2), f2 = abs(fract(g2) - 0.5); float h2 = w_h(c2);
        glit = step(1. - 0.22*col_, h2)*smoothstep(0.50, 0.32, f2.x + f2.y)*smoothstep(0.35, 0.8, sin(uTime*(1.2 + 3.*fract(h2*91.7)) + h2*900.)); } }
    fres = mix(fres, 0.90, low); thick = mix(thick, 0.97, low); if (low > 0.) body = mix(body, vec3(0.03,0.50,0.60), low);
    #endif
    thick *= wade; fres *= mix(0.25, 1., wade); thick *= mix(0.35, 1., nearDog); fres *= mix(0.6, 1., smoothstep(0., 0.3, nearDog)); // clear over a wading dog's legs
    for (int i = 0; i < 4; i++) { // a moving dog trails foam: two arms opening behind the shoulders and a churned middle
      float sp = length(uWake[i]); if (sp < 0.15) continue;
      vec2 fw = uWake[i]/sp, rel = p - uDogs[i].xz + s*5.; float back = 0.35 - dot(rel, fw), side = abs(rel.x*fw.y - rel.y*fw.x);
      float arm = smoothstep(0.10 + back*0.05, 0., abs(side - 0.22 - back*0.30)), churn = smoothstep(0.30 + back*0.08, 0., side)*0.8*smoothstep(0.5, 1.2, back);
      foam = max(foam, max(arm, churn)*step(0., back)*exp(-back*0.55)*smoothstep(0.2, 1.8, sp)); }
    if (lap_ > 0.) foam = max(foam, lap_*smoothstep(0.02, 0.12, shore)*smoothstep(0.34, 0.60, 0.5*n1 + 0.5*n4)); // torn: it opens and closes round the stone
    if (foam > 0. || shore < 0.13) { float n9 = w_n(p*9. + uTime*0.4, 9.).x; foam *= smoothstep(0.30, 0.62, n9*0.6 + w_n(p*23. - uTime*0.3, 23.).x*0.4 + foam*0.25);
    foam = max(foam, 0.85*smoothstep(0., 0.008, shore)*smoothstep(0.034 + 0.02*n9, 0.010, shore)*smoothstep(0.25, 0.55, n9*0.6 + n4*0.5)); foam = max(foam, 0.35*smoothstep(0.014, 0., abs(shore - 0.075 - 0.03*n4))*smoothstep(0.45, 0.65, n9)); } // a soft line at the edge and a broken one behind it
    foam = max(foam, net*smoothstep(4., 9., dist)); // no crumbs of foam at the lens
    // lay mirror over water over bed: alpha is what hides the bed
    #ifdef REEF
    thick = mix(thick, 1., smoothstep(0.42, 0.50, dep)*nearDog); // nothing is drawn under the deep (bankMesh in props.js)
    #endif
    float a = 1. - (1. - thick)*(1. - fres);
    vec3 col = (refl*fres + body*thick*(1. - fres))/a;
    #ifdef REEF
    crest += glit;
    #endif
    float light = crest*1.5, sunny = dot(reflect(-V, N), normalize(uToSun));
    #ifdef REEF
    light += 0.22*smoothstep(0.965, 0.995, sunny)*smoothstep(0.15, 0.02, abs(ripple - 0.5)); // under the sun a soft net of light on the ripples
    #else
    if (sunny > 0.975) { // the mirrored sun: a small group of crisp glints on the finest ripples, never a disc
      vec2 g = w_n(p*vec2(15.,26.) + uTime*vec2(0.9,-0.7), 26.).yz*0.032 + w_n(p*vec2(41.,58.) - uTime*vec2(0.8,1.1), 58.).yz*0.016;
      light += 1.3*smoothstep(0.9990, 0.9997, dot(reflect(-V, normalize(N + vec3(g.x, 0., g.y))), normalize(uToSun))); }
    #endif
    col += vec3(0.92,0.98,1.)*light; a = max(a, min(light, 1.));
    col = mix(col, vec3(0.90,0.97,1.), foam*0.9); a = max(a, foam*0.9);
    gl_FragColor = vec4(col, a*smoothstep(0., 0.015, shore));
  }`;

/** A small noise picture that repeats: red the shader's value noise (16 x 16 cells; round = as many crossing waves instead: the cells of the first show as rectangles where a hard edge is cut from it), green and blue the slope of 20 crossing waves, which has no grid to show in the mirror. Far off its mipmaps calm the ripples. */
function waves(round) {
  const N = 256, C = 16, d = new Uint8Array(N * N * 4), rolls = Array.from({ length: 20 }, (_, i) => { const a = i * 2.4, k = 4 + (i * 0.618 % 1) * 5; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), i * i * 1.7]; }), h = (i, j) => { const v = Math.sin((i % C) * 127.1 + (j % C) * 311.7) * 43758.5453; return v - Math.floor(v); };
  const many = Array.from({ length: 36 }, (_, i) => { const a = i * 2.4, k = 3 + (i * 0.618 % 1) * 8; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), i * i * 2.3]; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x + 0.5) / N * C, Y = (y + 0.5) / N * C, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), k = a - b - c + h(i + 1, j + 1); let sx = 0, sy = 0;
    for (const [kx, ky, o] of rolls) { const q = Math.cos((kx * x + ky * y) / N * 2 * Math.PI + o) * 0.028; sx += kx * q; sy += ky * q; }
    let n = a + (b - a) * u + (c - a) * v + k * u * v; if (round) { n = 0; for (const [kx, ky, o] of many) n += Math.sin((kx * x + ky * y) / N * 2 * Math.PI + o); n = Math.min(1, Math.max(0, 0.5 + n * 0.055)); }
    d.set([n, sx / 4 + 0.5, sy / 4 + 0.5, 1].map((q) => q * 255), (y * N + x) * 4);
  }
  return Object.assign(new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.UVMapping, THREE.RepeatWrapping, THREE.RepeatWrapping, THREE.LinearFilter, THREE.LinearMipmapLinearFilter), { generateMipmaps: true, needsUpdate: true });
}

/** The V a swimming dog leaves: it widens, curves where the dog turned and fades. A ribbon laid through the places each dog passed (24 per dog, one every 0.2 s), one draw call for up to 4 dogs, on any water at height y.
 *  Returns update(places, time): places = Vector3 per dog, once a frame; it gives back how strongly each dog trails, 0..1. */
export function wakeTrail(scene, y, ground = () => -9) {
  const N = 24, X = 5, LIFE = 4.6, at = new Float32Array(4 * N * X * 3), info = new Float32Array(4 * N * X * 4), idx = [], g = new THREE.BufferGeometry();
  for (let d = 0; d < 4; d++) for (let j = 0; j < N - 1; j++) for (let k = 0; k < X - 1; k++) { const a = (d * N + j) * X + k, b = a + X; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setIndex(idx).setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aWake', new THREE.BufferAttribute(info, 4).setUsage(THREE.DynamicDrawUsage)); // side in metres, age, strength, metres along
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aWake; varying vec4 vK; varying vec2 vP; varying float vZ; void main(){ vK = aWake; vP = position.xz; vec4 e = modelViewMatrix*vec4(position, 1.); vZ = -e.z; gl_Position = projectionMatrix*e; }',
    fragmentShader: `varying vec4 vK; varying vec2 vP; varying float vZ;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + 1.), f.x), f.y); }
      void main(){
        float age = vK.y, fade = vK.z*smoothstep(${LIFE.toFixed(1)}, 1.2, age); if (fade < 0.01) discard;
        float arm = 0.20 + 0.52*pow(age + 0.01, 0.85), side = abs(vK.x), a = n(vP*2.3), b = n(vP*7.1 + 9.), d = side - arm + (a - 0.5)*(0.06 + 0.10*age); // d = metres outside the arm
        float far = smoothstep(4., 14., vZ), wd = 0.020 + 0.016*age, px = fwidth(d), w = max(wd, 1.2*px), torn = smoothstep(0.26 + 0.06*age, 0.84, 0.40*b + 0.30*a + 0.30*n(vP*17.)); // soft lines that thin out and come back, never a row of dashes
        float foam = max(smoothstep(w, 0., abs(d)), 0.5*smoothstep(w, 0., abs(d + 0.13 + 0.09*age))*smoothstep(0.45, 0.6, a))*torn*min(1., 1.6*wd/w)*(0.52 - 0.20*far)*smoothstep(3.6, 0.4, age); // the crest of the arm and a thinner line inside it
        foam = max(foam, smoothstep(0.24, 0.05, side)*smoothstep(1.1, 0.2, age)*smoothstep(0.34, 0.74, 0.6*b + 0.4*n(vP*15.))*0.6); // churned water right behind the dog
        float wave = sin(d*15./(1. + 0.35*age) + 0.8)*exp(-d*d*(7./(1. + age))) + 0.55*sin(vK.w*4.2 + side*side*2.2)*smoothstep(0.1, -0.35, d)*smoothstep(0.3, 1.2, age); // soft ripples: along the arms, and arcs between them
        wave *= smoothstep(1., 0.3, d/(0.15*arm + 0.25)); // nothing left at the edge of the ribbon
        float light = max(wave, 0.)*0.15, dark = max(-wave, 0.)*0.24, k = max(light, dark);
        vec3 c = light > dark ? vec3(0.62,0.92,1.) : vec3(0.0,0.13,0.30); foam *= 0.92*min(1., fade*1.3); k *= fade*(1. - foam);
        gl_FragColor = vec4(mix(c, vec3(0.92,0.98,1.), foam/max(foam + k, 1e-3)), foam + k); }` }));
  m.frustumCulled = false; m.renderOrder = 3; m.layers.set(UNSEEN); m.name = 'wake'; scene.add(m);
  const dogs = Array.from({ length: 4 }, () => ({ past: [], x: 0, z: 0, fx: 0, fz: 1, v: 0, way: 0, t: -9 })); const power = [0, 0, 0, 0]; let last = 0;
  return (places, time) => {
    const dt = time - last; if (dt <= 0) return power; last = time; let live = false;
    dogs.forEach((o, i) => {
      const q = places[i], dx = q.x - o.x, dz = q.z - o.z, go = Math.hypot(dx, dz); o.x = q.x; o.z = q.z;
      if (go > 12 * dt + 0.3) { o.past.length = 0; o.v = 0; } // put down elsewhere: no trail across the river
      else { o.v += (go / dt - o.v) * Math.min(1, dt * 5); o.way += go; if (go > 0.15 * dt) { const k = Math.min(1, dt * 7); o.fx += (dx / go - o.fx) * k; o.fz += (dz / go - o.fz) * k; const l = Math.hypot(o.fx, o.fz) || 1; o.fx /= l; o.fz /= l; } }
      const now = { x: q.x + o.fx * 0.3, z: q.z + o.fz * 0.3, fx: o.fx, fz: o.fz, way: o.way, t: time, k: ground(q.x, q.z) < y - 0.10 ? THREE.MathUtils.smoothstep(o.v, 0.3, 1.3) : 0 };
      power[i] = now.k;
      if (time - o.t > 0.2) { o.t = time; o.past.unshift(now); if (o.past.length > N - 1) o.past.pop(); }
      for (let j = 0; j < N; j++) {
        const s = j ? o.past[Math.min(j, o.past.length) - 1] || now : now, age = Math.min(time - s.t, LIFE), reach = (0.20 + 0.52 * Math.pow(age + 0.01, 0.85)) * 1.15 + 0.25; live ||= s.k > 0.01 && age < LIFE;
        for (let k = 0; k < X; k++) { const u = (k / (X - 1) * 2 - 1) * reach, c = (i * N + j) * X + k; at[c * 3] = s.x + s.fz * u; at[c * 3 + 1] = y + 0.012; at[c * 3 + 2] = s.z - s.fx * u; info.set([u, age, s.k, s.way], c * 4); }
      }
    });
    if (m.visible = live) g.attributes.position.needsUpdate = g.attributes.aWake.needsUpdate = true;
    return power;
  };
}

/** Water plane plus its mirror. reef = uniforms of the coral picture (reefMap() in props.js) and of the boat. Call render() each frame before the main pass. */
export function mirrorWater(scene, { w, d, cx, cz, y, ground, uniforms, follow, reef = null, wake = false }) {
  const mirror = new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 960, textureHeight: 540, clipBias: 0.001, multisample: 0 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = y; mirror.updateMatrixWorld(); // never added to the scene: rendered by hand
  if (reef) { const t = mirror.getRenderTarget().texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapNearestFilter; }
  if (reef) Object.assign(uniforms, reef, { uWaves: { value: waves(!!reef.uRocks) } });
  const rings = Array.from({ length: RINGS }, () => new THREE.Vector4());
  Object.assign(uniforms, { tMirror: { value: mirror.getRenderTarget().texture }, uMirrorM: mirror.material.uniforms.textureMatrix, uRings: { value: rings } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fragmentShader: FRAG, defines: reef ? { REEF: '', SOLID_K: reef.uRocks ? '1.25' : '1.', MASK: reef.uRocks ? '-0.06, 0.26' : '0.03, 0.17', ...(reef.uRocks && { ROCKS: '' }),  TONE_LO: wake ? '0.76' : '0.48', TONE_HI: wake ? '1.14' : '1.40', SOLID: wake ? '0.24, 0.86' : '0.40, 0.62', CLOUD: reef.uRocks ? '0.62*smoothstep(0.40, 0.62, n4*0.45 + n1*0.25 + d.r*0.35) + 0.16' : wake ? '0.24*smoothstep(0.38, 0.84, n4*0.60 + d.r*0.50) + 0.12' : '0.50*smoothstep(0.50, 0.66, n4*0.60 + d.r*0.50) + 0.12' } : {}, // CLOUD: how a mirrored cloud lies on the water at your feet; soft where a wake is drawn
    vertexShader: 'varying vec3 vW; void main(){ vec4 q = modelMatrix*vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }',
  }));
  m.position.set(cx, y, cz); m.renderOrder = 2; m.layers.set(UNSEEN); scene.add(m);

  const trail = wake && wakeTrail(scene, y, ground);
  let next = 0, openT = 1, odd = false, swims = [];
  const now = () => uniforms.uTime.value;
  const wakes = trail ? () => { swims = trail(uniforms.uDogs.value, now()); for (const q of uniforms.uWake.value) q.set(0, 0); } : null; // every frame; the trail draws the wake: no straight arms
  const ring = (x, z, k = 1) => {
    if (swims.some((s, i) => s > 0.2 && Math.hypot(uniforms.uDogs.value[i].x - x, uniforms.uDogs.value[i].z - z) < 1)) return; // a dog that swims leaves its trail, not rings
    if (ground(x, z) > y - 0.05 || rings.some((r) => r.w && now() - r.z < 0.7 && Math.hypot(r.x - x, r.y - z) < 1.5)) return;
    rings[next++ % RINGS].set(x, z, now(), k);
  };
  // the mirror draws only what reads in it: sky, tree lines, wall, skyline and the dogs' bare bodies (no fur shells, single trees, ground or small scatter)
  const M = new THREE.Matrix4(), checked = new WeakSet();
  const sift = (o) => {
    if (checked.has(o) || !o.isMesh || o.count === 0) return; checked.add(o);
    const g = o.geometry; g.boundingSphere || g.computeBoundingSphere();
    let keep;
    if (o.isInstancedMesh) {
      const n = Math.min(o.count, 60); let size = 0;
      for (let i = 0; i < n; i++) { o.getMatrixAt(Math.floor(i * o.count / n), M); size += M.getMaxScaleOnAxis() / n; }
      keep = size * g.boundingSphere.radius > 1;
      if (reef && g.attributes.aGround) keep = true; // the flowers of the bank: two triangles each
    } else keep = o.userData.mirrored || !o.userData.fur && (o.parent.children.some((c) => c.userData.fur) || (o.parent === scene && g.boundingSphere.radius > 3 && (g.index || g.attributes.position).count < 2e4));
    if (!keep) o.layers.set(UNSEEN);
  };
  const size = new THREE.Vector2(), look = new THREE.Vector3();
  function render(renderer, camera, dt) {
    scene.userData.mirror ??= () => mirror.onBeforeRender(renderer, scene, camera); // for measure.js
    if ((openT -= dt) < 0) { // now and then a fish or a falling seed rings the open water ahead
      openT = 1.2 + Math.random() * 2; camera.getWorldDirection(look); const r = (trail ? 9 : 5) + Math.random() * 14, a = Math.atan2(look.x, look.z) + (Math.random() - 0.5) * 0.9;
      ring(camera.position.x + Math.sin(a) * r, camera.position.z + Math.cos(a) * r, 0.9);
    }
    if (wakes) wakes();
    for (const q of uniforms.uDogs.value) if (q.x < 1e3 && now() % 2.4 < 0.1) ring(q.x, q.z, 0.8); // standing dogs too
    camera.layers.enable(UNSEEN);
    renderer.shadowMap.autoUpdate = false; // shadows and mirror take turns, so no frame pays for both
    if ((odd = !odd) === false) { renderer.shadowMap.needsUpdate = true; return; } // every second frame: the picture keeps the matrix it was drawn with, so it stays put on the water
    scene.traverse(sift); camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    const k = THREE.MathUtils.clamp(Math.max(size.x, size.y) / (reef ? 3 : 2), reef ? 512 : 640, 1024) / Math.max(size.x, size.y); mirror.getRenderTarget().setSize(Math.round(size.x * k), Math.round(size.y * k));
    const e = camera.projectionMatrix.elements, [ex, ey] = [e[0], e[5]]; e[0] *= 0.93; e[5] *= 0.93; // a little wider than the view: a picture one frame old still reaches the edges while you turn
    mirror.onBeforeRender(renderer, scene, camera); e[0] = ex; e[5] = ey;
  }
  return { mesh: m, uniforms, follow, ring, render, wakes };
}
