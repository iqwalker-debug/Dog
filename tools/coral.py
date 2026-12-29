"""The coral garden of the swimming hole, seen from above: python3 tools/coral.py -> public/bake/coral.webp (1024 px = 8 m, repeats).
Color = heads and plates 0.3 to 2 m wide, lit from the game's sun, with their shadows in the blue gaps. Alpha = 0 in a gap, else the rank of that head: the shader keeps the high ranks where the reef is thin, so whole heads go, never half of one."""
import os
import numpy as np
from PIL import Image
N, M = 1024, 8.0; rng = np.random.default_rng(11); fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); f = np.hypot(fx, fy); f[0, 0] = 1
S = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def noise(lo, hi, slope=0.0): # waves lo..hi per tile
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-((lo / np.maximum(f, 1e-3)) ** 4) - (f / hi) ** 4) * np.maximum(f, 1) ** -slope).real; return (n - n.mean()) / n.std()

wx, wy = noise(6, 40, 1.0) * 0.05, noise(6, 40, 1.0) * 0.05 # metres: rims wander
patchy = S(noise(5, 14), -0.6, 1.2) # grain shows in places only, the rest is smooth paint
fold = noise(10, 34, 0.9); knob = noise(12, 90, 1.1); fine = noise(60, 300, 0.8) * patchy; ragged = noise(18, 70, 0.6)
KIND = [ # share, colors, height, dome 0 flat .. 1 round, folds, knobs, rays
    ('plate', 0.34, [(208, 160, 58), (176, 158, 52), (222, 138, 62), (128, 150, 62)], 0.20, 0.16, 0.0, 0.25, 0.5),
    ('brain', 0.24, [(232, 104, 122), (150, 164, 70), (226, 150, 86), (214, 172, 74)], 0.36, 1.0, 1.0, 0.1, 0.0),
    ('bush', 0.26, [(244, 96, 80), (240, 128, 160), (142, 104, 206), (246, 150, 84)], 0.30, 0.7, 0.0, 1.0, 0.35),
    ('lettuce', 0.16, [(72, 164, 140), (118, 128, 220), (212, 92, 150), (150, 172, 74)], 0.24, 0.45, 0.35, 0.3, 1.0)]
H = np.zeros((N, N)); C = np.zeros((N, N, 3)); A = np.zeros((N, N)); grove = noise(1, 3)
heads = sorted([0.13 + 0.82 * u ** 2.9 for u in rng.random(300)], reverse=True)
for i, R in enumerate(heads):
    cx, cy = rng.random(2) * M; k = rng.choice(4, p=[q[1] for q in KIND]); _, _, cols, high, dome, folds, knobs, rays = KIND[k]
    if H[int(cy / M * N) % N, int(cx / M * N) % N] > 0 and R > 0.35 and rng.random() < 0.95: continue # big ones keep their distance, small ones crowd in
    w = int(R * 1.7 / M * N) + 3; ix, iy = np.arange(int(cx / M * N) - w, int(cx / M * N) + w + 1), np.arange(int(cy / M * N) - w, int(cy / M * N) + w + 1); I = np.ix_(iy % N, ix % N)
    X, Y = np.meshgrid(ix * M / N - cx, iy * M / N - cy); X, Y = X + wx[I] * min(1, R * 2), Y + wy[I] * min(1, R * 2); t = rng.random() * 3.14; X, Y = X * np.cos(t) + Y * np.sin(t), (Y * np.cos(t) - X * np.sin(t)) * (1.05 + 0.6 * rng.random())
    a = np.arctan2(Y, X); p = rng.random(5) * 6.28; rim = 1 + 0.16 * np.sin(2 * a + p[0]) + 0.15 * np.sin(3 * a + p[1]) + 0.08 * np.sin(5 * a + p[2]) + 0.07 * ragged[I] # no two outlines alike
    d = np.hypot(X, Y) / (R * rim); inside = d < 1; e = np.clip(1 - d, 0, 1)
    body = (1 - dome) * S(e, 0, 0.10) + dome * np.sqrt(np.clip(1 - d * d, 0, 1)); lay = min(1, 0.35 + R)
    n = max(9, int(26 * R)); ray = np.sin(a * n + p[3] + 0.8 * ragged[I]) * S(d, 0.15, 0.6) * rays; ring = np.sin(d * R * 34 + 1.4 * ragged[I]) * (k == 0)
    relief = 0.015 * folds * fold[I] + 0.021 * knobs * knob[I] + 0.009 * ray + 0.005 * ring * patchy[I] + 0.004 * fine[I]
    h = 0.05 + high * lay * body * (0.8 + 0.5 * rng.random()) + relief * S(e, 0, 0.15); up = inside & (h > H[I])
    c = np.array(cols[rng.integers(4)]) / 255.; c = np.clip(c * (0.86 + 0.28 * rng.random()) + (rng.random(3) - 0.5) * 0.06, 0, 1); tip = np.clip(c * 1.10 + 0.16, 0, 1)
    lift = S(0.5 + 10 * relief + 0.35 * (body - 0.6), 0.15, 0.95)[..., None]; q = c * (0.62 + 0.38 * lift) + (tip - c) * lift * 0.6; q = q + (np.array([0.93, 0.86, 0.70]) - q) * (0.35 * S(d, 0.90, 0.97) * (k in (0, 3)))[..., None] # pale growing rim
    H[I] = np.where(up, h, H[I]); C[I] = np.where(up[..., None], q, C[I]); g = np.clip(0.62 + 0.16 * grove[int(cy / M * N) % N, int(cx / M * N) % N] + 0.24 * (rng.random() - 0.5) * 2, 0.3, 1); A[I] = np.where(up, g, A[I])

LX, LY = 0.75, 0.66; at = lambda h, t: np.roll(h, (-int(round(t * LY)), -int(round(t * LX))), (0, 1)); px = M / N # toward the sun: +x, and down the rows
blur = lambda h, s: np.fft.ifft2(np.fft.fft2(h) * np.exp(-(f / s) ** 2)).real
gx, gy = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * px), (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * px); nz = 1 / np.sqrt(1 + gx * gx + gy * gy)
soft = blur(H, 40); gx, gy, nz = [0.45 * a + 0.55 * b for a, b in zip((gx, gy, nz), (lambda u, v: (u, v, 1 / np.sqrt(1 + u * u + v * v)))((np.roll(soft, -1, 1) - np.roll(soft, 1, 1)) / (2 * px) * 1.6, (np.roll(soft, -1, 0) - np.roll(soft, 1, 0)) / (2 * px) * 1.6))] # broad light first, grain second
sun = np.clip((-gx * LX * 0.62 - gy * LY * 0.62 + 0.78) * nz, 0, 1.3)
shadow = np.max([S(at(H, t) - H - 1.05 * t * px, 0, 0.035) for t in (2, 4, 7, 11, 16, 22, 30)], 0)
hollow = np.clip((blur(H, 14) - H) * 4.0, 0, 1) # narrow places are dark
light = (0.34 + 0.86 * sun * (1 - 0.72 * shadow)) * (1 - 0.55 * hollow)
floor = np.array([0.05, 0.36, 0.56]) * (0.80 + 0.13 * noise(5, 60, 0.7))[..., None] * (1 - 0.55 * np.maximum(shadow, hollow * 0.9))[..., None] + np.array([0.0, 0.02, 0.09])
top = C * light[..., None]; dark = np.clip(1 - light, 0, 1)[..., None]; top = top * (1 - 0.35 * dark) + np.array([0.05, 0.16, 0.42]) * 0.30 * dark # shade turns blue
out = np.where(A[..., None] > 0, top, floor); rgba = np.dstack([np.clip(out, 0, 1), A]); p = 'public/bake/coral.webp'
Image.fromarray((rgba * 255 + 0.5).astype('uint8'), 'RGBA').save(p, quality=76, method=6, alpha_quality=40, exact=True); print(os.path.getsize(p), 'covered', (A > 0).mean())
