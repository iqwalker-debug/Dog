# Golden River horizon, summer look: a distant river city (invented towers, no signs), a repeating line of wooded hills and two layers of far shore.
# Run: python river_backdrop.py OUTDIR -> bake/horizon.webp 2048 x 1664, rows from the top: skyline (704 = 120 x 41.25 m), hills (320 = 240 m x 37.5 m,
# repeats sideways), headlands with coves and houses (384 = 160 x 30 m), the bridge and its town (256 = 200 x 25 m). horizon() in src/props.js reads them.
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image

OUT = sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
def link(o): sc.collection.objects.link(o); return o
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.42, 0.62, 1, 1); bg.inputs[1].default_value = 0.42
sun = link(bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))); sun.data.energy = 4.8; sun.data.angle = 0.02; sun.data.color = (1, 0.94, 0.82); sun.rotation_euler = Vector((1.0, -0.42, 0.75)).to_track_quat('Z', 'Y').to_euler()
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 900; sc.camera = cam

def glass(name, pane, frame, bw, bh, mortar): # floors and window bays drawn in the wall's own metres
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out, d, uv, br = (nt.nodes.new('ShaderNode' + k) for k in ('OutputMaterial', 'BsdfDiffuse', 'UVMap', 'TexBrick'))
    br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = bw; br.inputs['Row Height'].default_value = bh; br.inputs['Mortar Size'].default_value = mortar; br.inputs['Mortar Smooth'].default_value = 0.1
    br.inputs['Color1'].default_value = (*pane, 1); br.inputs['Color2'].default_value = (*[min(1, c * 1.5) for c in pane], 1); br.inputs['Mortar'].default_value = (*frame, 1)
    L(uv.outputs[0], br.inputs['Vector']); L(br.outputs[0], d.inputs[0]); L(d.outputs[0], out.inputs[0]); return m
M = [glass('blue', (0.03, 0.17, 0.40), (0.62, 0.80, 0.92), 1.25, 1.35, 0.11), glass('stone', (0.04, 0.09, 0.20), (0.90, 0.78, 0.60), 1.3, 1.5, 0.36), glass('teal', (0.02, 0.28, 0.40), (0.50, 0.78, 0.84), 2.2, 1.2, 0.10), glass('white', (0.05, 0.13, 0.28), (0.96, 0.95, 0.90), 1.6, 1.4, 0.42), glass('plain', (0.62, 0.60, 0.56), (0.62, 0.60, 0.56), 9, 9, 0)]
def prism(pts, z0, z1, mi, top=None): # upright block over a floor outline; top = scale of the roof outline
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); c = sum((Vector(p) for p in pts), Vector((0, 0))) / len(pts); t = 1 if top is None else top
    lo = [bm.verts.new((*p, z0)) for p in pts]; hi = [bm.verts.new((*(c + (Vector(p) - c) * t), z1)) for p in pts]; run = 0
    for i in range(len(pts)):
        j = (i + 1) % len(pts); w = (Vector(pts[j]) - Vector(pts[i])).length; f = bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        for l, q in zip(f.loops, ((run, z0), (run + w, z0), (run + w, z1), (run, z1))): l[uv].uv = q
        run += w
    bm.faces.new(hi); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(M[mi]); return link(bpy.data.objects.new('b', me))
def rect(x, y, w, d, turn=0.6): c, s = math.cos(turn), math.sin(turn); return [(x + a * c - b * s, y + a * s + b * c) for a, b in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
def ngon(x, y, r, n, sq=1): return [(x + r * math.cos(k / n * 6.2832), y + r * sq * math.sin(k / n * 6.2832)) for k in range(n)]
r = random.Random(8)
for i in range(34): # the low town
    x = 60 + r.gauss(0, 24); x = min(max(x, 6), 114); h = r.uniform(12, 20) * (1 - abs(x - 60) / 110); prism(rect(x, 30 + r.uniform(0, 20), r.uniform(3, 7), r.uniform(3, 6), r.uniform(0.4, 0.9)), 0, h, r.choice((1, 3, 1, 2, 3)))
# towers: x, y, turn, then blocks (width, depth, z0, z1, material, roof scale)
def tower(x, y, turn, blocks):
    for w, d, z0, z1, mi, *t in blocks:
        if w > 2 and not (t and t[0] < 0.5): # cornice, then balconies on the stone houses, fins and floor lines on the glass ones
            cx, k = x + (t[1] if len(t) > 1 else 0), t[0] if t else 1; prism(rect(cx, y, w * k + 0.45, d * k + 0.45, turn), z1 - 0.28, z1 + 0.12, 4)
            for z in np.arange(z0 + 1.5, z1 - 1, 3.0 if mi in (1, 3) else 5.4): q = 1 - (1 - k) * (z - z0) / (z1 - z0); prism(rect(cx, y, w * q + (0.6 if mi in (1, 3) else 0.25), d * q + (0.2 if mi in (1, 3) else 0.25), turn), z, z + 0.2, 4)
            if mi in (0, 2) and k == 1:
                for a in (-0.5, -0.17, 0.17, 0.5): c, s = math.cos(turn), math.sin(turn); prism(rect(cx + a * w * c + (d / 2 + 0.1) * s, y + a * w * s - (d / 2 + 0.1) * c, 0.16, 0.35, turn), z0, z1, 4)
        prism(rect(x + (t[1] if len(t) > 1 else 0), y, w, d, turn), z0, z1, mi, t[0] if t else None)
tower(48, 10, 0.62, [(6.6, 6.6, 0, 24, 0), (5.6, 5.6, 24, 29, 0), (4.4, 4.4, 29, 32.5, 0), (4.4, 4.4, 32.5, 36.5, 2, 0.12)])                 # stepped, with a folded glass crown
tower(63, 14, 0.70, [(5.4, 5.4, 0, 13, 1), (5.6, 5.6, 13, 22, 0, 1, 0.9), (5.2, 5.2, 22, 31, 2, 1, -0.5), (4.8, 4.8, 31, 38.5, 0, 1, 0.5), (1.2, 1.2, 38.5, 40, 4)]) # shifted blocks
prism(ngon(38, 16, 3.4, 18, 0.8), 0, 27, 2); prism(ngon(38, 16, 2.6, 18, 0.8), 27, 29, 4)                                                    # round tower
tower(73, 8, 0.52, [(7, 4.6, 0, 19, 3), (5.6, 3.8, 19, 25.5, 3), (3.2, 2.4, 25.5, 27.5, 4)]); tower(30, 6, 0.8, [(5.6, 5, 0, 17, 1), (4.2, 3.8, 17, 21, 1), (4.2, 3.8, 21, 24, 4, 0.05)])
tower(81, 18, 0.66, [(4.4, 4.4, 0, 29, 0, 0.82), (0.25, 0.25, 29, 33.5, 4)]); tower(56, 22, 0.58, [(5, 5, 0, 27, 3), (3.8, 3.8, 27, 28.6, 4)]); tower(90, 12, 0.7, [(6, 4.4, 0, 16.5, 2), (4, 3.6, 16.5, 19.5, 1)]); tower(22, 14, 0.55, [(4.6, 4, 0, 18.5, 3)]); tower(43, 24, 0.7, [(3.6, 3.6, 0, 33, 1, 0.94), (2.6, 2.6, 33, 34.6, 4)]); tower(100, 20, 0.6, [(4.6, 4.6, 0, 14, 0)])
for x, y, z, w in ((48, 9, 24, 5.4), (73, 7.5, 19, 5.6), (73, 7.5, 25.5, 3), (30, 5.6, 17, 4.4), (56, 21, 27, 4), (90, 11.6, 16.5, 4.6), (22, 13.6, 18.5, 3.6), (81, 17.6, 29, 2.8), (100, 19.6, 14, 3.8), (38, 15, 27, 3)): # lift houses, tanks and a rail on the flat roofs
    for _ in range(4): prism(rect(x + r.uniform(-0.42, 0.42) * w, y - 1, r.uniform(0.35, 1.1), 0.7), z, z + r.uniform(0.5, 1.5), 4)
for x, y, z in ((63, 14, 40), (56, 22, 28.6)): prism(ngon(x, y, 0.12, 5), z, z + 1.2 if x == 63 else z + 4, 4) # masts
def shoot(w, h, wide, cx, cz):
    sc.render.resolution_x, sc.render.resolution_y = w, h; cam.data.ortho_scale = wide; cam.location = (cx, -200, cz); p = f'/tmp/_h_{os.getpid()}.png'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = p; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(p)).astype('f') / 255; os.remove(p); return a.copy()
def haze(a, col, k0, k1): # air: more of it near the ground
    k = np.linspace(k0, k1, a.shape[0])[:, None, None]; a[..., :3] = a[..., :3] * (1 - k) + np.array(col) * k; return a
sky = haze(shoot(2048, 704, 120, 60, 20.625), (0.42, 0.68, 0.96), 0.06, 0.46)
for o in [o for o in sc.objects if o.type == 'MESH']: bpy.data.objects.remove(o)

# hills: three ridges with tree crowns, on a circle in noise space so that the strip repeats
W = 240.0; hm = bpy.data.materials.new('hill'); hm.use_nodes = True; nt = hm.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; nt.links.new(at.outputs[0], b.inputs[0])
layers = []
for k, (y0, base, amp, f) in enumerate(((60, 19, 10, 1.3), (30, 14, 8, 1.9), (0, 8, 6, 2.6))):
    nx, ny = 2000, 60; bm = bmesh.new(); lay = bm.verts.layers.float_color.new('c'); g = []
    for i in range(nx + 145):
        a = (i - 72) / nx * 2 * math.pi; ca, sa = math.cos(a), math.sin(a); H = base + amp * (noise.noise(Vector((ca * f, sa * f, k * 7.7))) + 0.35 * noise.noise(Vector((ca * f * 4, sa * f * 4, k * 3.1)))); col = []
        for j in range(ny + 1):
            t = j / ny; q = Vector((ca * 38, sa * 38, j * 0.27 + k * 9)); d = noise.voronoi(q)[0][0]; crown = max(0, 0.75 - d) + 0.45 * max(0, 0.7 - noise.voronoi(q * 2.7)[0][0]); s = noise.noise(q * 0.31)
            v = bm.verts.new(((i - 72) / nx * W, y0 + 16 * t - crown * 1.0, H * math.sin(t * math.pi / 2) - 1 + crown * 1.5)); c = 0.5 + 0.9 * s + crown * 0.5; c = min(max(c, 0), 1); v[lay] = (0.06 + 0.16 * c, 0.20 + 0.24 * c, 0.07 + 0.03 * c, 1); col.append(v)
        g.append(col)
    for i in range(nx + 144):
        for j in range(ny): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])).smooth = True
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); me.materials.append(hm); layers.append(link(bpy.data.objects.new('h', me)))
strip = np.zeros((320, 2048, 4), 'f')
for k, o in enumerate(layers): # far to near, each with its own share of air
    for q in layers: q.hide_render = q is not o
    a = shoot(2048, 320, W, W / 2, 18.75); air = (0.74, 0.50, 0.28)[k]; a[..., :3] = a[..., :3] * (1 - air) + np.array((0.47, 0.70, 0.93)) * air
    al = a[..., 3:]; strip[..., :3] = strip[..., :3] * (1 - al) + a[..., :3] * al; strip[..., 3:] = np.maximum(strip[..., 3:], al)

# ---- the far shore: two strips of land built whole, seen flat from the river a little from above (6 degrees). x is the game's x, y runs away from it, water at z = 0 ----
here = os.path.dirname(os.path.abspath(__file__)); kit = open(here + '/vista.py').read().split('# ---------- ring A')[0]; 
for a, b in (('s = 0.17 + 0.09 * r.random()', 's = 0.09 + 0.15 * r.random() ** 1.6'), ('0.88 + 0.24 * r.random((m, 1))', '0.78 + 0.50 * r.random((m, 1)) ** 1.5')): assert a in kit; kit = kit.replace(a, b) # boughs of many sizes with a ragged rim, so no crown reads as a ball
exec(kit) # its materials, trees and houses, and a fresh scene
sc.cycles.samples = 48; sc.cycles.use_denoising = True; cam.data.type = 'ORTHO'; TILT = math.radians(6); cam.rotation_euler = (math.pi / 2 - TILT, 0, 0); sun.data.energy = 5.6; bg.inputs[1].default_value = 0.42
el = math.radians(33); az = math.radians(118); sun.rotation_euler = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler()
ROOF[:] = [(0.80, 0.20, 0.07), (0.86, 0.30, 0.10), (0.72, 0.13, 0.05), (0.80, 0.24, 0.08), (0.10, 0.30, 0.55)]; WALL[:] = [(0.97, 0.95, 0.90), (0.95, 0.93, 0.86), (0.97, 0.96, 0.94), (0.93, 0.84, 0.68)]
def land(name, x0, x1, deep, step, coast, cliff, rise, air, seed, tree, n_tree, homes, size, kinds): # coast(x) = metres back to the waterline, cliff(x) = height of its edge, rise(x) = height of the hill behind
    xs, ys = np.arange(x0, x1 + step, step), np.arange(-14, deep + step, step); x, y = np.meshgrid(xs, ys, indexing='ij'); lumps = fbm(x / 7 + 40, y / 7 + 40, seed)
    def height(x, y, l): d = y - coast(x) + 5 * (l - 0.5) + 2.2 * (fbm(x / 1.6 + 70, y / 1.6 + 70, seed + 9) - 0.5); c = cliff(x) * (0.75 + 0.5 * fbm(x / 13 + 9, y / 13 + 9, seed + 1)); bench = S(d, 0, 0.6 + 6 * np.exp(-c)); return np.where(d < 0, d * 1.5, bench * (0.35 + c) + rise(x) * S(d, 2, deep * 0.9) + 0.5 * S(d, 1, 4) * (l - 0.5)), d, c
    z, d, c = height(x, y, lumps); gx, gy = np.gradient(z, step); steep = S(np.hypot(gx, gy), 0.9, 1.6)[..., None]
    g = np.array((0.20, 0.42, 0.045)) * (0.55 + 1.0 * fbm(x / 3 + 5, y / 3 + 5, seed + 2))[..., None]; lay = (0.42 + 0.58 * S(vnoise(x / 9 + 50, z * 1.7 + 50 + 1.5 * lumps, seed + 3), 0.30, 0.55)) * (0.55 + 0.75 * S(vnoise(x * 0.9 + 50, z * 0.35 + 50, seed + 4), 0.2, 0.7)) # beds and cracks
    col = g + (np.array((0.66, 0.52, 0.34)) * lay[..., None] - g) * steep; sand = (S(2.6 - z, 0, 0.5) * S(2.0 - c, 0, 0.6) * S(9 - d, 0, 3))[..., None]; col = col + (np.array((0.80, 0.68, 0.46)) - col) * sand; col = col * (1 - 0.6 * S(0.45 - z, 0, 0.25) * (1 - sand[..., 0]))[..., None]
    o = [mesh(name, np.stack([x, y, z], -1).reshape(-1, 3), gridF(*x.shape)[:, ::-1], mat(name, attr='c', air=air), col.reshape(-1, 3))]
    look = lambda A, px, py: A[np.clip(((px - x0) / step).round().astype(int), 0, len(xs) - 1), np.clip(((py + 14) / step).round().astype(int), 0, len(ys) - 1)]
    spots = []
    for hx, hy, spread, n in homes:
        for _ in range(n * 30):
            px, py = R.gauss(hx, spread), R.gauss(hy, spread * 0.4)
            if n and look(d, *map(np.array, (px, py))) > 2.5 and look(steep[..., 0], *map(np.array, (px, py))) < 0.3 and all(abs(px - q[0]) > size * 1.15 or abs(py - q[1]) > size * 1.6 for q in spots): spots.append((px, py, float(look(z, np.array(px), np.array(py))) + 0.3, R.uniform(-0.5, 0.5))); n -= 1
    if spots: o.append(houses(name + 'homes', spots, size, mat(name + 'wall', attr='c', air=air, glow=0.08)))
    tx, ty = rng.uniform(x0, x1, n_tree), rng.uniform(0, deep, n_tree); ok = (look(d, tx, ty) > 1.8) & (look(steep[..., 0], tx, ty) < 0.4) & (look(sand[..., 0], tx, ty) < 0.2) & (rng.random(n_tree) < S(fbm(tx / 11 + 60, ty / 11 + 60, seed + 7), 0.38, 0.56) + 0.10)
    for q in spots: ok &= ~((np.abs(tx - q[0]) < size * 1.0) & (ty < q[1] + size * 0.3) & (ty > q[1] - size * 2.4)) # keep the fronts of the houses open
    tx, ty = tx[ok], ty[ok]; h = tree * (0.55 + 0.75 * rng.random(len(tx))); o += plant(name + 'tree', kinds, np.c_[tx, ty, look(z, tx, ty) - 0.15], h, mat(name + 'leaf', attr='c', air=air, wild=0.8)); print(name, len(tx), len(spots)); return o
bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
leafy = [crown(q, 26, 2600, 0.024, wide=w, tall=t) for q, w, t in ((11, 1, 1), (12, 1.3, 0.82), (13, 0.8, 1.1), (14, 1.15, 0.95))] + [crown(15, 16, 1500, 0.024, cone=True)]; plain = [crown(q, 20, 1100, 0.034, wide=w, tall=t) for q, w, t in ((1, 1, 1), (2, 1.25, 0.8), (3, 0.75, 1.1))]
def kind(c, size, tint): return c[0] * size, c[1], c[2] * tint # a species: its build and its color
leafy = [kind(c, q, t) for c, q, t in zip(leafy, ((1, 1, 1), (0.8, 0.8, 1), (0.95, 0.95, 1.45), (0.7, 0.7, 0.75), (1.1, 1.1, 1.75)), ((1, 1, 1), (1.5, 1.2, 0.8), (0.8, 0.95, 1.2), (1.25, 1.12, 1), (0.6, 0.8, 1.3)))]; leafy.append(kind(leafy[4], (0.9, 0.9, 0.75), (1.2, 1.1, 0.9)))
plain = [kind(c, q, t) for c, q, t in zip(plain, ((1, 1, 1), (0.75, 0.75, 0.8), (0.9, 0.9, 1.5)), ((1, 1, 1), (1.4, 1.15, 0.8), (0.7, 0.9, 1.2)))] + [kind(leafy[4], 0.9, (1, 1, 1))]
near_ = land('near', -80, 80, 44, 0.25,
    lambda x: 6 + 5 * np.sin(x * 0.17 + 0.6) + 3 * np.sin(x * 0.41) - 7 * bump(x, -14, 7) + 7 * bump(x, -28, 5) + 90 * S(x, -6, 1) * S(19 - x, 0, 6) - 6 * bump(x, 24, 6) + 6 * bump(x, 37, 5), # two headlands with coves between, open water from x = -3 to 16
    lambda x: 5.6 * bump(x, -14, 8) + 4.2 * bump(x, -41, 7) + 3.0 * bump(x, -62, 9) + 4.4 * bump(x, 24, 6.5) + 3.4 * bump(x, 52, 10), lambda x: 6 + 5 * bump(x, -45, 22) + 5 * bump(x, 55, 22), 1500, 31, 4.6, 5200, [(-27, 20, 6, 7), (-14, 14, 3, 2), (-50, 24, 7, 6), (33, 18, 5, 5), (24, 14, 2, 1), (58, 24, 8, 6)], 3.0, leafy)
stacks = [] # sea stacks before the headlands
for k, (x, y, w, h) in enumerate(((-5.2, -3, 2.0, 4.6), (-2.2, 1, 1.1, 2.3), (17.6, -2, 1.5, 3.2), (-33, -4, 1.3, 1.9))):
    t, u = np.meshgrid(np.linspace(0, 2 * math.pi, 48, endpoint=False), np.linspace(0, 1, 24), indexing='ij'); q = w * np.where(u < 0.86, 1.05 - 0.35 * u, 0.75 * np.sqrt(np.clip((1 - u) / 0.14, 0, 1))) * (0.7 + 0.6 * fbm(np.cos(t) * 2 + 9 + k, np.sin(t) * 2 + 9 + u * 3, 70 + k)); z = -0.6 + (h + 0.6) * np.minimum(u / 0.9, 1) ** 0.9; top = S(u, 0.80, 0.86)[..., None]
    lay = (0.55 + 0.45 * vnoise(np.cos(t) * 2 + 20, z * 1.6 + 20, 80 + k))[..., None] * (1 - 0.6 * S(0.5 - z, 0, 0.3))[..., None]; stacks.append(mesh('stack', np.stack([x + np.cos(t) * q, y + np.sin(t) * q, z], -1).reshape(-1, 3), gridF(48, 24, True), mat('stack', attr='c', air=1500), (np.array((0.62, 0.48, 0.32)) * lay * (1 - top) + np.array((0.18, 0.40, 0.05)) * top).reshape(-1, 3)))
near_ += stacks
mid_ = land('mid', -100, 100, 60, 0.35, lambda x: 14 + 5 * np.sin(x * 0.11 + 2) + 3 * np.sin(x * 0.31), lambda x: 1.0 + 2.2 * bump(x, -30, 12) + 2.0 * bump(x, 44, 14), lambda x: 5 + 4 * bump(x, -40, 25) + 3.5 * bump(x, 60, 30), 420, 41, 5.0, 3600, [(4, 24, 17, 30), (-55, 30, 14, 12), (55, 30, 14, 12)], 3.0, plain)
def bridge(x0, x1, y, deck, arch, m): # white stone arches: the face is one sheet with round holes
    V, F, n = [], [], 0; k = int(round((x1 - x0) / arch)); w = (x1 - x0) / k
    def quad(*p): nonlocal n; V.extend(p); F.append((n, n + 1, n + 2, n + 3)); n += 4
    for i in range(k):
        a = x0 + i * w; pier = 0.13 * w; A = np.linspace(math.pi, 0, 25); ax = a + w / 2 + np.cos(A) * (w / 2 - pier); az_ = 0.6 + np.sin(A) * (deck - 1.9)
        for d0, sgn in ((y, 1), (y + 3.4, -1)):
            for l, r_ in ((a, a + pier), (a + w - pier, a + w)): quad((l, d0, -1), (r_, d0, -1), (r_, d0, deck), (l, d0, deck))
        for j in range(24): quad((ax[j], y, az_[j]), (ax[j + 1], y, az_[j + 1]), (ax[j + 1], y, deck), (ax[j], y, deck)); quad((ax[j], y, az_[j]), (ax[j], y + 3.4, az_[j]), (ax[j + 1], y + 3.4, az_[j + 1]), (ax[j + 1], y, az_[j + 1]))
        quad((a + pier, y, -1), (a + pier, y + 3.4, -1), (a + pier, y + 3.4, 0.6), (a + pier, y, 0.6)); quad((a + w - pier, y, -1), (a + w - pier, y + 3.4, -1), (a + w - pier, y + 3.4, 0.6), (a + w - pier, y, 0.6))
    for z0, z1, out in ((deck - 0.1, deck + 0.35, 0.5), (deck + 0.8, deck + 1.0, 0.2)): quad((x0, y - out, z0), (x1, y - out, z0), (x1, y - out, z1), (x0, y - out, z1)); quad((x0, y - out, z1), (x1, y - out, z1), (x1, y + 4, z1), (x0, y + 4, z1))
    for p in np.arange(x0, x1, 0.8): quad((p, y - 0.2, deck + 0.3), (p + 0.28, y - 0.2, deck + 0.3), (p + 0.28, y - 0.2, deck + 0.85), (p, y - 0.2, deck + 0.85))
    return mesh('bridge', V, F, m, np.full((n, 3), (0.70, 0.62, 0.48)), smooth=False)
mid_.append(bridge(-34, 46, 0, 6.2, 10, mat('bridge', attr='c', air=600, glow=0.06)))
def strip_of(objs, wide, rows): # row 0 = the top; the water's edge at y = 0 falls on the row of 1 m from the bottom
    for o in near_ + mid_: o.hide_render = o not in objs
    sc.render.resolution_x, sc.render.resolution_y = 2048, rows; cam.data.ortho_scale = wide; tall = wide * rows / 2048; v = tall / 2 - 1.0; cam.location = (0, -300 * math.cos(TILT) , v / math.cos(TILT) + 300 * math.sin(TILT)); cam.data.clip_end = 2000
    p = f'/tmp/_s_{os.getpid()}.png'; sc.render.image_settings.color_depth = '8'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(p).convert('RGBA')).astype('f') / 255; os.remove(p); return a.copy()
for o in near_ + mid_: # View Distance counts from 300 m back: bring the air back to the strip
    for sl in o.material_slots:
        for q in sl.material.node_tree.nodes:
            if q.type == 'MATH' and q.operation == 'DIVIDE': k = q.inputs[1].default_value; q.inputs[1].default_value = k * (1 if k < -1000 else 1.6)
shore = [strip_of(near_, 160, 384), strip_of(mid_, 200, 256)]
def bleed(a): # the color of the nearest land goes into the empty pixels, so no fringe shows where the edge is filtered
    c, w = a[..., :3] * (a[..., 3:] > 0.5), (a[..., 3:] > 0.5).astype('f')
    for _ in range(24): c2 = sum(np.roll(c, d, ax) for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))); w2 = sum(np.roll(w, d, ax) for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))); e = (w == 0) & (w2 > 0); c = np.where(e, c2 / np.maximum(w2, 1), c); w = np.where(e, 1, w)
    a[..., :3] = np.where(a[..., 3:] > 0.98, a[..., :3], np.where(w > 0, c, (0.42, 0.68, 0.96))); return a
full = np.concatenate([bleed(a) for a in [sky, strip] + shore])
os.makedirs(OUT + '/bake', exist_ok=True); Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype('uint8')).save(OUT + '/bake/horizon.webp', quality=86, method=6, exact=True); print(os.path.getsize(OUT + '/bake/horizon.webp'))
