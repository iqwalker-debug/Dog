# Golden River reef: one 512 px picture that tiles every 5 m. red = coral heads seen from above, green = foam lace (0.5 = thread edge), blue = sunlight on the heads (0.5 = flat).
# Run: python3 tools/reef_bake.py public  -> bake/reef.webp (numpy and Pillow only)
import sys, os
import numpy as np
from PIL import Image
N = 512; r = np.random.default_rng(4); y, x = np.mgrid[0:N, 0:N] / N
def noise(f, seed): # value noise that repeats with the picture, f cells across
    g = np.random.default_rng(seed).random((f, f)); a, b = x * f, y * f; i, j = a.astype(int), b.astype(int); u, v = a - i, b - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); G = lambda p, q: g[p % f, q % f]
    return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v
def cells(f, seed, wx=0, wy=0): # distance to the nearest and second nearest of f x f jittered points, and the nearest one's number
    g = np.random.default_rng(seed).random((f, f, 3)); a, b = (x + wx) * f, (y + wy) * f; i, j = np.floor(a).astype(int), np.floor(b).astype(int); d1 = np.full(x.shape, 9.0); d2 = d1.copy(); k = d1.copy()
    for di in range(-2, 3):
        for dj in range(-2, 3):
            q = g[(i + di) % f, (j + dj) % f]; d = np.hypot(i + di + q[..., 0] - a, j + dj + q[..., 1] - b); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); k = np.where(near, q[..., 2], k); d1 = np.where(near, d, d1)
    return d1, d2, k
S = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
wx, wy = 0.03 * (noise(9, 1) - 0.5), 0.03 * (noise(9, 2) - 0.5)
coral = np.zeros((N, N))
for f, amp, seed in ((9, 0.62, 3), (22, 0.55, 5), (48, 0.40, 7)): # heads on heads: round tops, dark cracks between
    d1, d2, k = cells(f, seed, wx, wy); coral = np.maximum(coral * (0.72 + 0.28 * S(d2 - d1, 0, 0.25)), (S(d2 - d1, 0.0, 0.35) * (1 - 0.55 * d1)) * (0.45 + 0.55 * k) * (amp + 0.45))
coral = np.clip(coral * 0.9 + 0.22 * (noise(30, 9) - 0.5), 0, 1)
wx, wy = 0.055 * (noise(6, 11) - 0.5) + 0.02 * (noise(17, 12) - 0.5), 0.055 * (noise(6, 13) - 0.5) + 0.02 * (noise(17, 14) - 0.5)
lace = np.zeros((N, N))
for f, w, seed in ((8, 0.10, 15), (17, 0.15, 17)): d1, d2, _ = cells(f, seed, wx, wy); lace = np.maximum(lace, 1 - (d2 - d1) / w * 0.5) # threads where two cells meet: a net of torn holes
lace = np.clip(lace * (0.72 + 0.5 * noise(7, 19)), 0, 1)
LX, LY = 0.75, 0.66 # toward the sun in the picture: +x, and down the rows (the game's -z)
at = lambda h, t: np.roll(h, (-int(round(t * LY)), -int(round(t * LX))), (0, 1)) # the height t pixels nearer the sun
face = 2.6 * (coral - at(coral, 3)) + 1.6 * (coral - at(coral, 9)); block = np.max([S(at(coral, t) - coral - 0.012 * t, 0, 0.12) for t in (3, 5, 8, 12, 17)], 0) # sides that face the sun, and the shadow of the head before them
shade = np.clip(0.5 + 0.55 * face - 0.34 * block + 0.12 * (noise(90, 21) - 0.5), 0, 1)
im = Image.fromarray((np.dstack([coral, lace, shade]) * 255 + 0.5).astype('uint8')); p = sys.argv[1] + '/bake/reef.webp'; im.save(p, lossless=False, quality=88, method=6); print(os.path.getsize(p), coral.mean(), lace.mean(), shade.mean())
