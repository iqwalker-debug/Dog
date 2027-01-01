"""Paints the valley behind the river's start: three hillsides full of round trees, hedged fields, a winding white road and villages.
python3 tools/valley.py -> public/bake/valley.webp (4096 x 1024). valley() in src/props.js stands them up as three cards at their true distances.
Everything is drawn by code; no picture is copied. Needs numpy and Pillow."""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, SS = 4096, 1024, 2
# world x from, to; y from, to; first and last pixel row; haze at the foot and at the top; size of a tree in metres; how many trees and houses
HILLS = [
    dict(x=(-62, 66), y=(2.6, 11.0), rows=(0, 268), air=(0.02, 0.14), tree=1.15, trees=1700, homes=(12, 13), seed=5),
    dict(x=(-84, 88), y=(6.0, 19.0), rows=(268, 578), air=(0.18, 0.34), tree=1.50, trees=2300, homes=(16, 15), seed=11),
    dict(x=(-124, 128), y=(12.0, 36.0), rows=(578, 968), air=(0.40, 0.60), tree=2.05, trees=2500, homes=(18, 16), seed=23),
]
AIR = np.array([142, 196, 240], float)
FIELDS = [(124, 182, 58), (156, 200, 70), (98, 164, 58), (206, 206, 104), (84, 148, 62), (138, 190, 62), (222, 200, 120), (108, 176, 74)]
LEAF = [((22, 70, 44), (52, 122, 50), (132, 188, 62)), ((18, 62, 50), (40, 108, 60), (104, 170, 74)), ((34, 80, 36), (82, 140, 44), (178, 206, 76)), ((16, 56, 52), (34, 94, 68), (84, 150, 88))]
ODD = [((96, 62, 28), (188, 122, 40), (238, 188, 78)), ((104, 58, 84), (196, 122, 150), (244, 190, 206))]
ROOF = [(226, 104, 62), (240, 138, 76), (204, 82, 58), (232, 158, 98), (214, 118, 84), (96, 124, 168), (244, 122, 82)]


def ridge(k, x):  # height of the hill's upper edge in metres
    if k == 0: return 7.3 + 1.1 * np.sin(x * 0.085 + 0.4) + 0.7 * np.sin(x * 0.19 + 2) + 0.25 * np.sin(x * 0.43)
    if k == 1: return 13.6 + 1.9 * np.sin(x * 0.052 + 2.4) + 0.9 * np.sin(x * 0.12 + 1) + 0.3 * np.sin(x * 0.31)
    return 25.6 + 3.6 * np.sin(x * 0.031 + 0.9) + 1.7 * np.sin(x * 0.071 + 2) + 0.5 * np.sin(x * 0.2)


def noise(x, y, s):  # smooth value noise, 0..1
    x, y = np.asarray(x, float), np.asarray(y, float); i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453))[0]
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g


def paint(k, q):
    rnd = random.Random(q['seed']); (x0, x1), (y0, y1), (r0, r1) = q['x'], q['y'], q['rows']; w, h = W * SS, (r1 - r0) * SS; px = w / (x1 - x0); assert abs(px - h / (y1 - y0)) / px < 0.12, (px, h / (y1 - y0))
    py = h / (y1 - y0); X = lambda x: (x - x0) * px; Y = lambda y: (y1 - y) * py
    xs, ys = np.meshgrid(x0 + (np.arange(0, w, 2) + 1) / px, y1 - (np.arange(0, h, 2) + 1) / py); top = ridge(k, xs); foot = y0
    t = np.clip((top - ys) / (top - foot), 0, 1); far = 1 / (0.30 + 0.70 * t)  # t: 0 on the ridge, 1 at the foot; far: how much further off the upper slope lies
    u = xs * 0.11 * far ** 0.5 + 0.5 * noise(xs * 0.12, far * 2, 3); v = far * 2.6 + 0.6 * noise(xs * 0.10, far, 7) + 0.03 * xs  # places on the slope, for the fields
    d1 = np.full(xs.shape, 9.0); d2 = d1.copy(); ident = np.zeros(xs.shape); iu, iv = np.floor(u), np.floor(v); hh = lambda a, b, s: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453))[0]
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            d = np.maximum(np.abs(iu + a + 0.15 + 0.7 * hh(iu + a, iv + b, 1) - u), np.abs(iv + b + 0.15 + 0.7 * hh(iu + a, iv + b, 2) - v)); m = d < d1  # square-ish fields
            d2 = np.where(m, d1, np.minimum(d2, d)); ident = np.where(m, hh(iu + a, iv + b, 5), ident); d1 = np.where(m, d, d1)
    col = np.array(FIELDS, float)[(ident * len(FIELDS)).astype(int) % len(FIELDS)]
    rows = 0.5 + 0.5 * np.sin((u * np.cos(ident * 9) + v * np.sin(ident * 9)) * 46); col *= (0.93 + 0.10 * rows * (ident > 0.45))[..., None]  # furrows
    col *= (0.86 + 0.26 * noise(xs * 0.5, far * 9, 9))[..., None]; col = np.where((d2 - d1 < 0.05)[..., None], col * 0.62 + np.array([6, 22, 14]), col)
    img = Image.fromarray(np.clip(col, 0, 255).astype('uint8')).resize((w, h), 2); mask = Image.fromarray(((ys < top) * 255).astype('uint8')).resize((w, h), 2)
    D, A = ImageDraw.Draw(img), ImageDraw.Draw(mask)
    size = lambda yy, xx: 0.52 + 0.48 * min(1, max(0, (float(ridge(k, xx)) - yy) / (float(ridge(k, xx)) - foot)))  # things on the upper slope are smaller
    # the road: long bends that close up toward the ridge
    roads = []
    for a, amp, ph in ((-0.16, 9, 0.4), (0.30, 7, 2.2), (0.02, 12, 4.0))[:3 if k else 2]:
        mid = (x0 + x1) / 2 + a * (x1 - x0); pts = []
        for i in range(241):
            s = i / 240; xx = mid + amp * (1.15 - 0.8 * s) * math.sin(ph + 9.5 * s) + 7 * (s - 0.5); R = float(ridge(k, xx)); yy = foot + (R - foot) * (1 - (1 - s) ** 1.25) * 0.995; pts.append((xx, yy))
        roads.append(pts)
        for wide, tone in ((0.95, (86, 118, 74)), (0.70, (255, 250, 232))):
            for p, n in zip(pts, pts[1:]): z = size(p[1], p[0]) * wide * (0.6 if k == 0 else 0.8 if k == 1 else 1.05); D.line([X(p[0]), Y(p[1]), X(n[0]), Y(n[1])], fill=tone, width=max(2, int(z * px * 0.5))); r = z * px * 0.25; D.ellipse([X(p[0]) - r, Y(p[1]) - r, X(p[0]) + r, Y(p[1]) + r], fill=tone)
    road = np.array([p for r in roads for p in r]); near_road = lambda x, y, d: bool((np.hypot(road[:, 0] - x, (road[:, 1] - y) * 1.6) < d).any())
    things = []  # (y of the foot, draw)
    def tree(x, y, s, odd=False, tall=False):
        lo, mid, hi = rnd.choice(ODD) if odd else rnd.choice(LEAF); j = [rnd.random() for _ in range(24)]
        def go():
            r = s * px * 0.5; cx, cy = X(x), Y(y) - r * (1.35 if tall else 0.8); e = lambda a, b, ra, rb, c: (D.ellipse([a - ra, b - rb, a + ra, b + rb], fill=c), A.ellipse([a - ra, b - rb, a + ra, b + rb], fill=255))
            D.ellipse([cx - r * 0.7, Y(y) - r * 0.22, cx + r * 1.7, Y(y) + r * 0.26], fill=(34, 82, 62))  # its shadow
            if tall: e(cx, cy, r * 0.42, r * 1.5, lo); e(cx - r * 0.10, cy - r * 0.12, r * 0.27, r * 1.25, mid); e(cx - r * 0.18, cy - r * 0.4, r * 0.11, r * 0.8, hi); return
            e(cx, cy, r, r * 0.86, lo)
            for i in range(5): a = i * 1.257 + j[i]; e(cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.50, r * (0.36 + 0.2 * j[i + 5]), r * (0.32 + 0.16 * j[i + 5]), lo)
            for i in range(5): a = 2.5 + i * 0.75 + j[i + 10] * 0.6; e(cx + math.cos(a) * r * 0.46 - r * 0.10, cy + math.sin(a) * r * 0.44 - r * 0.10, r * (0.26 + 0.16 * j[i + 5]), r * 0.27, mid)
            for i in range(5): a = 3.3 + i * 0.42 + j[i + 15] * 0.5; q_ = 0.35 + 0.35 * j[i + 12]; e(cx + math.cos(a) * r * q_ - r * 0.12, cy + math.sin(a) * r * q_ - r * 0.16, r * (0.10 + 0.13 * j[i + 7]), r * (0.09 + 0.09 * j[i + 7]), hi)
        things.append((y, go))
    def home(x, y, s, kind=0):
        roof = rnd.choice(ROOF); wall = rnd.choice([(255, 246, 226), (250, 232, 200), (242, 240, 236)]); flip = rnd.random() < 0.5; long = 0.9 + rnd.random() * 0.8
        def go():
            u_ = s * px; cx, cy = X(x), Y(y); b, l, hh_ = u_ * 0.42, u_ * long * 0.62, u_ * 0.42; m = -1 if flip else 1; P = lambda *c: [(cx + m * a, cy - q_) for a, q_ in c]
            both = lambda c, f: (D.polygon(c, fill=f), A.polygon(c, fill=255)); shade = tuple(int(c * f) for c, f in zip(wall, (0.66, 0.72, 0.88))); dark = tuple(int(c * f) for c, f in zip(roof, (0.70, 0.66, 0.78)))
            D.ellipse([cx - u_ * 0.6, cy - u_ * 0.10, cx + u_ * 1.1, cy + u_ * 0.16], fill=(42, 92, 66))
            if kind: both(P((-b * 1.5, 0), (-b * 0.7, 0), (-b * 0.7, hh_ * 2.7), (-b * 1.5, hh_ * 2.7)), wall); both(P((-b * 1.65, hh_ * 2.6), (-b * 0.55, hh_ * 2.6), (-b * 1.1, hh_ * 4.0)), roof)
            both(P((-b, 0), (0, 0), (0, hh_), (-b, hh_)), shade); both(P((-b, hh_), (0, hh_), (-b * 0.5, hh_ * 1.75)), shade)  # gable
            both(P((0, 0), (l, 0), (l, hh_), (0, hh_)), wall); o = u_ * 0.05; both(P((-b * 0.5, hh_ * 1.82), (l - b * 0.5, hh_ * 1.82), (l + o, hh_ * 0.94), (o * 0.6, hh_ * 0.94)), roof); both(P((-b * 0.5, hh_ * 1.82), (o * 0.6, hh_ * 0.94), (-b * 0.04, hh_ * 0.98), (-b * 0.56, hh_ * 1.70)), dark)
            for i in range(2 + (long > 1.3)): a = l * (0.16 + 0.32 * i); both(P((a, hh_ * 0.30), (a + l * 0.13, hh_ * 0.30), (a + l * 0.13, hh_ * 0.70), (a, hh_ * 0.70)), (92, 118, 150))
        things.append((y, go))
    T = q['tree']; spots = []
    n, each = q['homes']
    for g in range(n):  # villages by the road, each a different size
        cx, cy = roads[g % len(roads)][rnd.randrange(20, 215)] if g % 3 else (x0 + (g + 0.5 + rnd.random() * 0.4) / n * (x1 - x0), None)
        if cy is None: R = float(ridge(k, cx)); cy = foot + (R - foot) * (0.25 + 0.65 * rnd.random())
        for i in range(max(3, int(each * (0.3 + rnd.random())))):
            x = cx + rnd.gauss(0, 1) * T * 3.4; R = float(ridge(k, x)); y = min(cy + rnd.gauss(0, 1) * T * 0.75, R - 0.1); s = T * 1.15 * size(y, x)
            if y < foot or near_road(x, y, s * 0.6) or any(abs(x - a) < s * 1.15 and abs(y - b) < s * 0.42 for a, b in spots): continue
            spots.append((x, y)); home(x, y, s, int(i == 0 and g % 3 == 0))
    count = 0
    while count < q['trees']:  # round trees in groups, thick in the hollows and along the hedges
        x = x0 + rnd.random() * (x1 - x0); R = float(ridge(k, x)); s_ = rnd.random() ** 1.3; y = R - s_ * (R - foot); f = 1 / (0.30 + 0.70 * s_); c = int(min(max((x - x0) * px / 2, 0), xs.shape[1] - 1)); rr = int(min(max((y1 - y) * py / 2, 0), xs.shape[0] - 1))
        wood = float(noise(x * 0.16, f * 2.4, 13)); hedge = d2[rr, c] - d1[rr, c] < 0.07; count += 0.12
        if not (wood > 0.60 or (hedge and rnd.random() < 0.9) or rnd.random() < 0.025): continue
        s = T * size(y, x) * (0.62 + 0.55 * rnd.random()) * (1 if wood > 0.60 else 0.72)
        if near_road(x, y, s * 0.55) or any(abs(x - a) < s * 0.8 and -s * 0.75 < b - y < s * 0.3 for a, b in spots): continue
        tree(x, y, s, rnd.random() < 0.035, rnd.random() < 0.06); count += 1
    x = x0
    while x < x1:  # the ridge is a line of crowns with gaps
        if noise(x * 0.13, 4, 17) > 0.36: tree(x, float(ridge(k, x)) - 0.08, T * 0.56 * (0.7 + 0.8 * rnd.random()), False, rnd.random() < 0.10)
        x += T * (0.18 + 0.4 * rnd.random())
    for _, go in sorted(things, key=lambda a: -a[0]): go()
    # blue air, thicker on the upper slope; a breath of mist where the hill goes down behind the nearer one
    col = np.asarray(img.resize((w // SS, h // SS), Image.LANCZOS), float); al = np.asarray(mask.resize((w // SS, h // SS), Image.LANCZOS), float)
    yy = y1 - (np.arange(h // SS) + 0.5) / (py / SS); R = ridge(k, x0 + (np.arange(w // SS) + 0.5) / (px / SS)); s = np.clip((R[None] - yy[:, None]) / (R[None] - foot), 0, 1); a = q['air'][0] + (q['air'][1] - q['air'][0]) * (1 - s) ** 0.8 + 0.16 * np.clip((s - 0.62) / 0.38, 0, 1) * (k > 0)
    col = col * (1 - a[..., None]) + AIR * a[..., None]
    fill = np.asarray(Image.fromarray(np.clip(col * (al[..., None] > 200), 0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(14)), float); cov = np.asarray(Image.fromarray(((al > 200) * 255).astype('uint8')).filter(ImageFilter.BoxBlur(14)), float)[..., None] / 255
    edge = np.where(cov > 0.02, fill / np.maximum(cov, 0.02), AIR); m = np.clip(al / 255, 0, 1)[..., None]; col = np.where(al[..., None] > 200, col, np.clip(edge, 0, 255) * (1 - m) + col * m)  # no black under the cut edge
    return np.dstack([np.clip(col, 0, 255), al]).astype('uint8')


if __name__ == '__main__':
    out = np.zeros((H, W, 4), 'uint8')
    for k, q in enumerate(HILLS): out[q['rows'][0]:q['rows'][1]] = paint(k, q); print('hill', k, flush=True)
    path = os.path.join(os.path.dirname(__file__), '..', 'public', 'bake', 'valley.webp'); im = Image.fromarray(out); im.save(path, quality=82, method=6, exact=True); print(os.path.getsize(path) // 1024, 'KB')
    if len(sys.argv) > 1: im.save(sys.argv[1])
