// Bakes the summer sky (public/sky/summer.jpg): towering cumulus, marched through a density field, lit from one sun.
// Drawn by this code alone, no source image. Build and run: tools/sky_bake.sh
// Output: raw RGB on stdout, W x H, azimuth 0..360 left to right (u = atan2(x, -z)/2pi + .5), elevation 90..-4 top to bottom.
// Args: W H sunAzimuth sunElevation [azimuth0 azimuth1 elevationTop elevationBottom] (the last four preview one window). Lengths in km.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define N 256
typedef struct { float x, y, z; } V;
static float lobe[N][N][N], fib[N][N][N]; // round cauliflower lobes with creases between them; soft fractal noise
static unsigned rs = 7;
static float rnd(void) { rs = rs * 1664525u + 1013904223u; return (rs >> 8) / 16777216.f; }
static float cl(float a, float b, float x) { return x < a ? a : x > b ? b : x; }
static float ss(float a, float b, float x) { x = cl(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); }
static float mix(float a, float b, float t) { return a + (b - a) * t; }
static V add(V a, V b, float k) { return (V){a.x + b.x * k, a.y + b.y * k, a.z + b.z * k}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V norm(V a) { float l = 1 / sqrtf(dot(a, a)); return (V){a.x * l, a.y * l, a.z * l}; }

static void lobes(int cells) { // paraboloid caps on scattered points, tileable
  V *pt = malloc(sizeof(V) * cells * cells * cells);
  for (int i = 0; i < cells * cells * cells; i++) pt[i] = (V){rnd(), rnd(), rnd()};
  #pragma omp parallel for
  for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float fx = (float)x / N * cells, fy = (float)y / N * cells, fz = (float)z / N * cells, best = 9;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      int cx = (int)fx + i, cy = (int)fy + j, cz = (int)fz + k;
      V p = pt[((cz + cells) % cells * cells + (cy + cells) % cells) * cells + (cx + cells) % cells];
      float dx = cx + p.x - fx, dy = cy + p.y - fy, dz = cz + p.z - fz, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
    lobe[z][y][x] = 1 - cl(0, 1, best);
  }
  free(pt);
}
static void fibre(int cells, float amp) { // one octave of value noise, tileable
  float *v = malloc(sizeof(float) * cells * cells * cells); for (int i = 0; i < cells * cells * cells; i++) v[i] = rnd() - .5f;
  #define P(a, b, c) v[((c) % cells * cells + (b) % cells) * cells + (a) % cells]
  #pragma omp parallel for
  for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float f[3] = {(float)x / N * cells, (float)y / N * cells, (float)z / N * cells}, w[3]; int i[3]; for (int k = 0; k < 3; k++) { i[k] = f[k]; w[k] = ss(0, 1, f[k] - i[k]); }
    #define E(b, c) mix(P(i[0], b, c), P(i[0] + 1, b, c), w[0])
    fib[z][y][x] += amp * mix(mix(E(i[1], i[2]), E(i[1] + 1, i[2]), w[1]), mix(E(i[1], i[2] + 1), E(i[1] + 1, i[2] + 1), w[1]), w[2]); }
  free(v);
}
static float tex(float vol[N][N][N], V p, float q) { // trilinear, repeating; q = tiles per km
  float f[3] = {p.x * q, p.y * q, p.z * q}, w[3]; int a[3], b[3];
  for (int i = 0; i < 3; i++) { float s = (f[i] - floorf(f[i])) * N; int k = (int)s; w[i] = s - k; a[i] = k & (N - 1); b[i] = (k + 1) & (N - 1); }
  #define L(z, y) mix(vol[z][y][a[0]], vol[z][y][b[0]], w[0])
  return mix(mix(L(a[2], a[1]), L(a[2], b[1]), w[1]), mix(L(b[2], a[1]), L(b[2], b[1]), w[1]), w[2]);
}

typedef struct { V c; float r; } Ball;
typedef struct { V c, light; float R, base, s, wisp, *g; int n; } Cloud; // s = size of its lobes, wisp = 1 for torn shreds, g = distance grid over the cube c +- R
static Cloud cs[200]; static int nc; static Ball bl[1200]; static int nb; static V sun; static float sa;
static void heap(V p, float r, int kids) { // a mass and the smaller heads budding from it
  bl[nb++] = (Ball){p, r};
  for (int i = 0; i < kids; i++) { V d = norm((V){rnd() * 2 - 1, rnd() * 1.7f - .55f, rnd() * 2 - 1}); float q = r * (.28f + .34f * rnd()); bl[nb++] = (Ball){add(p, d, r * .86f), q}; }
}
// height and width of the heap; lean pushes the top sideways; w = 1 makes shreds
static void cloud(float az, float dist, float base, float width, float height, float lean, float w) {
  Cloud *c = &cs[nc++]; az *= M_PI / 180; V o = {sinf(az) * dist, base, -cosf(az) * dist}, side = {cosf(az), 0, sinf(az)}, deep = {sinf(az), 0, -cosf(az)}, up = {0, 1, 0};
  nb = 0; float hw = width * .5f; int tall = height > width * .65f;
  int foot = tall ? 7 : 11; for (int i = 0; i < foot; i++) { float u = (i + .5f) / foot * 2 - 1, r = hw * (tall ? .30f : .26f) * (1.1f - .55f * u * u) * (.75f + .5f * rnd()); if (r > height * .5f) r = height * .5f; heap(add(add(add(o, side, u * hw * (tall ? 1.15f : .95f)), deep, (rnd() - .5f) * hw * .8f), up, r * .5f), r, w > 0 ? 4 : 12); }
  if (tall) { float x = 0, ph = rnd() * 6; int n = 3 + (int)(height / width * 4);
    for (int i = 0; i < n; i++) { float t = (i + .6f) / n, r = hw * (.50f - .14f * t + .08f * sinf(ph + t * 11)) * (.9f + .2f * rnd()); x = lean * t * t * width + sinf(ph * 2 + t * 7) * hw * .16f;
      V p = add(add(o, up, t * (height - r)), side, x); heap(p, r, 16); float sgn = i & 1 ? 1 : -1; r *= .55f + .35f * rnd(); heap(add(add(add(p, side, sgn * hw * (.74f - .36f * t)), deep, (rnd() - .8f) * hw * .7f), up, -r * .3f), r, 12); } }
  else for (int i = 0; i < 5; i++) { float r = height * (.30f + .2f * rnd()); heap(add(add(o, side, (rnd() * 1.3f - .65f) * hw), up, height * .55f * (.5f + rnd() * .6f)), r, w > 0 ? 4 : 12); }
  V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9}; for (int i = 0; i < nb; i++) { Ball b = bl[i]; lo.x = fminf(lo.x, b.c.x - b.r); lo.y = fminf(lo.y, b.c.y - b.r); lo.z = fminf(lo.z, b.c.z - b.r); hi.x = fmaxf(hi.x, b.c.x + b.r); hi.y = fmaxf(hi.y, b.c.y + b.r); hi.z = fmaxf(hi.z, b.c.z + b.r); }
  c->c = (V){(lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2}; c->base = base; c->s = tall ? fminf(width, 3.5f) : fminf(width, height * 1.6f); c->wisp = w; c->R = fmaxf(hi.x - lo.x, fmaxf(hi.y - lo.y, hi.z - lo.z)) / 2 + c->s * .16f;
  // painter's light: from the sun, swung toward the viewer so heaps under the sun still show bright faces
  V to = norm(c->c); float fr = ss(-.3f, .9f, dot(norm((V){to.x, 0, to.z}), norm((V){sun.x, 0, sun.z}))); c->light = norm(add(add(add(sun, up, .25f * fr), to, -.92f * fr), side, (.75f + .35f * fr) * (sinf(sa - az) > 0 ? 1 : -1)));
  int G = c->n = (int)cl(48, 208, c->R / c->s * 120), n = nb; c->g = malloc(sizeof(float) * G * G * G); float k = c->s * .012f;
  #pragma omp parallel for
  for (int z = 0; z < G; z++) for (int y = 0; y < G; y++) for (int x = 0; x < G; x++) {
    V p = add(c->c, (V){x * 2.f / (G - 1) - 1, y * 2.f / (G - 1) - 1, z * 2.f / (G - 1) - 1}, c->R); float d[1200], best = -1e9f, sum = 0;
    for (int i = 0; i < n; i++) { V e = add(p, bl[i].c, -1); d[i] = bl[i].r - sqrtf(dot(e, e)); if (d[i] > best) best = d[i]; }
    for (int i = 0; i < n; i++) if (d[i] > best - 8 * k) sum += expf((d[i] - best) / k);
    c->g[(z * G + y) * G + x] = best + k * logf(sum); }
}
static float body(const Cloud *c, V p) {
  float f[3] = {p.x - c->c.x, p.y - c->c.y, p.z - c->c.z}, w[3]; int a[3], G = c->n;
  for (int i = 0; i < 3; i++) { float s = cl(0, G - 1.001f, (f[i] / c->R + 1) * .5f * (G - 1)); a[i] = s; w[i] = s - a[i]; }
  #define Q(y, z) mix(c->g[((a[2] + z) * G + a[1] + y) * G + a[0]], c->g[((a[2] + z) * G + a[1] + y) * G + a[0] + 1], w[0])
  return mix(mix(Q(0, 0), Q(1, 0), w[1]), mix(Q(0, 1), Q(1, 1), w[1]), w[2]);
}
static float field(const Cloud *c, V p, int oct, float *crease) { // > 0 inside; about a distance
  float z = c->s; V p0 = p;
  if (c->wisp > 0) { float q = 1 / (8 * z); V o = add(p, c->c, -1); // curl the shred before looking it up
    p = add(p, (V){tex(fib, o, q * 3), .8f * tex(fib, (V){o.y, o.z, o.x}, q * 3), tex(fib, (V){o.z, o.x, o.y}, q * 3)}, z * .75f); }
  float s = body(c, p); if (s < -z * .15f) return s + z * .05f;
  V r = {p.x * .8f + p.z * .6f, p.y, p.z * .8f - p.x * .6f}; float q = 1 / (8 * z), wob = tex(fib, r, q * 9);
  V a = add(p, (V){wob, -wob, wob}, z * .035f);
  float l1 = tex(lobe, a, q / .20f), l2 = oct > 1 ? tex(lobe, r, q / .088f) : .6f, l3 = oct > 2 ? tex(lobe, a, q / .037f) : .6f, l4 = oct > 3 ? tex(lobe, r, q / .017f) : .6f;
  float vary = cl(.10f, 1.9f, .9f + 4.6f * tex(fib, r, q * 4.3f)), torn = ss(.02f, .20f, tex(fib, p, q * 5)); // some faces smooth, some bubbling, some edges torn
  V o = add(p, c->c, -1); float lit = c->wisp > 0 ? 1 : ss(-.45f, .5f, dot(o, c->light) / c->R + .25f * (o.y / c->R)), top = c->wisp > 0 ? 0 : ss(.25f, .95f, o.y / c->R); // heads bubble toward the light, the shade side stays broad and smooth
  s += z * (1 - .8f * c->wisp) * ((l1 - .72f) * mix(.13f, .20f, lit) + (l2 - .66f) * .062f * vary * mix(.30f, 1, lit) + (l3 - .66f) * .017f * vary * mix(.25f, 1, lit) + (l4 - .66f) * .009f * mix(.3f, 1, lit));
  if (oct > 1 && top > 0) s -= z * top * .22f * fmaxf(0, tex(fib, (V){a.x * .35f + a.y * .5f, a.y * 1.1f, a.z}, q * 11) - .02f); // the wind tears the tops
  if (oct > 2) s -= z * torn * .10f * fmaxf(0, tex(fib, a, q * 14) + .06f);
  if (crease) *crease = l1 * .36f + l2 * .34f + l3 * .2f + l4 * .1f;
  if (c->wisp > 0) { V m = {p0.x * .83f + p0.z * .55f, p0.y, p0.z * .83f - p0.x * .55f}; V k = {m.x * .20f + m.y * .30f, m.y, m.z * .7f}; // k: long along the wind
    s -= z * c->wisp * (.02f + 1.0f * fmaxf(0, tex(fib, k, q * 8) + .10f) + .34f * fabsf(tex(fib, k, q * 21)) + .10f * tex(fib, m, q * 40)) - z * .10f * (tex(lobe, m, q * 7) - .6f); }
  float fl = (p.y - c->base) + tex(fib, p, q * 6) * z * .22f; return s < fl || c->wisp > 0 ? s : fl; // flat, ragged foot
}
int main(int argc, char **argv) {
  int W = atoi(argv[1]), H = atoi(argv[2]); sa = atof(argv[3]) * M_PI / 180; float se = atof(argv[4]) * M_PI / 180, win[4] = {-180, 180, 90, -4}; for (int i = 5; i < argc && i < 9; i++) win[i - 5] = atof(argv[i]);
  sun = (V){sinf(sa) * cosf(se), sinf(se), -cosf(sa) * cosf(se)}; float px = (win[1] - win[0]) / W * M_PI / 180;
  lobes(8); fibre(4, .5f); fibre(8, .3f); fibre(16, .18f); fibre(32, .11f); fibre(64, .07f);
  // the towers: azimuth 0 = down the river
  // three heroes 120 degrees apart, a second tower between each pair; the first hero stands left of the sun in the river's start view
  for (int i = 0; i < 3; i++) { cloud(-6 + 120 * i, 12, .5f, 7.2f - .5f * i, 6.1f, -.08f, 0); cloud(54 + 120 * i, 14, .5f, 5.0f, 4.9f, i & 1 ? .1f : -.1f, 0); }
  for (int i = 0; i < 30; i++) { float b = rnd(); b = .8f + 3.4f * b * b * b; cloud(i * 12 + rnd() * 9, 19 + rnd() * 9, .8f, b * (1.5f + rnd()), b * (.8f + .5f * rnd()), rnd() * .3f - .15f, 0); } // the bank behind, overlapping, mixed sizes
  for (int i = 0; i < 14; i++) { float b = rnd(); cloud(17 + i * 25.7f + rnd() * 12, 8 + rnd(), .4f, .7f + 1.8f * b * b, .3f + .8f * b * b, 0, 0); } // stray heaps in front
  for (int i = 0; i < 40; i++) cloud(i * 9 + rnd() * 8, 24 + rnd() * 16, .9f, 1.6f + rnd() * 2.6f, .5f + rnd() * 1.1f, 0, 0); // small heaps along the horizon
  for (int i = 0; i < 54; i++) cloud(i * 6.67f + rnd() * 6, 17 + rnd() * 3, 2.2f + rnd() * 6.5f, 1.1f + rnd() * rnd() * 3.6f, .5f + rnd() * .9f, 0, .6f + .4f * rnd()); // torn wisps around the towers
  for (int i = 0; i < 16; i++) { float e = (28 + rnd() * 45) * M_PI / 180; cloud(i * 22.5f + rnd() * 18, 3.2f / tanf(e), 3.2f, .8f + rnd() * 1.0f, .4f + rnd() * .5f, 0, .4f + .5f * rnd()); } // loose puffs overhead, for the water to mirror
  unsigned char *out = malloc((size_t)W * H * 3);
  #pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float az = mix(win[0], win[1], (i + .5f) / W) * M_PI / 180, el = mix(win[2], win[3], (j + .5f) / H) * M_PI / 180; V d = {sinf(az) * cosf(el), sinf(el), -cosf(az) * cosf(el)};
    float h = cl(0, 1, d.y), sd = cl(0, 1, dot(d, sun)), t = powf(h, .55f);
    float sky[3] = {mix(.40f, .004f, ss(-.05f, .46f, t)), mix(.72f, .068f, ss(-.05f, .67f, t)), mix(.95f, .36f, ss(0, .95f, t))};
    float halo = powf(sd, 5) * .05f; sky[0] += halo * .15f; sky[1] += halo; sky[2] += halo; // the sun itself is drawn in the game
    if (d.y > .03f) { // thin wind-combed cirrus
      float u = d.x / (d.y + .22f), v = d.z / (d.y + .22f), a = .83f * u + .55f * v, b = .55f * u - .83f * v, c = 0;
      float bend = tex(fib, (V){a, b, 3}, .10f); b += bend * 1.1f;
      float m = ss(-.06f, .14f, tex(fib, (V){a * .8f, b * 1.3f, 1.7f}, .16f)), st = tex(fib, (V){a * .10f, b, .4f}, .55f) + .5f * tex(fib, (V){a * .16f, b, 5.4f}, 1.7f), fine = tex(fib, (V){a * .5f, b * 2, 2.2f}, 1.3f);
      c = m * ss(-.16f, .36f, st + fine * .45f) * ss(.03f, .14f, d.y) * .9f; for (int k = 0; k < 3; k++) sky[k] = mix(sky[k], (float[]){.93f, .96f, 1}[k], k ? c : c * (.55f + .45f * c)); }
    int hit[200], nh = 0; float t0[200], t1[200]; // march each cloud the ray meets, nearest first
    for (int k = 0; k < nc; k++) { float r = cs[k].R * 1.45f, b = dot(cs[k].c, d), q = b * b - dot(cs[k].c, cs[k].c) + r * r; if (q <= 0 || b < 0) continue; q = sqrtf(q); int m = nh++; while (m > 0 && dot(cs[hit[m - 1]].c, cs[hit[m - 1]].c) > dot(cs[k].c, cs[k].c)) { hit[m] = hit[m - 1]; m--; } hit[m] = k; t0[k] = b - q < 0 ? 0 : b - q; t1[k] = b + q; }
    float T = 1, col[3] = {0, 0, 0}, far = 0;
    for (int n = 0; n < nh && T > .01f; n++) { const Cloud *c = &cs[hit[n]]; float z = c->s, s = t0[hit[n]], pix = s * px, step = fmaxf(z * .005f, pix * .6f); V to = norm(c->c);
      while (s < t1[hit[n]] && T > .01f) { V p = add((V){0, 0, 0}, d, s), o = add(p, c->c, -1); if (fabsf(o.x) > c->R || fabsf(o.y) > c->R || fabsf(o.z) > c->R) { s += c->R * .03f; continue; }
        float cr, f = field(c, p, 4, &cr);
        if (f <= 0) { s += fmaxf(-f * .6f, step * .7f); continue; }
        float torn = fmaxf(c->wisp * 2.5f, ss(.02f, .20f, tex(fib, p, .625f / z))), soft = z * (c->wisp > 0 ? .30f : mix(.009f, .06f, torn)), a = 1 - expf(-cl(0, 1, f / soft) * step / z * mix(230, 40, c->wisp)), tau = 0, e = z * .006f;
        V l = c->light; for (int m = 1; m <= 9; m++) { float q = z * .0065f * m * m; tau += cl(0, 1, field(c, add(p, l, q), m < 4 ? 3 : m < 7 ? 2 : 1, 0) / (z * .035f)) * (2 * m - 1); }
        float g = field(c, p, 3, 0), nl = 0; V nn = norm((V){g - field(c, add(p, (V){1, 0, 0}, e), 3, 0), g - field(c, add(p, (V){0, 1, 0}, e), 3, 0), g - field(c, add(p, (V){0, 0, 1}, e), 3, 0)}); nl = dot(nn, l);
        float open = 1 - cl(0, 1, body(c, add(p, (V){0, 1, 0}, z * .16f)) / (z * .16f)), hgt = ss(0, .9f, (p.y - c->base) / z), shade = expf(-tau * .075f);
        e = c->R * .06f; V big = norm((V){body(c, add(p, (V){1, 0, 0}, -e)) - body(c, add(p, (V){1, 0, 0}, e)), body(c, add(p, (V){0, 1, 0}, -e)) - body(c, add(p, (V){0, 1, 0}, e)), body(c, add(p, (V){0, 0, 1}, -e)) - body(c, add(p, (V){0, 0, 1}, e))}); // which way the whole billow faces: one bright side, one blue side
        float deep = 0; for (int m = 1; m <= 8; m++) deep += cl(0, 1, body(c, add(p, l, c->R * .11f * m)) / (c->R * .10f)); // long shadow: what stands between here and the light
        float L = 1.5f * expf(-deep * .9f) * shade * ss(-.22f, .62f, nl) * mix(.22f, 1, ss(-.15f, .55f, dot(big, l))), am = (.66f + .20f * nn.y + .14f * big.y) * mix(.74f, 1, open) * mix(.80f, 1, hgt) * mix(.86f, 1.06f, ss(.35f, .85f, cr)); if (c->wisp > 0) { float roof = 0; for (int m = 1; m <= 4; m++) roof += cl(0, 1, field(c, add(p, norm(add(l, (V){0, 1, 0}, .8f)), z * .05f * m), 2, 0) / (z * .07f)); L = .06f + 1.0f * expf(-roof * .75f); am = .80f + .15f * open; }
        L += .30f * open * ss(.62f, .08f, -dot(big, d)) * (c->wisp > 0 ? 0 : 1); // each billow is bright where it turns away
        float rim = powf(sd, 8) * expf(-f / (z * .02f)) * .25f, cc[3] = {.19f * am + .98f * L + rim, .39f * am + .90f * L + rim, .82f * am + .78f * L + rim};
        for (int k = 0; k < 3; k++) col[k] += T * a * fminf(1, cc[k]); far += T * a * s; T *= 1 - a; s += step; } }
    if (T < .999f) { float A = 1 - T, hz = 1 - expf(-far / A / 80.f), foot = .9f * ss(.09f, .03f, d.y), q[3] = {.40f, .68f, .93f}; for (int k = 0; k < 3; k++) col[k] = mix(mix(col[k], q[k] * A, hz), sky[k] * A, foot); } // the foot melts into the haze
    for (int k = 0; k < 3; k++) { float v = cl(0, 1, sky[k] * T + col[k]); out[((size_t)j * W + i) * 3 + k] = (unsigned char)(powf(v, 1 / 2.2f) * 255 + .5f); }
  }
  fwrite(out, 1, (size_t)W * H * 3, stdout); return 0;
}
