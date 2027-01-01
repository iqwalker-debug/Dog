# The land that goes on past the swimming hole's lawn: a valley of small fields with hedges, a pale lane from the lawn's gate to a village, a farm, woods, a low coast. The open sea stays see-through.
# (the picture in the game is a --fast bake: the full one needs more than 5 GB)
# Run: python farmland.py OUTDIR [--fast] -> bake/farmland.webp, 4096 x 480: 210 degrees round the lawn from 16 down to 8.5 up. farmland() in src/vista.js hangs it on an arc.
# Metres; the eye stands over the lawn at (0, 0, EYE), +y looks along heading 30 of the game (between south and east), +x to its right.
import sys, os
here = os.path.dirname(os.path.abspath(__file__)); kit = open(here + '/vista.py').read().split('# ---------- ring A')[0]
for a, b in (('s = 0.17 + 0.09 * r.random()', 's = 0.09 + 0.15 * r.random() ** 1.6'), ('0.88 + 0.24 * r.random((m, 1))', '0.78 + 0.50 * r.random((m, 1)) ** 1.5')): assert a in kit; kit = kit.replace(a, b) # ragged crowns, as in belltown.py
exec(kit) # its materials, trees and houses
EYE, AIR, W, H, LO, HI, A0 = 4.6, 900, 4096, 480, -16.0, 8.5, 105.0; deg = np.degrees
sc.cycles.samples = 12 if FAST else 48; sc.cycles.use_denoising = True; bg.inputs[0].default_value = (0.36, 0.56, 1, 1); bg.inputs[1].default_value = 0.5; sun.data.energy = 6.2
gx_, gz_ = 40.0, -22.0 # the light comes from behind the eye, as in the game, but more from the side (heading 119, the sun stands at 166): every crown and roof has a light and a dark side
h0 = math.radians(30); fw, rt = (math.sin(h0), math.cos(h0)), (math.sin(h0 - math.pi / 2), math.cos(h0 - math.pi / 2)); sx, sy = gx_ * rt[0] + gz_ * rt[1], gx_ * fw[0] + gz_ * fw[1]
el = math.radians(34); q_ = math.hypot(sx, sy); sun.rotation_euler = Vector((sx / q_ * math.cos(el), sy / q_ * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler(); cam.location = (0, 0, EYE)
az = lambda x, y: deg(np.arctan2(x, y))
bump = lambda a, c, w: np.exp(-((a - c) / w) ** 2)
def coast(a): return 150 + 260 * bump(a, -8, 24) + 210 * bump(a, 78, 26) + 120 * bump(a, -88, 14) + 12 * np.sin(a * 0.31) + 7 * np.sin(a * 0.83 + 1) # metres to the shore: two bays let the sea in
def land(x, y):
    r, a = np.hypot(x, y), az(x, y); sea_ = coast(a) - r + 16 * (fbm(x / 22 + 50, y / 22 + 50, 5) - 0.5)
    floor = -9.5; hill = 6.0 * S(r, 90, 170) + 19 * S(r, 130, 310) * (bump(a, -8, 26) + 0.9 * bump(a, 80, 28)) + 8 * bump(a, -90, 14) * S(r, 90, 200)
    z = floor + hill + 5.0 * (fbm(x / 48 + 20, y / 48 + 20, 8) - 0.5) * S(r, 50, 110); return np.where(sea_ > 0, z, -30) * S(sea_, -1, 9) + (S(sea_, -1, 9) - 1) * 30, sea_
LANE = curve_ = None
P = np.array([(-2, 30), (-7, 44), (-16, 60), (-14, 80), (0, 98), (6, 118), (-6, 138), (-24, 156), (-26, 178), (-10, 198), (-16, 226), (-40, 250), (-58, 280)], float) # the lane: out of the lawn's gate, over the valley, up through the village
Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; LANE = np.array([0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]) for t in np.linspace(0, 1, 40, endpoint=False)])
def lane(x, y):
    d = np.full(np.shape(x), 1e9, 'f')
    for px, py in LANE: d = np.minimum(d, np.hypot(x - px, y - py))
    return d
n, k = 2400, 900; a_ = np.radians(np.linspace(-A0 - 2, A0 + 2, n))[:, None]; r_ = 42 * (440 / 42) ** np.linspace(0, 1, k)[None]; x, y = np.sin(a_) * r_, np.cos(a_) * r_; z, sea_ = land(x, y)
turn = 0.25 + 0.45 * np.round(vnoise(x / 120 + 9, y / 120 + 9, 51) * 3); c, s = np.cos(turn), np.sin(turn); FW, FD = 34, 19; u, v = (x * c + y * s) / FW, (y * c - x * s) / FD; v = v + 0.31 * np.floor(u); i, j = np.floor(u), np.floor(v)
key = (np.sin(i * 127.1 + j * 311.7 + np.round(turn * 10) * 17.3) * 43758.5453) % 1; edge = np.minimum(np.minimum(u - i, i + 1 - u) * FW, np.minimum(v - j, j + 1 - v) * FD)
CROP = np.array([(0.30, 0.52, 0.05), (0.16, 0.38, 0.05), (0.62, 0.60, 0.10), (0.11, 0.31, 0.05), (0.82, 0.62, 0.16), (0.24, 0.49, 0.06), (0.86, 0.66, 0.06), (0.46, 0.28, 0.62)]); col = CROP[(key * 7.999).astype(int)] * (0.86 + 0.28 * ((key * 91) % 1))[..., None]
rows = 0.5 + 0.5 * np.sin(np.where((key * 37) % 1 < 0.5, u * FW, v * FD) * 6.283 / 1.7); col *= (1 - 0.42 * rows * ((key * 53) % 1 < 0.7) * (0.6 + 0.8 * fbm(x / 3, y / 3, 15)))[..., None]; col *= (0.72 + 0.56 * fbm(x / 7 + 3, y / 7 + 3, 16))[..., None]
r = np.hypot(x, y); wood = fbm(x / 60 + 70, y / 60 + 70, 41); farm = S(0.70 - 0.16 * S(r, 210, 300) - wood, 0, 0.02) * S(r, 42, 43) * S(sea_, 8, 14); grass = np.array((0.115, 0.27, 0.035)) * (0.55 + 0.95 * fbm(x / 9, y / 9, 61))[..., None]; col = grass + (col - grass) * farm[..., None]
d = lane(x, y); w = 1.35; col = col + (np.array((0.92, 0.76, 0.52)) * (0.82 + 0.36 * fbm(x * 0.9, y * 0.9, 17))[..., None] - col) * S(w + 0.5 - d, 0, 0.7)[..., None]; mid = S(0.34 - np.abs(d), 0, 0.2) * 0.7; col = col + (np.array((0.24, 0.40, 0.08)) - col) * mid[..., None] # two wheel tracks
sand = S(9 - sea_, 0, 4); rock = np.array((0.62, 0.52, 0.40)) * (0.35 + 1.1 * fbm(x / 2.5, y / 2.5, 19))[..., None]; col = col + (rock - col) * sand[..., None]
mesh('land', np.stack([x, y, z], -1).reshape(-1, 3), gridF(n, k)[:, ::-1], mat('land', attr='c', air=AIR, hole=False), col.reshape(-1, 3))
for o in list(sc.objects): 
    if o.name == 'land': # what lies under the sea is not drawn
        import bmesh; F_ = (sea_[:-1, :-1] > -0.5).ravel(); me = o.data; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f, q in zip(list(bm.faces), F_) if not q], context='FACES'); bm.to_mesh(me); bm.free()
at = lambda px, py: land(np.atleast_1d(np.asarray(px, float)), np.atleast_1d(np.asarray(py, float)))
# houses: a village on the lane, a farm in the valley, a few roofs over the left bay
wall = mat('wall', attr='c', air=AIR, glow=0.08); spots = []
def homes(cx, cy, sig, cnt, gap, size, name):
    out = []
    for _ in range(4000):
        if len(out) == cnt: break
        px, py = R.gauss(cx, sig), R.gauss(cy, sig * 0.7); g, q = at(px, py)
        if q[0] > 14 and lane(np.array(px), np.array(py)) > size * 0.75 and all(math.hypot(px - s_[0], py - s_[1]) > gap for s_ in spots): spots.append((px, py, size)); out.append((px, py, float(g[0]) + 0.3, R.choice((0.2, 0.2 + math.pi / 2)) + R.uniform(-0.2, 0.2)))
    houses(name, out, size, wall)
ROOF[:] = [(0.74, 0.20, 0.07), (0.82, 0.30, 0.10), (0.64, 0.15, 0.06), (0.78, 0.25, 0.09), (0.16, 0.30, 0.46)]; WALL[:] = [(0.92, 0.86, 0.72), (0.90, 0.78, 0.56), (0.95, 0.92, 0.84), (0.88, 0.72, 0.52)]
homes(-14, 206, 30, 30, 11, 6.2, 'village'); homes(12, 92, 9, 3, 11, 6.0, 'farm'); homes(-104, 72, 20, 6, 13, 6.0, 'bay'); homes(150, 60, 26, 7, 14, 6.4, 'west')
tx_, ty_ = -20, 214; spots.append((tx_, ty_, 9)); g = float(at(tx_, ty_)[0][0]); V, F, C = [], [], [] # the church tower the lane leads to
def quad(p, c): m = len(V); V.extend(p); F.append((m, m + 1, m + 2, m + 3)); C.extend([c] * 4)
def shaft(w, z0, z1, tone, w1=None):
    w1 = w if w1 is None else w1; q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; ca, sa = math.cos(0.5), math.sin(0.5); T = lambda a, b, z: (tx_ + a * ca - b * sa, ty_ + a * sa + b * ca, z)
    for (a, b), (c_, d_) in zip(q, q[1:] + q[:1]): quad([T(a * w, b * w, z0), T(c_ * w, d_ * w, z0), T(c_ * w1, d_ * w1, z1), T(a * w1, b * w1, z1)], tone)
shaft(2.2, g - 1, g + 15, (0.92, 0.80, 0.58)); shaft(2.5, g + 15, g + 15.6, (0.96, 0.88, 0.70)); shaft(1.75, g + 15.6, g + 19, (0.88, 0.74, 0.52)); shaft(2.5, g + 19, g + 26, (0.72, 0.20, 0.07), 0.05); shaft(0.9, g + 16.2, g + 18.4, (0.05, 0.06, 0.12)); shaft(1.79, g + 16.4, g + 18.2, (0.10, 0.10, 0.16))
mesh('tower', V, F, wall, np.array(C), smooth=False)
# hay in rolls on the pale fields, walls of field stone along the lane
# trees: hedges on the field edges, rows of cypress by the lane, woods where nobody farms
m = 90000; aa = np.radians(rng.uniform(-A0 - 2, A0 + 2, m)); rr = 43 * (430 / 43) ** rng.random(m) ** 0.9; tx, ty = np.sin(aa) * rr, np.cos(aa) * rr; tz, ts = at(tx, ty); near_ = lambda A: A[np.clip(((np.degrees(aa) + A0 + 2) / (2 * A0 + 4) * (n - 1)).astype(int), 0, n - 1), np.clip((np.log(rr / 42) / math.log(440 / 42) * (k - 1)).astype(int), 0, k - 1)]
E_, f_ = near_(edge), near_(farm) > 0.5; dl = np.full(m, 1e9)
for px, py in LANE[::4]: dl = np.minimum(dl, np.hypot(tx - px, ty - py))
hedge = f_ & (E_ < 0.8) & (vnoise(tx / 26 + 5, ty / 26 + 5, 95) > 0.30); woods = ~f_ & (rr > 80) & (rng.random(m) < 0.22); lone = f_ & (rng.random(m) < 0.003 * (rr > 80)); ok = (hedge | woods | lone) & (ts > 7) & (dl > 2.6)
for px, py, q in spots: ok &= ~((np.abs(tx - px) < q * 1.05) & (np.abs(ty - py) < q * 1.1)) & ~((np.abs(tx - px * (1 - q * 0.9 / math.hypot(px, py))) < q * 0.8) & (np.abs(ty - py * (1 - q * 0.9 / math.hypot(px, py))) < q))
low = hedge & ~woods & ~lone; h = np.where(low, 0.9 + 0.9 * rng.random(m) + 4.0 * (rng.random(m) < 0.03) * (rr > 90), np.where(rr < 120, 3.5, 4.5) + 4.5 * rng.random(m)); print('trees', ok.sum())
leafy = [crown(q, 26, 2600, 0.03, wide=w, tall=t) for q, w, t in ((11, 1, 1), (12, 1.3, 0.82), (13, 0.85, 1.05), (14, 1.15, 0.95), (16, 1.1, 1))]; leaf = mat('leaf', attr='c', air=AIR, wild=0.9)
plant('tree', leafy, np.c_[tx, ty, tz - 0.12][ok], h[ok], leaf)
T_ = LANE[250::9]; o = np.r_[T_[1:] - T_[:-1], T_[-1:] - T_[-2:-1]]; o = np.c_[-o[:, 1], o[:, 0]] / np.linalg.norm(o, axis=1)[:, None]; cy = np.r_[T_ + o * 3.6, (T_ - o * 3.6)[::2]]; keep = np.array([all(math.hypot(a - p_[0], b - p_[1]) > p_[2] * 1.1 for p_ in spots) for a, b in cy]) & (rng.random(len(cy)) < 0.7) & (np.hypot(cy[:, 0], cy[:, 1]) < 170); cy = cy[keep]
spire = crown(15, 16, 1500, 0.03, cone=True); plant('cypress', [(spire[0] * (0.62, 0.62, 1), spire[1], spire[2] * (0.55, 0.75, 1.0))], np.c_[cy, at(cy[:, 0], cy[:, 1])[0] - 0.1], 5.5 + 3.5 * rng.random(len(cy)), leaf)
hm = bpy.data.materials.new('hold')
out = []
for a0, a1 in zip(np.linspace(-A0, A0, 5)[:-1], np.linspace(-A0, A0, 5)[1:]):
    cam.data.longitude_min, cam.data.longitude_max, cam.data.latitude_min, cam.data.latitude_max = [math.radians(q) for q in (a0, a1, LO, HI)]; q = 2 if FAST else 1; sc.render.resolution_x, sc.render.resolution_y = W // 4 // q, H // q
    p = f'{OUT}/_f_{os.getpid()}.png'; os.makedirs(OUT + '/bake', exist_ok=True); sc.render.filepath = p; bpy.ops.render.render(write_still=True); out.append(np.asarray(Image.open(p).convert('RGBA').resize((W // 4, H), Image.BICUBIC)).astype('f') / 255); os.remove(p)
a = np.concatenate(out, 1); c, al = a[..., :3], a[..., 3:]
from PIL import ImageFilter
c = np.clip(c, 0, 1) ** 1.18 * 1.06; l = (c @ (0.3, 0.59, 0.11))[..., None]; c = np.clip(l + (c - l) * 1.14, 0, 1); soft = np.asarray(Image.fromarray((c * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype('f') / 255; c = np.clip(c + 0.5 * (c - soft) * (al > 0.98), 0, 1) # crisp crowns, like ink and brush
e = np.degrees(np.radians(np.linspace(-A0, A0, W))); fade = (S(e, -A0, -A0 + 7) * S(-e, -A0, -A0 + 7))[None, :, None]; al = al * fade
q, w = c * (al > 0.5), (al > 0.5).astype('f') # the nearest color goes into the empty pixels, so no fringe shows
for _ in range(16): sh = [(1, 0), (-1, 0), (1, 1), (-1, 1)]; c2, w2 = sum(np.roll(q, *g) for g in sh), sum(np.roll(w, *g) for g in sh); f = (w == 0) & (w2 > 0); q = np.where(f, c2 / np.maximum(w2, 1), q); w = np.where(f, 1, w)
c = np.where(al > 0.98, c, np.where(w > 0, q, (0.44, 0.67, 0.93)))
Image.fromarray((np.clip(np.concatenate([c, al], -1), 0, 1) * 255 + 0.5).astype('uint8')).save(OUT + '/bake/farmland.webp', quality=84, method=6); print(os.path.getsize(OUT + '/bake/farmland.webp'))
