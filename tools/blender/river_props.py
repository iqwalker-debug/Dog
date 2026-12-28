# Golden River props, summer look: 5 boulders, a pebble cluster, 2 limestone wall pieces with ivy, a dock and a rowing boat.
# Run: python river_props.py OUTDIR  (Blender 5.x as a module). Writes models/river.glb and bake/river.webp (one shared 2048 atlas).
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, noise, Matrix

OUT = sys.argv[1]; SIZE = 2048
# atlas tiles: x, y, w, h in pixels from the bottom left
TILES = {**{f'rock{i}': (i * 512, 1536, 512, 512) for i in range(4)}, 'rock4': (0, 1024, 512, 512), 'pebbles': (512, 1024, 256, 512), 'boat': (768, 1024, 512, 512), 'dock': (1280, 1024, 768, 512),
         'wall0': (0, 512, 2048, 512), 'wall1': (0, 0, 2048, 512)}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
sc.view_settings.view_transform = 'Standard'; sc.render.bake.margin = 8
def soft_sky(sc, k=1.0, side=(0.30, 0.46, 0.95)): # no sun in the picture: the game lights the scene. Only a pale zenith over blue sides, for occlusion and blue shade
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; b.inputs[1].default_value = k
    t, s, r = (nt.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'ValToRGB')); nt.links.new(t.outputs['Generated'], s.inputs[0]); nt.links.new(s.outputs[2], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs[0])
    e = r.color_ramp.elements; e[0].position, e[0].color = 0.0, (*side, 1); e[1].position, e[1].color = 0.75, (1.30, 1.24, 1.12, 1)
soft_sky(sc, 1.0, (0.50, 0.55, 0.80)) # stones and wood: a warmer shade than the wall's

def mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(d.outputs[0], out.inputs[0])
    def N(kind, **kw):
        n = nt.nodes.new('ShaderNode' + kind)
        for k, v in kw.items():
            if k.startswith('i_'): n.inputs[k[2:].replace('_', ' ')].default_value = v
            else: setattr(n, k, v)
        return n
    def ramp(src, stops, mode='LINEAR'):
        r = N('ValToRGB'); r.color_ramp.interpolation = mode; e = r.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = (*c, 1) if len(c) == 3 else c
        nt.links.new(src, r.inputs[0]); return r.outputs[0]
    def mix(f, a, b, mode='MIX'):
        n = N('Mix', data_type='RGBA', blend_type=mode); S = [s for s in n.inputs if s.enabled]
        for s, v in zip(S, (f, a, b)):
            if isinstance(v, bpy.types.NodeSocket): nt.links.new(v, s)
            else: s.default_value = (*v, 1) if isinstance(v, tuple) else v
        return [o for o in n.outputs if o.enabled][0]
    def math_(op, a, b=0.0):
        n = N('Math', operation=op)
        for s, v in zip(n.inputs, (a, b)):
            if isinstance(v, bpy.types.NodeSocket): nt.links.new(v, s)
            else: s.default_value = v
        return n.outputs[0]
    nt.links.new(build(nt, N, ramp, mix, math_), d.inputs[0]); return m

def noise_out(nt, N, scale, detail=4, co=None, stretch=None):
    n = N('TexNoise', i_Scale=scale, i_Detail=detail)
    if co is None: co = N('TexCoord').outputs['Object']
    if stretch: mp = N('Mapping'); mp.inputs['Scale'].default_value = stretch; nt.links.new(co, mp.inputs[0]); co = mp.outputs[0]
    nt.links.new(co, n.inputs['Vector']); return n.outputs[0]

def stone(moss, base=((0.26, 0.21, 0.19), (0.58, 0.47, 0.34), (0.86, 0.75, 0.56))):
    def build(nt, N, ramp, mix, m):
        g = N('NewGeometry'); up = N('SeparateXYZ'); nt.links.new(g.outputs['Normal'], up.inputs[0])
        d = noise_out(nt, N, 1.6, 2); sweep = m('ADD', m('MULTIPLY', noise_out(nt, N, 3.4, 5, stretch=(1, 1, 2.6)), 0.6), m('MULTIPLY', d, 0.4)) # brush dabs lying along the beds of the stone
        col = ramp(sweep, [(0.40, base[0]), (0.44, tuple((p + q) / 2 for p, q in zip(base[0], base[1]))), (0.50, base[1]), (0.55, tuple((p + q) / 2 for p, q in zip(base[1], base[2]))), (0.60, base[2])])
        col = mix(ramp(noise_out(nt, N, 26, 2), [(0.63, (0, 0, 0)), (0.68, (0.7, 0.7, 0.7))]), col, (0.34, 0.31, 0.31))          # speckles
        col = mix(ramp(g.outputs['Pointiness'], [(0.52, (0, 0, 0)), (0.58, (0.85,) * 3)]), col, (0.95, 0.90, 0.76))          # worn pale edges
        col = mix(ramp(g.outputs['Pointiness'], [(0.42, (0.9,) * 3), (0.48, (0, 0, 0))]), col, (0.15, 0.17, 0.28))           # deep blue cracks
        if moss:
            f = m('ADD', m('MULTIPLY', up.outputs[2], 0.55), noise_out(nt, N, 3.1, 5))
            green = ramp(m('ADD', m('MULTIPLY', noise_out(nt, N, 5, 3), 0.65), m('MULTIPLY', noise_out(nt, N, 38, 2), 0.35)), [(0.38, (0.05, 0.15, 0.02)), (0.50, (0.13, 0.31, 0.04)), (0.60, (0.32, 0.47, 0.07))])
            col = mix(ramp(f, [(1.04 - moss, (0, 0, 0)), (1.08 - moss, (1, 1, 1))]), col, green)
        return col
    return mat(f'stone{moss}', build)

def link(o): sc.collection.objects.link(o); return o
def mesh_obj(name, bm, m=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); m and me.materials.append(m); return o
def activate(o, *more):
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in (o, *more)]; bpy.context.view_layer.objects.active = o
def apply_mod(o, kind, **kw):
    activate(o); m = o.modifiers.new('m', kind); [setattr(m, k, v) for k, v in kw.items()]; bpy.ops.object.modifier_apply(modifier='m')

def boulder(seed, squash=(1, 1, 0.7), cuts=15, sub=6, crack=0.05):
    """a ball chiselled flat by random planes, then cracked and pitted"""
    r = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    P = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0.25, 0.8))).normalized(), r.uniform(0.60, 0.86)) for _ in range(cuts)]
    off = Vector((seed * 7.3, seed * 3.1, 0))
    for v in bm.verts:
        p = v.co * (1 + 0.16 * noise.noise(v.co * 1.1 + off))
        for n, d in P: p -= n * max(0, p.dot(n) - d) * 0.93
        q = p * 1.7 + off; c = abs(noise.noise(q + 0.5 * noise.noise_vector(q * 1.5)))                     # a crack where the noise crosses zero
        p -= p.normalized() * (crack * max(0, 1 - c / 0.035) + 0.012 * noise.noise(p * 9 + off))
        v.co = Vector((p.x * squash[0], p.y * squash[1], max(p.z * squash[2], -0.32 * squash[2])))           # flat foot
    for f in bm.faces: f.smooth = True
    return bm

def low_of(high, name, tris):
    lo = high.copy(); lo.data = high.data.copy(); lo.name = name; link(lo)
    apply_mod(lo, 'DECIMATE', ratio=tris / len(lo.data.polygons)); lo.data.materials.clear()
    bm = bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.8], context='FACES'); bm.to_mesh(lo.data); bm.free(); return lo # nobody sees the foot

def to_tile(o, name, island=0.015, angle=66):
    if not o.data.uv_layers: o.data.uv_layers.new()
    activate(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=island, scale_to_bounds=True); bpy.ops.object.mode_set(mode='OBJECT')
    x, y, w, h = TILES[name]; L = o.data.uv_layers[0].data; uv = np.empty(len(L) * 2, 'f'); L.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    uv = (uv * (np.array([w, h]) - 12) + 6 + np.array([x, y])) / SIZE; L.foreach_set('uv', uv.ravel().astype('f'))

atlas = bpy.data.images.new('atlas', SIZE, SIZE, alpha=True, float_buffer=True); atlas.generated_color = (0, 0, 0, 0)
atlas_np = np.zeros((SIZE, SIZE, 4), 'f'); exports = []
def bake(lo, name, highs=(), extrude=0.12):
    """light, shade and color of the highs (or of the object itself) into this object's tile"""
    m = bpy.data.materials.new('bk') if highs else lo.data.materials[0]; m.use_nodes = True
    if highs: lo.data.materials.append(m)
    img = bpy.data.images.new('b', SIZE, SIZE, float_buffer=True)
    for q in ([m] if highs else lo.data.materials): t = q.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; q.node_tree.nodes.active = t
    hide = [o for o in sc.objects if o.type == 'MESH' and o not in (lo, *highs) and not o.get('floor')]; [setattr(o, 'hide_render', True) for o in hide]
    activate(lo, *highs)
    bpy.ops.object.bake(type='COMBINED', use_selected_to_active=bool(highs), cage_extrusion=extrude, max_ray_distance=extrude * 2.5 if highs else 0)
    [setattr(o, 'hide_render', False) for o in hide]
    a = np.empty(SIZE * SIZE * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4); x, y, w, h = TILES[name]
    atlas_np[y:y + h, x:x + w, :3] = a[y:y + h, x:x + w, :3]; atlas_np[y:y + h, x:x + w, 3] = 1; exports.append(lo)

def floor(z):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, size=30); o = mesh_obj('floor', bm, mat('sand', lambda nt, N, r, mx, m: mx(0.0, (0.55, 0.48, 0.34), (0, 0, 0)))); o.location.z = z; o['floor'] = 1; return o

# ---- boulders and pebbles ----
fl = floor(-0.2)
shapes = [((1, 0.85, 0.80), 15), ((1.15, 0.8, 0.62), 12), ((0.9, 0.95, 0.95), 17), ((1.25, 0.9, 0.42), 11), ((0.95, 0.75, 0.7), 9)]
for i, (sq, cuts) in enumerate(shapes):
    hi = mesh_obj('hi', boulder(11 + i * 5, sq, cuts), stone([0.17, 0.05, 0.12, 0.22, 0.0][i])); lo = low_of(hi, f'rock{i}', 150)
    activate(lo); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)); to_tile(lo, f'rock{i}'); bake(lo, f'rock{i}', (hi,)); bpy.data.objects.remove(hi)
r = random.Random(5); tints = [((0.16, 0.20, 0.26), (0.24, 0.29, 0.34), (0.36, 0.39, 0.42)), ((0.40, 0.34, 0.24), (0.55, 0.48, 0.36), (0.68, 0.62, 0.50)), ((0.30, 0.17, 0.10), (0.42, 0.27, 0.17), (0.52, 0.38, 0.26))]
peb = [stone(0, t) for t in tints]; [setattr(m, 'name', f'p{k}') for k, m in enumerate(peb)]
parts, spots = [], []
while len(parts) < 11:
    s = r.uniform(0.05, 0.17); a = r.uniform(0, 6.28); d = math.sqrt(r.random()) * 0.62; x, y = math.cos(a) * d * 1.3, math.sin(a) * d * 0.8
    if any(math.hypot(x - q[0], y - q[1]) < (s + q[2]) * 0.92 for q in spots): continue
    spots.append((x, y, s)); bm = boulder(40 + len(parts), (1, r.uniform(0.7, 1), r.uniform(0.45, 0.65)), 4, 2, 0); bm.transform(Matrix.Translation((x, y, s * 0.12 - 0.2)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4))
    o = mesh_obj('peb', bm, peb[len(parts) % 3]); apply_mod(o, 'DECIMATE', ratio=0.27); parts.append(o)
activate(parts[0], *parts[1:]); bpy.ops.object.join(); pb = parts[0]; pb.name = 'pebbles'; pb.location.z = 0.2; to_tile(pb, 'pebbles', 0.02); fl.location.z = 0.0; bake(pb, 'pebbles'); bpy.data.objects.remove(fl)

# ---- wood ----
def lapped(nt, N, ramp, mix, m, col, h): # a dark seam and a lit edge every h metres of height: planks that overlap
    z = N('SeparateXYZ'); nt.links.new(N('TexCoord').outputs['Object'], z.inputs[0]); f = m('FRACT', m('DIVIDE', m('ADD', z.outputs[2], 1.0), h))
    return mix(ramp(f, [(0.0, (0.75, 0.75, 0.75)), (0.10, (0, 0, 0))]), mix(ramp(f, [(0.84, (0, 0, 0)), (0.97, (0.35, 0.35, 0.35))]), col, (1.0, 0.95, 0.85)), (0.03, 0.05, 0.07))
def wood(name, dark, mid, light, stretch, moss_z=None, seams=None):
    def build(nt, N, ramp, mix, m):
        grain = noise_out(nt, N, 5, 6, stretch=stretch); isl = N('NewGeometry').outputs['Random Per Island']
        col = ramp(grain, [(0.36, dark), (0.5, mid), (0.64, light)]); col = mix(0.85, col, ramp(isl, [(0, (0.62, 0.62, 0.70)), (0.5, (1, 0.97, 0.90)), (1, (1.0, 0.82, 0.62))]), 'MULTIPLY')
        fine = noise_out(nt, N, 22, 3, stretch=stretch); col = mix(ramp(fine, [(0.36, (0.75, 0.75, 0.75)), (0.44, (0, 0, 0))]), col, dark); knot = N('TexVoronoi', i_Scale=2.1); nt.links.new(N('TexCoord').outputs['Object'], knot.inputs['Vector']) # hairline cracks and a few knots
        col = mix(ramp(knot.outputs['Distance'], [(0.05, (0.9, 0.9, 0.9)), (0.10, (0, 0, 0))]), col, tuple(c * 0.5 for c in dark))
        if seams: col = lapped(nt, N, ramp, mix, m, col, seams)
        if moss_z is not None:
            z = N('SeparateXYZ'); nt.links.new(N('TexCoord').outputs['Object'], z.inputs[0]); col = mix(ramp(m('ADD', z.outputs[2], m('MULTIPLY', noise_out(nt, N, 6), 0.35)), [(moss_z + 0.13, (1, 1, 1)), (moss_z + 0.2, (0, 0, 0))]), col, (0.05, 0.12, 0.05))
        return col
    return mat(name, build)
def box(bm, cx, cy, cz, sx, sy, sz, rz=0, mi=0, skip_bottom=True):
    v = bmesh.ops.create_cube(bm, size=1)['verts']; bmesh.ops.transform(bm, matrix=Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1)), verts=v)
    fs = {f for q in v for f in q.link_faces}
    for f in fs: f.material_index = mi
    if skip_bottom: bmesh.ops.delete(bm, geom=[f for f in fs if f.normal.z < -0.5 or f.calc_center_median().z < cz - sz * 0.49], context='FACES_ONLY')
def post(bm, x, y, z0, z1, rad, mi=0, n=7):
    v = bmesh.ops.create_cone(bm, segments=n, radius1=rad * 1.08, radius2=rad, depth=z1 - z0, cap_ends=True)['verts']; bmesh.ops.translate(bm, vec=(x, y, (z0 + z1) / 2), verts=v)
    for f in {f for q in v for f in q.link_faces}: f.material_index = mi; f.smooth = abs(f.normal.z) < 0.5
    bmesh.ops.delete(bm, geom=[f for f in {f for q in v for f in q.link_faces} if f.normal.z < -0.5], context='FACES_ONLY')
r = random.Random(3); bm = bmesh.new() # dock: runs along +x from the bank, deck top at z = 0.5, 5.6 m long and 1.5 m wide, water at z = 0
x = 0.0
while x < 5.5:
    w = r.uniform(0.24, 0.32); box(bm, x + w / 2, r.uniform(-0.03, 0.03), 0.47 + r.uniform(-0.012, 0.012), w - 0.03, 1.5 + r.uniform(-0.07, 0.09), 0.06, r.uniform(-0.015, 0.015)); x += w
for y in (-0.55, 0.55): box(bm, 2.8, y, 0.37, 5.5, 0.1, 0.14, mi=1, skip_bottom=False)
for px, top in ((0.5, 0.42), (2.6, 0.95), (5.35, 1.15)):
    for s in (-1, 1): post(bm, px, s * 0.74, -1.5, top + r.uniform(-0.08, 0.08), 0.085, 1)
dock = mesh_obj('dock', bm); [dock.data.materials.append(m) for m in (wood('plank', (0.24, 0.20, 0.19), (0.50, 0.42, 0.35), (0.72, 0.62, 0.50), (0.35, 0.05, 1)), wood('beam', (0.13, 0.10, 0.10), (0.30, 0.23, 0.18), (0.48, 0.38, 0.28), (1, 1, 0.12), 0.0))]
bed = floor(-1.5); to_tile(dock, 'dock', 0.006); bake(dock, 'dock')

# boat: 3.3 m along x, lapped planks as rings between keel and gunwale; painted aqua outside with a white top plank, bare wood inside
def hull(t, u, inset=0.0): # t along -1..1, u 0 keel .. 1 gunwale
    end = 1 - abs(t) ** 2.6; wide = (0.62 - inset) * (0.62 * end + 0.38 * end * (t < 0) + 0.38 * math.sqrt(max(end, 0)) * (t >= 0)); wide = max(wide, 0.30 * (1 - (t + 1) / 0.35) if t < -0.65 else 0) - (inset * 0.2)
    return Vector((t * (1.65 - inset * 0.6), max(wide, 0.012) * math.sin(u * 1.35) / math.sin(1.35) ** 1.0, -0.14 + 0.52 * u ** 1.3 + 0.13 * t * t * u + inset * 0.7 * (1 - u) + 0.05 * max(t, 0) ** 3 * (1 - u) * 4))
bm = bmesh.new(); T = [-1, -0.8, -0.5, -0.15, 0.2, 0.55, 0.82, 1]; U = [0, 0.38, 0.7, 0.86, 1]
def skin(inset, flip, mi):
    for s in (-1, 1):
        g = [[bm.verts.new(Vector(a * b for a, b in zip(hull(t, u, inset), (1, s, 1)))) for u in U] for t in T]
        for i in range(len(T) - 1):
            for j in range(len(U) - 1):
                q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]; f = bm.faces.new(q if (s < 0) != flip else q[::-1]); f.material_index = 1 if (mi == 0 and j == 3) else mi; f.smooth = True
        ends.append((g, s, inset))
ends = []; skin(0, False, 0); skin(0.05, True, 2)
for a, b in ((0, 2), (1, 3)): # gunwale rim between outer and inner skin
    ga, gb, s = ends[a][0], ends[b][0], ends[a][1]
    for i in range(len(T) - 1): q = [ga[i][-1], ga[i + 1][-1], gb[i + 1][-1], gb[i][-1]]; f = bm.faces.new(q if s < 0 else q[::-1]); f.material_index = 1
for k, flip, mi in ((0, False, 0), (2, True, 2)): # flat stern
    A, B = ends[k][0][0], ends[k + 1][0][0]; 
    for j in range(len(U) - 1): q = [A[j], A[j + 1], B[j + 1], B[j]]; f = bm.faces.new(q[::-1] if flip else q); f.material_index = mi
for y, a, b in ((-0.30, -0.75, 0.55), (-0.18, -1.15, 0.85), (-0.06, -1.3, 1.05), (0.06, -1.3, 1.05), (0.18, -1.15, 0.85), (0.30, -0.75, 0.55)): box(bm, (a + b) / 2, y, 0.085, b - a, 0.105, 0.022, mi=3) # floor boards, with gaps
for t in (-0.70, -0.46, -0.22, 0.24, 0.46, 0.68): # ribs up both sides
    for s in (-1, 1):
        g = [[bm.verts.new(Vector(a * b for a, b in zip(hull(t + dt, u, inn), (1, s, 1)))) for dt, inn in ((-0.014, 0.052), (-0.014, 0.085), (0.014, 0.085), (0.014, 0.052))] for u in (0.25, 0.5, 0.75, 0.97)]
        for i in range(3):
            for j in range(3): q = [g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]]; f = bm.faces.new(q if s > 0 else q[::-1]); f.material_index = 3
for x, w in ((-1.15, 0.72), (-0.1, 1.08), (0.95, 0.66)): box(bm, x, 0, 0.24, 0.26, w, 0.04, mi=3, skip_bottom=False)
for s in (-1, 1): # oars laid along the seats
    v = bmesh.ops.create_cone(bm, segments=5, radius1=0.022, radius2=0.022, depth=2.0)['verts']; bmesh.ops.transform(bm, matrix=Matrix.Translation((0.0, s * 0.2, 0.31)) @ Matrix.Rotation(s * 0.05, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y'), verts=v)
    for f in {f for q in v for f in q.link_faces}: f.material_index = 3
    box(bm, -1.1, s * 0.255 - s * 0.0, 0.31, 0.42, 0.13, 0.02, s * 0.05, 3, False)
boat = mesh_obj('boat', bm)
paint = lambda n, c, d: mat(n, lambda nt, N, ramp, mix, m: mix(ramp(noise_out(nt, N, 4, 6, stretch=(0.3, 1, 2.5)), [(0.60, (0, 0, 0)), (0.64, (1, 1, 1))]), mix(ramp(noise_out(nt, N, 1.5, 2, stretch=(0.3, 1, 5)), [(0.4, (0, 0, 0)), (0.6, (1, 1, 1))]), c, d), (0.45, 0.33, 0.22)) if n == 'white' else lapped(nt, N, ramp, mix, m, mix(ramp(noise_out(nt, N, 4, 6, stretch=(0.3, 1, 2.5)), [(0.60, (0, 0, 0)), (0.64, (1, 1, 1))]), mix(ramp(noise_out(nt, N, 1.5, 2, stretch=(0.3, 1, 5)), [(0.4, (0, 0, 0)), (0.6, (1, 1, 1))]), c, d), (0.45, 0.33, 0.22)), 0.125))
[boat.data.materials.append(m) for m in (paint('aqua', (0.05, 0.42, 0.52), (0.09, 0.56, 0.62)), paint('white', (0.88, 0.86, 0.78), (0.95, 0.94, 0.88)), wood('inside', (0.30, 0.16, 0.08), (0.52, 0.31, 0.16), (0.70, 0.46, 0.26), (0.2, 1, 1), seams=0.125), wood('seat', (0.42, 0.24, 0.12), (0.66, 0.43, 0.24), (0.84, 0.62, 0.38), (0.12, 1, 1)))]
to_tile(boat, 'boat', 0.008); bake(boat, 'boat'); bpy.data.objects.remove(bed)

soft_sky(sc)
# ---- wall: 8 m x 2 m, seen square on by a flat camera; its picture and depth become a relief grid ----
W, H, PX = 8.0, 2.0, 2048 # the tile shows z from -0.25 to 1.75; the wall stands on z = 0, its top is near 1.55
limestone = [stone(k, b) for k, b in ((0, ((0.40, 0.38, 0.36), (0.66, 0.60, 0.50), (0.84, 0.78, 0.64))), (0.02, ((0.34, 0.35, 0.38), (0.54, 0.51, 0.46), (0.72, 0.67, 0.56))), (0, ((0.50, 0.40, 0.28), (0.74, 0.62, 0.45), (0.88, 0.80, 0.64))))]
[setattr(m, 'name', f'l{k}') for k, m in enumerate(limestone)]
leafm = mat('ivy', lambda nt, N, ramp, mix, m: ramp(N('ObjectInfo').outputs['Random'], [(0, (0.03, 0.13, 0.03)), (0.4, (0.08, 0.27, 0.04)), (0.75, (0.20, 0.42, 0.07)), (1, (0.42, 0.60, 0.14))]))
bm = bmesh.new(); L = [bm.verts.new(p) for p in ((0, 0, 0), (-0.055, 0.01, -0.03), (-0.03, 0.02, -0.055), (0, 0.0, -0.12), (0.03, 0.02, -0.055), (0.055, 0.01, -0.03))]; bm.faces.new(L[:4]); bm.faces.new([L[0], L[3], L[4], L[5]])
leaf_me = bpy.data.meshes.new('leaf'); bm.to_mesh(leaf_me); leaf_me.materials.append(leafm)
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.data.ortho_scale = W; cam.location = (W / 2, -5, H / 2 - 0.25); cam.rotation_euler = (math.pi / 2, 0, 0); sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y = PX, 512; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.cycles.samples = 40
def wall(seed, name):
    for o in exports: o.hide_render = o.hide_viewport = True
    r = random.Random(seed); made = []; z = -0.3
    while z < 1.40:
        h = r.uniform(0.20, 0.36); h = 1.50 - z if 1.50 - z - h < 0.17 else h; x = -r.uniform(0.0, 0.5); cap = z + h > 1.45
        while x < W:
            w = r.uniform(0.35, 1.05) * (1.35 if cap else 1); w = w if W - x - w > 0.2 else W - x + 0.3
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=14, use_grid_fill=True); hh = h + (r.uniform(-0.03, 0.09) if cap else 0); dep = r.uniform(-0.035, 0.035) - (0.08 if cap else 0); off = Vector((r.uniform(0, 99), r.uniform(0, 99), 0))
            for v in bm.verts:
                p = Vector((v.co.x * (w - 0.025), v.co.y * 0.5, v.co.z * (hh - 0.022)))
                e = min((w - 0.025) / 2 - abs(p.x), (hh - 0.022) / 2 - abs(p.z), 0.05) # worn round edges
                p.y += (0.05 - e) * 0.9 + 0.045 * noise.noise(p * 3 + off) + 0.018 * noise.noise(p * 11 + off); p.x += 0.02 * noise.noise(p * 5 + off); p.z += 0.02 * noise.noise(p * 5 - off)
                v.co = p + Vector((x + w / 2, dep + 0.25, z + hh / 2))
            for f in bm.faces: f.smooth = True
            made.append(mesh_obj('blk', bm, limestone[r.choice((0, 0, 1, 2))])); x += w
        z += h
    bm = bmesh.new(); box(bm, W / 2, 0.42, 0.5, W + 1, 0.5, 1.9, skip_bottom=False); made.append(mesh_obj('core', bm, mat('mortar', lambda nt, N, rp, mx, m: rp(noise_out(nt, N, 8), [(0.4, (0.20, 0.21, 0.28)), (0.6, (0.36, 0.34, 0.33))]))))
    for k in range(r.randint(5, 6)): # curtains of ivy over the top edge
        cx = (k + r.uniform(0.2, 0.8)) * W / 6; long_ = r.uniform(0.25, 1.15); span = r.uniform(0.3, 0.8)
        for _ in range(int(230 * span * (0.5 + long_))):
            u = r.gauss(0, 0.42); d = r.random() ** 1.4 * long_ * max(0.1, 1 - u * u * 1.2) * (0.6 + 0.4 * math.sin(u * 17 + k)); X = cx + u * span
            if not 0.12 < X < W - 0.12: continue
            o = link(bpy.data.objects.new('ivy', leaf_me)); s = r.uniform(0.7, 1.5); o.scale = (s, s, s); o.location = (X, -0.09 - r.random() * 0.10, 1.60 - d + r.uniform(-0.02, 0.06)); o.rotation_euler = (r.uniform(-0.9, 0.1), r.uniform(-0.7, 0.7), r.uniform(-0.5, 0.5)); made.append(o)
    sc.view_layers[0].use_pass_z = True; path = f'/tmp/_wall_{os.getpid()}.exr'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path); a = np.empty(PX * 512 * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(512, PX, 4); os.remove(path); bpy.data.images.remove(img)
    a[..., :3] /= np.maximum(a[..., 3:], 1e-3); xx, yy = np.meshgrid(np.linspace(0, W, PX), np.linspace(-0.25, 1.75, 512)); rn = np.random.default_rng(seed)
    wave = sum(np.sin(xx * f + p) * w for f, p, w in zip((1.7, 4.1, 9.3, 23), rn.uniform(0, 6, 4), (0.05, 0.04, 0.025, 0.015)))
    tide = 1 / (1 + np.exp((yy - 0.18 - wave) / 0.035)); green = (a[..., 1] > a[..., 0] * 1.25); drip = np.clip(np.sin(xx * 6.1 + np.sin(xx * 2.3) * 3) * 0.5 + np.sin(xx * 17.3) * 0.3 - 0.35, 0, 1) * np.clip((yy - 0.1) / 1.2, 0, 1) ** 0.5
    k = (1 - 0.55 * tide[..., None] * np.array([1, 0.72, 0.8])) * (1 - 0.6 * np.where(green, 0, drip)[..., None] * np.array([1, 0.95, 0.8])); a[..., :3] *= k # tide mark and rain streaks
    x, y, w, h = TILES[name]; atlas_np[y:y + h, x:x + w] = a
    # relief grid: ray casts from the front give each vertex its depth
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); nx, nz = 16, 5; bm = bmesh.new(); uv = bm.loops.layers.uv.new(); g = []
    for i in range(nx + 1):
        col = []
        for zz in (-0.25, 0.3, 0.75, 1.2, 1.5, 1.75):
            X = i / nx * W; hit, loc, *_ = sc.ray_cast(dg, (min(max(X, 0.02), W - 0.02), -3, min(zz, 1.42)), (0, 1, 0)); y0 = min(max(loc.y if hit else 0, -0.15), 0.12)
            col.append(bm.verts.new((X, 0.0 if i in (0, nx) else y0, zz)))
        g.append(col)
    for i in range(nx):
        for j in range(5):
            f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])); f.smooth = True
            for l in f.loops: l[uv].uv = ((x + 1 + l.vert.co.x / W * (w - 2)) / SIZE, (y + 1 + (l.vert.co.z + 0.25) / H * (h - 2)) / SIZE)
    for o in made: bpy.data.objects.remove(o)
    exports.append(mesh_obj(name, bm))
wall(21, 'wall0'); wall(34, 'wall1')

# ---- write ----
rgb = np.clip(atlas_np[..., :3] * 1.0, 0, 1); srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055); out = np.dstack([srgb, atlas_np[..., 3]]).astype('f')
os.makedirs(OUT + '/models', exist_ok=True); os.makedirs(OUT + '/bake', exist_ok=True)
from PIL import Image
Image.fromarray((np.clip(out[::-1], 0, 1) * 255 + 0.5).astype('uint8')).save(OUT + '/bake/river.webp', quality=84, method=6)
for o in exports: o.hide_render = o.hide_viewport = False; o.data.materials.clear(); print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'tris')
activate(exports[0], *exports[1:])
if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=OUT + '/props.blend')
bpy.ops.export_scene.gltf(filepath=OUT + '/models/river.glb', use_selection=True, export_materials='NONE', export_apply=True, export_animations=False)
