# The far world of the trail and the bluff: a hill-country valley built whole and traced from one hilltop, then cut into three rings by distance.
# Run: python vista.py OUTDIR [--fast] -> bake/vista.webp, 4096 x 1024, rows from the top: far valley, middle hills, near oaks (src/vista.js reads them)
# Run with --coast -> bake/coast.webp, 4096 x 1536: the same land cut by a sea on the right (cliffs, stacks, a road, roofs). The open sea is left see-through; src/vista.js draws it live.
# Metres; the eye stands at (0, 0, EYE), +y is ahead of the player (-z in the game), +x to the right.
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector
from PIL import Image

OUT, FAST = sys.argv[1], '--fast' in sys.argv
COAST = '--coast' in sys.argv; EYE = 400.0 if COAST else 275.0; W = 4096
ROWS = [(-13.5, 5.0, 372), (-17.0, 4.5, 344), (-38.0, 1.0, 296)]  # lowest and highest angle of each ring, and its rows of pixels
if COAST: ROWS = [(-22.0, 5.0, 594), (-32.0, 3.5, 500), (-42.0, -3.0, 430)]
rng = np.random.default_rng(5); R = random.Random(5)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def vnoise(x, y, seed): # value noise, any array shape
    g = np.random.default_rng(seed).random((256, 256)).astype('f'); i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = S(x - i, 0, 1), S(y - j, 0, 1); G = lambda a, b: g[a & 255, b & 255]
    return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v
def fbm(x, y, seed, n=4): return sum(vnoise(x * 2 ** k, y * 2 ** k, seed + k) * 0.5 ** (k + 1) for k in range(n)) / (1 - 0.5 ** n)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12 if FAST else 24 if COAST else 40; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 3; sc.cycles.transparent_max_bounces = 8
sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.use_persistent_data = not COAST # the sea picture needs the memory more
def link(o): sc.collection.objects.link(o); return o
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.26, 0.48, 1, 1); bg.inputs[1].default_value = 0.6 if COAST else 0.75
sun = link(bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))); sun.data.energy = 7.5 if COAST else 4.6; sun.data.angle = 0.01; sun.data.color = (1, 0.93, 0.76)
az, el = (math.radians(66), math.radians(25)) if COAST else (math.radians(100), math.radians(40)); sun.rotation_euler = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler() # from the right, so that every crown and roof has a light and a dark side
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.location = (0, 0, EYE); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.data.clip_end = 40000; sc.camera = cam

# ---------- materials: light from Cycles, then blue air by distance ----------
def mat(name, color=None, attr=None, img=None, air=9000, tone=(0.22, 0.50, 0.96), wild=0, glow=0, hole=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new; N = lambda k: nt.nodes.new('ShaderNode' + k)
    out, d, mix, em, vd = N('OutputMaterial'), N('BsdfDiffuse'), N('MixShader'), N('Emission'), N('CameraData'); em.inputs[0].default_value = (*tone, 1)
    k = N('Math'); k.operation = 'DIVIDE'; L(vd.outputs['View Distance'], k.inputs[0]); k.inputs[1].default_value = -air; e = N('Math'); e.operation = 'EXPONENT'; L(k.outputs[0], e.inputs[0])
    if color: d.inputs[0].default_value = (*color, 1); src = None
    if attr: a = N('VertexColor'); a.layer_name = attr; src = a.outputs[0]
    if img: a = N('TexImage'); a.image = img; a.interpolation = 'Cubic'; src = a.outputs[0]
    if wild: # every tree its own green
        o, hs = N('ObjectInfo'), N('HueSaturation'); r = N('MapRange'); L(o.outputs['Random'], r.inputs[0]); r.inputs[3].default_value = 0.5 - 0.035 * wild; r.inputs[4].default_value = 0.5 + 0.02 * wild; L(r.outputs[0], hs.inputs['Hue'])
        q = N('Math'); q.operation = 'MULTIPLY'; L(o.outputs['Random'], q.inputs[0]); q.inputs[1].default_value = 7.31; f = N('Math'); f.operation = 'FRACT'; L(q.outputs[0], f.inputs[0]); r2 = N('MapRange'); L(f.outputs[0], r2.inputs[0]); r2.inputs[3].default_value = 1 - 0.45 * wild; r2.inputs[4].default_value = 1 + 0.35 * wild; L(r2.outputs[0], hs.inputs['Value']); L(src, hs.inputs['Color']); src = hs.outputs[0]
    if src: L(src, d.inputs[0])
    top = d
    if glow: ad, g = N('AddShader'), N('Emission'); g.inputs[1].default_value = glow; (L(src, g.inputs[0]) if src else g.inputs[0].__setattr__('default_value', (*color, 1))); L(d.outputs[0], ad.inputs[0]); L(g.outputs[0], ad.inputs[1]); top = ad
    L(e.outputs[0], mix.inputs[0]); L(em.outputs[0], mix.inputs[1]); L(top.outputs[0], mix.inputs[2])
    if hole: ho, m2 = N('Holdout'), N('MixShader'); L(a.outputs['Alpha'], m2.inputs[0]); L(ho.outputs[0], m2.inputs[1]); L(mix.outputs[0], m2.inputs[2]); mix = m2 # see-through where the picture is
    L(mix.outputs[0], out.inputs[0]); return m

def crags(m): # cliffs in the shader, sharp at any distance: every steep face is dark rock, split by clefts, beds and cracks, lit on its lips; the turf gets blades of light and shade
    nt = m.node_tree; L = nt.links.new; N = lambda k: nt.nodes.new('ShaderNode' + k); d = next(q for q in nt.nodes if q.type == 'BSDF_DIFFUSE'); src = d.inputs[0].links[0].from_socket; geo = N('NewGeometry')
    def noise_(sx, sy, sz, detail=6): mp, t = N('Mapping'), N('TexNoise'); L(geo.outputs['Position'], mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1 / sx, 1 / sy, 1 / sz); L(mp.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = 0.65; return t.outputs[0]
    def ramp_(f, *stops): r = N('ValToRGB'); L(f, r.inputs[0]); e = r.color_ramp.elements; [e.new(0.5) for _ in stops[2:]]; [(setattr(e[i], 'position', p), setattr(e[i], 'color', (*c, 1))) for i, (p, c) in enumerate(stops)]; return r.outputs[0]
    def mix_(kind, f, a, b): x = N('MixRGB'); x.blend_type = kind; (L(f, x.inputs[0]) if hasattr(f, 'links') else x.inputs[0].__setattr__('default_value', f)); L(a, x.inputs[1]); L(b, x.inputs[2]); return x.outputs[0]
    g3 = lambda v: (v, v, v); cleft, bed_, grain, turf = noise_(16, 16, 95), noise_(120, 120, 7, 4), noise_(5, 5, 6, 3), noise_(14, 14, 14, 8); vo, mp = N('TexVoronoi'), N('Mapping'); vo.feature = 'DISTANCE_TO_EDGE'; L(geo.outputs['Position'], mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1 / 24, 1 / 24, 1 / 46); L(mp.outputs[0], vo.inputs['Vector']); vo.inputs['Scale'].default_value = 1
    rock = ramp_(cleft, (0.30, (0.035, 0.035, 0.05)), (0.48, (0.17, 0.145, 0.13)), (0.58, (0.46, 0.38, 0.30)), (0.70, (0.85, 0.74, 0.56))); rock = mix_('MULTIPLY', 0.7, rock, ramp_(bed_, (0.38, g3(0.35)), (0.58, g3(1.15)))); rock = mix_('MULTIPLY', 0.8, rock, ramp_(vo.outputs[0], (0.0, g3(0.12)), (0.07, g3(1.0)))); rock = mix_('MULTIPLY', 0.5, rock, ramp_(grain, (0.3, g3(0.5)), (0.7, g3(1.3))))
    land = mix_('MULTIPLY', 0.75, src, ramp_(turf, (0.32, g3(0.35)), (0.52, g3(0.95)), (0.7, (1.6, 1.45, 1.0))))
    sep, st = N('SeparateXYZ'), N('MapRange'); L(geo.outputs['Normal'], sep.inputs[0]); L(sep.outputs[2], st.inputs[0]); st.inputs[1].default_value, st.inputs[2].default_value, st.inputs[3].default_value, st.inputs[4].default_value = 0.80, 0.62, 0, 1
    pz, hi = N('SeparateXYZ'), N('MapRange'); L(geo.outputs['Position'], pz.inputs[0]); L(pz.outputs[2], hi.inputs[0]); hi.inputs[1].default_value, hi.inputs[2].default_value = 1.0, 4.0; k = N('Math'); k.operation = 'MULTIPLY'; L(st.outputs[0], k.inputs[0]); L(hi.outputs[0], k.inputs[1])
    L(mix_('MIX', k.outputs[0], land, rock), d.inputs[0]); b = N('Bump'); b.inputs['Distance'].default_value = 14; b.inputs['Strength'].default_value = 0.9; L(cleft, b.inputs['Height']); mn = N('MixRGB'); L(k.outputs[0], mn.inputs[0]); L(geo.outputs['Normal'], mn.inputs[1]); L(b.outputs[0], mn.inputs[2]); L(mn.outputs[0], d.inputs['Normal'])
def mesh(name, V, F, m, col=None, uv=None, smooth=True): # V n x 3, F m x k
    me = bpy.data.meshes.new(name); me.from_pydata([], [], []); me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, 'f').ravel()); F = np.asarray(F); k = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype('i')); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype='i')); me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    if col is not None: a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(V))].astype('f').ravel())
    if uv is not None: u = me.uv_layers.new(); u.data.foreach_set('uv', np.asarray(uv, 'f')[F.ravel()].ravel())
    if m: me.materials.append(m)
    return link(bpy.data.objects.new(name, me))
def gridF(n, k, wrap=False): i, j = np.meshgrid(np.arange(n if wrap else n - 1), np.arange(k - 1), indexing='ij'); i2 = (i + 1) % n; return np.stack([i * k + j, i2 * k + j, i2 * k + j + 1, i * k + j + 1], -1).reshape(-1, 4)[:, ::-1]

# ---------- trees ----------
def ico(n):
    import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); return V, F
def crown(seed, lobes, leaves, size, wide=1.0, tall=1.0, cone=False): # a 1 m tree: dark heart, leaf sprays that go from blue-green below to lime on top
    r = np.random.default_rng(seed); iv, jf = ico(2); V, F, C, n = [], [], [], 0; L = []
    for i in range(lobes):
        a, q = r.random() * 6.28, r.random() ** 0.6; h = r.random()
        if cone: c = np.array([math.cos(a) * 0.17 * (1 - h) * q, math.sin(a) * 0.17 * (1 - h) * q, 0.12 + 0.82 * h]); s = 0.17 * (1.05 - h) + 0.03
        else: c = np.array([math.cos(a) * 0.36 * wide * q, math.sin(a) * 0.36 * wide * q, tall * (0.42 + 0.34 * h * (1 - 0.6 * q))]); s = 0.17 + 0.09 * r.random()
        L.append((c, s))
    for c, s in L:
        d = 1 + 0.22 * (vnoise(iv[:, 0] * 2.3 + seed * 9 + c[0] * 40, iv[:, 1] * 2.3 + iv[:, 2] * 1.7 + 60, seed) - 0.5)
        v = c + iv * d[:, None] * s * (0.86 if leaves else 1) * [1, 1, 0.86]; k = np.clip((v[:, 2] - 0.3) / 0.6 * 0.65 + 0.35 * (iv[:, 2] * 0.5 + 0.5), 0, 1); V.append(v); F.append(np.c_[jf, jf[:, 2]] + n); C.append(ramp(k * (0.55 if leaves else 1))); n += len(v)
    F = [f[:, :3] for f in F]
    if leaves: # sprays: small tilted triangles on the shell
        p, cs = [], []
        for c, s in L:
            m = int(leaves * s * s / 0.05); d = r.normal(size=(m, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 2] = np.where(d[:, 2] < -0.35, -d[:, 2], d[:, 2]); q = c + d * s * (0.88 + 0.24 * r.random((m, 1))) * [1, 1, 0.86]
            t = np.cross(d, r.normal(size=(m, 3))); t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(d, t) + d * 0.35 * r.normal(size=(m, 1)); z = size * (0.6 + 0.8 * r.random((m, 1)))
            p.append(np.stack([q - t * z, q + t * z, q + b * z * 1.5], 1)); k = np.clip((q[:, 2] - 0.3) / 0.6 * 0.6 + 0.42 * (d[:, 2] * 0.5 + 0.5) + 0.16 * r.normal(size=m), 0, 1.1); cs.append(np.repeat(ramp(k), 3, 0))
        p = np.concatenate(p); V.append(p.reshape(-1, 3)); F.append(np.arange(len(p) * 3).reshape(-1, 3) + n); C.append(np.concatenate(cs)); n += len(p) * 3
    th = np.arange(7) / 7 * 6.28; ring = lambda z, q: np.c_[np.cos(th) * q, np.sin(th) * q, np.full(7, z)]; V.append(np.r_[ring(-0.12, 0.035), ring(0.5, 0.022)]); i = np.arange(7); j = (i + 1) % 7; F.append(np.r_[np.c_[i, j, j + 7], np.c_[i, j + 7, i + 7]] + n); C.append(np.full((14, 3), (0.10, 0.07, 0.05)))
    return np.concatenate(V), np.concatenate(F), np.concatenate(C)
def ramp(k): # deep blue-green, green, lime
    k = np.asarray(k)[:, None]; a, b, c, d = (np.array(q) for q in ((0.008, 0.050, 0.030), (0.030, 0.150, 0.022), (0.150, 0.340, 0.022), (0.400, 0.560, 0.040)))
    return np.where(k < 0.35, a + (b - a) * k / 0.35, np.where(k < 0.7, b + (c - b) * (k - 0.35) / 0.35, c + (d - c) * (np.minimum(k, 1.1) - 0.7) / 0.3))
def plant(name, kinds, P, H, m): # P n x 3 feet, H heights; one instancer per kind
    k = rng.integers(0, len(kinds), len(P)); hold = []
    for i, (V, F, C) in enumerate(kinds):
        p, h = P[k == i], H[k == i]; n = len(p)
        if not n: continue
        a = rng.random(n) * 6.28; q = np.stack([np.stack([np.cos(a + b), np.sin(a + b), 0 * a], -1) for b in (0, math.pi / 2, math.pi, math.pi * 1.5)], 1) * h[:, None, None] * 0.7071 + p[:, None]
        ho = mesh(name + 'spots', q.reshape(-1, 3), np.arange(n * 4).reshape(-1, 4), None); t = mesh(name, V, F, m, C, smooth=False); t.parent = ho
        ho.instance_type = 'FACES'; ho.use_instance_faces_scale = True; ho.show_instancer_for_render = False; hold += [ho, t]
    return hold

# ---------- houses ----------
ROOF = [(0.72, 0.13, 0.05), (0.80, 0.22, 0.07), (0.05, 0.30, 0.42), (0.62, 0.08, 0.07), (0.10, 0.20, 0.45), (0.85, 0.40, 0.12), (0.70, 0.72, 0.74)]; WALL = [(0.92, 0.88, 0.78), (0.95, 0.94, 0.90), (0.85, 0.72, 0.52), (0.70, 0.82, 0.88)]
def houses(name, P, size, m):
    V, F, C, n = [], [], [], 0
    for x, y, z, turn in P:
        w, d, h = size * R.uniform(0.8, 1.5), size * R.uniform(0.7, 0.95), size * R.uniform(0.42, 0.8); c, s = math.cos(turn), math.sin(turn); roof, wall = R.choice(ROOF), R.choice(WALL); T = lambda pts: [(x + a * c - b * s, y + a * s + b * c, z + q) for a, b, q in pts]
        def quad(pts, col): nonlocal n; V.extend(T(pts)); F.append((n, n + 1, n + 2, n + 3)); C.extend([col] * 4); n += 4
        W2, D2, r = w / 2, d / 2, d * 0.42
        for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if sx: quad([(sx * W2, -D2, -size), (sx * W2, D2, -size), (sx * W2, D2, h), (sx * W2, -D2, h)], wall); quad([(sx * W2, -D2, h), (sx * W2, D2, h), (sx * W2, 0, h + r), (sx * W2, 0, h + r)], wall)
            else: 
                quad([(-W2, sy * D2, -size), (W2, sy * D2, -size), (W2, sy * D2, h), (-W2, sy * D2, h)], wall); o = 1.12; quad([(-W2 * o, sy * D2 * 1.2, h - r * 0.2), (W2 * o, sy * D2 * 1.2, h - r * 0.2), (W2 * o, 0, h + r * 1.05), (-W2 * o, 0, h + r * 1.05)], roof)
                e = 1.012; k = max(2, int(w / size * 3))
                for i in range(k): a = -W2 + w * (i + 0.5) / k; quad([(a - w * 0.09 / k * 2.6, sy * D2 * e, h * 0.32), (a + w * 0.09 / k * 2.6, sy * D2 * e, h * 0.32), (a + w * 0.09 / k * 2.6, sy * D2 * e, h * 0.78), (a - w * 0.09 / k * 2.6, sy * D2 * e, h * 0.78)], (0.05, 0.09, 0.16))
    return mesh(name, V, F, m, np.array(C), smooth=False)

# ---------- ring A: the valley. Height and color are painted from above, 3 m to the pixel ----------
SPAN, CX, CY = 10000.0, 0.0, 2300.0; n = 1024 if FAST else 1152 if COAST else 1536; n2 = 2048 if FAST else 2304 if COAST else 3072
def curve(P, k=30): # smooth line through (x, y, half width)
    P = np.array(P, float); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, k, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
RIVER = curve([(-2300, 700, 34), (-1500, 1050, 40), (-900, 1000, 46), (-520, 1230, 56), (-640, 1600, 70), (-300, 1800, 130), (150, 1780, 230), (420, 2350, 430), (150, 3100, 760), (700, 3900, 1150), (1300, 4900, 1500), (900, 6000, 1700)])
ARM = curve([(420, 2350, 200), (1050, 2300, 210), (1700, 2500, 260), (2500, 2300, 160), (3600, 2500, 120)])
ROADS = [curve(p) for p in ([(-900, 560, 0), (-560, 800, 0), (-330, 1010, 0), (-90, 1130, 0), (120, 1330, 0), (420, 1480, 0), (560, 1750, 0), (900, 1960, 0), (1400, 1950, 0), (2300, 1700, 0)], [(120, 1330, 0), (330, 1150, 0), (420, 900, 0), (800, 700, 0), (1500, 640, 0)], [(-330, 1010, 0), (-520, 900, 0), (-1100, 780, 0), (-1900, 500, 0)], [(-900, 1500, 0), (-1000, 2000, 0), (-700, 2500, 0), (-520, 3200, 0), (-1000, 4200, 0)])]
if COAST:
    SHORE = curve([(-5200, 5300, 0), (-3000, 4800, 0), (-1500, 4400, 0), (-500, 4150, 0), (300, 3800, 0), (330, 3560, 0), (-120, 3250, 0), (-430, 2920, 0), (-260, 2620, 0), (-40, 2380, 0), (-330, 2060, 0), (-540, 1760, 0), (-300, 1470, 0), (70, 1310, 0), (130, 1080, 0), (-50, 900, 0), (80, 700, 0), (340, 420, 0), (520, 0, 0), (700, -700, 0), (900, -1600, 0), (1100, -2900, 0)], 12)
    ROADS = [curve(p) for p in ([(-60, 560, 0), (-230, 800, 0), (-420, 960, 0), (-250, 1180, 0), (-520, 1400, 0), (-800, 1620, 0), (-740, 1900, 0), (-520, 2130, 0), (-700, 2400, 0), (-640, 2800, 0), (-380, 3150, 0), (-260, 3500, 0), (-60, 3700, 0)], [(-420, 960, 0), (-900, 1080, 0), (-1300, 1500, 0), (-1250, 2100, 0), (-1700, 2700, 0), (-2700, 3100, 0), (-4000, 3300, 0)], [(-800, 1620, 0), (-1250, 1800, 0), (-1900, 1650, 0), (-2800, 1900, 0), (-4500, 1700, 0)], [(-900, 1080, 0), (-1500, 900, 0), (-2400, 700, 0)])]
def near(x, y, line, wide=False): # metres to a line (less its half width)
    d = np.full(x.shape, 1e9, 'f')
    for px, py, w in line: d = np.minimum(d, np.hypot(x - px, y - py).astype('f') - (w if wide else 0))
    return d
def up(a, m): return np.asarray(Image.fromarray(a.astype('f')).resize((m, m), Image.BICUBIC))
def plane(m): c = ((np.arange(m) + 0.5) / m * SPAN).astype('f'); return np.meshgrid(CX - SPAN / 2 + c, CY - SPAN / 2 + c) # row = y
x0, y0 = plane(512)
if COAST: from PIL import ImageDraw; o_ = Image.new('L', (512, 512)); ImageDraw.Draw(o_).polygon([((px - CX) / SPAN * 512 + 256, (py - CY) / SPAN * 512 + 256) for px, py, _ in SHORE] + [(-80, -80)], fill=1); shore0 = near(x0, y0, SHORE) * np.where(np.asarray(o_) > 0, 1, -1)
else: shore0 = np.minimum(near(x0, y0, RIVER, True), near(x0, y0, ARM, True))
def field(x, y, m):
    if COAST:
        shore = up(shore0, m) + 80 * (fbm(x / 260, y / 260, 11) - 0.5) + 46 * (fbm(x / 60, y / 60, 12) - 0.5); base = S(shore, 0, 30)
        for ix, iy, ir in ((20, 2790, 52), (130, 2690, 34), (-90, 2560, 26), (470, 3600, 60), (600, 3680, 34), (230, 2330, 30), (330, 1230, 30), (240, 1330, 40), (-130, 1960, 30), (3300, 5600, 330), (2500, 5900, 200)): shore = np.maximum(shore, ir - np.hypot(x - ix, y - iy) + ir * 0.9 * (fbm(x / 40, y / 40, 14) - 0.5)) # stacks and two far islands
        rim = np.maximum(S(fbm(x / 420, y / 420, 21, 2), 0.30, 0.40), np.maximum(S(y, 2500, 2900) * S(shore, 700, 200), 1 - base)); edge_ = 18 * vnoise(x / 17, y / 17, 77)
        top = 62 + 48 * S(y, 1500, 3000) + 22 * (fbm(x / 160, y / 160, 33) - 0.5) - 45 * S(base, 1, 0)
        return np.where(shore < 0, np.maximum(shore * 0.2, -12), S(shore, edge_ * rim, edge_ * rim + 20 + 150 * (1 - rim)) * (6 + (top - 6) * rim)) + S(shore, 60, 1300) * ((fbm(x / 1100, y / 1100, 31, 3) - 0.40) * 230 + 40) * S(np.hypot(x, y), 500, 1500) + 250 * S(shore, 180, 1500) * S(-y, -3400, -1500) * S(np.hypot(x, y), 450, 1100), shore, rim # the land climbs from the cliffs to a wooded shoulder on the left
    shore = up(shore0, m) + 70 * (fbm(x / 330, y / 330, 11) - 0.5) + 26 * (fbm(x / 80, y / 80, 12) - 0.5)
    for ix, iy, ir in ((760, 3350, 260), (-330, 2750, 190), (1650, 3950, 330), (330, 2130, 90), (150, 4300, 240)): shore = np.maximum(shore, ir - np.hypot(x - ix, (y - iy) * 0.7) + 90 * (fbm(x / 120, y / 120, 14) - 0.5)) # islands
    rim = S(fbm(x / 700, y / 700, 21, 2) + 0.16 * S(x, 100, 600), 0.44, 0.58) # where the shore is a limestone cliff
    h = np.where(shore < 0, np.maximum(shore * 0.2, -12), S(shore, 0, 26 + 170 * (1 - rim)) * (5 + 62 * rim)) + S(shore, 30, 900) * (fbm(x / 1300, y / 1300, 31, 3) - 0.42) * 190 * S(np.hypot(x, y), 500, 1500)
    return h, shore, rim
X, Y = plane(n); H, SH, RIM = field(X, Y, n)
at = lambda A, x, y: A[np.clip(((y - CY) / SPAN + 0.5) * A.shape[0], 0, A.shape[0] - 1).astype(int), np.clip(((x - CX) / SPAN + 0.5) * A.shape[0], 0, A.shape[0] - 1).astype(int)]
X2, Y2 = plane(n2); H2, SH2, RIM2 = field(X2, Y2, n2)
wood2 = fbm(X2 / 520, Y2 / 520, 41); turn = 0.35 + 0.5 * np.round(vnoise(X2 / 1500, Y2 / 1500, 51) * 3); c, s = np.cos(turn), np.sin(turn); FW, FD = (120, 66) if COAST else (190, 105); a, b = (X2 * c + Y2 * s) / FW, (Y2 * c - X2 * s) / FD + 0.23 * np.floor((X2 * c + Y2 * s) / FW)
i, j = np.floor(a).astype(int), np.floor(b).astype(int); key = (np.sin(i * 127.1 + j * 311.7 + np.round(turn * 10) * 17.3) * 43758.5453) % 1; edge = np.minimum(np.minimum(a - i, i + 1 - a) * FW, np.minimum(b - j, j + 1 - b) * FD)
CROP = np.array([(0.34, 0.56, 0.05), (0.18, 0.42, 0.05), (0.60, 0.62, 0.09), (0.10, 0.30, 0.05), (0.80, 0.60, 0.14), (0.26, 0.52, 0.07), (0.46, 0.66, 0.08), (0.15, 0.37, 0.10)]); col = CROP[(key * 8).astype(int)] * (0.86 + 0.28 * ((key * 91) % 1))[..., None]
if COAST: CROP2 = np.array([(0.42, 0.16, 0.62), (0.86, 0.62, 0.06), (0.80, 0.26, 0.42), (0.55, 0.30, 0.75)]); m_ = (key * 173) % 1 < 0.15; col = col * (0.62, 0.62, 0.8); col = np.where(m_[..., None], CROP2[((key * 61) % 1 * 4).astype(int)], col) # flower fields
stripe = 0.5 + 0.5 * np.sin(np.where((key * 37) % 1 < 0.5, a * FW, b * FD) * 6.283 / (9 if COAST else 15)); col *= (1 - 0.30 * stripe * ((key * 53) % 1 < 0.6))[..., None]
grass = np.array((0.075, 0.185, 0.035) if COAST else (0.24, 0.47, 0.05)) * (0.6 + 0.9 * fbm(X2 / 90, Y2 / 90, 61))[..., None]; farm2 = S((0.55 if COAST else 0.53) - wood2, 0, 0.02) * S(SH2, 45, 75) * (S(np.hypot(X2, Y2), 480, 520) if COAST else 1); col = grass + (col - grass) * farm2[..., None]; col = np.where(((edge < 3.2) & (farm2 > 0.5))[..., None], (0.10, 0.24, 0.05), col)
gy, gx = np.gradient(H2, SPAN / n2); steep = S(np.hypot(gx, gy), 0.34, 0.62) * S(SH2, -6, 3); strata = 0.68 + 0.32 * np.sin(H2 * 0.75 + 3 * vnoise(X2 / 30, Y2 / 30, 71)); rock = np.array((0.84, 0.70, 0.48))[None, None] * strata[..., None]
if COAST: steep = steep * S(-SH2, -420, -200) # rock at the shore, woods on the hills
if COAST: rock = np.array((0.30, 0.26, 0.24)) * (0.18 + 1.7 * vnoise(X2 / 9, Y2 / 9, 71) ** 1.6 + 0.35 * vnoise(X2 / 40, Y2 / 40, 72))[..., None] # grey rock, dark clefts running down the face
col = col + (rock - col) * steep[..., None]; beach = S(9 - np.abs(SH2 - 8), 0, 6) * (1 - RIM2); col = col + (np.array((0.96, 0.86, 0.62)) - col) * beach[..., None]
road2 = np.full(X2.shape, 1e9, 'f') # exact near the line only
for line in ROADS:
    for px, py, _ in np.concatenate([line[:-1] + (line[1:] - line[:-1]) * t for t in np.linspace(0, 1, 6, endpoint=False)]):
        q = 26; u, v = int(((px - CX) / SPAN + 0.5) * n2), int(((py - CY) / SPAN + 0.5) * n2); w = (slice(max(v - q, 0), v + q), slice(max(u - q, 0), u + q)); road2[w] = np.minimum(road2[w], np.hypot(X2[w] - px, Y2[w] - py))
road2 = np.where(SH2 < -4, 1e9, road2); k = S(road2, *((7, 4) if COAST else (9.5, 6.5)))[..., None]; col = col + (np.array((0.66, 0.62, 0.55) if COAST else (1.0, 0.95, 0.84)) - col) * k
depth = S(-SH2, 0, 230); foam = S(6 - np.abs(SH2 + 5 + 5 * (fbm(X2 / 24, Y2 / 24, 81) - 0.5)), 0, 3) * 0.85; water = np.array((0.05, 0.60, 0.68)) + (np.array((0.010, 0.15, 0.52)) - np.array((0.05, 0.60, 0.68))) * depth[..., None] ** 0.6
spark = S(vnoise(X2 / 6, Y2 / 30, 91) * (0.55 + 0.6 * np.exp(-((X2 / Y2.clip(1) - 0.2) / 0.16) ** 2)), 0.62, 0.8); water = water * (0.88 + 0.24 * fbm(X2 / 30, Y2 / 130, 93))[..., None] + foam[..., None] + spark[..., None] * 0.9
if COAST: # surf round every rock, white in rows; the open sea is see-through
    n_ = fbm(X2 / 26, Y2 / 26, 81); w_ = -SH2 + 26 * (n_ - 0.5); lace = S(fbm(X2 / 95, Y2 / 95, 83), 0.38, 0.56); foam = np.maximum(S(w_, 30, 10) * (0.55 + 0.45 * lace), np.maximum(0.8 * S(np.abs(w_ - 34 - 14 * lace), 7, 2) * S(n_, 0.46, 0.58) * lace, 0.5 * S(np.abs(w_ - 66), 6, 2) * S(n_, 0.55, 0.64))); water = np.array((0.04, 0.50, 0.66)) + (np.array((0.008, 0.16, 0.50)) - np.array((0.04, 0.50, 0.66))) * S(-SH2, 2, 60)[..., None]; water += (1 - water) * foam[..., None]
wet = SH2 < 0; pic = np.clip(np.where(wet[..., None], water, col), 0, 1)
im = bpy.data.images.new('ground', n2, n2, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([pic, S(SH2, -130, -24)[..., None] if COAST else np.ones((n2, n2, 1))], -1).astype('f').ravel())
AIR = 6500 if COAST else 11000; land = mat('land', img=im, air=AIR, glow=0.03 if COAST else 0.05, hole=COAST); COAST and crags(land); leafA = mat('leafA', attr='c', air=AIR, wild=1.3 if COAST else 1); wallA = mat('wallA', attr='c', air=9000 if COAST else 14000, glow=0.0 if COAST else 0.2)
if COAST:
    def fine(lo, hi, a0, a1, m): # m places from lo to hi, three times as close between a0 and a1
        q = np.linspace(lo, hi, 4000); d = 1 + 2.2 * S(q, a0 - 300, a0) * S(-q, -a1 - 300, -a1); c = np.concatenate([[0], np.cumsum((d[1:] + d[:-1]) / 2)]); return np.interp(np.linspace(0, c[-1], m), c, q).astype('f')
    X, Y = np.meshgrid(fine(CX - SPAN * 0.499, CX + SPAN * 0.499, -1500, 500, n), fine(CY - SPAN * 0.499, CY + SPAN * 0.499, 500, 3900, n))
    def pick_(A_): # read a map between its points
        u, v = [np.clip(((p_ - c_) / SPAN + 0.5) * n2 - 0.5, 0, n2 - 1.001) for p_, c_ in ((X, CX), (Y, CY))]; i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j; return ((A_[j, i] * (1 - fu) + A_[j, i + 1] * fu) * (1 - fv) + (A_[j + 1, i] * (1 - fu) + A_[j + 1, i + 1] * fu) * fv).astype('f')
    H = pick_(H2); k = pick_(steep); q = pick_(SH2)
    H = H + k * 9 * (fbm(X / 26, Y / 26, 121) - 0.5) + S(q, 20, 60) * 2.5 * (fbm(X / 30, Y / 30, 125) - 0.5); X = X + k * 26 * (fbm(X / 34 + H / 60, Y / 34, 122) - 0.5); Y = Y + k * 26 * (fbm(X / 34 + 50, Y / 34 + H / 60, 123) - 0.5)
A = [mesh('valley', np.c_[X.ravel(), Y.ravel(), np.maximum(H, 0).ravel()], gridF(n, n)[:, ::-1], land, uv=np.c_[(X.ravel() - CX) / SPAN + 0.5, (Y.ravel() - CY) / SPAN + 0.5])]
del pic, col, water, rock, grass, foam, spark, stripe, X, Y, x0, y0, im; import gc; gc.collect()
small = [crown(q, 9, 0, 0, wide=w, tall=t) for q, w, t in ((1, 1, 1), (2, 1.25, 0.8), (3, 0.75, 1.1), (4, 1.1, 0.9))] + [crown(5, 9, 0, 0, cone=True)]
TOWNS = ((-330, 1080, 70, 60), (-560, 1520, 80, 80), (-680, 2050, 90, 80), (-860, 2650, 120, 70), (-330, 3300, 110, 40), (-1350, 1750, 170, 170), (-1150, 1150, 110, 100), (-1750, 2450, 220, 170), (-2500, 1900, 260, 130), (-1600, 1000, 200, 110), (-2600, 2900, 300, 110), (-620, 640, 60, 26), (-1000, 420, 110, 60), (-1700, 150, 220, 90), (-1200, 1800, 900, 260)) # middle, spread, houses
N = 1700000 if COAST else 500000; u = rng.random(N); rr = 380 * (6400 / 380) ** (u ** 0.9); th = np.where(rng.random(N) < 0.7, rng.uniform(-1.5, 1.5, N), rng.uniform(-math.pi, math.pi, N)); tx, ty = np.sin(th) * rr, np.cos(th) * rr # even in the picture, not on the map
ok = (np.abs(tx - CX) < SPAN * 0.49) & (np.abs(ty - CY) < SPAN * 0.49) & (at(SH2, tx, ty) > 10) & (at(road2, tx, ty) > 13) & (at(steep, tx, ty) < 0.5); tx, ty = tx[ok], ty[ok]
farm, hedge = at(farm2, tx, ty) > 0.5, at(edge, tx, ty) < 7; take = np.where(farm, np.where(hedge, (0.5 if COAST else 0.22) * (at(vnoise(X2 / 200, Y2 / 200, 95), tx, ty) > (0.35 if COAST else 0.45)), 0.003), 0.55) * (0.35 if FAST else 1) * (1 - 0.65 * np.max([np.exp(-((tx - a_) ** 2 + (ty - b_) ** 2) / (1.6 * c_ * c_)) for a_, b_, c_, _ in TOWNS[:-1]], 0) if COAST else 1); ok = rng.random(len(tx)) < take; tx, ty = tx[ok], ty[ok]; far = np.hypot(tx, ty)
A += plant('treeA', [(V_, F_, C_ * 0.80) for V_, F_, C_ in small] + [(small[4][0], small[4][1], small[4][2] * 0.4)] if COAST else small, np.c_[tx, ty, at(H2, tx, ty) - 0.5], ((5 + 10 * rng.random(len(tx)) ** 2.4) * (0.65 + 0.8 * at(fbm(X2 / 260, Y2 / 260, 77), tx, ty)) if COAST else 9 + 8 * rng.random(len(tx))) * (1 + 0.9 * S(far, 1500, 5000)), leafA); print('trees A', len(tx))
spots = []
for cx, cy, sig, cnt in TOWNS if COAST else ((-150, 1230, 120, 60), (520, 1640, 140, 70), (900, 2020, 150, 60), (-960, 1720, 110, 34), (-560, 2900, 170, 40), (420, 960, 60, 14), (-1000, 800, 90, 20), (1900, 1800, 200, 40), (-1700, 3000, 300, 40), (0, 1700, 1500, 60), (0, -1200, 1300, 50)):
    for _ in range(cnt):
        x, y = R.gauss(cx, sig), R.gauss(cy, sig); X_, Y_ = np.array([x]), np.array([y])
        if at(SH2, X_, Y_)[0] > 14 and at(road2, X_, Y_)[0] > 15 and at(steep, X_, Y_)[0] < 0.4 and math.hypot(x, y) > (800 if COAST else 420) and all((x - p[0]) ** 2 + (y - p[1]) ** 2 > 700 for p in spots): spots.append((x, y, float(at(H2, X_, Y_)[0]), R.choice((0.35, 0.35 + math.pi / 2)) + R.uniform(-0.2, 0.2)))
A.append(houses('townA', spots, 11 if COAST else 19, wallA))
V, F = [], [] # sails and wakes on the water
for _ in range(400):
    x, y = R.uniform(-900, 2300), R.uniform(1700, 4600)
    if COAST: y *= 0.8
    if len(F) < (6 if COAST else 30) and at(SH2, np.array([x]), np.array([y]))[0] < -60: k, w = len(V), 6 + y / 600; V += [(x - w, y, 2), (x + w, y, 2), (x + w * 0.2, y, w * 3.2), (x + w * 0.1, y, w * 3.2), (x - w, y - 3, 0.6), (x + w, y - 3, 0.6), (x + w * (2 if COAST else 9), y + (6 if COAST else 30), 0.6), (x + w * (2 if COAST else 9), y + (9 if COAST else 55), 0.6)]; F += [(k, k + 1, k + 2, k + 3), (k + 4, k + 5, k + 6, k + 7)]
A.append(mesh('sails', V, F, mat('sail', (0.95, 0.95, 0.92), air=14000, glow=0.4), smooth=False))
iv, jf = ico(2); V, F = [], [] # clouds nobody sees: their shadows lie on the fields
for q_ in range(110): c = np.array([R.uniform(-4500, 5500), R.uniform(300, 6500), 1500]); d = np.array([math.sin(az) , math.cos(az), 0]) * 1500 / math.tan(el); w = R.uniform(110, 330); k = (0 if COAST and math.hypot(c[0], c[1]) < 1900 else 1); V.append(iv * [w * k, w * 0.8 * k, 20 * k] + c + d); F.append(jf + q_ * len(iv))
clouds = mesh('clouds', np.concatenate(V), np.concatenate(F), mat('cloud', (1, 1, 1))); clouds.visible_camera = clouds.visible_diffuse = False
def ring(name, r, crest, seed, tone, air, depth=900): # far blue ridges all round, with folds and a rough edge of trees
    m, k = 3600, 22; a = np.linspace(-math.pi, math.pi, m, endpoint=False)[:, None]; t = np.linspace(0, 1, k)[None]; cs, sn = np.cos(a), np.sin(a); top = crest(a) + 170 * (fbm(cs * 5 + 9, sn * 5 + 9, seed) - 0.5) * r / 5000 + 14 * (vnoise(cs * 210 + 300, sn * 210 + 300, seed + 9) - 0.5) * r / 5000
    fold = fbm(cs * 16 + 20 + t * 1.5, sn * 16 + 20 - t * 1.5, seed + 3); q = r + depth * t + 1500 * (fold - 0.5) * (1 - t); z = -30 + (top + 30) * np.sin(t * math.pi / 2) ** 0.8; V = np.stack([np.sin(a) * q, np.cos(a) * q, z], -1).reshape(-1, 3)
    c = ramp((0.15 + 1.0 * fbm(cs * 90 + 130, sn * 90 + 130 + t * 14, seed + 5)).ravel()); return mesh(name, V, gridF(m, k, True), mat(name, attr='c', air=air, tone=tone), c)
lift = lambda deg, r: EYE + math.tan(math.radians(deg)) * r
if COAST: # hills on the land side only; the rest of the horizon is sea
    dry = lambda a: np.maximum(S(-a, 0.45, 1.0), S(a, 2.4, 2.9)); sink = lambda f, q: (lambda a: f(a) * dry(a) - 500 * (1 - dry(a)))
    A += [ring('ridge1', 5600, sink(lambda a: lift(0.7, 5600) + 60 * np.sin(a * 5 + 1) + 40 * np.sin(a * 11), 0), 101, (0.08, 0.26, 0.66), 9500), ring('ridge2', 7400, sink(lambda a: lift(1.9, 7400) + 110 * np.sin(a * 4 + 3) + 50 * np.sin(a * 9 + 1), 0), 111, (0.12, 0.34, 0.80), 7000)]
    big = mesh('sea', [(-39000, -39000, -1), (39000, -39000, -1), (39000, 39000, -1), (-39000, 39000, -1)], [(0, 1, 2, 3)], None); hm = bpy.data.materials.new('hold'); hm.use_nodes = True; hm.node_tree.nodes.clear(); hm.node_tree.links.new(hm.node_tree.nodes.new('ShaderNodeHoldout').outputs[0], hm.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0]); big.data.materials.append(hm); A.append(big)
else: A += [ring('ridge1', 5600, lambda a: lift(0.55, 5600) + 60 * np.sin(a * 5 + 1) + 40 * np.sin(a * 11), 101, (0.10, 0.34, 0.80), 6500), ring('ridge2', 7400, lambda a: lift(1.5, 7400) + 110 * np.sin(a * 4 + 3) + 50 * np.sin(a * 9 + 1), 111, (0.14, 0.40, 0.88), 5200), ring('ridge3', 9800, lambda a: lift(2.4, 9800) + 170 * np.sin(a * 3 + 4.2) + 80 * np.sin(a * 8 + 2), 121, (0.26, 0.55, 0.98), 4600)]

# ---------- ring B: the middle hills, low ahead so the valley shows, high at the sides ----------
def side(a, lo, hi, w0, w1): return lo + (hi - lo) * S(np.abs(a + 0.10), w0, w1)
def slope(name, r0, r1, bottom, crest, seed, m=2400, k=70): # a hillside that faces the eye; crest(a) = its top line in degrees
    a = np.linspace(-math.pi, math.pi, m, endpoint=False)[:, None]; t = np.linspace(0, 1.12, k)[None]; e = bottom + (crest(a) - bottom) * np.minimum(t, 1) ** 0.85; q = r0 + (r1 - r0) * t; cs, sn = np.cos(a), np.sin(a)
    z = EYE + q * np.tan(np.radians(e)) - np.maximum(t - 1, 0) * 900 + q * 0.035 * (fbm(sn * q / r0 * 4 + 20, cs * q / r0 * 4 + 20, seed) - 0.5) * np.minimum(t * 4, 1); return a, t, q, z
def hillside(name, a, t, q, z, seed, leaf, kinds, tries, tree, bare, soil):
    m, k = z.shape; cs, sn = np.cos(a), np.sin(a); u_ = q[0, 0]; x_, y_ = sn * q / u_ * 5 + 90, cs * q / u_ * 5 + 90; n1 = fbm(x_, y_, seed + 2); open_ = S(n1, bare, bare + 0.03); g = np.array((0.13, 0.27, 0.04) if COAST else (0.36, 0.55, 0.05)) * (0.7 + 0.6 * fbm(x_ * 9, y_ * 9, seed + 4))[..., None]; c = np.array((0.06, 0.17, 0.03)) + (g - np.array((0.06, 0.17, 0.03))) * open_[..., None]
    crag = S(vnoise(x_ * 3, y_ * 3, seed + 6), 0.92, 0.96) * S(t, 0.3, 0.5); c = c + (np.array((0.92, 0.80, 0.58)) - c) * crag[..., None]
    o = [mesh(name, np.stack([np.sin(a) * q, np.cos(a) * q, z], -1).reshape(-1, 3), gridF(m, k, True), soil, c.reshape(-1, 3))]
    N = tries // 3 if FAST else tries; i, j = rng.integers(0, m, N), (rng.random(N) * (k * 0.95)).astype(int); ok = (rng.random(N) < np.where(open_[i, j] > 0.5, 0.05, 1)) & (crag[i, j] < 0.3); i, j = i[ok], j[ok]; aa = a[i, 0] + (rng.random(len(i)) - 0.5) * 6.283 / m; qq = (q if q.shape[0] > 1 else np.repeat(q, m, 0))[i, j]
    print(name, len(i)); return o + plant(name + 'tree', kinds, np.c_[np.sin(aa) * qq, np.cos(aa) * qq, z[i, j] - 0.4], tree * ((0.38 + 1.35 * rng.random(len(i)) ** 2.2) * (0.6 + 0.9 * fbm(x_ * 2.2, y_ * 2.2, seed + 8)[i, j]) if COAST else 0.65 + 0.6 * rng.random(len(i))), leaf), open_, crag
open_view = lambda a: np.maximum(S(-a, 0.95, 1.7), S(a, 1.9, 2.6)) # 0 where the coast and the sea show
crestB = (lambda a: -21.5 + 21 * open_view(a) + 1.1 * np.sin(a * 6 + 0.6) + 0.6 * np.sin(a * 13 + 2)) if COAST else lambda a: side(a, -11.0, 1.2, 0.34, 1.15) + 1.0 * np.sin(a * 6 + 0.6) + 0.5 * np.sin(a * 13 + 2)
soilB = mat('soilB', attr='c', air=16000, glow=0.02); leafB = mat('leafB', attr='c', air=16000, wild=1); a, t, q, z = slope('B', 330, 760, -33 if COAST else -18, crestB, 201)
mid = [crown(q_, 13, 900, 0.030, wide=w, tall=t_) for q_, w, t_ in ((11, 1, 1), (12, 1.3, 0.82), (13, 0.8, 1.1), (14, 1.15, 0.95))]; B, open_, crag = hillside('B', a, t, q, z, 210, leafB, mid + [crown(15, 12, 700, 0.03, cone=True)], 110000 if COAST else 16000, 9 if COAST else 14, 0.50 if COAST else 0.53, soilB)
spots = []
for _ in range(6000):
    i, j = R.randrange(z.shape[0]), R.randrange(6, 58); p = (math.sin(a[i, 0]) * q[0, j], math.cos(a[i, 0]) * q[0, j], float(z[i, j]), -a[i, 0] + R.uniform(-0.5, 0.5))
    if len(spots) < 60 and open_[i, j] > 0.8 and crag[i, j] < 0.1 and all(math.hypot(p[0] - s_[0], p[1] - s_[1]) > 22 for s_ in spots): spots.append(p)
B.append(houses('townB', spots, 7 if COAST else 11, mat('wallB', attr='c', air=16000, glow=0.0 if COAST else 0.15)))
# ---------- ring C: the oaks just below ----------
crestC = (lambda a: -28 + 18 * open_view(a) + 1.8 * np.sin(a * 9 + 1) + 1.0 * np.sin(a * 17)) if COAST else lambda a: side(a, -15.0, -6.0, 0.30, 1.0) + 1.6 * np.sin(a * 9 + 1) + 0.9 * np.sin(a * 17)
a, t, q, z = slope('C', 45, 150, -43 if COAST else -38, crestC, 301); C, *_ = hillside('C', a, t, q, z, 310, mat('leafC', attr='c', air=20000, wild=0.8), [crown(q_, 20, 5200, 0.017, wide=w, tall=t_) for q_, w, t_ in ((21, 1, 1), (22, 1.3, 0.8), (23, 0.85, 1.1))], *((16000, 4.6) if COAST else (5200, 8.5)), 0.62, mat('soilC', attr='c', air=20000))

# ---------- trace each ring alone, then spend the pixels where the player looks ----------
def warp(): # u 0..1 -> azimuth in degrees: 20 px to the degree ahead, thinning to 5 behind (src/vista.js inverts the same table)
    d = np.linspace(-180, 180, 7201); dens = 5 + 15 * (1 - S(np.abs(d), 62, 105)); c = np.concatenate([[0], np.cumsum((dens[1:] + dens[:-1]) / 2)]); return d, c / c[-1]
def trace(lo, hi, rows, wide, a0, a1): # one ring, one sector; finished sectors are kept, so a bake that was stopped goes on where it was
    keep = f'{OUT}/_{rows}_{a0}.npy'
    if os.path.exists(keep): return np.load(keep)
    cam.data.longitude_min, cam.data.longitude_max, cam.data.latitude_min, cam.data.latitude_max = [math.radians(v) for v in (a0, a1, lo, hi)]; k = 2 if FAST else 1; sc.render.resolution_x, sc.render.resolution_y = wide // k, rows // k
    p = f'/tmp/_v_{os.getpid()}.png'; sc.render.filepath = p; sc.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True); im_ = bpy.data.images.load(p); im_.colorspace_settings.name = 'Non-Color'; w_, h_ = im_.size; px = np.empty(w_ * h_ * 4, 'f'); im_.pixels.foreach_get(px); bpy.data.images.remove(im_); os.remove(p); px = px.reshape(h_, w_, 4)[::-1]
    px = np.repeat(np.repeat(px, k, 0), k, 1); os.makedirs(OUT, exist_ok=True); np.save(keep, px); return px
for big in 'H SH RIM X2 Y2 H2 SH2 RIM2 wood2 turn c s a b i j key edge farm2 steep road2 gx gy strata depth wet w_ n_ k m_ q z t open_ crag'.split(): globals().pop(big, None)
gc.collect() # the maps are painted: leave their memory to the renderer
if COAST: # 20 px to the degree from 100 left to 50 right, where the land lies, fewer behind and over the sea; the same split stands in src/vista.js
    full = []
    for o, (lo, hi, rows) in zip((A, B, C), ROWS):
        for q_ in A + B + C: q_.hide_render = q_ not in o
        r_ = np.concatenate([trace(lo, hi, rows, w_, a0, a1) for w_, a0, a1 in ((548, -180, -100), (3000, -100, 50), (548, 50, 180))], 1); al = r_[..., 3]
        c = np.clip(r_[..., :3], 0, 1) ** 1.5 * 1.12; l = c @ (0.3, 0.59, 0.11); c = np.clip(l[..., None] + (c - l[..., None]) * 1.12, 0, 1)
        g = np.repeat(np.repeat((lambda s_, w_: s_ / np.maximum(w_, 1e-4))(*[np.add.reduceat(np.add.reduceat(v, np.arange(0, 4096, 64), 1), np.arange(0, rows, 1000), 0) for v in (c * al[..., None], al[..., None])]), 64, 1), rows, 0) # mean color of the strip hides under the see-through part
        l = c @ (0.3, 0.59, 0.11); lav = 0.8 * np.clip((np.minimum(c[..., 0], c[..., 2]) - c[..., 1]) * 5, 0, 1)[..., None]; c = c * (1 - lav) + lav * l[..., None] * np.array((1.12, 1.10, 0.86)) # lavender fields only faintly violet: far off they are hay and heath
        A_, E_ = np.meshgrid(np.r_[np.linspace(-180, -100, 548), np.linspace(-100, 50, 3000), np.linspace(50, 180, 548)], np.linspace(hi, lo, rows)); n_ = S(fbm(A_ / 7 + 60, E_ / 2.4 + 60, 401) * 0.7 + fbm(A_ / 1.8 + 90, E_ / 0.8 + 90, 402) * 0.3, 0.34, 0.66)[..., None]; leafy = np.clip((c[..., 1:2] - np.maximum(c[..., :1], c[..., 2:3])) * 9, 0, 1) # woods in patches: cool dark stands, warm light ones
        c = c * (1 - leafy + leafy * (np.array((0.46, 0.68, 1.15)) * (1 - n_) + np.array((1.16, 1.08, 0.80)) * n_)); top_ = np.argmax(al > 0.5, 0)[None, :, None]; dist = np.clip(1 - (np.arange(rows)[:, None, None] - top_) / (rows * 0.55), 0, 1) ** 1.5
        if o is not A: c = c + (np.array((0.30, 0.52, 0.74)) - c) * dist * (0.45 if o is B else 0.15) # the farther part of a slope lies in blue air
        blur = lambda v: sum(np.roll(np.roll(v, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9
        c = np.clip(c + 0.55 * (c - blur(c * al[..., None]) / np.maximum(blur(al[..., None]), 1e-3)), 0, 1) # crisp crowns, like ink and brush
        r_ = np.concatenate([np.where(al[..., None] > 0.02, c, g), al[..., None]], -1); full.append(r_)
    full = np.concatenate(full); full = np.concatenate([full, np.repeat(full[-1:], 1536 - len(full), 0)]); os.makedirs(OUT + '/bake', exist_ok=True); p = OUT + '/bake/coast.webp'
    for q in (82, 76, 70, 64, 58, 52): # best picture under 1 MB
        Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype('uint8')).save(p, quality=q, method=6, exact=True); print('quality', q, os.path.getsize(p))
        if os.path.getsize(p) < 990000: raise SystemExit
D, Uc = warp(); az_of = np.interp((np.arange(W) + 0.5) / W, Uc, D); full = []
SS = 3600 if FAST else 7200
for o, (lo, hi, rows) in zip((A, B, C), ROWS):
    for q_ in A + B + C: q_.hide_render = q_ not in o
    cam.data.longitude_min, cam.data.longitude_max, cam.data.latitude_min, cam.data.latitude_max = -math.pi, math.pi, math.radians(lo), math.radians(hi); sc.render.resolution_x, sc.render.resolution_y = SS, rows if not FAST else rows // 2
    p = f'/tmp/_v_{os.getpid()}.png'; sc.render.filepath = p; sc.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True); im_ = bpy.data.images.load(p); im_.colorspace_settings.name = 'Non-Color'; w_, h_ = im_.size; px = np.empty(w_ * h_ * 4, 'f'); im_.pixels.foreach_get(px); bpy.data.images.remove(im_); os.remove(p); px = px.reshape(h_, w_, 4)[::-1]
    if FAST: px = np.repeat(px, 2, 0)[:rows]
    px[..., :3] *= px[..., 3:]; c = np.concatenate([np.zeros((rows, 1, 4)), np.cumsum(np.concatenate([px] * 1, 1), 1)], 1); e = np.interp(np.arange(W + 1) / W, Uc, D); f = (e + 180) / 360 * w_; i = np.clip(np.floor(f).astype(int), 0, w_ - 1); fr = (f - i)[None, :, None]; ci = c[:, i] * (1 - fr) + c[:, i + 1] * fr; r_ = (ci[:, 1:] - ci[:, :-1]) / (f[1:] - f[:-1])[None, :, None]
    al = r_[..., 3:]; r_[..., :3] /= np.maximum(al, 1e-4); r_[..., 3] = np.clip((al[..., 0] - 0.12) / 0.76, 0, 1)
    seen = r_[..., 3] > 0.3; first = np.argmax(seen, 0); fill = r_[first, np.arange(W), :3]; r_[..., :3] = np.where((np.arange(rows)[:, None] < first[None])[..., None], fill[None], r_[..., :3]); full.append(r_) # skyline color bled upward: no dark fringe
for r_, g in zip(full, (1.45, 1.3, 1.3)): c = np.clip(r_[..., :3], 0, 1) ** g * 1.06; l = c @ (0.3, 0.59, 0.11); r_[..., :3] = l[..., None] + (c - l[..., None]) * 1.12 # deeper shade under the same lights, to stand up to the game's grade
full = np.concatenate(full); full = np.concatenate([full, np.repeat(full[-1:], 1024 - len(full), 0)]); os.makedirs(OUT + '/bake', exist_ok=True); out = Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype('uint8')); out.save(OUT + '/bake/vista.webp', quality=80, method=6, exact=True)
print('size', os.path.getsize(OUT + '/bake/vista.webp'))
