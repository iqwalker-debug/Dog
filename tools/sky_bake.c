// Paints the summer sky (public/sky/summer.jpg) in layers, back to front: blue, wind-combed cirrus, cumulus from the horizon to overhead, torn shreds.
// Drawn by this code alone, no source image. Each cumulus is a heap of balls budding smaller balls (five sizes), turned into a relief;
// light rays are marched over the relief to the sun, so lobes shade each other. Build and run: tools/sky_bake.sh
// Output: raw RGB on stdout, W x H. The picture covers 180 degrees of azimuth and repeats behind the viewer (u = azimuth/180 + .5), elevation 90..-4 top to bottom.
// Args: W H [azimuth0 azimuth1 elevationTop elevationBottom] (the last four preview one window). Lengths in degrees of picture.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define FOR(i, n) for (int i = 0; i < (n); i++)
#define SUN 14.f
static unsigned rs = 7;
static float rnd(void) { rs = rs * 1664525u + 1013904223u; return (rs >> 8) / 16777216.f; }
static float rr(float a, float b) { return a + (b - a) * rnd(); }
static float cl(float a, float b, float x) { return x < a ? a : x > b ? b : x; }
static float mix(float a, float b, float t) { return a + (b - a) * t; }
static float ss(float a, float b, float x) { x = cl(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); }
static float hash(int x, int y, int s) { unsigned h = x * 374761393u + y * 668265263u + s * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777216.f; }
static float noise(float x, float y, int s) { // gradient noise, about -.7 to .7
  int i = floorf(x), j = floorf(y); float u = x - i, v = y - j, g[4];
  FOR(k, 4) { float a = 6.2832f * hash(i + (k & 1), j + (k >> 1), s); g[k] = cosf(a) * (u - (k & 1)) + sinf(a) * (v - (k >> 1)); }
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); return mix(mix(g[0], g[1], u), mix(g[2], g[3], u), v) * 1.4f; }
static float fbm(float x, float y, int s, int oct) { float a = .5f, t = 0; FOR(k, oct) { t += a * noise(x, y, s + k); x = x * 2.03f + 9.1f; y = y * 2.03f + 3.7f; a *= .5f; } return t; }

static float win[4] = {-90, 90, 90, -4}; static int W, H;
static int off(float az, float half) { half += (win[1] - win[0]) / 2; az -= (win[0] + win[1]) / 2; az -= 180 * floorf(az / 180 + .5f); return fabsf(az) > half; } // not in a preview window
typedef struct { int w, h; float az, el, x0, y1, d; float *p; } Sprite; // rgba, premultiplied; pixel (i, j) sits at x0 + i/d, y1 - j/d degrees from (az, el)
typedef struct { float x, y, z, r; int l, head, lobe; } Ball; // head = the billow it belongs to
static Ball *bl; static int nb, cap, head, lobe;
static void ball(float x, float y, float z, float r, int l) { if (nb == cap) bl = realloc(bl, sizeof(Ball) * (cap = cap * 2 + 1024)); bl[nb] = (Ball){x, y, z, r, l, l < 2 ? nb : head, l < 4 ? nb : lobe}; if (l < 2) head = nb; if (l < 4) lobe = nb; nb++; }
static void blur(float *a, int w, int h, float r) { // three box passes
  int R = r + .5f; if (R < 1) return;
  FOR(pass, 3) FOR(dir, 2) { int n = dir ? h : w, m = dir ? w : h, st = dir ? w : 1, sl = dir ? 1 : w;
    #pragma omp parallel for
    FOR(k, m) { float *q = a + (size_t)k * sl, t[n + 1]; double s = 0; FOR(i, n) t[i] = q[(size_t)i * st]; FOR(i, 2 * R + 1) s += t[(int)cl(0, n - 1, i - R)];
      FOR(i, n) { q[(size_t)i * st] = s / (2 * R + 1); s += t[(int)cl(0, n - 1, i + R + 1)] - t[(int)cl(0, n - 1, i - R)]; } } } }
static float *copy(const float *a, size_t n) { float *b = malloc(n * 4); memcpy(b, a, n * 4); return b; }

static float Lx, Ly, Lz, small_; // light in picture space (z toward the viewer); smallest lobe worth drawing
static float gW, gH; // size of the heap being built
static float wake(float x, float y, float n) { return ss(-.30f, .55f, x / gW * 2 * Lx * 1.1f + (y / gH - .45f) * 1.1f * Ly + (n - .5f) * .75f + .18f + .20f * ss(16, 6, gW)); } // heads toward the sun bubble and shine, the others stay calm and blue
static void bud(float x, float y, float z, float r, int l, float open, int up) { // children sit on the visible half, thicker toward the light
  head = up; ball(x, y, z, r, l); up = head; if (l >= 5 || r * .4f < small_) return;
  float aw = l ? wake(bl[up].x, bl[up].y, hash(up, 3, 7)) : 1; if (l > 1) open = .22f + .78f * aw;
  int n = l == 0 ? 20 : l == 1 ? 17 : l == 2 ? 15 : 11;
  FOR(i, n) { float a = rnd() * 6.2832f, c = rr(-.25f, .95f), s = sqrtf(1 - c * c), dx = cosf(a) * s, dy = sinf(a) * s, lit = dx * Lx + dy * Ly + c * Lz;
    if (dy < -.55f || rnd() > mix(l < 1 ? .8f : l < 2 ? .45f : .10f, 1, ss(-.25f, .35f, lit)) * open) continue;
    float q = r * (.24f + .32f * rnd() * rnd() + .06f * lit); bud(x + dx * r * .88f, y + dy * r * .88f, z + c * r * .88f, q, l + 1, open, up); } }

// kind of light: shade color deep..pale. tone 0 = blue of open air, 1 = pearl
static Sprite cumulus(float az, float el, float W, float H, float lean, float haze, float tone, float dens, int seed) { // el < 0 base sits on haze; free-floating heaps get a sagging, frayed foot
  if (off(az, W)) return (Sprite){0};
  int freeb = el > 1.5f; rs = seed * 7919u + 17; FOR(i, 5) rnd(); nb = 0; small_ = .8f / dens;
  float rel = fmodf(az - SUN + 270, 180) - 90, a = rel * 2 * M_PI / 180; Lx = -sinf(a) * 1.05f; Ly = .66f; Lz = -.16f + .30f * (1 - cosf(a)); { float n = 1 / sqrtf(Lx * Lx + Ly * Ly + Lz * Lz); Lx *= n; Ly *= n; Lz *= n; }
  if (fabsf(Lx) < .25f) Lx = Lx < 0 ? -.25f : .25f;
  float hw = W / 2; gW = W; gH = H;
  if (H > W * .8f) { // tower: a big head over a narrower neck, on a wide foot
    int n = 5 + 2.2f * H / W; float ph = rnd() * 6;
    FOR(i, n) { float t = (i + .3f) / n, r = hw * (.57f - .05f * t + .09f * cosf((t - .72f) * 8.5f) + .03f * sinf(ph + t * 9)) * rr(.92f, 1.08f), x = lean * t * t * H + sinf(ph * 2 + t * 8) * hw * .22f, y = t * (H - r); bud(x, y, 0, r, 0, 1, 0);
      FOR(k, 3) { float s = (k & 1 ? 1 : -1) * rr(.55f, 1.f), q = r * rr(.38f, .62f); bud(x + s * r, y + rr(-.5f, .25f) * r, rr(-.3f, .7f) * r, q, 1, 1, 0); } }
    FOR(i, 9) { float u = i / 8.f * 2 - 1, r = hw * rr(.24f, .42f) * (1.15f - .5f * u * u); bud(u * hw * 1.25f, r * .5f, rr(.2f, .8f) * hw, r, 1, 1, 0); }
  } else { int n = 4 + 2.5f * W / H; // bank: flat foot, a few heads of unlike height
    float p1 = rr(-.5f, .5f), p2 = rr(-.8f, .8f);
    FOR(i, n) { float u = (i + rr(.2f, .8f)) / n * 2 - 1, e = sqrtf(1.02f - u * u), top = H * e * (.42f + .58f * fmaxf(expf(-powf((u - p1) / .3f, 2)), .75f * expf(-powf((u - p2) / .2f, 2)))) * rr(.85f, 1.1f), r = fminf(top * .55f, W * .22f);
      bud(u * hw * .85f, r * .35f, rr(-.2f, .5f) * r, r, 1, 1, 0); if (top > r * 1.3f) bud(u * hw * .85f + rr(-.3f, .3f) * r, top - r * .8f, rr(-.4f, .3f) * r, r * .8f, 1, 1, 0); } }
  int n0 = nb; float R0 = fminf(W, H); FOR(k, n0) if (bl[k].l == 2 && rnd() < .22f) { float s = bl[k].r, dx = bl[k].x - lean * bl[k].y, dy = bl[k].y - H * .45f, d = sqrtf(dx * dx + dy * dy) + 1e-3f; if (bl[k].y > H * .1f) { float cx = bl[k].x + dx / d * s * rr(1, 1.9f), cy = bl[k].y + dy / d * s * rr(.6f, 1.5f), sl = rr(-.5f, .5f); FOR(i, 9) { float u = rr(-1, 1); ball(cx + u * s * .7f, cy + u * sl * s + rr(-.18f, .18f) * s, bl[k].z - s, s * rr(.05f, .22f) * (1.1f - fabsf(u)), 5); } } } // crumbs off the edges
  float x0 = 1e9, x1 = -1e9, y1 = -1e9; FOR(k, nb) { x0 = fminf(x0, bl[k].x - bl[k].r); x1 = fmaxf(x1, bl[k].x + bl[k].r); y1 = fmaxf(y1, bl[k].y + bl[k].r); }
  float pad = R0 * .08f + .3f, foot = -R0 * (freeb ? .32f : .10f); Sprite sp = {0}; sp.az = az; sp.el = el; sp.d = dens; sp.x0 = x0 - pad; sp.y1 = y1 + pad; int w = sp.w = (x1 - x0 + 2 * pad) * dens, h = sp.h = (y1 + pad - foot) * dens; size_t N = (size_t)w * h;
  int *own = calloc(N, 4), *who = calloc(N, 4); float *Z[3], lr[6] = {0}; int ln[6] = {0}; FOR(k, nb) { lr[bl[k].l] += bl[k].r; ln[bl[k].l]++; } FOR(k, 3) { Z[k] = malloc(N * 4); FOR(i, N) Z[k][i] = -1e6f; }
  FOR(l, 6) { if (!ln[l]) continue; float r = lr[l] / ln[l]; float *wx = malloc(N * 4), *wy = malloc(N * 4); // each size of lobe is bent by its own wobble, so nothing stays a circle
    #pragma omp parallel for
    FOR(j, h) FOR(i, w) { float x = sp.x0 + i / dens, y = sp.y1 - j / dens, q = 1.1f / r; wx[j * w + i] = r * .42f * fbm(x * q, y * q, seed * 31 + l * 7, 3); wy[j * w + i] = r * .42f * fbm(x * q + 40, y * q, seed * 31 + l * 7 + 3, 3); }
    #pragma omp parallel for schedule(dynamic)
    FOR(band, (h + 31) / 32) { int *in = malloc(nb * 4), ni = 0; FOR(k, nb) if (bl[k].l == l && fabsf(sp.y1 - (band * 32 + 16) / dens - bl[k].y) < bl[k].r * 1.55f + 17 / dens) in[ni++] = k; // balls near this strip of rows
      for (int j = band * 32; j < h && j < band * 32 + 32; j++) { float y = sp.y1 - j / dens; FOR(e, ni) { int k = in[e]; Ball b = bl[k]; if (fabsf(y - b.y) > b.r * 1.55f) continue;
      int i0 = cl(0, w - 1, (b.x - b.r * 1.55f - sp.x0) * dens), i1 = cl(0, w - 1, (b.x + b.r * 1.55f - sp.x0) * dens);
      for (int i = i0; i <= i1; i++) { size_t o = (size_t)j * w + i; float dx = sp.x0 + i / dens + wx[o] - b.x, dy = y + wy[o] - b.y, q = b.r * b.r - dx * dx - dy * dy; if (q <= 0) continue; float z = b.z + sqrtf(q); if (z > Z[2][o]) { Z[2][o] = z; own[o] = b.head; who[o] = k; } if (l < 3 && z > Z[1][o]) Z[1][o] = z; if (l < 2 && z > Z[0][o]) Z[0][o] = z; } } } free(in); }
    free(wx); free(wy); }
  #pragma omp parallel for
  FOR(j, h) FOR(i, w) { size_t o = (size_t)j * w + i; if (Z[2][o] < -1e5f) continue; float x = sp.x0 + i / dens, y = sp.y1 - j / dens, q = 9 / R0, t = 0, a = .030f * R0; x += R0 * .03f * noise(x * q, y * q, seed + 20); FOR(k, 4) { t += a * (.35f - fabsf(noise(x * q, y * q + 7, seed + 21 + k))) * 1.6f; q *= 2.1f; a *= .46f; } Z[2][o] += t * (bl[who[o]].l < 3 ? 1 : .15f); } // bubbling skin where no ball sits
  float *m = malloc(N * 4), *nn[3]; // cover, cut at a flat ragged foot
  #pragma omp parallel for
  FOR(j, h) FOR(i, w) { size_t o = (size_t)j * w + i; float x = sp.x0 + i / dens, y = sp.y1 - j / dens; m[o] = Z[2][o] > -1e5f ? 1 : 0; if (freeb) y += R0 * (.20f * (1 - powf(fabsf(x) / (W * .5f), 2)) + .16f * fbm(x * 2.2f / R0, 5, seed + 2, 3)); y -= R0 * (.05f * fbm(x * 3 / R0, 1, seed, 4) + .03f * fbm(x * 14 / R0, y * 14 / R0, seed + 5, 3)); m[o] *= ss(-.02f * R0, (freeb ? .10f : .035f) * R0, y + (freeb ? R0 * .10f * fbm(x * 7 / R0, y * 11 / R0, seed + 6, 4) : 0)); }
  float *hard = copy(m, N), *soft = copy(m, N); blur(soft, w, h, R0 * .02f * dens);
  float *bigm = copy(m, N); blur(bigm, w, h, R0 * .09f * dens);
  FOR(k, 3) { float *c = malloc(N * 4), *q = malloc(N * 4), r = (k == 0 ? R0 * .035f : k == 1 ? R0 * .010f : .6f / dens) * dens; FOR(i, N) { int on = Z[k][i] > -1e5f; c[i] = on; q[i] = on ? Z[k][i] : 0; } blur(c, w, h, r); blur(q, w, h, r); FOR(i, N) q[i] = c[i] > 1e-3f ? q[i] / c[i] : -R0; free(c); nn[k] = q; } // smoothed reliefs: heap, billow, lobe
  float *ao[3], as[3] = {.10f, .035f, .012f}; FOR(k, 3) { float *c = malloc(N * 4), *q = malloc(N * 4); FOR(i, N) { int on = Z[2][i] > -1e5f; c[i] = on; q[i] = on ? Z[2][i] : 0; } blur(c, w, h, as[k] * R0 * dens); blur(q, w, h, as[k] * R0 * dens); FOR(i, N) q[i] = c[i] > .02f ? q[i] / c[i] : 0; free(c); ao[k] = q; }
  sp.p = calloc(N * 4, 4);
  #pragma omp parallel for schedule(dynamic, 16)
  for (int j = 1; j < h - 1; j++) for (int i = 1; i < w - 1; i++) { size_t o = (size_t)j * w + i; if (hard[o] <= 0) continue; float x = sp.x0 + i / dens, y = sp.y1 - j / dens, z = Z[2][o], nl[3], ny = 0, nz = 0;
    FOR(k, 3) { float *q = nn[k], gx = (q[o + 1] - q[o - 1]) * dens / 2, gy = (q[o - w] - q[o + w]) * dens / 2, n = 1 / sqrtf(1 + gx * gx + gy * gy); nl[k] = (-gx * Lx - gy * Ly + Lz) * n; if (k == 1) { ny = -gy * n; nz = n; } }
    float sh = 1, far = R0 * .8f; for (float t = R0 * .006f; t < far; t *= 1.22f) { int a = i + Lx * t * dens, b = j - Ly * t * dens; if (a < 0 || b < 0 || a >= w || b >= h) break; float zz = Z[2][(size_t)b * w + a], up = z + Lz * t + R0 * .004f; if (zz > up) sh = fminf(sh, 1 - ss(0, .10f, (zz - up) / (t + R0 * .02f)) * mix(1, .45f, ss(R0 * .15f, far, t))); }
    float cre = 0; FOR(k, 3) cre += cl(-1, 1, (ao[k][o] - z) / (as[k] * R0) * .9f) * (k == 2 ? .4f : .35f);
    Ball hd = bl[own[o]]; float up = ((x - hd.x) * Lx + (y - hd.y) * Ly) / hd.r / sqrtf(Lx * Lx + Ly * Ly), crest = ss(-.10f, .85f, up + .5f * fbm(x * 9 / R0, y * 9 / R0, seed + 30, 3)), aw = wake(hd.x, hd.y, hash(own[o], 3, 7)); crest *= .12f + .88f * aw; // each head: a bubbling white crest melting into a calm blue belly
    float each = 0; { int k = who[o]; FOR(q, 2) { Ball b = bl[k]; each += ss(-.35f, .75f, ((x - b.x) * Lx + (y - b.y) * Ly) / b.r / sqrtf(Lx * Lx + Ly * Ly)) * .5f; k = b.lobe; } } // every lobe goes from white at its lit rim to blue at its foot
    float line = 0; FOR(q, 2) { float t = (q + 1) * R0 * .0045f + 1 / dens; int a = i + Lx * t * dens + .5f, b = j - Ly * t * dens + .5f; if (a >= 0 && b >= 0 && a < w && b < h) line = fmaxf(line, ss(.8f, 3, (z - Z[2][(size_t)b * w + a]) / t)); }
    float dir = ss(.02f, .52f, nl[2]) * mix(.25f, 1, ss(-.15f, .35f, nl[1])) * mix(.30f, 1, ss(-.45f, .25f, nl[0])) * sh * mix(.08f, 1, crest) * mix(.10f, 1, each), thin = ss(.92f, .45f, soft[o]), edge = ss(.95f, .45f, bigm[o]) * ss(-.2f, .5f, nl[0]);
    float hgt = ss(0, .75f, y / H), v = .09f + .12f * ny + .07f * hgt - .17f * cre + .14f * nl[1] + .10f * nl[0] + .05f * fbm(x * 5 / R0, y * 5 / R0, seed + 9, 4) + .90f * dir + .16f * (each - .5f) * crest + .16f * edge + .16f * thin + line * mix(.45f, 1, sh) * mix(.38f, 1.05f, crest) - .13f * ss(.42f, .04f, y / H) * ss(.25f, -.35f, nl[0]); v = mix(v, .16f + .16f * hgt + .15f * nl[0] + .08f * nl[1] - .10f * cl(-1, 1, (ao[0][o] - z) / (as[0] * R0)) + .07f * fbm(x * 4 / R0, y * 4 / R0, seed + 9, 4), ss(.75f, .1f, crest) * .8f); v = cl(0, 1.1f, v);
    static const float ramp[2][5][3] = {{{.22f, .36f, .62f}, {.37f, .53f, .79f}, {.59f, .75f, .93f}, {.88f, .94f, 1}, {1, 1, 1}}, {{.36f, .45f, .62f}, {.52f, .62f, .79f}, {.71f, .81f, .94f}, {.92f, .95f, .99f}, {1, 1, .99f}}}; static const float at[5] = {0, .25f, .5f, .75f, 1}; int s = v >= .75f ? 3 : v / .25f; float f = cl(0, 1, (v - at[s]) / .25f), *p = sp.p + o * 4;
    FOR(k, 3) p[k] = mix(mix(ramp[0][s][k], ramp[0][s + 1][k], f), mix(ramp[1][s][k], ramp[1][s + 1][k], f), tone);
    static const float air[3] = {.33f, .66f, .95f}; float hz = haze + (1 - haze) * .25f * ss(.35f, 0, y / H); FOR(k, 3) p[k] = mix(p[k], air[k], hz);
    float al = hard[o] * mix(1, ss(.0f, .3f, soft[o] * 1.35f - .55f + .8f * (1 - ss(.7f, .98f, soft[o])) * fbm(x * 30 / R0, y * 30 / R0, seed + 12, 3)), ss(.25f, -.1f, nl[0])); FOR(k, 3) p[k] *= al; p[3] = al; }
  FOR(k, 3) { free(Z[k]); free(nn[k]); free(ao[k]); } free(m); free(own); free(who); free(hard); free(soft); free(bigm); return sp; }

// a patch of cirrus: hundreds of fine tapered strokes following one bent wind
static Sprite cirrus(float az, float el, float W, float H, float ang, float curl, float strength, float dens, int seed) {
  if (off(az, W)) return (Sprite){0};
  rs = seed * 104729u + 3; FOR(i, 5) rnd(); Sprite sp = {0}; float R = sqrtf(W * W + H * H) * .62f; sp.az = az; sp.el = el; sp.d = dens; sp.x0 = -R; sp.y1 = R; int w = sp.w = 2 * R * dens, h = sp.h = w; sp.p = calloc((size_t)w * h * 4, 4); float *c = calloc((size_t)w * h, 4), ca = cosf(ang), sa = sinf(ang);
  int tufts = 7 + W * H * .06f; FOR(t, tufts) { float tu = rr(-1, 1), tv = rr(-1, 1) * sqrtf(1 - tu * tu * .8f), tl = rr(.10f, .34f) * W, tw = rr(.05f, .16f) * H, ta = rr(-.25f, .25f), te = rr(.4f, 1); int n = 110 + 220 * rnd();
    FOR(k, n) { float a = rr(-1, 1), b = (rnd() + rnd() + rnd() - 1.5f), len = tl * rr(.2f, 1.f) * (1 - .5f * fabsf(a)), th = rr(.012f, .05f), al = strength * te * rr(.05f, .40f) * expf(-b * b * 1.2f), x = tu * W * .5f + a * tl * .6f, y = tv * H * .5f + b * tw; int m = len * dens * 1.1f + 2;
      FOR(q, m) { float s = (q + .5f) / m, g = powf(sinf(M_PI * powf(s, .7f)), 1.3f), an = ta + curl * (x / W) + .45f * noise(x * .16f, y * .16f, seed) + .10f * noise(x * .6f, y * .6f, seed + 1); x += cosf(an) * len / m; y += sinf(an) * len / m;
        float px = (x * ca - y * sa + R) * dens, py = (R - x * sa - y * ca) * dens, rad = fmaxf(.7f, th * g * dens); int i0 = px - rad - 1, j0 = py - rad - 1; for (int j = j0; j <= py + rad + 1; j++) for (int i = i0; i <= px + rad + 1; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; float d = hypotf(i + .5f - px, j + .5f - py), v = al * g * cl(0, 1, rad + .5f - d) * .55f; float *o = c + (size_t)j * w + i; *o += (1 - *o) * v * .6f; } } } }
  float *bd = copy(c, (size_t)w * h); blur(bd, w, h, .16f * dens);
  FOR(o, w * h) { float x = -R + (o % w) / dens, y = R - (o / w) / dens, u = x * ca + y * sa, v = y * ca - x * sa, wx = noise(x * .5f, y * .5f, seed + 8) * 1.2f, g = fbm(u * .55f + wx, v * 1.5f + wx, seed + 3, 6), a = c[o] * .75f + bd[o] * .6f; a = .82f * ss(.02f, 1.35f, a * (1 + 2.1f * g) + .10f * g) * ss(1, .75f, hypotf(x, y) / R); sp.p[o * 4] = a * .93f; sp.p[o * 4 + 1] = a * .965f; sp.p[o * 4 + 2] = a; sp.p[o * 4 + 3] = a; } free(c); free(bd); return sp; }

// a shred torn off a cloud: soft curled body, edges combed along the wind
static Sprite shred(float az, float el, float W, float H, float ang, float dens, int seed) {
  if (off(az, W)) return (Sprite){0};
  Sprite sp = {0}; float R = W * .75f, ca = cosf(ang), sa = sinf(ang); sp.az = az; sp.el = el; sp.d = dens; sp.x0 = -R; sp.y1 = R; int w = sp.w = 2 * R * dens, h = sp.h = w; sp.p = calloc((size_t)w * h * 4, 4); float *c = malloc((size_t)w * h * 4);
  #pragma omp parallel for
  FOR(o, w * h) { float x0 = -R + (o % w) / dens, y0 = R - (o / w) / dens, x = (x0 * ca + y0 * sa) / W * 2, y = (y0 * ca - x0 * sa) / H * 2, k = W / H; float wx = fbm(x * 1.3f, y * 1.3f / k * 2, seed, 3), wy = fbm(x * 1.3f + 30, y * 1.3f / k * 2, seed + 4, 3); float u = x + wx * .7f, v = y / k + wy * .45f;
    float e = 1 - (x * x + y * y) * .9f, b = fbm(u * 2.1f, v * 3.2f, seed + 8, 6), st = fbm(u * 1.4f + v * .5f, v * 16, seed + 15, 4), fr = ss(.7f, -.1f, e); c[o] = ss(-.05f, .75f, e * .85f + b * 1.25f + st * (.15f + .8f * fr) - .30f); }
  float *bd = copy(c, (size_t)w * h); blur(bd, w, h, H * .09f * dens); int sx = (sinf((SUN - az) * 2 * M_PI / 180) > 0 ? 1 : -1) * H * .07f * dens, sy = H * .09f * dens;
  #pragma omp parallel for
  FOR(o, w * h) { int i = o % w + sx, j = o / w - sy; float to = i >= 0 && i < w && j >= 0 ? bd[(size_t)j * w + i] : 0, li = cl(0, 1, .42f + 1.6f * (bd[o] - to) + .55f * (1 - bd[o])), a = c[o] * .96f; float *p = sp.p + (size_t)o * 4; p[0] = a * mix(.58f, 1, li); p[1] = a * mix(.73f, 1, li); p[2] = a * mix(.93f, 1, li); p[3] = a; }
  free(c); free(bd); return sp; }

static float *pan;
static float up_(float e) { return e < 0 ? e : (1.26f - sqrtf(1.5876f - .0116f * e)) / .0058f; } // skyUV in src/scenery.js stretches the low sky; everything here is in true degrees
static void lay(Sprite s) { // composite over the picture, seen flat-on (gnomonic), wrapping every 180 degrees
  if (!s.p) return;
  float ce = cosf(s.el * M_PI / 180), se = sinf(s.el * M_PI / 180); 
  #pragma omp parallel for schedule(dynamic, 16)
  FOR(j, H) { float el = up_(mix(win[2], win[3], (j + .5f) / H)) * M_PI / 180; FOR(i, W) { float az = mix(win[0], win[1], (i + .5f) / W) - s.az; az = az - 180 * floorf(az / 180 + .5f); az *= M_PI / 180;
    float x = sinf(az) * cosf(el), y0 = sinf(el), z0 = cosf(az) * cosf(el), z = z0 * ce + y0 * se, y = y0 * ce - z0 * se; if (z < .25f) continue;
    float px = (x / z * 57.2958f - s.x0) * s.d - .5f, py = (s.y1 - y / z * 57.2958f) * s.d - .5f, stepx = s.d * (win[1] - win[0]) / W, c[4] = {0}; if (px < -2 || py < -2 || px > s.w + 1 || py > s.h + 1) continue;
    FOR(b, 3) FOR(a, 3) { float qx = px + (a - 1) * stepx / 3, qy = py + (b - 1) * stepx / 3; int X = floorf(qx), Y = floorf(qy); if (X < 0 || Y < 0 || X >= s.w - 1 || Y >= s.h - 1) continue; float u = qx - X, v = qy - Y, *p = s.p + ((size_t)Y * s.w + X) * 4; FOR(k, 4) c[k] += mix(mix(p[k], p[k + 4], u), mix(p[k + s.w * 4], p[k + s.w * 4 + 4], u), v) / 9; }
    float *o = pan + ((size_t)j * W + i) * 3, f = ss(-1.5f, 3, el * 57.3f) * ss(80, 68, el * 57.3f) * ss(85, 65, fabsf(az) * 57.3f); FOR(k, 3) o[k] = o[k] * (1 - c[3] * f) + c[k] * f; } }
  free(s.p); }

int main(int argc, char **argv) {
  W = atoi(argv[1]); H = atoi(argv[2]); for (int i = 3; i < argc && i < 7; i++) win[i - 3] = atof(argv[i]); pan = malloc((size_t)W * H * 12);
  static const float sk[6][4] = {{-4, .52f, .84f, .98f}, {3, .36f, .74f, .98f}, {12, .07f, .43f, .86f}, {24, .02f, .275f, .69f}, {42, .01f, .19f, .55f}, {90, .005f, .145f, .44f}}; // display colors by elevation
  FOR(j, H) { float el = up_(mix(win[2], win[3], (j + .5f) / H)); int s = 0; while (s < 4 && el > sk[s + 1][0]) s++; float f = cl(0, 1, (el - sk[s][0]) / (sk[s + 1][0] - sk[s][0])); FOR(i, W) FOR(k, 3) pan[((size_t)j * W + i) * 3 + k] = mix(sk[s][k + 1], sk[s + 1][k + 1], f); }
  float D = 2 * W / (win[1] - win[0]);
  // cirrus: patches fanning up and over from the sun side
  static const float ci[][8] = {{8, 40, 44, 15, .95f, .8f, .95f, 1}, {-24, 34, 34, 12, 2.3f, -.7f, 1.f, 2}, {36, 26, 32, 10, .5f, .6f, 1.f, 3}, {-45, 27, 34, 9, 2.75f, .5f, 1.1f, 4}, {66, 42, 40, 14, .7f, -.7f, .9f, 5}, {92, 30, 34, 11, .25f, .8f, .9f, 6}, {-6, 60, 46, 15, 1.4f, .6f, .55f, 7}, {80, 60, 40, 14, .3f, .7f, .55f, 8}, {-60, 50, 40, 14, 2.1f, .8f, .8f, 9}, {12, 19, 22, 5, .25f, .5f, 1.1f, 10}, {-26, 18, 20, 4.5f, 2.95f, -.4f, 1.1f, 11}};
  FOR(i, sizeof ci / sizeof *ci) { const float *c = ci[i]; lay(cirrus(c[0], c[1], c[2], c[3], c[4], c[5], c[6], D * 1.3f, c[7])); }
  // small heaps receding to the horizon: one height above ground, so size shrinks with elevation
  int sd = 100; static const float row[] = {1.6f, 2.4f, 3.4f, 4.7f, 6.2f, 8, 10.5f, 13.5f};
  FOR(k, 8) { float e = row[k], a = -90 + 4 * k; while (a < 90 - e) { rs = ++sd * 991; rnd(); float w = e * rr(.6f, 1.9f) + 1; if (rnd() < .7f) lay(cumulus(a + w / 2, e + rr(-.2f, .2f) * e, w, w * rr(.20f, .40f), 0, .40f - .05f * k, .3f, D * 2, sd)); rs = sd * 77; rnd(); a += w * rr(.8f, 1.8f); } }
  // banks and towers
  lay(cumulus(35, 2, 20, 10, 0, .16f, .15f, D * 1.6f, 21)); lay(cumulus(-40, 1.5f, 18, 9, 0, .18f, .15f, D * 1.6f, 22)); lay(cumulus(86, 2, 26, 11, 0, .14f, .2f, D * 1.6f, 23)); lay(cumulus(-82, 2, 20, 8, 0, .16f, .15f, D * 1.6f, 24));
  lay(cumulus(62, 0, 17, 25, -.05f, .05f, .1f, D * 1.6f, 13)); lay(cumulus(68, 0, 15, 14, 0, .04f, .1f, D * 1.6f, 19)); lay(cumulus(54, 0, 14, 10, 0, .04f, .1f, D * 1.6f, 25));
  lay(cumulus(-60, 0, 15, 22, .08f, .06f, .2f, D * 1.6f, 14)); lay(cumulus(-54, 0, 14, 12, 0, .05f, .2f, D * 1.6f, 26)); lay(cumulus(-67, 0, 14, 9, 0, .05f, .2f, D * 1.6f, 27));
  lay(cumulus(-7, 0, 20, 32, .05f, .02f, .15f, D * 1.6f, 41)); // the hero: a tower with nearer heaps stacked against it
  lay(cumulus(2, 0, 15, 17, .05f, 0, .2f, D * 1.6f, 15)); lay(cumulus(-15, 0, 14, 13, 0, 0, .2f, D * 1.6f, 16)); lay(cumulus(-4, 0, 16, 12, 0, 0, .2f, D * 1.6f, 17)); lay(cumulus(8, 1, 14, 8, 0, .04f, .1f, D * 1.6f, 18));
  // small flat-footed puffs in rows before the feet of the towers, smaller toward the horizon
  static const float low[] = {1.3f, 2.1f, 3.2f, 4.6f}; FOR(k, 4) { float e = low[k], a = -90 + 3 * k; while (a < 90 - e) { rs = ++sd * 577; rnd(); float w = e * rr(.8f, 2.4f) + .8f; if (rnd() < .62f) lay(cumulus(a + w / 2, e + rr(-.2f, .2f) * e, w, w * rr(.16f, .30f), 0, .34f - .06f * k, .5f, D * 2, sd)); rs = sd * 79; rnd(); a += w * rr(1.0f, 2.1f); } }
  // long thin streaks over and between the towers
  static const float st[][8] = {{24, 24, 30, 2.6f, .22f, .15f, 1.5f, 51}, {-30, 28, 30, 3, 2.9f, .2f, 1.4f, 52}, {4, 41, 36, 3.4f, .5f, .3f, 1.3f, 53}, {46, 34, 30, 3, .15f, .2f, 1.4f, 54}, {-58, 40, 34, 3, 2.7f, .3f, 1.3f, 55}, {80, 22, 30, 2.6f, .1f, .1f, 1.3f, 56}}; FOR(i, sizeof st / sizeof *st) { const float *c = st[i]; lay(cirrus(c[0], c[1], c[2], c[3], c[4], c[5], c[6], D * 1.3f, c[7])); }
  // nearer heaps, floating free
  static const float fl[][5] = {{27, 31, 11, 7, 32}, {-27, 23, 10, 7, 33}, {42, 20, 9, 5, 34}, {-46, 34, 13, 9, 35}, {80, 34, 14, 9, 36}, {98, 21, 9, 5, 37}, {10, 50, 14, 9, 38}, {50, 48, 13, 8, 40}, {-75, 23, 10, 6, 41}};
  FOR(i, sizeof fl / sizeof *fl) { const float *c = fl[i]; lay(cumulus(c[0], c[1], c[2], c[3], 0, 0, .35f, D * 1.6f, c[4])); }
  // shreds
  FOR(i, 34) { rs = 5000 + i * 313; rnd(); float a = -90 + i * 5.3f + rr(-2, 2), e = 9 + 42 * rnd() * rnd(), w = rr(3, 8); lay(shred(a, e, w, w * rr(.4f, .7f), rr(-.6f, .7f), D * 1.5f, 300 + i * 20)); }
  FOR(j, H) FOR(i, W) FOR(k, 3) { float v = pan[((size_t)j * W + i) * 3 + k] + (hash(i, j, k) - .5f) / 255; putchar((int)(cl(0, 1, v) * 255 + .5f)); }
  return 0; }
