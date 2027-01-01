# Golden River: gives the far shore its built edge. Paints over the two shore strips of horizon.webp (tools/blender/river_backdrop.py):
# terraced quay walls with arches, stairs, boats and planting where bare cliffs stood, a gate tower on either side of the open water, clear arches under the bridge.
# Run once on a fresh picture: python3 tools/shore.py IN.webp public/bake/horizon.webp
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw
K = 4 # drawn four times as large, then made small
full = Image.open(sys.argv[1]).convert('RGBA')
HILL = np.asarray(full)[1024:1408].astype(float); BARE = (HILL[..., 3] < 250) | (HILL[..., 0] > HILL[..., 1] * 1.02) | ((HILL[..., 2] > HILL[..., 1] * 1.12) & (HILL[..., 1] > 95)) # BARE: sky, walls and roofs
page = None # the wooded hill of the near strip: its leaves dress the trees on the quay; page = (picture, pixels per metre, place of a point, haze) of the strip being drawn
def mix(a, b, k): return tuple(a[i] * (1 - k) + b[i] * k for i in range(3))

def strip(top, rows, wide, air, paint):
    global page
    k = 2048 / wide * K; im = Image.new('RGBA', (2048 * K, rows * K), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    tone = lambda c: tuple(int(v) for v in mix(c, (150, 186, 222), air)) + (255,)
    at = lambda x, z: ((x + wide / 2) * k, rows * K - (z + 1) * k)
    page = (im, k, at, air)
    paint(lambda c, *p: d.polygon([at(*q) for q in p], fill=tone(c)), lambda c, x, z, r, q=1: d.ellipse([*at(x - r, z + r * q), *at(x + r, z - r * q)], fill=tone(c)))
    s = np.asarray(im.resize((2048, rows), Image.LANCZOS)).astype(float) # then weather over all of it: slow patches of light and damp, darker and bluer toward the water
    g = np.random.default_rng(top); wash = sum(np.asarray(Image.fromarray(g.random((rows // q + 2, 2048 // q + 2)).astype('float32')).resize((2048, rows), Image.BICUBIC)) * w for q, w in ((90, 0.5), (34, 0.3), (9, 0.2))) - 0.5
    z = ((rows - np.arange(rows)) / rows * (rows * K / k) - 1)[:, None]; low = np.clip(1 - z / 4.5, 0, 1) * 0.20; m = 1 + wash * 0.62 - low
    s[..., 0] *= m - low * 0.25; s[..., 1] *= m; s[..., 2] *= m + low * 0.45
    full.alpha_composite(Image.fromarray(np.clip(s, 0, 255).astype('uint8')), (0, top))

SUN, MID, SHADE, DARK, EDGE, DAMP = (222, 202, 172), (188, 168, 142), (112, 112, 134), (40, 54, 84), (238, 226, 202), (142, 132, 122)
LEAF = ((18, 66, 50), (40, 106, 52), (100, 158, 62)); TILE = ((226, 98, 58), (158, 58, 50))

def arch(poly, x, w, z, h, c): # an opening with a round head
    r = w / 2; poly(c, (x - r, z), *[(x + r * math.cos(a), z + h - r + r * math.sin(a)) for a in np.linspace(math.pi, 0, 14)], (x + r, z))
def leafy(r, x, z, lobes, light=1.0): # a crown of real leaves: a piece of the hill, cut out along ragged lobes [dx, dz, radius x, radius z], each lobe lit from the upper right and dark underneath
    im, k, at, air = page; x0, x1 = min(a - p for a, b, p, q in lobes) - 0.3, max(a + p for a, b, p, q in lobes) + 0.3; z0, z1 = min(b - q for a, b, p, q in lobes) - 0.3, max(b + q for a, b, p, q in lobes) + 0.3; w, h = int((x1 - x0) * k), int((z1 - z0) * k)
    zoom = 2.6; cw, ch = min(int(w / zoom) + 2, 300), min(int(h / zoom) + 2, 120)
    j, i = min(((r.randrange(40, 340 - ch), r.randrange(0, 2048 - cw)) for _ in range(60)), key=lambda q: BARE[q[0]:q[0] + ch:3, q[1]:q[1] + cw:3].mean()); cut = HILL[j:j + ch, i:i + cw, :3].copy(); bad = BARE[j:j + ch, i:i + cw]; cut[bad] = cut[~bad][np.arange(bad.sum()) % max((~bad).sum(), 1)] # the greenest of 60 pieces
    leaf = np.asarray(Image.fromarray(cut.astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float); g = np.random.default_rng(int(r.random() * 1e9)); rough = lambda q: np.asarray(Image.fromarray(g.random((h // q + 3, w // q + 3)).astype('float32')).resize((w, h), Image.BICUBIC)) - 0.5
    X, Z = np.meshgrid(x0 + (np.arange(w) + 0.5) / k, z1 - (np.arange(h) + 0.5) / k); wob = rough(max(int(0.55 * k), 2)) * 0.55 + rough(max(int(0.20 * k), 2)) * 0.45; hit = np.zeros((h, w)); lit = np.zeros((h, w))
    for a, b, p, q in lobes: u, v = (X - a) / p, (Z - b) / q; d = np.hypot(u, v) + wob; m = d < 0.92; lit = np.where(m, 0.72 + 0.34 * u + 0.52 * v + wob * 0.35, lit); hit = np.maximum(hit, m)
    tone = np.where(lit > 0.95, 1.55, np.where(lit > 0.55, 1.12, 0.62)) * 0.55 + np.clip(0.5 + lit * 0.62, 0.45, 1.6) * 0.45; rgb = leaf * (tone * light)[..., None] * np.array([1.06, 1.0, 0.84]) + np.clip(tone - 1.05, 0, 1)[..., None] * np.array([46, 40, 0]) + np.clip(0.9 - tone, 0, 1)[..., None] * np.array([0, 8, 34])
    rgb = np.clip(rgb, 0, 255) * (1.13 - air * 0.55) + np.array([150, 186, 222]) * (air * 0.55 - 0.13)
    px, py = at(x + x0, z + z1); im.alpha_composite(Image.fromarray(np.dstack([np.clip(rgb, 0, 255), hit * 255]).astype('uint8')), (max(int(px), 0), max(int(py), 0))) if px > 0 and px + w < im.width else None
def green(ball, r, x, z, s): # one shrub
    leafy(r, x, z, [(r.uniform(-0.7, 0.7) * s, r.uniform(-0.25, 0.35) * s, s * r.uniform(0.45, 0.75), s * r.uniform(0.35, 0.6)) for _ in range(4)])
def ivy(ball, r, x, z, w, h): # a curtain of leaves on the stone: wide on top, ragged tails below
    n = max(3, int(w * 1.6)); lobes = []
    for i in range(n): u = (i + 0.5) / n * 2 - 1; L = h * r.uniform(0.35, 1.0) * (1 - 0.35 * abs(u)); lobes += [(u * w / 2, -q * L, w / n * r.uniform(0.55, 0.9) * (1.15 - 0.6 * q), max(L * 0.24, 0.25)) for q in (0.9, 0.62, 0.34, 0.06)]
    leafy(r, x, z, lobes, 0.92)
def tree(poly, ball, r, x, z, h): # a tree on the quay in front of the wall: trunk, two boughs, a crown of ragged lobes with gaps of sky
    s = h * 0.27; t = h * 0.030; poly((74, 58, 52), (x - t * 1.5, z), (x + t * 1.5, z), (x + t, z + h * 0.62), (x - t, z + h * 0.62)); poly((140, 108, 80), (x + t * 0.3, z), (x + t * 1.5, z), (x + t, z + h * 0.62), (x + t * 0.2, z + h * 0.62))
    if r.random() < 0.22: leafy(r, x, z, [(r.uniform(-0.03, 0.03) * h, h * (0.22 + 0.17 * i), h * (0.17 - 0.028 * i) * r.uniform(0.8, 1.15), h * 0.17) for i in range(6)], 0.86); return # a cypress
    poly((74, 58, 52), (x - t, z + h * 0.38), (x + t, z + h * 0.34), (x + h * 0.20, z + h * 0.62), (x + h * 0.17, z + h * 0.64)); poly((74, 58, 52), (x - t, z + h * 0.34), (x + t, z + h * 0.40), (x - h * 0.15, z + h * 0.60), (x - h * 0.18, z + h * 0.58))
    lean = r.uniform(-0.10, 0.10) * h; leafy(r, x, z, sorted([(lean * b + r.uniform(-0.36, 0.36) * h * (1.25 - b), h * b, h * r.uniform(0.11, 0.21), h * r.uniform(0.08, 0.14)) for b in [r.uniform(0.46, 0.96) for _ in range(9)]], key=lambda q: q[1]))
def wall(poly, ball, r, x0, x1, h, pitch, base): # a retaining wall from the quay up to h, with a row of deep arches between piers
    poly(MID, (x0, 0), (x1, 0), (x1, h), (x0, h))
    for _ in range(int((x1 - x0) * h * 0.9)): # single stones, lighter and darker
        x, z, w = r.uniform(x0, x1 - 0.8), base + int(r.uniform(0, (h - base) / 0.45)) * 0.45, r.uniform(0.5, 0.9); poly(r.choice((SUN, SUN, (190, 160, 122))), (x, z), (x + w, z), (x + w, z + 0.38), (x, z + 0.38))
    for _ in range(int((x1 - x0) * 0.9)): # rain stains from the cornice down
        x, L, w = r.uniform(x0 + 0.3, x1 - 0.6), r.uniform(0.25, 0.75) * (h - base), r.uniform(0.12, 0.45); poly(DAMP, (x, h), (x + w, h), (x + w * 0.65, h - L), (x + w * 0.35, h - L))
    n = max(1, round((x1 - x0) / pitch)); w = (x1 - x0) / n
    for i in range(n):
        x = x0 + (i + 0.5) * w; a = w * 0.56; top = (h - base) * 0.74
        arch(poly, x - 0.10, a + 1.0, base, top + 0.34, SHADE); arch(poly, x, a + 0.7, base, top + 0.35, EDGE); arch(poly, x, a, base, top, SHADE); arch(poly, x + a * 0.10, a * 0.80, base, top * 0.93, DARK) # ring of cut stones, lit reveal, dark inside
        if i % 3 == 1: poly((60, 128, 140), (x - a * 0.36, base), (x + a * 0.36, base), (x + a * 0.36, base + top * 0.5), (x - a * 0.36, base + top * 0.5)) # a boat shed's blue door
        poly(SHADE, (x - w / 2 - 0.42, 0), (x - w / 2, 0), (x - w / 2, h), (x - w / 2 - 0.42, h)); poly(SUN, (x - w / 2, 0), (x - w / 2 + 0.36, 0), (x - w / 2 + 0.36, h), (x - w / 2, h)) # pier: shade side, sun side
    poly(SHADE, (x0, h - 0.75), (x1, h - 0.75), (x1, h - 0.2), (x0, h - 0.2)); poly(EDGE, (x0 - 0.25, h - 0.2), (x1 + 0.25, h - 0.2), (x1 + 0.25, h + 0.3), (x0 - 0.25, h + 0.3)) # cornice and its shadow
    x = x0 + r.uniform(0, 3)
    while x < x1 - 1: w = r.uniform(1.4, 4.2); ivy(ball, r, min(x + w / 2, x1 - w / 2), h + 0.25, w, r.uniform(0.35, 0.95) * (h - base * 0.6)); x += w + r.uniform(0.8, 5.5)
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
def grove(poly, ball, r, x0, x1, z, h): # trees and bushes along the quay, in loose groups
    x = x0 + r.uniform(1, 4)
    while x < x1 - 1:
        for _ in range(r.choice((1, 1, 2))): q = h * r.uniform(0.6, 1.45); tree(poly, ball, r, x, z, q); x += q * 0.36
        green(ball, r, x, z + 0.35, r.uniform(0.5, 0.9)); x += r.uniform(5, 14)
def stair(poly, x, h0, h1, way): # a flight up the face of the wall
    n = 9; L = (h1 - h0) * 1.25; step = L / n; q = lambda i: x + way * i * step
    for i in range(n): a, b, z = q(i), q(i + 1), h0 + (i + 1) * (h1 - h0) / n; poly(MID, (a, h0), (b, h0), (b, z), (a, z)); poly(EDGE, (a, z - 0.2), (b, z - 0.2), (b, z), (a, z))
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
    grove(poly, ball, r, -80, -8, 1.8, 5.6); grove(poly, ball, r, 21, 80, 1.8, 5.6)
    tower(poly, -3.4, 1.7, 11.5); tower(poly, 17.0, 1.7, 11.0); ivy(ball, r, -4.2, 7.5, 1.7, 6.5); ivy(ball, r, 16.3, 5.5, 1.6, 4.5); ivy(ball, r, 18.0, 10.6, 1.1, 3.2)
    tree(poly, ball, r, -6.4, 1.8, 6.4); tree(poly, ball, r, 20.0, 1.8, 5.8)
    for x in (-5.8, 19.6): green(ball, r, x, 2.2, 1.0)
def far(poly, ball):
    r = random.Random(9); y = 6.2 # the deck of the bridge
    for x0, x1, h in ((-101, -84, 4.4), (-84, -62, 5.4), (-62, -48, 4.6), (-48, -34, 5.4), (46, 62, 5.2), (62, 80, 5.8), (80, 101, 4.8)): wall(poly, ball, r, x0, x1, h, 4.6, 1.4)
    quay(poly, ball, r, -101, -34, 1.4); quay(poly, ball, r, 46, 101, 1.4); grove(poly, ball, r, -100, -36, 1.5, 5.0); grove(poly, ball, r, 47, 100, 1.5, 5.0)
    for i in range(8): # through each arch: more river, a wooded bank, its own shaded vault
        x = -34 + 10 * i + 5; arch(poly, x, 7.9, -1, 6.3, EDGE); arch(poly, x, 7.3, -1, 5.95, SHADE)
        a = lambda c, z1: arch(poly, x + 0.45, 6.3, -1, z1, c); a((150, 200, 226), 5.7)
        leafy(r, x + 0.45, 0, [(q, r.uniform(1.5, 2.6), 0.75, 0.7) for q in np.arange(-2.2, 2.4, 0.7)], 0.9)
        poly((58, 122, 92), (x - 2.7, 0.4), (x + 3.6, 0.4), (x + 3.6, 2), (x - 2.7, 2)); poly((40, 140, 176), (x - 2.7, -1), (x + 3.6, -1), (x + 3.6, 0.7), (x - 2.7, 0.7)); poly((190, 232, 240), (x - 1.8, 0.2), (x + 1.6, 0.2), (x + 1.2, 0.34), (x - 1.4, 0.34))
        poly(SHADE, (x - 5.35, -1), (x - 4.75, -1), (x - 4.75, y - 0.3), (x - 5.35, y - 0.3)); poly(SUN, (x - 4.75, -1), (x - 4.2, -1), (x - 4.2, y - 0.3), (x - 4.75, y - 0.3)) # pier
        if i % 2: green(ball, r, x - 4.7, y - 0.4, 0.6); green(ball, r, x - 4.6, y - 1.2, 0.45)
strip(1024, 384, 160, 0.27, near); strip(1408, 256, 200, 0.46, far)
full.save(sys.argv[2], quality=88, method=6, exact=True)
