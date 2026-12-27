// Bakes the summer sky (public/sky/summer.jpg): towering cumulus, marched through a density field, lit from one sun.
// Drawn by this code alone, no source image. Build and run: see tools/sky_bake.sh
// Output: raw RGB on stdout, W x H, azimuth 0..360 left to right (u = atan2(x, -z)/2pi + .5), elevation 90..-4 top to bottom.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define N 128
typedef struct { float x, y, z; } V;
static float vol[N][N][N];
static unsigned rs = 7;
static float rnd(void) { rs = rs * 1664525u + 1013904223u; return (rs >> 8) / 16777216.f; }
static float cl(float a, float b, float x) { return x < a ? a : x > b ? b : x; }
static float ss(float a, float b, float x) { x = cl(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); }
static float mix(float a, float b, float t) { return a + (b - a) * t; }
static V add(V a, V b, float k) { return (V){a.x + b.x * k, a.y + b.y * k, a.z + b.z * k}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V norm(V a) { float l = 1 / sqrtf(dot(a, a)); return (V){a.x * l, a.y * l, a.z * l}; }

static void worley(int cells, float amp) { // round lumps: 1 - distance to the nearest point, tileable
  V *pt = malloc(sizeof(V) * cells * cells * cells);
  for (int i = 0; i < cells * cells * cells; i++) pt[i] = (V){rnd(), rnd(), rnd()};
  #pragma omp parallel for
  for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) {
    float fx = (float)x / N * cells, fy = (float)y / N * cells, fz = (float)z / N * cells, best = 9;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      int cx = floorf(fx) + i, cy = floorf(fy) + j, cz = floorf(fz) + k;
      V p = pt[((cz + cells) % cells * cells + (cy + cells) % cells) * cells + (cx + cells) % cells];
      float dx = cx + p.x - fx, dy = cy + p.y - fy, dz = cz + p.z - fz, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
    vol[z][y][x] += amp * (1 - cl(0, 1, sqrtf(best)));
  }
  free(pt);
}
static float noise(V p) {
  float f[3] = {p.x - floorf(p.x), p.y - floorf(p.y), p.z - floorf(p.z)}, w[3]; int a[3], b[3];
  for (int i = 0; i < 3; i++) { float q = f[i] * N; a[i] = (int)q % N; w[i] = q - floorf(q); b[i] = (a[i] + 1) % N; }
  #define L(z, y) mix(vol[z][y][a[0]], vol[z][y][b[0]], w[0])
  return mix(mix(L(a[2], a[1]), L(a[2], b[1]), w[1]), mix(L(b[2], a[1]), L(b[2], b[1]), w[1]), w[2]);
}

typedef struct { V c; float r; } Ball;
typedef struct { V c; float R, base, size; int n; Ball b[90]; } Cloud;
static Cloud cs[80]; static int nc;
static void cloud(float az, float dist, float base, float width, float height, int n) { // a heap of balls: wide low, narrow and lumpy toward the top
  Cloud *c = &cs[nc++]; az *= M_PI / 180; V o = {sinf(az) * dist, base, -cosf(az) * dist}, side = {cosf(az), 0, sinf(az)}, deep = {sinf(az), 0, -cosf(az)};
  float lean = (rnd() - .5f) * .5f, twist = rnd() * 6;
  c->base = base; c->size = width; c->n = n; c->c = add(o, (V){0, 1, 0}, height * .45f); c->R = 0;
  for (int i = 0; i < n; i++) {
    float t = powf((i + rnd()) / n, 1.25f), h = t * height, prof = (1 - .72f * powf(t, .8f)) * (.82f + .3f * sinf(t * 9 + twist)), r = width * mix(.24f, .15f, t) * (.65f + .7f * rnd()) * (height > width ? 1.f : .8f);
    V p = add(o, side, (rnd() * 2 - 1) * width * .5f * prof + lean * h); p = add(p, deep, (rnd() * 2 - 1) * width * .35f * prof); p.y += h * .92f + r * .4f;
    c->b[i] = (Ball){p, r}; V d = add(p, c->c, -1); float R = sqrtf(dot(d, d)) + r * 1.5f; if (R > c->R) c->R = R; }
}
static float field(const Cloud *c, V p, int fine) { // > 0 inside
  float best = -1e9f, sum = 0, k = c->size * .035f;
  for (int i = 0; i < c->n; i++) { V d = add(p, c->b[i].c, -1); float s = c->b[i].r - sqrtf(dot(d, d)); if (s > best) best = s; if (s > -4 * k) sum += expf(cl(-9, 40, s / k)); }
  float s = sum > 0 && best < 30 * k ? k * logf(sum) : best;
  if (s < -c->size * .16f) return s + c->size * .02f;
  float q = 1 / (c->size * 1.15f); V a = {p.x * q, p.y * q, p.z * q};
  float disp = (noise(a) - .5f) * .20f; if (fine) { V b = {a.x * 3.7f + .3f, a.y * 3.7f, a.z * 3.7f + .7f}; disp += (noise(b) - .5f) * .075f; V e = {a.x * 11.3f, a.y * 11.3f + .2f, a.z * 11.3f}; disp += (noise(e) - .5f) * .022f; }
  s += disp * c->size; float fl = (p.y - c->base) + (noise((V){a.x * 2, .1f, a.z * 2}) - .5f) * c->size * .12f; // flat, ragged foot
  return s < fl ? s : fl;
}
int main(int argc, char **argv) {
  int W = atoi(argv[1]), H = atoi(argv[2]); float sa = atof(argv[3]) * M_PI / 180, se = atof(argv[4]) * M_PI / 180;
  V sun = {sinf(sa) * cosf(se), sinf(se), -cosf(sa) * cosf(se)};
  worley(5, .5f); worley(11, .28f); worley(23, .15f); worley(41, .07f);
  float lo = 9, hi = 0; for (int i = 0; i < N * N * N; i++) { float v = (&vol[0][0][0])[i]; if (v < lo) lo = v; if (v > hi) hi = v; } for (int i = 0; i < N * N * N; i++) (&vol[0][0][0])[i] = ((&vol[0][0][0])[i] - lo) / (hi - lo);
  // the towers: azimuth 0 = down the river; km
  cloud(-17, 15, 1.1, 6.6, 7.2, 80); cloud(-31, 17, 1.2, 6, 3.8, 60); cloud(27, 17, 1.2, 7, 5.2, 80); cloud(43, 19, 1.3, 8, 3.6, 70); cloud(4, 26, 1.2, 8, 3.2, 60);
  cloud(-68, 15, 1.1, 8, 5.6, 80); cloud(82, 15, 1.1, 7, 6.6, 80); cloud(125, 17, 1.2, 9, 5.0, 80); cloud(172, 16, 1.2, 8, 6.4, 80); cloud(-128, 16, 1.1, 8, 6.0, 80); cloud(-98, 20, 1.2, 8, 3.4, 60);
  for (int i = 0; i < 34; i++) { float d = 22 + rnd() * 22; cloud(i * 10.6f + rnd() * 8, d, 1.2f + rnd() * .3f, 3.5f + rnd() * 5, .9f + rnd() * 1.5f, 34); } // small heaps along the horizon
  for (int i = 0; i < 20; i++) cloud(i * 18 + rnd() * 14, 5.5f + rnd() * 5, 2.3f + rnd() * 1.6f, .8f + rnd() * 1.1f, .35f + rnd() * .35f, 22);  // loose puffs overhead
  unsigned char *out = malloc((size_t)W * H * 3);
  #pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float az = ((i + .5f) / W - .5f) * 2 * M_PI, el = (90 - 94 * (j + .5f) / H) * M_PI / 180; V d = {sinf(az) * cosf(el), sinf(el), -cosf(az) * cosf(el)};
    float h = cl(0, 1, d.y), sd = cl(0, 1, dot(d, sun));
    float t = powf(h, .62f), sky[3] = {mix(.42f, .008f, ss(0, .62f, t)), mix(.72f, .125f, ss(0, .74f, t)), mix(.95f, .50f, ss(0, .95f, t))};
    float halo = powf(sd, 40) * .30f + powf(sd, 600) * .7f; sky[0] += halo; sky[1] += halo; sky[2] += halo * .9f;
    // high wind-combed cirrus
    if (d.y > .05f) { float u = d.x / (d.y + .12f), v = d.z / (d.y + .12f), a = .7f * u + .7f * v, b = .7f * u - .7f * v; float w1 = noise((V){a * .06f + .1f, b * .55f + .06f * noise((V){a * .3f, b * .3f, .2f}), .35f}), w2 = noise((V){a * .22f, b * 1.9f, .6f}), m = noise((V){u * .13f + .4f, v * .13f, .8f});
      float c = ss(.44f, .80f, w1 * .65f + w2 * .35f) * ss(.42f, .66f, m) * ss(.08f, .3f, d.y) * .75f; for (int k = 0; k < 3; k++) sky[k] = mix(sky[k], 1.0f, c); }
    // march each cloud the ray meets, nearest first
    int hit[80], nh = 0; float t0[80], t1[80];
    for (int k = 0; k < nc; k++) { float b = dot(cs[k].c, d), q = b * b - dot(cs[k].c, cs[k].c) + cs[k].R * cs[k].R; if (q <= 0 || b < 0) continue; q = sqrtf(q); int m = nh++; while (m > 0 && t0[hit[m - 1]] > b - q) { hit[m] = hit[m - 1]; m--; } hit[m] = k; t0[k] = b - q < 0 ? 0 : b - q; t1[k] = b + q; }
    float T = 1, col[3] = {0, 0, 0}, far = 0;
    for (int n = 0; n < nh && T > .01f; n++) { const Cloud *c = &cs[hit[n]]; float sz = c->size, s = t0[hit[n]];
      while (s < t1[hit[n]] && T > .01f) { V p = add((V){0, 0, 0}, d, s); float f = field(c, p, 1);
        if (f <= 0) { s += fmaxf(-f * .55f, sz * .0022f); continue; }
        float step = sz * .007f, den = cl(0, 1, f / (sz * .018f)), a = 1 - expf(-den * step / sz * 260), tau = 0;
        for (int m = 1; m <= 9; m++) { float l = sz * .0085f * m * m * .55f; float g = field(c, add(p, sun, l), m < 5); tau += cl(0, 1, g / (sz * .03f)) * (2 * m - 1) * .0047f; }
        float lit = expf(-tau * 22), up = cl(0, 1, (p.y - c->base) / (sz * .55f)), edge = expf(-f / (sz * .03f)); // edge: the skin glows
        float back = powf(sd, 6) * .25f * edge; float occ = ss(-.10f, .06f, -field(c, add(p, (V){0, 1, 0}, sz * .05f), 0) / sz);
        float am = mix(.45f, 1.f, up) * mix(.72f, 1.f, occ), L = lit * 1.0f + back;
        float cc[3] = {.33f * am + .86f * L, .46f * am + .82f * L, .72f * am + .60f * L};
        for (int k = 0; k < 3; k++) col[k] += T * a * cc[k]; far += T * a * s; T *= 1 - a; s += step; } }
    if (T < .999f) { float A = 1 - T, hz = 1 - expf(-far / A / 60.f); for (int k = 0; k < 3; k++) { float q[3] = {.55f, .76f, .95f}; col[k] = mix(col[k], q[k] * A, hz); } }
    for (int k = 0; k < 3; k++) { float v = cl(0, 1, sky[k] * T + col[k]); out[(j * W + i) * 3 + k] = (unsigned char)(powf(v, 1 / 2.2f) * 255 + .5f); }
  }
  fwrite(out, 1, (size_t)W * H * 3, stdout); return 0;
}
