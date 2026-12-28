# The mark you steer by on the creek: an old stone bell tower over a small village on a wooded knoll (invented place, no signs), seen flat from a little above.
# Run: python belltown.py OUTDIR -> bake/belltown.webp, 1024 x 768 = 72 x 54 m, the foot of the tower 14 m above the lower edge. bellTower() in src/levels/creek.js reads it.
import sys, os
here = os.path.dirname(os.path.abspath(__file__)); kit = open(here + '/vista.py').read().split('# ---------- ring A')[0]
for a, b in (('s = 0.17 + 0.09 * r.random()', 's = 0.09 + 0.15 * r.random() ** 1.6'), ('0.88 + 0.24 * r.random((m, 1))', '0.78 + 0.50 * r.random((m, 1)) ** 1.5')): assert a in kit; kit = kit.replace(a, b) # ragged crowns, as on the river's far shore
exec(kit) # its materials, trees and houses
W, H, WIDE = 1024, 768, 72.0; TILT = math.radians(5); AIR = 1e9
sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = W, H; bg.inputs[0].default_value = (0.36, 0.56, 1, 1); bg.inputs[1].default_value = 0.42
cam.data.type = 'ORTHO'; cam.data.ortho_scale = WIDE; cam.data.clip_end = 2000; cam.rotation_euler = (math.pi / 2 - TILT, 0, 0); v = 54 / 2 - 14; cam.location = (0, -300 * math.cos(TILT), v / math.cos(TILT) + 300 * math.sin(TILT))
sun.data.energy = 6.4; el, az = math.radians(36), math.radians(124); sun.rotation_euler = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler() # from the right and a little from the front: every wall has a warm and a blue side
ROOF[:] = [(0.72, 0.20, 0.07), (0.80, 0.29, 0.10), (0.62, 0.15, 0.06), (0.76, 0.25, 0.09)]; WALL[:] = [(0.92, 0.86, 0.72), (0.90, 0.78, 0.56), (0.95, 0.92, 0.84), (0.86, 0.70, 0.50)]

knoll = lambda x, y: 15 * np.exp(-((x / 21) ** 2 + ((y - 4) / 20) ** 2)) - 15 + 2.2 * (fbm(x / 7 + 40, y / 7 + 40, 3) - 0.5) # 0 at the foot of the tower
x, y = np.meshgrid(np.arange(-46, 46.1, 0.4), np.arange(-34, 40.1, 0.4), indexing='ij'); z = knoll(x, y)
g = np.array((0.17, 0.36, 0.045)) * (0.6 + 0.9 * fbm(x / 3 + 5, y / 3 + 5, 7))[..., None]; mesh('land', np.stack([x, y, z], -1).reshape(-1, 3), gridF(*x.shape)[:, ::-1], mat('land', attr='c', air=AIR), g.reshape(-1, 3))

V, F, C = [], [], []
def quad(p, c): n = len(V); V.extend(p); F.append((n, n + 1, n + 2, n + 3)); C.extend([c] * 4)
A = math.radians(-32); T = lambda a, b, z: (a * math.cos(A) - b * math.sin(A), a * math.sin(A) + b * math.cos(A), z) # the tower stands with a corner toward you
def stones(w0, w1, z0, z1, tone, course=0.55, age=1.0): # four walls laid stone by stone: every stone its own shade, dark joints, streaks of rain below each ledge
    n = max(1, round((z1 - z0) / course))
    for s in range(4):
        q = s * math.pi / 2; ca, sa = math.cos(q), math.sin(q); P = lambda k, r, z: T(k * ca + r * sa, k * sa - r * ca, z)
        for j in range(n):
            a, b = z0 + (z1 - z0) * j / n, z0 + (z1 - z0) * (j + 1) / n; h0, h1 = ((w0 + (w1 - w0) * (q - z0) / (z1 - z0)) / 2 for q in (a, b)); xs = [-1.0]
            while xs[-1] < 1: xs.append(min(1.0, xs[-1] + R.uniform(0.75, 1.5) / h0 * course)); 
            for k0, k1 in zip(xs, xs[1:]):
                e = 0.045; quad([P(k0 * h0, h0, a), P(k1 * h0, h0, a), P(k1 * h1, h1, b), P(k0 * h1, h1, b)], tuple(c * 0.42 for c in tone)); m = R.uniform(0.70, 1.12); wet = vnoise(np.array((k0 * 5 + s * 9 + 30)), np.array(z0 + 7.0), 5) * S(np.array(b), z1 - 5, z1) * 0.5 * age; moss = 0.5 * age * S(np.array(3.0 - a), 0, 3) * R.random()
                c = np.array(tone) * m * (1 - wet) * (1.06 if R.random() < 0.2 else 1); c = c * (1 - moss) + np.array((0.16, 0.24, 0.06)) * moss; quad([P(k0 * h0 + e, h0 + 0.03, a + e), P(k1 * h0 - e, h0 + 0.03, a + e), P(k1 * h1 - e, h1 + 0.03, b - e), P(k0 * h1 + e, h1 + 0.03, b - e)], tuple(c))
def slab(w, z0, z1, tone): # a ledge
    r = w / 2
    for s in range(4): q = s * math.pi / 2; ca, sa = math.cos(q), math.sin(q); P = lambda k, r, z: T(k * ca + r * sa, k * sa - r * ca, z); quad([P(-r, r, z0), P(r, r, z0), P(r, r, z1), P(-r, r, z1)], tone)
    for z, o in ((z0, 1), (z1, -1)): quad([T(-r, -r * o, z), T(r, -r * o, z), T(r, r * o, z), T(-r, r * o, z)], tone)
def hole(w, z0, z1, half, dark=(0.03, 0.045, 0.09), rim=(0.86, 0.72, 0.50), n=10): # an arched window in all four walls, with a pale frame
    for s in range(4):
        q = s * math.pi / 2; ca, sa = math.cos(q), math.sin(q); P = lambda k, r, z: T(k * ca + r * sa, k * sa - r * ca, z)
        for o, h, c in ((0.05, half * 1.38, rim), (0.08, half, dark)):
            r = w / 2 + o; top = z1 - half; quad([P(-h, r, z0), P(h, r, z0), P(h, r, top), P(-h, r, top)], c); t = np.linspace(0, math.pi, n + 1)
            for i in range(0, n, 2): quad([P(0, r, top), P(math.cos(t[i]) * h, r, top + math.sin(t[i]) * h), P(math.cos(t[i + 1]) * h, r, top + math.sin(t[i + 1]) * h), P(math.cos(t[i + 2]) * h, r, top + math.sin(t[i + 2]) * h)], c)
def tiles(w, z0, z1, rows=15): # a steep tiled roof with a kick at the eaves
    for s in range(4):
        q = s * math.pi / 2; ca, sa = math.cos(q), math.sin(q); P = lambda k, r, z: T(k * ca + r * sa, k * sa - r * ca, z); at = lambda u: (w / 2 * (1 - u) ** 1.12, z0 + (z1 - z0) * u)
        for j in range(rows):
            (r0, a), (r1, b) = at(j / rows), at((j + 1) / rows); n = max(2, int(r0 * 5))
            for i in range(n): k0, k1 = i / n * 2 - 1, (i + 1) / n * 2 - 1; m = R.uniform(0.66, 1.15); quad([P(k0 * r0, r0 + 0.07, a - 0.05), P(k1 * r0, r0 + 0.07, a - 0.05), P(k1 * r1, r1, b), P(k0 * r1, r1, b)], (0.74 * m, 0.22 * m, 0.075 * m))
warm, pale = (0.86, 0.68, 0.43), (0.93, 0.82, 0.62)
stones(7.0, 6.2, -3, 1.6, (0.70, 0.54, 0.36)); slab(6.4, 1.6, 2.0, pale); stones(5.5, 5.1, 2, 17, warm); slab(5.8, 9.3, 9.7, pale); slab(6.2, 17, 17.5, pale); slab(5.7, 17.5, 17.9, warm); stones(4.8, 4.7, 17.9, 23.4, warm, 0.5); slab(5.7, 23.4, 23.8, pale); slab(6.1, 23.8, 24.1, pale); tiles(6.4, 24.1, 32.5); slab(0.14, 32.3, 34.4, (0.8, 0.66, 0.3)); slab(0.5, 33.1, 33.6, (0.8, 0.66, 0.3))
hole(5.3, 4.2, 6.8, 0.42); hole(5.2, 11.4, 14.2, 0.42); hole(4.8, 18.6, 22.8, 1.2)
for s in range(4): # bells behind the arches, a clock over them on the shaft
    q = s * math.pi / 2; ca, sa = math.cos(q), math.sin(q); P = lambda k, r, z: T(k * ca + r * sa, k * sa - r * ca, z); r = 2.4 + 0.12; quad([P(-0.62, r, 19.7), P(0.62, r, 19.7), P(0.30, r, 21.3), P(-0.30, r, 21.3)], (0.62, 0.40, 0.12))
    for rad, o, c in ((0.95, 0.10, (0.55, 0.36, 0.18)), (0.80, 0.13, (0.96, 0.94, 0.86))):
        t = np.linspace(0, 2 * math.pi, 17); r = 2.58 + o
        for i in range(0, 16, 2): quad([P(0, r, 15.6), *[P(math.cos(t[i + k]) * rad, r, 15.6 + math.sin(t[i + k]) * rad) for k in (0, 1, 2)]], c)
    r = 2.75; quad([P(-0.05, r, 15.6), P(0.05, r, 15.6), P(0.05, r, 16.25), P(-0.05, r, 16.25)], (0.05, 0.05, 0.08)); quad([P(0, r, 15.55), P(0.45, r, 15.35), P(0.45, r, 15.45), P(0, r, 15.65)], (0.05, 0.05, 0.08))
mesh('tower', V, F, mat('tower', attr='c', air=AIR, glow=0.10), np.array(C), smooth=False)

at = lambda px, py: float(knoll(np.array(px), np.array(py))); wall = lambda k: mat(k, attr='c', air=AIR, glow=0.08)
houses('nave', [(7.6, 1.5, at(7.6, 1.5) + 1.6, -0.55)], 7.4, wall('nave')) # the church beside its tower
spots = [(px, py, at(px, py) + 0.7, turn) for px, py, turn in ((-7.5, -3, 0.35), (-13, 0, -0.3), (-4.2, -9, -0.15), (3.0, -8.5, 0.4), (10.5, -7.5, -0.4), (15.5, -2, 0.3), (-11, -9, 0.2), (17.5, -9.5, -0.2), (-18.5, -5, 0.5), (7.2, -14, 0.15), (-17, -13.5, -0.35), (-2.0, -15.5, 0.3), (22, -4, 0.1))]
houses('homes', spots, 3.9, wall('homes'))
n = 1700; tx, ty = rng.uniform(-40, 40, n), rng.uniform(-30, 26, n); ok = np.hypot(tx, ty) > 4.6; ok &= ~((np.abs(tx - 7.6) < 5.5) & (ty > -4) & (ty < 6))
for q in spots: ok &= ~((np.abs(tx - q[0]) < 3.1) & (ty < q[1] + 2.4) & (ty > q[1] - 4.6)) # the fronts of the houses stay open
tx, ty = tx[ok], ty[ok]; h = 5.2 * (0.55 + 0.75 * rng.random(len(tx))) * (1 - 0.25 * S(-ty, 0, 20))
kind = lambda c, size, tint: (c[0] * size, c[1], c[2] * tint)
leafy = [crown(q, 26, 2600, 0.03, wide=w, tall=t) for q, w, t in ((11, 1, 1), (12, 1.3, 0.82), (13, 0.8, 1.1), (14, 1.15, 0.95))] + [kind(crown(15, 16, 1500, 0.03, cone=True), (0.8, 0.8, 1.7), (0.6, 0.8, 1.2)), crown(16, 26, 2600, 0.03, wide=1.1), crown(17, 26, 2600, 0.03)]; leafy[1] = kind(leafy[1], 0.8, (1.6, 1.25, 0.8)); leafy[3] = kind(leafy[3], 0.7, (1.25, 1.12, 1))
plant('tree', leafy, np.c_[tx, ty, knoll(tx, ty) - 0.15], h, mat('leaf', attr='c', air=AIR, wild=0.8))

p = f'/tmp/_t_{os.getpid()}.png'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(p).convert('RGBA')).astype('f') / 255; os.remove(p); a = a.copy()
k = np.linspace(0.04, 0.40, H)[:, None, None]; a[..., :3] = a[..., :3] * (1 - k) + np.array((0.44, 0.67, 0.93)) * k # air: it lies in the valley, the roof stands clear of it
c, w = a[..., :3] * (a[..., 3:] > 0.5), (a[..., 3:] > 0.5).astype('f') # the nearest color goes into the empty pixels, so no fringe shows
for _ in range(16): sh = [(1, 0), (-1, 0), (1, 1), (-1, 1)]; c2, w2 = sum(np.roll(c, *q) for q in sh), sum(np.roll(w, *q) for q in sh); e = (w == 0) & (w2 > 0); c = np.where(e, c2 / np.maximum(w2, 1), c); w = np.where(e, 1, w)
a[..., :3] = np.where(a[..., 3:] > 0.98, a[..., :3], np.where(w > 0, c, (0.44, 0.67, 0.93)))
os.makedirs(OUT + '/bake', exist_ok=True); Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype('uint8')).save(OUT + '/bake/belltown.webp', quality=88, method=6); print(os.path.getsize(OUT + '/bake/belltown.webp'))
