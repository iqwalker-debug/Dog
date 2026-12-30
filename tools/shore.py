# Golden River: gives the far shore its built edge. Paints over the two shore strips of horizon.webp (tools/blender/river_backdrop.py):
# terraced quay walls with arches, stairs, boats and planting where bare cliffs stood, a gate tower on either side of the open water, clear arches under the bridge.
# Run once on a fresh picture: python3 tools/shore.py IN.webp public/bake/horizon.webp
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw
K = 4 # drawn four times as large, then made small
full = Image.open(sys.argv[1]).convert('RGBA')
def mix(a, b, k): return tuple(a[i] * (1 - k) + b[i] * k for i in range(3))

def strip(top, rows, wide, air, paint):
    k = 2048 / wide * K; im = Image.new('RGBA', (2048 * K, rows * K), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    tone = lambda c: tuple(int(v) for v in mix(c, (150, 186, 222), air)) + (255,)
    at = lambda x, z: ((x + wide / 2) * k, rows * K - (z + 1) * k)
    paint(lambda c, *p: d.polygon([at(*q) for q in p], fill=tone(c)), lambda c, x, z, r, q=1: d.ellipse([*at(x - r, z + r * q), *at(x + r, z - r * q)], fill=tone(c)))
    s = im.resize((2048, rows), Image.LANCZOS); full.alpha_composite(s, (0, top))

SUN, MID, SHADE, DARK, EDGE = (236, 214, 170), (212, 184, 138), (128, 122, 134), (46, 58, 86), (255, 242, 212)
LEAF = ((26, 74, 54), (44, 112, 56), (104, 158, 70)); TILE = ((226, 98, 58), (158, 58, 50))

def arch(poly, x, w, z, h, c): # an opening with a round head
    r = w / 2; poly(c, (x - r, z), *[(x + r * math.cos(a), z + h - r + r * math.sin(a)) for a in np.linspace(math.pi, 0, 14)], (x + r, z))
def green(ball, r, x, z, s): # one shrub of loose leaf clumps: dark below, a lit crown on the sunny right
    for k, n, size, dx, dz in ((0, 16, 0.42, 0, -0.1), (1, 16, 0.30, 0.10, 0.12), (2, 9, 0.17, 0.30, 0.38)):
        for _ in range(n): a, q = r.uniform(0, 6.28), s * r.random() ** 0.5 * (0.95 - 0.25 * k); ball(LEAF[k], x + dx * s + math.cos(a) * q * 1.15, z + dz * s + math.sin(a) * q * 0.72, s * size * r.uniform(0.6, 1.2))
def wall(poly, ball, r, x0, x1, h, pitch, base): # a retaining wall from the quay up to h, with a row of deep arches between piers
    poly(MID, (x0, 0), (x1, 0), (x1, h), (x0, h))
    for _ in range(int((x1 - x0) * h * 0.9)): # single stones, lighter and darker
        x, z, w = r.uniform(x0, x1 - 0.8), base + int(r.uniform(0, (h - base) / 0.45)) * 0.45, r.uniform(0.5, 0.9); poly(r.choice((SUN, SUN, (190, 160, 122))), (x, z), (x + w, z), (x + w, z + 0.38), (x, z + 0.38))
    n = max(1, round((x1 - x0) / pitch)); w = (x1 - x0) / n
    for i in range(n):
        x = x0 + (i + 0.5) * w; a = w * 0.56; top = (h - base) * 0.74
        arch(poly, x, a + 0.7, base, top + 0.35, EDGE); arch(poly, x, a, base, top, SHADE); arch(poly, x + a * 0.10, a * 0.80, base, top * 0.93, DARK) # ring of cut stones, lit reveal, dark inside
        if i % 3 == 1: poly((60, 128, 140), (x - a * 0.36, base), (x + a * 0.36, base), (x + a * 0.36, base + top * 0.5), (x - a * 0.36, base + top * 0.5)) # a boat shed's blue door
        poly(SHADE, (x - w / 2 - 0.42, 0), (x - w / 2, 0), (x - w / 2, h), (x - w / 2 - 0.42, h)); poly(SUN, (x - w / 2, 0), (x - w / 2 + 0.36, 0), (x - w / 2 + 0.36, h), (x - w / 2, h)) # pier: shade side, sun side
    poly(SHADE, (x0, h - 0.42), (x1, h - 0.42), (x1, h - 0.2), (x0, h - 0.2)); poly(EDGE, (x0 - 0.25, h - 0.2), (x1 + 0.25, h - 0.2), (x1 + 0.25, h + 0.3), (x0 - 0.25, h + 0.3)) # cornice and its shadow
    x = x0 + 0.4
    while x < x1: # shrubs along the top, vines that hang down between the arches
        s = r.uniform(0.35, 1.5) ** 1.3; green(ball, r, x, h + 0.2 + s * 0.4, s)
        if r.random() < 0.34:
            for j in range(int(r.uniform(2, 6))): green(ball, r, x + r.uniform(-0.25, 0.25), h - 0.1 - j * 0.42, 0.42 - j * 0.045)
        x += s * r.uniform(0.7, 1.6) + (r.uniform(0.6, 2.2) if r.random() < 0.18 else 0)
def quay(poly, ball, r, x0, x1, h): # the landing at the water: a pale edge, a wall in shade, steps down, boats
    poly(SHADE, (x0, -1), (x1, -1), (x1, h), (x0, h)); poly(EDGE, (x0, h - 0.22), (x1, h - 0.22), (x1, h + 0.12), (x0, h + 0.12)); poly((70, 84, 96), (x0, -1), (x1, -1), (x1, 0.25), (x0, 0.25))
    x = x0 + r.uniform(3, 6)
    while x < x1 - 4:
        if r.random() < 0.5: c = r.choice(((232, 240, 240), (206, 84, 62), (58, 138, 160))); poly(c, (x, 0.75), (x + 3.0, 0.75), (x + 2.5, 0.0), (x + 0.4, 0.0)); poly((92, 62, 48), (x + 0.2, 0.75), (x + 2.8, 0.75), (x + 2.6, 0.55), (x + 0.4, 0.55)); poly((120, 92, 70), (x + 1.3, 0.75), (x + 1.45, 0.75), (x + 1.45, 3.1), (x + 1.3, 3.1))
        else:
            for j in range(6): z = h - 0.1 - j * 0.32; poly(MID, (x + j * 0.42, -0.4), (x + j * 0.42 + 0.42, -0.4), (x + j * 0.42 + 0.42, z), (x + j * 0.42, z)); poly(EDGE, (x + j * 0.42, z - 0.14), (x + j * 0.42 + 0.42, z - 0.14), (x + j * 0.42 + 0.42, z), (x + j * 0.42, z))
        x += r.uniform(6, 12)
def stair(poly, x, h0, h1, way): # a flight up the face of the wall
    n = 9; L = (h1 - h0) * 1.25; step = L / n; q = lambda i: x + way * i * step
    for i in range(n): a, b, z = q(i), q(i + 1), h0 + (i + 1) * (h1 - h0) / n; poly(MID, (a, h0), (b, h0), (b, z), (a, z)); poly(EDGE, (a, z - 0.2), (b, z - 0.2), (b, z), (a, z))
    poly(SHADE, (q(0), h0 + 0.9), (q(n), h1 + 0.9), (q(n), h1 + 1.12), (q(0), h0 + 1.12))
def tower(poly, x, w, h): # a round gate tower with a tiled hat
    for a, b, c in ((-1, -0.45, SHADE), (-0.45, 0.25, MID), (0.25, 1, SUN)): poly(c, (x + a * w, -1), (x + b * w, -1), (x + b * w, h), (x + a * w, h))
    for z in np.arange(1.2, h - 1, 1.1): poly((186, 158, 124), (x - w * 0.4, z), (x + w * 0.9, z), (x + w * 0.9, z + 0.12), (x - w * 0.4, z + 0.12))
    for z in (h * 0.45, h * 0.78): arch(poly, x + w * 0.1, w * 0.42, z, w * 0.8, DARK)
    poly(SHADE, (x - w * 1.15, h - 0.5), (x + w * 1.15, h - 0.5), (x + w * 1.15, h - 0.2), (x - w * 1.15, h - 0.2)); poly(EDGE, (x - w * 1.2, h - 0.2), (x + w * 1.2, h - 0.2), (x + w * 1.2, h + 0.4), (x - w * 1.2, h + 0.4))
    poly(TILE[0], (x - w * 1.35, h + 0.4), (x + w * 1.35, h + 0.4), (x, h + 0.4 + w * 2.1)); poly(TILE[1], (x - w * 1.35, h + 0.4), (x - w * 0.2, h + 0.4), (x, h + 0.4 + w * 2.1))

def near(poly, ball):
    r = random.Random(5)
    for x0, x1, h in ((-81, -70, 3.8), (-70, -58, 6.0), (-58, -46, 4.8), (-46, -35, 6.6), (-35, -21, 3.3), (-21, -8.6, 7.2), (-8.6, -4, 5.6), (17.5, 30, 6.0), (30, 41, 3.4), (41, 58, 5.8), (58, 81, 4.4)): wall(poly, ball, r, x0, x1, h, 3.6, 1.7)
    for x, h, way in ((-57, 4.8, 1), (-34, 3.3, 1), (-9.2, 7.2, -1), (29, 6.0, -1), (59, 4.4, 1)): stair(poly, x, 1.7, h, way)
    quay(poly, ball, r, -81, -3.2, 1.7); quay(poly, ball, r, 16.6, 81, 1.7)
    tower(poly, -3.4, 1.7, 11.5); tower(poly, 17.0, 1.7, 11.0)
    for x in (-5.8, 19.6): green(ball, r, x, 2.2, 1.0)
def far(poly, ball):
    r = random.Random(9); y = 6.2 # the deck of the bridge
    for x0, x1, h in ((-101, -84, 4.4), (-84, -62, 5.4), (-62, -48, 4.6), (-48, -34, 5.4), (46, 62, 5.2), (62, 80, 5.8), (80, 101, 4.8)): wall(poly, ball, r, x0, x1, h, 4.6, 1.4)
    quay(poly, ball, r, -101, -34, 1.4); quay(poly, ball, r, 46, 101, 1.4)
    for i in range(8): # through each arch: more river, a wooded bank, its own shaded vault
        x = -34 + 10 * i + 5; arch(poly, x, 7.9, -1, 6.3, EDGE); arch(poly, x, 7.3, -1, 5.95, SHADE)
        a = lambda c, z1: arch(poly, x + 0.45, 6.3, -1, z1, c); a((150, 200, 226), 5.7)
        for q in np.arange(-2.4, 2.9, 0.75): h = r.uniform(1.5, 2.6); ball(LEAF[r.randrange(0, 2)], x + 0.45 + q, h, 0.75)
        poly((58, 122, 92), (x - 2.7, 0.4), (x + 3.6, 0.4), (x + 3.6, 2), (x - 2.7, 2)); poly((40, 140, 176), (x - 2.7, -1), (x + 3.6, -1), (x + 3.6, 0.7), (x - 2.7, 0.7)); poly((190, 232, 240), (x - 1.8, 0.2), (x + 1.6, 0.2), (x + 1.2, 0.34), (x - 1.4, 0.34))
        poly(SHADE, (x - 5.35, -1), (x - 4.75, -1), (x - 4.75, y - 0.3), (x - 5.35, y - 0.3)); poly(SUN, (x - 4.75, -1), (x - 4.2, -1), (x - 4.2, y - 0.3), (x - 4.75, y - 0.3)) # pier
        if i % 2: green(ball, r, x - 4.7, y - 0.4, 0.6); green(ball, r, x - 4.6, y - 1.2, 0.45)
strip(1024, 384, 160, 0.16, near); strip(1408, 256, 200, 0.38, far)
full.save(sys.argv[2], quality=88, method=6, exact=True)
