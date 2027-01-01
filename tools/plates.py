"""The reef of the swimming hole, seen from above: python3 tools/plates.py -> public/bake/plates.webp (the whole pool, x -21..27, z -22..18) and public/bake/dabs.webp (4 m of coral heads, repeats).
plates: alpha = metres to the edge of a plate (0.5 = the edge, 1 = 0.6 m inside), red = how blue the floor is, green = light (0.5 flat, less = shade), blue = the hue of the plate: 0 sea green, 0.35 green-brown, 0.55 olive, 0.8 ochre, 1 rose.
dabs: red = light on each coral head, green = the dark between heads, blue = the hue of patches."""
import os
import numpy as np
from PIL import Image
S = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
X0, Z0, W, D, N = -21., -22., 48., 40., 2048
rng = np.random.default_rng(7); x, z = np.meshgrid(X0 + (np.arange(N) + .5) / N * W, Z0 + (np.arange(N) + .5) / N * D); PX, PZ = W / N, D / N
FX, FZ = np.meshgrid(np.fft.fftfreq(N, PX), np.fft.fftfreq(N, PZ)); F = np.hypot(FX, FZ); F[0, 0] = 1
def noise(big, small, slope=0.0): # waves between big and small metres
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-((1 / big / np.maximum(F, 1e-4)) ** 4) - (F * small) ** 4) * np.maximum(F, .01) ** -slope).real; return (n - n.mean()) / n.std()

# the shore, as in src/levels/pool.js
left = -8.3 - 9 * S(-z, -3, 20) + 1.2 * S(z, 2, 5) - 3 * S(z, 8, 14) + 2.6 * S(-z, 17, 19.4) + np.exp(-(((z - 5.2) / 1.9) ** 2)) + np.sin(z * .9) * .25 + np.sin(z * .37 + 2) * .4
right = 21 + np.sin(z * .3) * .9 + np.sin(z * .83 + 1) * .35; south = 16.5 + np.sin(x * .4) * .8; north = -20.5 + 6 * S(x, 8.5, 21) + np.sin(x * .9) * .4
off = -np.maximum.reduce([left - x, x - right, z - south, -14 + (north - z + 14) * S(x, 5, 12)]) # metres from the bank, about

# the channels: a net of pale sand that joins like a river. Points x, z, half width
def way(pts):
    p = np.array(pts, float); t = np.linspace(0, len(p) - 1, 70 * len(p)); i = np.clip(t.astype(int), 0, len(p) - 2); f = (t - i)[:, None]; q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]; r = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); out = np.full((N, N), -9., np.float32)
    for u, v, w in r[::3]:
        I = np.s_[max(int((v - 4 - Z0) / PZ), 0):int((v + 4 - Z0) / PZ), max(int((u - 4 - X0) / PX), 0):int((u + 4 - X0) / PX)]; out[I] = np.maximum(out[I], w - np.hypot(x[I] + bend[0][I] - u, z[I] + bend[1][I] - v))
    return out
bend = [noise(5, .8, 1.2) * .28, noise(5, .8, 1.2) * .28]
WAYS = [[(-6.2, 4, 1.7), (-5.6, 0.8, 2.0), (-6.6, -3.0, 1.3), (-5.2, -7, 1.1), (-1.8, -9.6, .9), (-1.6, -13.4, 1.3), (1.6, -16.6, 1.7), (3.4, -20.5, 2.2)],
        [(-5.2, -7, .7), (-9.2, -9.4, .6), (-10.6, -13, .8), (-13.6, -15, .7), (-9, -17.6, .9), (-3, -17.4, 1.0), (1.6, -16.6, 1.2)],
        [(-5.4, .5, .5), (-1.4, -1.4, .55), (2.2, -3.8, .8), (6.4, -4.6, 1.0), (10, -8, .8), (9.2, -12.5, 1.0), (5, -16, 1.5)],
        [(6.4, -4.6, .7), (11, -2.4, .6), (15.2, -4.6, .8), (18.8, -7.4, .9)], [(11, -2.4, .5), (13.4, 1, .7), (17, 2.8, .9), (20.4, 2, 1.3)],
        [(13.4, 1, .5), (11.2, 5.2, .7), (12.8, 9.6, .8), (17, 12.4, .7)], [(-6.4, 4, .6), (-3, 7, .5), (1.4, 7.4, .8), (5.4, 10.4, .7), (6, 14.8, 1.0)],
        [(1.4, 7.4, .45), (3.6, 3, .45), (2.2, -3.8, .5)], [(5.4, 10.4, .4), (8.6, 7.4, .4), (11.2, 5.2, .5)], [(-3, 7, .45), (-5, 11, .7), (-3, 14.6, .7)]]
sand = np.maximum.reduce([way(w) for w in WAYS]) # metres inside a channel

# the plates: big ones first, then smaller ones where there is room, crowded round the big ones like broken pieces
edge = np.full((N, N), -9., np.float32); hue = np.full((N, N), .4, np.float32); rag = [noise(1.9, .5, .8), noise(.8, .3, .5)]; wander = noise(9, 3)
lip = S(-z + 1.3 * wander, 8, 17) * S(x + 1.2 * wander, -8, -2) * S(-x + wander, -14, -8) # toward the open side the reef ends in the deep
def plate(cx, cz, r, h, gap, thin=None):
    w = r * 2.1 + .3; I = np.s_[max(int((cz - w - Z0) / PZ), 0):int((cz + w - Z0) / PZ), max(int((cx - w - X0) / PX), 0):int((cx + w - X0) / PX)]
    if edge[I].size < 4: return
    u, v = x[I] - cx, z[I] - cz; t = rng.random() * 3.14; u, v = u * np.cos(t) + v * np.sin(t), (v * np.cos(t) - u * np.sin(t)) * (thin or 1.1 + rng.random() * .8); a = np.arctan2(v, u); p = rng.random(4) * 6.28
    d = r * (1 + .17 * np.sin(2 * a + p[0]) + .13 * np.sin(3 * a + p[1]) + .07 * np.sin(5 * a + p[2])) + min(r, 1.) * (.11 * rag[0][I] + .02 * rag[1][I]) - np.hypot(u, v)
    d = np.minimum(d, -edge[I] - gap); d = np.minimum(d, -sand[I] + .05 * rag[1][I]); up = d > edge[I]; hue[I] = np.where(up & (d > -.3), h, hue[I]); edge[I] = np.maximum(edge[I], d)
val = lambda f, cx, cz: f[min(max(int((cz - Z0) / PZ), 0), N - 1), min(max(int((cx - X0) / PX), 0), N - 1)]
# few and broad, with calm blue between them: many small pieces read as blotches, worst on a phone
BIG = [(-9.4, -5.6, 2.5, .55), (-2.4, -5.2, 2.6, .8), (-2.0, 2.6, 2.7, .5), (5.6, -9.4, 2.6, .35), (6.6, .2, 3.2, .8), (13.6, -10, 2.7, .5), (16.2, -1.2, 2.0, .35), (8.6, 12.6, 2.0, .5), (16.4, 7.6, 3.2, .78), (-7.6, 13, 2.2, .35), (1.2, 12, 2.6, .55), (-12.6, -11.4, 1.6, .8), (-6.2, -13.6, 2.5, .3), (7.2, 5.4, 1.9, .3), (-7.6, 7.6, 1.5, .55), (18.6, -11.4, 1.5, .75), (2.2, -13.2, 1.7, .5), (17.6, 13.6, 1.6, .3), (12.4, 3.4, 1.3, .8), (11.2, -5.2, 1.7, .55), (1.4, -1.0, 1.5, .35)]
for b in BIG: plate(*b, .10)
for r0, r1, n, gap in [(1.3, 2.3, 700, .34), (.55, .95, 260, .30), (.16, .32, 700, .12)]:
    for _ in range(n):
        cx, cz, r = X0 + rng.random() * W, Z0 + rng.random() * D, r0 + (r1 - r0) * rng.random() ** 1.6; e, o = val(edge, cx, cz), val(off, cx, cz)
        if o < .8 + r * .6 or e > -gap or rng.random() < .85 * val(lip, cx, cz) or rng.random() < S(o, 6, 1.5) * .35: continue
        if r < .85 and rng.random() > np.exp(-max(-e - .15, 0) / (.30 if r < .35 else .7 if r < .85 else 1)): continue # pieces lie by the plate they broke from
        near = float(np.clip(.52 + .16 * val(wander, cx, cz) + .13 * rng.standard_normal(), .0, .9)); plate(cx, cz, r, 1. if r < .7 and rng.random() < .045 else near, gap)
# long curved cracks break the big ones into slabs; they close and open
for big, wide in [(8, .05)]:
    n = noise(big * 1.3, big * .55); gx, gz = np.gradient(n, PX, axis=1), np.gradient(n, PZ, axis=0); edge = np.minimum(edge, np.abs(n) / np.maximum(np.hypot(gx, gz), .15) - wide * np.clip(noise(2.6, .9) * 1.3 - .1, -.8, 2.))
edge = np.minimum(edge, (off - .75) * .8 + .16 * rag[0]) # none on the wading shelf
edge = np.minimum(edge, 3 * (1 - lip) - 1.6 * lip + .7 * wander * lip + .3 * rag[0])

def spread(mask): # nearest true cell for every cell (jump flooding)
    j, i = np.where(mask, np.arange(N)[:, None], -9999).astype(np.int32), np.where(mask, np.arange(N)[None], -9999).astype(np.int32); jj, ii = np.arange(N)[:, None], np.arange(N)[None]; best = np.where(mask, 0., 1e9).astype(np.float32); s = 64
    while s:
        for dj in (-s, 0, s):
            for di in (-s, 0, s):
                if dj or di: a, b = np.roll(j, (dj, di), (0, 1)), np.roll(i, (dj, di), (0, 1)); d = np.where(a < 0, 1e9, ((a - jj) * PZ) ** 2 + ((b - ii) * PX) ** 2).astype(np.float32); m = d < best; best = np.where(m, d, best); j, i = np.where(m, a, j), np.where(m, b, i)
        s //= 2
    return np.sqrt(best), j, i
top = edge > 0; far, j, i = spread(top); inn, _, _ = spread(~top); sd = np.clip(np.where(top, inn, -far), -.6, .6); hue = np.where((~top) & (j >= 0), hue[j.clip(0), i.clip(0)], hue)

# light: broad domes and shelves, lit from beyond the wall and the right (+x, -z), and the shadow a plate throws on the sand
blur = lambda h, m: np.fft.ifft2(np.fft.fft2(h) * np.exp(-(F * m * 2.2) ** 2)).real
shelf = lambda big, lo, inset: S(noise(big, big * .34, .6) + .5 * np.clip((sd - inset) / .3, -4, 1), lo, lo + .10) * S(sd, inset * .5, inset) # plates that grow on plates: each with its own rim
rise = np.where(top, .26 * S(sd, 0, .07) + .05 * S(sd, .05, .6), 0) + top * (.11 * shelf(4.2, .30, .18) + .04 * noise(2.4, 1.2) * S(sd, 0, .2)); h = blur(rise, .045); soft = blur(rise, .07)
slope = np.gradient(h, PZ, axis=0) * .6 - np.gradient(h, PX, axis=1) * .8; at = lambda q, m: np.roll(q, (int(m * .6 / PZ), -int(m * .8 / PX)), (0, 1))
shadow = np.max([S(at(soft, m) - soft - .62 * m, -.01, .05) for m in (.05, .1, .16, .23, .3, .38, .46)], 0); light = .5 + .40 * np.tanh(slope * .9) + .04 * noise(3, .8) * top - .40 * shadow * np.where(top, .8, 1)
deep = S(off + 1.0 * noise(12, 4, .5), 2.2, 8.5) * .74 + .6 * lip + .06 * noise(5, 1.5, .5) - .42 * S(sand, -.5, .7) * (1 - lip)
half = lambda q: np.asarray(Image.fromarray(q.astype(np.float32)).resize((1536, 1536), Image.BOX)); out = np.dstack([half(np.clip(q, 0, 1)) for q in (deep, light, hue, np.clip(.5 + sd / 1.2, .04, 1))]); p = 'public/bake/plates.webp'
Image.fromarray((out * 255 + .5).astype('uint8'), 'RGBA').save(p, quality=84, method=6, alpha_quality=92, exact=True, use_sharp_yuv=True); print(os.path.getsize(p), 'covered', top[off > 1].mean())

# the growth on a plate: heads and leaves of many sizes heaped on one another, lit from the same sun
M, T = 1024, 4.; high, hue2, own = np.zeros((M, M)), np.full((M, M), .5), np.full((M, M), .5); f = np.hypot(*np.meshgrid(np.fft.fftfreq(M) * M, np.fft.fftfreq(M) * M)); f[0, 0] = 1
def wave(lo, hi, slope=0.): n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((M, M))) * np.exp(-((lo / f) ** 4) - (f / hi) ** 4) * f ** -slope).real; return (n - n.mean()) / n.std()
rough, slow, swell = wave(8, 46, .8), wave(3, 9), wave(3, 12, .5)
for r in sorted(.035 + .24 * rng.random(2600) ** 3, reverse=True):
    cx, cy = rng.random(2) * T; w = int(r * 1.8 / T * M) + 2; ix, iy = np.arange(int(cx / T * M) - w, int(cx / T * M) + w + 1), np.arange(int(cy / T * M) - w, int(cy / T * M) + w + 1); I = np.ix_(iy % M, ix % M); u, v = np.meshgrid(ix * T / M - cx, iy * T / M - cy)
    t = 6.28 * rng.random(); u, v = u * np.cos(t) + v * np.sin(t), (v * np.cos(t) - u * np.sin(t)) * (1.05 + .9 * rng.random()); d = np.hypot(u, v) / r + .15 * rough[I]; j0 = int(cy / T * M) % M, int(cx / T * M) % M
    a = S(d, 1.0, .88); dome = .05 * swell[j0] + r * (.36 + .20 * np.sqrt(np.clip(1 - d * d, 0, 1))) + .02 * rng.standard_normal(); up = a * (dome > high[I] - .05); high[I] += (dome - high[I]) * up; own[I] += (.5 + .17 * rng.standard_normal() - own[I]) * up; hue2[I] += (.5 + .20 * slow[j0] + .045 * rng.standard_normal() - hue2[I]) * up
low = lambda q, m: np.fft.ifft2(np.fft.fft2(q) * np.exp(-(f / T * m * 2.2) ** 2)).real
h = low(high, .014); lit = np.gradient(h, T / M, axis=0) * .6 - np.gradient(h, T / M, axis=1) * .8; at = lambda q, m: np.roll(q, (int(m * .6 / T * M), -int(m * .8 / T * M)), (0, 1))
cast = np.max([S(at(h, m) - h - .6 * m, 0, .02) for m in (.02, .04, .07, .11, .16)], 0); pit = S(low(high, .07) - h, .008, .05)
tone = .50 + .27 * np.tanh(lit * 1.3) + .40 * (own - .5) - .20 * cast + .03 * rough
out = np.dstack([np.clip(tone, 0, 1), np.clip(pit * .8 + cast * .35, 0, 1), np.clip(hue2, 0, 1)]); p = 'public/bake/dabs.webp'; Image.fromarray((out * 255 + .5).astype('uint8')).save(p, quality=76, method=6, use_sharp_yuv=True); print(os.path.getsize(p))
