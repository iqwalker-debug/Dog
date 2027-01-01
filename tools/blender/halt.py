# Old things of the railway and the playground, summer look: the halt (shelter, name board, fence, signal, relay cabinet), the crossing sign and the swing, worn and baked.
# Run: python halt.py OUTDIR  (Blender 5.x as a module; reads public/models/roadside.glb). Writes models/halt.glb and bake/halt.webp (one 2048 atlas).
# Shelter: deck top z = 0, the hill at +x, the line at -x, down the line = -y (that is +z in the game).
import os
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, 'river_props.py')).read()
exec(src.split('# ---- boulders and pebbles ----')[0]) # the same light, materials and tools as the river's
exec(src[src.index('def lapped('):src.index('r = random.Random(3); bm = bmesh.new() # dock')])
TILES.update(shelter=(0, 0, 1408, 2048), fence0=(1408, 1728, 640, 320), fence1=(1408, 1408, 640, 320), signal=(1408, 1088, 640, 320), arm=(1408, 896, 320, 192), sign=(1728, 576, 320, 512), cabinet=(1408, 576, 320, 320), swing=(1408, 256, 640, 320), seat=(1408, 0, 320, 256), name=(1728, 0, 320, 256))
r = random.Random(4); sc.cycles.samples = 8 if "--fast" in sys.argv else 40
def bake(o, name): # as in river_props.py, but into a picture as small as the tile: every material costs one pass over the whole picture
    x, y, w, h = TILES[name]; L = o.data.uv_layers[0].data; uv = np.empty(len(L) * 2, 'f'); L.foreach_get('uv', uv); uv = uv.reshape(-1, 2); L.foreach_set('uv', ((uv * SIZE - (x, y)) / (w, h)).ravel().astype('f'))
    img = bpy.data.images.new('b', w, h, float_buffer=True)
    for q in o.data.materials: t = q.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; q.node_tree.nodes.active = t
    hide = [q for q in sc.objects if q.type == 'MESH' and q is not o and not q.get('floor')]; [setattr(q, 'hide_render', True) for q in hide]
    activate(o); bpy.ops.object.bake(type='COMBINED'); [setattr(q, 'hide_render', False) for q in hide]
    a = np.empty(w * h * 4, 'f'); img.pixels.foreach_get(a); atlas_np[y:y + h, x:x + w, :3] = a.reshape(h, w, 4)[..., :3]; atlas_np[y:y + h, x:x + w, 3] = 1; exports.append(o); L.foreach_set('uv', uv.ravel())
sc.cycles.use_denoising = False
RUST = ((0.10, 0.035, 0.02), (0.34, 0.11, 0.035), (0.62, 0.26, 0.08))
def axis(nt, N, k): p = N('SeparateXYZ'); nt.links.new(N('TexCoord').outputs['Object'], p.inputs[0]); return p.outputs[k]
def moss_on(nt, N, ramp, mix, m, col, amount, up=0.55): # cushions of moss where water stays
    n = N('SeparateXYZ'); nt.links.new(N('NewGeometry').outputs['Normal'], n.inputs[0]); f = m('ADD', m('MULTIPLY', n.outputs[2], up), noise_out(nt, N, 4.2, 6))
    return mix(ramp(f, [(1.12 - amount, (0, 0, 0)), (1.16 - amount, (1, 1, 1))]), col, ramp(noise_out(nt, N, 30, 3), [(0.38, (0.05, 0.13, 0.02)), (0.5, (0.15, 0.30, 0.04)), (0.62, (0.36, 0.46, 0.08))]))
def timber(name, dark, mid, light, along, moss=0.0): # old boards: silver where the sun gets at them, long cracks, knots, nails' rust; `along` = the way the grain runs
    st = tuple(0.16 if k == along else 2.2 for k in range(3))
    def build(nt, N, ramp, mix, m):
        isl = N('NewGeometry').outputs['Random Per Island']; col = ramp(noise_out(nt, N, 7, 8, stretch=st), [(0.34, dark), (0.48, mid), (0.64, light)])
        col = mix(1.0, col, ramp(isl, [(0, (0.62, 0.60, 0.62)), (0.35, (0.95, 0.93, 0.92)), (0.7, (1.12, 0.98, 0.82)), (1, (0.80, 0.70, 0.58))]), 'MULTIPLY')
        col = mix(ramp(noise_out(nt, N, 24, 4, stretch=st), [(0.36, (0.9,) * 3), (0.42, (0, 0, 0))]), col, tuple(c * 0.35 for c in dark))
        col = mix(ramp(noise_out(nt, N, 1.3, 4), [(0.50, (0, 0, 0)), (0.68, (0.55,) * 3)]), col, (0.12, 0.10, 0.09)) # damp stains
        return moss_on(nt, N, ramp, mix, m, col, moss) if moss else col
    return mat(name, build)
def painted(name, a, b, along, wear=0.5, under=((0.20, 0.15, 0.12), (0.46, 0.37, 0.29), (0.66, 0.56, 0.45)), metal=False, moss=0.0, grow=2.2): # paint that has bleached and flaked, over grey wood or rust
    st = tuple((0.35 if metal else 0.14) if k == along else grow for k in range(3))
    def build(nt, N, ramp, mix, m):
        base = ramp(noise_out(nt, N, 9, 8, stretch=None if metal else st), [(0.36, under[0]), (0.5, under[1]), (0.64, under[2])]); isl = N('NewGeometry').outputs['Random Per Island']
        coat = ramp(noise_out(nt, N, 2.6, 5), [(0.36, a), (0.62, b)]); coat = mix(1.0, coat, ramp(isl, [(0, (0.78,) * 3), (0.5, (1, 1, 1)), (1, (1.12, 1.08, 1.0))]), 'MULTIPLY')
        chip = m('ADD', m('MULTIPLY', noise_out(nt, N, 7, 9, stretch=st), 0.62), m('MULTIPLY', noise_out(nt, N, 1.4, 3), 0.38)); edge = wear * 0.22 + 0.36
        coat = mix(ramp(chip, [(edge, (0.8,) * 3), (edge + 0.035, (0, 0, 0))]), coat, tuple(min(1, c * 1.5 + 0.05) for c in b)) # a bright lip where the paint breaks off
        col = mix(ramp(chip, [(edge - 0.012, (1, 1, 1)), (edge, (0, 0, 0))]), coat, base)
        run = noise_out(nt, N, 3.2, 4, stretch=(4, 4, 0.22)); col = mix(ramp(run, [(0.56, (0, 0, 0)), (0.74, (0.6 if metal else 0.45,) * 3)]), col, RUST[1] if metal else (0.16, 0.12, 0.10)) # rain has drawn rust and dirt down
        return moss_on(nt, N, ramp, mix, m, col, moss) if moss else col
    return mat(name, build)
def plain(name, a, b, s=5): return mat(name, lambda nt, N, ramp, mix, m: ramp(noise_out(nt, N, s, 5), [(0.4, a), (0.62, b)]))
def tin(name, a, b, rust): # corrugated iron, painted once: ribs, rust creeping from the laps, streaks down the slope, moss at the eaves
    def build(nt, N, ramp, mix, m):
        x = axis(nt, N, 0); isl = N('NewGeometry').outputs['Random Per Island']; coat = mix(1.0, ramp(noise_out(nt, N, 3, 6, stretch=(0.5, 2, 1)), [(0.36, a), (0.64, b)]), ramp(isl, [(0, (0.74, 0.72, 0.74)), (0.5, (1, 1, 1)), (1, (1.16, 1.06, 0.92))]), 'MULTIPLY')
        old = ramp(noise_out(nt, N, 11, 8), [(0.36, RUST[0]), (0.5, RUST[1]), (0.64, RUST[2])]); f = m('ADD', m('MULTIPLY', noise_out(nt, N, 2.6, 8, stretch=(0.45, 2.4, 1)), 0.75), m('MULTIPLY', noise_out(nt, N, 0.9, 3), 0.25))
        lap = ramp(m('FRACT', m('DIVIDE', m('ADD', x, 1.62), 1.44)), [(0.0, (0.10,) * 3), (0.16, (0, 0, 0)), (0.90, (0, 0, 0)), (1.0, (0.06,) * 3)]); f = m('ADD', f, lap)
        col = mix(ramp(f, [(0.62 - rust, (0, 0, 0)), (0.66 - rust, (1, 1, 1))]), coat, old); col = mix(ramp(noise_out(nt, N, 5, 4, stretch=(0.14, 5, 1)), [(0.55, (0, 0, 0)), (0.72, (0.5,) * 3)]), col, RUST[1])
        g = m('ADD', noise_out(nt, N, 5, 7), ramp(m('DIVIDE', m('ADD', x, 1.7), 3.2), [(0.0, (0.16,) * 3), (0.22, (0.02,) * 3), (1, (0, 0, 0))])); return mix(ramp(g, [(0.62, (0, 0, 0)), (0.66, (0.95,) * 3)]), col, ramp(noise_out(nt, N, 34, 3), [(0.4, (0.06, 0.13, 0.02)), (0.6, (0.32, 0.40, 0.07))]))
    return mat(name, build)
def printed(name, a, across, ink=(0.10, 0.12, 0.20), head=None): # a drawn table: three ruled columns, a short dash or two in every cell
    def build(nt, N, ramp, mix, m):
        z, y = m('MULTIPLY', axis(nt, N, 2), 15), m('MULTIPLY', axis(nt, N, across), 9.4); band = lambda q, lo, hi: m('MULTIPLY', m('GREATER_THAN', q, lo), m('LESS_THAN', q, hi))
        at = N('CombineXYZ'); nt.links.new(m('FLOOR', y), at.inputs[0]); nt.links.new(m('FLOOR', z), at.inputs[1]); luck = N('TexWhiteNoise'); luck.noise_dimensions = '3D'; nt.links.new(at.outputs[0], luck.inputs[0]); k = luck.outputs['Value']
        fy, fz = m('FRACT', y), m('FRACT', z); dash = m('MULTIPLY', m('MULTIPLY', m('GREATER_THAN', fy, 0.18), m('LESS_THAN', fy, m('ADD', m('MULTIPLY', k, 0.5), 0.36))), band(fz, 0.38, 0.72))
        paper = ramp(noise_out(nt, N, 3, 4), [(0.36, tuple(c * 0.86 for c in a)), (0.6, a)]); col = mix(m('MULTIPLY', dash, 0.85), paper, ink); col = mix(m('MULTIPLY', m('LESS_THAN', fz, 0.09), 0.45), col, ink); return mix(m('MULTIPLY', m('LESS_THAN', fy, 0.07), 0.8), col, ink)
    return mat(name, build)
def quad(bm, pts, mi, flip=False):
    f = bm.faces.new([bm.verts.new(p) for p in (pts[::-1] if flip else pts)]); f.material_index = mi; return f
def beam(bm, a, b, w, h, mi, rough=0.0, cuts=0): # a timber between two points, w wide and h high, a little crooked if rough
    a, b = Vector(a), Vector(b); d = b - a; rot = d.to_track_quat('Y', 'Z').to_matrix(); R = []
    for i in range(cuts + 2): R.append([bm.verts.new((lambda p: p + (noise.noise_vector(p * 2.3 + Vector((a.x * 7, 0, a.z * 5))) * rough if rough else Vector()))(a + d * i / (cuts + 1) + rot @ Vector((x * w / 2, 0, z * h / 2)))) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    F = [bm.faces.new((p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4])) for p, q in zip(R, R[1:]) for k in range(4)] + [bm.faces.new(R[0]), bm.faces.new(R[-1][::-1])]
    for f in F: f.material_index = mi
def disc(bm, c, n, rad, mi, k=16, thick=0.0): # a round plate that looks along n
    v = bmesh.ops.create_cone(bm, segments=k, radius1=rad, radius2=rad, depth=max(thick, 0.004), cap_ends=True)['verts']; bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Vector(n).to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=v)
    for f in {f for q in v for f in q.link_faces}: f.material_index = mi
def turned(bm, c, prof, mi, k=12): # a pot, a can, a lamp shade: (radius, height) rings from below to above
    R = [[bm.verts.new((c[0] + math.cos(i / k * 6.283) * q, c[1] + math.sin(i / k * 6.283) * q, c[2] + h)) for i in range(k)] for q, h in prof]
    for a, b in zip(R, R[1:]):
        for i in range(k): f = bm.faces.new((a[i], a[(i + 1) % k], b[(i + 1) % k], b[i])); f.material_index = mi; f.smooth = True
def bush(bm, c, w, h, leaf, bloom, n=26): # a potted plant: leaves and petals as small plates
    for i in range(n):
        a, t = r.uniform(0, 6.28), r.random() ** 0.6; o = Vector((math.cos(a) * w * t, math.sin(a) * w * t, h * (1.05 - 0.55 * t * t) * r.uniform(0.55, 1))); nrm = (Vector((math.cos(a) * t, math.sin(a) * t, 0.75)) + Vector((r.gauss(0, 0.3), r.gauss(0, 0.3), 0))).normalized()
        q = nrm.to_track_quat('Z', 'Y').to_matrix(); s = w * r.uniform(0.32, 0.5); flower = i % 3 == 0; k = 6 if flower else 4; s *= 0.55 if flower else 1; turn = r.uniform(0, 6)
        f = bm.faces.new([bm.verts.new(Vector(c) + o + nrm * (0.03 if flower else 0) + q @ Vector((math.cos(j / k * 6.283 + turn) * s * (1 if flower or j % 2 else 0.5), math.sin(j / k * 6.283 + turn) * s * (1 if flower or j % 2 else 0.5), 0))) for j in range(k)]); f.material_index = bloom if flower else leaf
import time; T0 = time.time()
def finish(name, bm, mats, zfloor, island=0.004):
    print("start", name, time.time() - T0)
    bm.normal_update()
    o = mesh_obj(name, bm); [o.data.materials.append(m) for m in mats]; fl = floor(zfloor); to_tile(o, name, island); bake(o, name); bpy.data.objects.remove(fl); print(name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons)); return o

# ---------- shelter ----------
L, W = 4.6, 2.0; bm = bmesh.new()
M = dict(DECK=timber('deck', (0.17, 0.13, 0.11), (0.47, 0.39, 0.32), (0.74, 0.65, 0.54), 0, 0.03), BEAM=timber('beam', (0.10, 0.075, 0.06), (0.28, 0.20, 0.15), (0.46, 0.35, 0.26), 2, 0.30), LONG=timber('long', (0.12, 0.085, 0.07), (0.32, 0.23, 0.17), (0.52, 0.40, 0.30), 1, 0.05),
    WALL=painted('wall', (0.09, 0.33, 0.37), (0.20, 0.52, 0.53), 2, 0.52), TRIM=painted('trim', (0.74, 0.68, 0.55), (0.93, 0.89, 0.78), 1, 0.45), TIN=tin('tin', (0.36, 0.085, 0.06), (0.56, 0.16, 0.10), 0.09), PATCH=tin('patch', (0.34, 0.39, 0.42), (0.58, 0.64, 0.66), 0.09), UNDER=tin('under', (0.24, 0.17, 0.14), (0.36, 0.27, 0.22), 0.12),
    STONE=stone(0.24), PAPER=printed('paper', (0.93, 0.90, 0.80), 0), POSTER=printed('poster', (0.95, 0.72, 0.36), 1, (0.55, 0.12, 0.10)), POSTER2=printed('poster2', (0.40, 0.70, 0.86), 1, (0.95, 0.95, 0.92)), IRON=painted('iron', (0.05, 0.06, 0.07), (0.13, 0.15, 0.16), 2, 0.42, RUST, True), CLAY=plain('clay', (0.42, 0.16, 0.08), (0.74, 0.34, 0.18)),
    LEAF=plain('leaf', (0.05, 0.17, 0.03), (0.24, 0.44, 0.08), 14), PINK=plain('pink', (0.80, 0.16, 0.34), (0.98, 0.46, 0.60), 12), GOLD=plain('gold', (0.90, 0.52, 0.04), (1.0, 0.80, 0.16), 12), RED=painted('red', (0.56, 0.06, 0.05), (0.84, 0.16, 0.12), 2, 0.34, RUST, True), WHITE=painted('white', (0.80, 0.79, 0.74), (0.97, 0.96, 0.92), 2, 0.36, RUST, True),
    BLUE=painted('blue', (0.07, 0.25, 0.48), (0.16, 0.42, 0.68), 2, 0.36, RUST, True), STRAW=mat('straw', lambda nt, N, ramp, mix, m: ramp(noise_out(nt, N, 16, 3, stretch=(1, 1, 5)), [(0.38, (0.40, 0.24, 0.08)), (0.52, (0.76, 0.55, 0.26)), (0.64, (0.95, 0.80, 0.48))])), DARK=plain('dark', (0.02, 0.025, 0.035), (0.05, 0.06, 0.08)), GLOW=plain('glow', (1.0, 0.80, 0.42), (1.0, 0.92, 0.66)))
m_ = {k: i for i, k in enumerate(M)}; B = lambda *a, mi, rz=0, open_=False: box(bm, *a, rz=rz, mi=m_[mi], skip_bottom=open_)
y = L / 2 # deck: boards of odd width across the deck, gaps, one cut short, one sunk
while y > -L / 2 + 0.1:
    w = r.uniform(0.13, 0.21); k = r.random(); cut = 0.34 if k < 0.10 else 0; box(bm, r.uniform(-0.035, 0.035) + cut / 2, y - w / 2, -0.03 + r.uniform(-0.012, 0.010) - (0.03 if k > 0.94 else 0), W + 0.10 - cut + r.uniform(-0.05, 0.05), w - r.uniform(0.012, 0.030), 0.055, r.uniform(-0.010, 0.010), m_['DECK'], False); y -= w
for x in (-0.86, 0, 0.86): beam(bm, (x, L / 2, -0.14), (x, -L / 2, -0.14), 0.09, 0.16, m_['LONG'])
for x in (-0.86, 0.86):
    for y in (-2.1, -0.7, 0.7, 2.1): beam(bm, (x, y, -1.9), (x, y, -0.2), 0.12, 0.12, m_['BEAM']); B(x, y, -0.62 - 0.05 * y, 0.30, 0.30, 0.34, mi='STONE')
for x, z in ((-1.22, -0.20), (-1.50, -0.36)): B(x, 1.2, z, 0.34, 1.1, 0.20, mi='STONE') # two steps to the line
top = lambda x: 2.40 + 0.24 * x # under the roof
P = [(x, y) for x in (-0.9, 0.9) for y in (-2.15, 0.0, 2.15)]
for x, y in P: beam(bm, (x, y, -0.05), (x, y, top(x)), 0.115, 0.115, m_['BEAM'], 0.012, 3)
for x in (-0.9, 0.9): beam(bm, (x, 2.5, top(x) + 0.02), (x, -2.5, top(x) + 0.02), 0.10, 0.13, m_['LONG'], 0.010, 4)
for x, y in P:
    if x < 0:
        for d in (-1, 1):
            if abs(y + d * 0.5) < 2.4: beam(bm, (x, y, top(x) - 0.52), (x, y + d * 0.50, top(x) - 0.02), 0.07, 0.08, m_['BEAM'])
for y in (-2.38, -1.4, -0.45, 0.5, 1.45, 2.38): beam(bm, (-1.50, y, top(-1.50) + 0.10), (1.22, y, top(1.22) + 0.10), 0.07, 0.10, m_['LONG'], 0.006)
def boards(p0, p1, z0, z1, mi, hole=None, face=0): # upright boards from p0 to p1; hole = (from, to, low, high) along the wall
    p0, p1 = Vector(p0), Vector(p1); ln = (p1 - p0).length; q = 0.0; rot = math.atan2(p1.y - p0.y, p1.x - p0.x)
    while q < ln - 0.03:
        w = min(r.uniform(0.13, 0.19), ln - q); c = p0.lerp(p1, (q + w / 2) / ln); hi = z1(c.x) if callable(z1) else z1; spans = [(z0 + r.uniform(-0.02, 0.02), hi)]
        if hole and hole[0] < q + w / 2 < hole[1]: spans = [(z0, hole[2]), (hole[3], hi)]
        for a, b in spans: box(bm, c.x + r.uniform(-0.004, 0.004), c.y + r.uniform(-0.004, 0.004), (a + b) / 2, w - r.uniform(0.004, 0.014), 0.026, b - a, rot + r.uniform(-0.006, 0.006), mi, False)
        q += w
boards((0.90, 2.12), (0.90, -2.12), 0.02, top(0.9) - 0.05, m_['WALL'], (1.0, 1.9, 1.12, 1.82)) # back, with a window
boards((-0.55, -2.18), (0.88, -2.18), 0.02, lambda x: top(x) - 0.03, m_['WALL'], (0.30, 1.12, 1.15, 1.80)) # far end, with a window to the sea
boards((-0.10, 2.18), (0.88, 2.18), 0.02, 1.02, m_['WALL']); beam(bm, (-0.16, 2.18, 1.05), (0.95, 2.18, 1.05), 0.09, 0.05, m_['TRIM']) # near end, half high
for z in (0.10, 1.02, 1.95): beam(bm, (0.865, 2.1, z), (0.865, -2.1, z), 0.035, 0.09, m_['TRIM'])
def window(c, along, w, h): # frame and bars; along: 0 = x, 1 = y
    for d in (-1, 1):
        o = Vector(c); o[along] += d * w / 2; s = [0.07, 0.07, h + 0.1]; s[along] = 0.06; box(bm, *o, *s, mi=m_['TRIM'], skip_bottom=False)
        o = Vector(c); o.z += d * h / 2; s = [0.08, 0.08, 0.06]; s[along] = w + 0.14; box(bm, *o, *s, mi=m_['TRIM'], skip_bottom=False)
    s = [0.03, 0.03, h]; box(bm, *c, *s, mi=m_['TRIM'], skip_bottom=False); s = [0.03, 0.03, 0.03]; s[along] = w; box(bm, *c, *s, mi=m_['TRIM'], skip_bottom=False)
window((0.89, 2.12 - 1.45, 1.47), 1, 0.92, 0.72); window((-0.55 + 0.71, -2.17, 1.475), 0, 0.84, 0.66)
# roof: two rows of corrugated sheets, no two laid quite alike; the lower row lies under the upper
for row, (xa, xb, dz) in enumerate(((1.36, -0.16, 0.030), (0.0, -1.62, 0.0))):
    for i in range(6):
        ya = 2.62 - i * 0.873; n, w = 36, 0.93; mi = 'PATCH' if (row, i) in ((1, 1), (0, 4)) else 'TIN'; j, tilt, slip = r.uniform(-0.006, 0.012), r.uniform(-0.012, 0.012), r.uniform(-0.05, 0.05); curl = 0.10 if (row, i) == (1, 0) else 0.0
        z = lambda x, y, k: top(x) + 0.165 + dz + j + tilt * (y - ya) + 0.020 * math.cos(k / n * 6.283 * 9) + curl * max(0, (-0.9 - x)) ** 2 * max(0, 1 - k / n * 2.2)
        for u, (x0, x1) in enumerate(((xa, (xa + xb) / 2), ((xa + xb) / 2, xb + slip))):
            for k in range(n):
                y0, y1 = ya - k / n * w, ya - (k + 1) / n * w; q = [(x0, y0, z(x0, y0, k)), (x1, y0, z(x1, y0, k)), (x1, y1, z(x1, y1, k + 1)), (x0, y1, z(x0, y1, k + 1))]
                quad(bm, q, m_[mi]).smooth = True
                if k % 2 == 0: y2 = ya - (k + 2) / n * w; quad(bm, [(x0, y0, z(x0, y0, k) - 0.012), (x1, y0, z(x1, y0, k) - 0.012), (x1, y2, z(x1, y2, k + 2) - 0.012), (x0, y2, z(x0, y2, k + 2) - 0.012)], m_['UNDER'], True)
bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.co.z > 1.9 and all(f.material_index in (m_['TIN'], m_['PATCH'], m_['UNDER']) for f in v.link_faces)], dist=0.0004)
for y in (2.60, -2.60): beam(bm, (1.36, y, top(1.36) + 0.13), (-1.60, y, top(-1.60) + 0.13), 0.035, 0.15, m_['TRIM'], 0.004, 3)
for x0, z0 in ((-1.66, top(-1.62) + 0.10),): # gutter on the line side, with its pipe at the far end
    for a, b in ((-0.05, -0.02), (-0.02, 0.03), (0.03, 0.05)): beam(bm, (x0 + (a + b) / 2, 2.6, z0 + (0.03 if abs(a + b) > 0.02 else -0.02)), (x0 + (a + b) / 2, -2.6, z0 + (0.03 if abs(a + b) > 0.02 else -0.02) - 0.05), 0.05 if abs(a + b) <= 0.02 else 0.012, 0.012 if abs(a + b) <= 0.02 else 0.08, m_['IRON'])
    beam(bm, (x0, -2.5, z0 - 0.04), (-0.98, -2.27, z0 - 0.36), 0.055, 0.055, m_['IRON']); beam(bm, (-0.98, -2.27, z0 - 0.34), (-0.98, -2.27, -0.5), 0.055, 0.055, m_['IRON'])
# bench along the back wall
for x in (0.42, 0.55, 0.68): beam(bm, (x, 1.75, 0.46 + r.uniform(-0.004, 0.004)), (x, -0.95, 0.46), 0.11, 0.035, m_['LONG'], 0.004, 3)
for z in (0.68, 0.82): beam(bm, (0.78, 1.75, z), (0.80, -0.95, z), 0.03, 0.10, m_['LONG'], 0.004, 3)
for y in (1.55, 0.4, -0.75): B(0.55, y, 0.22, 0.34, 0.05, 0.42, mi='IRON'); beam(bm, (0.75, y, 0.40), (0.80, y, 0.90), 0.04, 0.05, m_['IRON'])
# timetable on the far wall, posters on the back wall, clock, lamp
B(-0.33, -2.13, 1.46, 0.36, 0.04, 0.86, mi='TRIM'); quad(bm, [(-0.17, -2.105, 1.07), (-0.49, -2.105, 1.07), (-0.49, -2.105, 1.84), (-0.17, -2.105, 1.84)], m_['PAPER']); B(-0.33, -2.10, 1.80, 0.32, 0.012, 0.09, mi='RED')
for y, z, w, h, k in ((0.05, 1.50, 0.44, 0.62, 'POSTER'), (-0.55, 1.46, 0.36, 0.52, 'POSTER2'), (-1.12, 1.55, 0.40, 0.30, 'PAPER'), (1.45, 1.55, 0.34, 0.48, 'POSTER2')): c, s = math.cos(r.uniform(-0.04, 0.04)), math.sin(r.uniform(-0.05, 0.05)); quad(bm, [(0.842, y + a * w / 2 * c - b * h / 2 * s, z + a * w / 2 * s + b * h / 2 * c) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))][::-1], m_[k])
disc(bm, (-0.90, 1.55, 1.86), (0, 1, 0), 0.20, m_['IRON'], 20, 0.09); disc(bm, (-0.90, 1.60, 1.86), (0, 1, 0), 0.17, m_['WHITE'], 20, 0.012); beam(bm, (-0.90, 1.55, 2.04), (-0.90, 1.55, 2.2), 0.02, 0.02, m_['IRON'])
for a, ln, w in ((0.6, 0.13, 0.016), (-1.9, 0.09, 0.022)): beam(bm, (-0.90, 1.611, 1.86), (-0.90 + math.sin(a) * ln, 1.611, 1.86 + math.cos(a) * ln), w, 0.008, m_['DARK'])
beam(bm, (-0.1, 0.5, 2.42), (-0.1, 0.5, 2.06), 0.014, 0.014, m_['DARK']); turned(bm, (-0.1, 0.5, 1.90), [(0.19, 0), (0.17, 0.05), (0.07, 0.13), (0.03, 0.18), (0.0, 0.18)], m_['BLUE'], 16); turned(bm, (-0.1, 0.5, 1.90), [(0.0, 0.10), (0.07, 0.125), (0.185, 0.0)][::-1], m_['WHITE'], 16); turned(bm, (-0.1, 0.5, 1.88), [(0.0, 0), (0.04, 0.02), (0.045, 0.06), (0.02, 0.10)], m_['GLOW'], 10)
# what people left: a straw hat and a book on the bench, an umbrella, a crate with a ball, a bowl for the dogs, a can, pots, a broom
turned(bm, (0.55, 1.30, 0.485), [(0.20, 0.0), (0.19, 0.012), (0.10, 0.016), (0.095, 0.09), (0.05, 0.115), (0.0, 0.117)], m_['STRAW'], 16); turned(bm, (0.55, 1.30, 0.485), [(0.103, 0.018), (0.100, 0.045)], m_['RED'], 16)
B(0.56, 0.72, 0.50, 0.17, 0.24, 0.035, mi='BLUE', rz=0.4); B(0.55, 0.72, 0.53, 0.15, 0.21, 0.028, mi='POSTER', rz=0.1)
turned(bm, (0.52, -0.30, 0.48), [(0.045, 0), (0.045, 0.19), (0.03, 0.215), (0.036, 0.22), (0.036, 0.27), (0, 0.27)], m_['RED'], 10) # flask
u0, u1 = Vector((-0.62, -2.02, 0.02)), Vector((-0.80, -2.12, 0.92)); beam(bm, u0, u1, 0.016, 0.016, m_['BEAM'])
for i in range(7): a0, a1 = i / 7 * 6.283, (i + 1) / 7 * 6.283; at_ = lambda a, q, t: u0.lerp(u1, t) + Vector((math.cos(a) * q, math.sin(a) * q, 0)); quad(bm, [at_(a0, 0.012, 0.08), at_(a1, 0.012, 0.08), at_(a1, 0.052, 0.66), at_(a0, 0.040, 0.70)], m_['RED']); quad(bm, [at_(a0, 0.040, 0.70), at_(a1, 0.052, 0.66), at_(a1, 0.012, 0.76), at_(a0, 0.012, 0.76)], m_['RED'])
for z in (0.06, 0.17, 0.28): 
    for d in (-1, 1): B(0.50 + d * 0.19, -1.45, z, 0.02, 0.52, 0.085, mi='DECK'); B(0.50, -1.45 + d * 0.26, z, 0.40, 0.02, 0.085, mi='DECK')
B(0.50, -1.45, 0.05, 0.38, 0.50, 0.03, mi='DECK'); bush(bm, (0.50, -1.45, 0.16), 0.22, 0.34, m_['LEAF'], m_['GOLD'], 40)
turned(bm, (-0.45, 0.95, 0.0), [(0.14, 0), (0.115, 0.075), (0.10, 0.075), (0.085, 0.03), (0.0, 0.03)], m_['BLUE'], 14); v = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.045)['verts']; bmesh.ops.translate(bm, vec=(-0.18, 1.35, 0.045), verts=v); [(setattr(f, 'material_index', m_['GOLD']), setattr(f, 'smooth', True)) for q in v for f in q.link_faces]
for (x, y, s), k in zip(((-0.72, 2.36, 1.15), (-0.40, 2.42, 0.85), (-0.82, -0.28, 0.8), (-0.80, 0.28, 0.95), (0.62, 2.42, 1.0)), ('PINK', 'GOLD', 'PINK', 'GOLD', 'PINK')):
    z = -0.02 if abs(y) < 2.3 else -0.16; turned(bm, (x, y, z), [(0.085 * s, 0), (0.115 * s, 0.17 * s), (0.135 * s, 0.17 * s), (0.135 * s, 0.21 * s), (0.11 * s, 0.21 * s), (0.0, 0.18 * s)], m_['CLAY'], 12); bush(bm, (x, y, z + 0.18 * s), 0.17 * s, 0.32 * s, m_['LEAF'], m_[k], 34)
turned(bm, (-0.58, 0.02, 0.0), [(0.11, 0), (0.10, 0.20), (0.0, 0.21)], m_['BLUE'], 12); beam(bm, (-0.58, 0.12, 0.05), (-0.58, 0.32, 0.23), 0.03, 0.03, m_['BLUE']); disc(bm, (-0.58, 0.335, 0.24), (0, 0.7, 0.6), 0.045, m_['BLUE'], 10, 0.02)
for a, b in (((-0.58, 0.09, 0.19), (-0.58, 0.02, 0.32)), ((-0.58, 0.02, 0.32), (-0.58, -0.10, 0.12))): beam(bm, a, b, 0.018, 0.012, m_['BLUE'])
beam(bm, (0.72, -1.98, 0.22), (0.80, -2.08, 1.35), 0.026, 0.026, m_['BEAM']); beam(bm, (0.70, -1.96, 0.02), (0.72, -1.98, 0.26), 0.22, 0.07, m_['STRAW'], 0.01)
shelter = finish('shelter', bm, list(M.values()), -0.75, 0.002)

# ---------- name board: a paw ----------
bm = bmesh.new()
for x in (-0.52, 0.52): beam(bm, (x, 0, -0.5), (x, 0, 1.52), 0.09, 0.09, 1, 0.01, 3);
beam(bm, (-0.74, 0.0, 1.62), (0.74, 0.0, 1.62), 0.16, 0.045, 2); beam(bm, (-0.70, 0.02, 1.22), (0.70, 0.02, 1.22), 0.035, 0.56, 0); beam(bm, (-0.70, 0.044, 1.02), (0.70, 0.044, 1.02), 0.012, 0.09, 2)
for x, z, q in ((0, 1.21, 0.095), (-0.125, 1.32, 0.042), (-0.045, 1.385, 0.046), (0.045, 1.385, 0.046), (0.125, 1.32, 0.042)): disc(bm, (x, 0.041, z), (0, 1, 0), q, 3, 14, 0.008)
for x in (-0.36, 0.36): disc(bm, (x, 0.041, 1.27), (0, 1, 0), 0.02, 3, 8, 0.008); beam(bm, (x - 0.14, 0.042, 1.27), (x + 0.14, 0.042, 1.27), 0.006, 0.022, 3)
name = finish('name', bm, [painted('enamel', (0.82, 0.81, 0.76), (0.96, 0.95, 0.90), 0, 0.50, RUST, True), timber('npost', (0.10, 0.075, 0.06), (0.30, 0.22, 0.17), (0.50, 0.39, 0.30), 2, 0.34), M['BLUE'], plain('ink', (0.03, 0.16, 0.22), (0.06, 0.27, 0.33))], -0.2)

# ---------- fence: a post at the origin and two split rails to y = -1.7 ----------
rail = lambda k: [timber(f'fpost{k}', (0.16, 0.13, 0.11), (0.44, 0.38, 0.32), (0.72, 0.66, 0.57), 2, 0.52), timber(f'frail{k}', (0.18, 0.14, 0.12), (0.50, 0.43, 0.35), (0.80, 0.73, 0.62), 1, 0.48)]
for k in (0, 1):
    bm = bmesh.new(); beam(bm, (0, 0, -0.45), (0.03 * (1 - 2 * k), 0, 1.08 + 0.05 * k), 0.13, 0.12, 0, 0.028, 5)
    for z in (0.50, 0.88): d = -0.17 if k and z < 0.6 else 0.0; beam(bm, (-0.07, 0.10, z), (-0.07, -1.80, z + d), 0.055, 0.125, 1, 0.034, 7); disc(bm, (-0.105, 0.0, z), (-1, 0, 0), 0.016, 1, 6, 0.02)
    finish(f'fence{k}', bm, rail(k), -0.05)

# ---------- signal: post with its ladder, wire and lever; the arm turns on the pin at z = 3 ----------
bm = bmesh.new(); SM = [painted('post', (0.80, 0.79, 0.74), (0.97, 0.96, 0.91), 2, 0.50, RUST, True), M['IRON'], stone(0.30), M['RED'], painted('black', (0.03, 0.035, 0.04), (0.09, 0.10, 0.11), 2, 0.40, RUST, True), M['PAPER']]
box(bm, 0, 0, 0.0, 0.52, 0.52, 0.5, 0.06, 2); beam(bm, (0, 0, 0.2), (0, 0, 0.95), 0.155, 0.155, 4, 0.002, 2); beam(bm, (0, 0, 0.95), (0, 0, 3.32), 0.13, 0.13, 0, 0.002, 5)
turned(bm, (0, 0, 3.32), [(0.10, 0), (0.10, 0.03), (0.04, 0.06), (0.035, 0.10), (0.065, 0.15), (0.055, 0.20), (0.0, 0.30)], 3, 10)
for x in (-0.15, 0.15): beam(bm, (x, -0.20, 0.2), (x, -0.14, 3.0), 0.022, 0.03, 1)
for i in range(9): beam(bm, (-0.15, -0.195 + i * 0.006, 0.48 + i * 0.29), (0.15, -0.195 + i * 0.006, 0.48 + i * 0.29), 0.02, 0.02, 1)
for z in (1.1, 2.1, 2.95): beam(bm, (-0.15, -0.16, z), (0.15, -0.16, z), 0.05, 0.02, 1); beam(bm, (0, 0, z), (0, -0.16, z), 0.03, 0.03, 1)
beam(bm, (0.10, 0.02, 0.75), (0.09, 0.05, 2.92), 0.010, 0.010, 1); beam(bm, (-0.22, 0.09, 0.62), (0.30, 0.09, 0.80), 0.02, 0.05, 1); disc(bm, (-0.24, 0.09, 0.615), (0, 1, 0), 0.10, 1, 14, 0.07) # wire, lever, counterweight
beam(bm, (0, 0.05, 3.0), (0, 0.13, 3.0), 0.05, 0.05, 1); box(bm, 0, 0.075, 1.55, 0.22, 0.02, 0.30, 0, 0, False); quad(bm, [(-0.10, 0.087, 1.42), (-0.10, 0.087, 1.68), (0.10, 0.087, 1.68), (0.10, 0.087, 1.42)], 5)
box(bm, -0.20, 0.02, 2.92, 0.16, 0.16, 0.24, 0, 4, False); turned(bm, (-0.20, 0.02, 3.04), [(0.10, 0), (0.05, 0.06), (0.0, 0.07)], 4, 8)
finish('signal', bm, SM, -0.05)
bm = bmesh.new(); beam(bm, (0.08, 0, 0), (1.02, 0, 0.0), 0.014, 0.21, 0, 0.0, 6); beam(bm, (0.76, 0.0, 0), (0.88, 0.0, 0), 0.022, 0.208, 1); beam(bm, (0.08, 0.0, 0.0), (1.0, 0.0, 0.0), 0.03, 0.03, 2) # arm, white band, rib
for x, z in ((-0.05, -0.02), (-0.24, -0.05)):
    for i in range(12): a, b = i / 12 * 6.283, (i + 1) / 12 * 6.283; beam(bm, (x - 0.02 + math.cos(a) * 0.085, 0, z + math.sin(a) * 0.085), (x - 0.02 + math.cos(b) * 0.085, 0, z + math.sin(b) * 0.085), 0.03, 0.018, 2)
disc(bm, (0, 0.012, 0), (0, 1, 0), 0.045, 2, 10, 0.05)
finish('arm', bm, [M['RED'], SM[0], M['IRON']], -4)

# ---------- relay cabinet ----------
bm = bmesh.new(); GREY = painted('cab', (0.34, 0.40, 0.36), (0.58, 0.64, 0.56), 2, 0.50, RUST, True, 0.12); box(bm, 0, 0, 0.0, 0.92, 0.60, 0.44, 0, 1); box(bm, 0, 0, 0.82, 0.80, 0.46, 1.20, 0, 0, False); beam(bm, (-0.46, 0, 1.45), (0.46, 0, 1.45), 0.56, 0.05, 0, 0.004)
for x in (-0.2, 0.2):
    box(bm, x, 0.235, 0.82, 0.37, 0.02, 1.08, 0, 0, False)
    for i in range(6): beam(bm, (x - 0.12, 0.252, 1.08 + i * 0.04), (x + 0.12, 0.252, 1.08 + i * 0.04), 0.022, 0.016, 0)
beam(bm, (0.035, 0.26, 0.78), (0.035, 0.26, 0.92), 0.03, 0.03, 2); quad(bm, [(-0.28, 0.249, 0.62), (-0.28, 0.249, 0.80), (-0.12, 0.249, 0.80), (-0.12, 0.249, 0.62)], 3); beam(bm, (0.44, -0.1, -0.2), (0.44, -0.1, 1.1), 0.05, 0.05, 2)
finish('cabinet', bm, [GREY, stone(0.34), M['IRON'], M['PAPER']], -0.05)

# ---------- crossing sign, swing and seat: the shapes of roadside.py, their paint now chipped and stained ----------
bpy.ops.import_scene.gltf(filepath=os.path.join(here, '../../public/models/roadside.glb')); got = {o.name.split('.')[0]: o for o in sc.objects if o.type == 'MESH'}
def aged(nt, N, ramp, mix, m):
    a = N('VertexColor'); a.layer_name = 'Color'; col = mix(1.0, a.outputs[0], ramp(noise_out(nt, N, 4, 5), [(0.36, (0.80, 0.80, 0.86)), (0.62, (1.12, 1.10, 1.02))]), 'MULTIPLY'); chip = m('ADD', m('MULTIPLY', noise_out(nt, N, 16, 8), 0.65), m('MULTIPLY', noise_out(nt, N, 3, 3), 0.35))
    col = mix(ramp(chip, [(0.545, (0, 0, 0)), (0.560, (0.7,) * 3), (0.572, (0.7,) * 3)]), col, (0.95, 0.92, 0.84)); col = mix(ramp(chip, [(0.572, (0, 0, 0)), (0.582, (1, 1, 1))]), col, ramp(noise_out(nt, N, 40, 4), [(0.4, RUST[0]), (0.6, RUST[2])]))
    return mix(ramp(noise_out(nt, N, 6, 4, stretch=(3, 3, 0.2)), [(0.56, (0, 0, 0)), (0.76, (0.6,) * 3)]), col, RUST[1])
for k, z in (('sign', 0.0), ('swing', -0.05), ('seat', -2.6)):
    o = got[k]; activate(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = k; print(k, o.data.color_attributes.keys())
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.materials.clear(); o.data.materials.append(mat('aged' + k, aged)); o.data.materials[0].node_tree.nodes['Color Attribute' if 'Color Attribute' in o.data.materials[0].node_tree.nodes else [n.name for n in o.data.materials[0].node_tree.nodes if n.type == 'VERTEX_COLOR'][0]].layer_name = o.data.color_attributes[0].name
    fl = floor(z); to_tile(o, k, 0.004); bake(o, k); bpy.data.objects.remove(fl)

# ---------- write ----------
rgb = np.clip(atlas_np[..., :3], 0, 1); out = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
from PIL import Image
os.makedirs(OUT + '/bake', exist_ok=True); os.makedirs(OUT + '/models', exist_ok=True)
for q in (84, 80, 76, 72, 68): # best picture under 1 MB
    Image.fromarray((out[::-1] * 255 + 0.5).astype('uint8')).save(OUT + '/bake/halt.webp', quality=q, method=6); print('quality', q, os.path.getsize(OUT + '/bake/halt.webp'))
    if os.path.getsize(OUT + '/bake/halt.webp') < 990000: break
for o in exports:
    o.data.materials.clear()
    while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
activate(exports[0], *exports[1:]); bpy.ops.export_scene.gltf(filepath=OUT + '/models/halt.glb', use_selection=True, export_materials='NONE', export_apply=True, export_animations=False)
print('sizes', os.path.getsize(OUT + '/bake/halt.webp'), os.path.getsize(OUT + '/models/halt.glb'))
