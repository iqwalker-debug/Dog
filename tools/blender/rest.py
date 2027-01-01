# Resting places on the bluff, summer look: an old bench under a red parasol, a water bowl, a whirligig. Same paint and light as halt.py.
# Run: python rest.py OUTDIR [--fast]  (Blender 5.x as a module). Writes models/rest.glb and bake/rest.webp (one 1024 atlas). z = 0 is the ground.
import os
here = os.path.dirname(os.path.abspath(__file__)); HALT = open(os.path.join(here, 'halt.py')).read(); head = HALT.split('# ---------- shelter ----------')[0]
exec(head.split('TILES.update(')[0].replace('exec(src.split', "exec(src.replace('SIZE = 2048', 'SIZE = 1024').split")) # the tools of the river's props, on a smaller sheet
TILES.update(bench=(0, 0, 1024, 640), mill=(0, 640, 320, 384), wheel=(320, 640, 384, 384), bowl=(704, 640, 256, 256))
exec(head[head.index("r = random.Random(4)"):])
def paper(name, a, b): # oiled paper: brighter between the ribs, a pale ring, stains
    def build(nt, N, ramp, mix, m): return mix(1.0, ramp(noise_out(nt, N, 5, 6), [(0.36, a), (0.62, b)]), ramp(noise_out(nt, N, 1.7, 3), [(0.38, (0.80, 0.76, 0.76)), (0.6, (1.08, 1.04, 1.0))]), 'MULTIPLY')
    return mat(name, build)
M = dict(WOOD=timber('wood', (0.17, 0.13, 0.11), (0.50, 0.40, 0.31), (0.78, 0.67, 0.54), 0, 0.10), LEG=timber('leg', (0.12, 0.09, 0.07), (0.32, 0.24, 0.18), (0.54, 0.42, 0.32), 2, 0.42), PAINT=painted('slat', (0.09, 0.36, 0.40), (0.22, 0.56, 0.56), 0, 0.62), STONE=stone(0.30),
    RED=paper('red', (0.66, 0.07, 0.05), (0.92, 0.20, 0.13)), RING=paper('ring', (0.90, 0.80, 0.62), (1.0, 0.94, 0.80)), POLE=timber('pole', (0.20, 0.13, 0.07), (0.48, 0.34, 0.20), (0.72, 0.56, 0.36), 2), STRAW=mat('straw', lambda nt, N, ramp, mix, m: ramp(noise_out(nt, N, 16, 3, stretch=(1, 1, 5)), [(0.38, (0.40, 0.24, 0.08)), (0.52, (0.76, 0.55, 0.26)), (0.64, (0.95, 0.80, 0.48))])),
    BLUE=painted('blue', (0.05, 0.24, 0.52), (0.14, 0.42, 0.74), 2, 0.34, RUST, True), WHITE=painted('white', (0.80, 0.79, 0.74), (0.98, 0.97, 0.93), 2, 0.34, RUST, True), GOLD=painted('gold', (0.88, 0.52, 0.05), (1.0, 0.78, 0.16), 2, 0.30), PINK=painted('pink', (0.80, 0.18, 0.34), (0.98, 0.44, 0.58), 2, 0.30), IRON=painted('iron', (0.05, 0.06, 0.07), (0.13, 0.15, 0.16), 2, 0.42, RUST, True), WATER=plain('water', (0.10, 0.34, 0.50), (0.42, 0.70, 0.86), 6))
m_ = {k: i for i, k in enumerate(M)}; mats = list(M.values())

# ---------- bench, its back to -y ----------
bm = bmesh.new()
for x in (-0.72, 0.72):
    beam(bm, (x, 0.22, -0.25), (x, 0.20, 0.42), 0.09, 0.09, m_['LEG'], 0.01, 2); beam(bm, (x, -0.20, -0.25), (x, -0.30, 0.94), 0.09, 0.08, m_['LEG'], 0.01, 3); beam(bm, (x, 0.26, 0.40), (x, -0.28, 0.40), 0.07, 0.08, m_['LEG']); beam(bm, (x, 0.24, 0.66), (x, -0.27, 0.68), 0.08, 0.045, m_['WOOD'], 0.004, 1); beam(bm, (x, 0.21, 0.42), (x, 0.21, 0.65), 0.06, 0.06, m_['LEG'])
for i, y in enumerate((0.22, 0.09, -0.04, -0.17)): beam(bm, (-0.90 + r.uniform(-0.03, 0.03), y, 0.46), (0.90 + r.uniform(-0.03, 0.03), y, 0.46 - (0.012 if i == 1 else 0)), 0.115, 0.035, m_['PAINT' if i != 2 else 'WOOD'], 0.004, 4)
for z in (0.64, 0.78, 0.92): beam(bm, (-0.88, -0.225 - 0.08 * (z - 0.6) / 0.3, z), (0.88, -0.225 - 0.08 * (z - 0.6) / 0.3, z + (0.015 if z == 0.78 else 0)), 0.03, 0.105, m_['PAINT'], 0.004, 4)
for x, s in ((-0.72, 0.17), (0.74, 0.15)): box(bm, x, 0.21, 0.02, s * 1.7, 0.26, 0.10, r.uniform(-0.2, 0.2), m_['STONE'])
turned(bm, (-0.48, 0.06, 0.485), [(0.20, 0.0), (0.19, 0.012), (0.10, 0.016), (0.095, 0.09), (0.05, 0.115), (0.0, 0.117)], m_['STRAW'], 16); turned(bm, (-0.48, 0.06, 0.485), [(0.103, 0.018), (0.100, 0.045)], m_['RED'], 16) # what somebody left: hat, book, flask
box(bm, -0.05, 0.08, 0.50, 0.24, 0.17, 0.035, 0.4, m_['BLUE'], False); box(bm, -0.05, 0.08, 0.528, 0.21, 0.15, 0.025, 0.2, m_['GOLD'], False); turned(bm, (0.22, -0.05, 0.48), [(0.045, 0), (0.045, 0.19), (0.03, 0.215), (0.036, 0.22), (0.036, 0.27), (0, 0.27)], m_['WHITE'], 10)
for k, (rad, z) in enumerate([(0.19, 0.0), (0.22, 0.10), (0.235, 0.20), (0.24, 0.26)]): # basket with a ball
    if k: turned(bm, (-1.22, 0.10, 0.0), [(last[0], last[1]), (rad, z), (rad + 0.012, z + 0.008), (rad - 0.012, z + 0.012)], m_['STRAW'], 16)
    last = (rad, z)
disc(bm, (-1.22, 0.10, 0.10), (0, 0, 1), 0.21, m_['STRAW'], 16)
for x, y, q, c in ((-1.27, 0.06, 0.085, 'GOLD'), (-1.13, 0.16, 0.075, 'PINK')):
    v = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=q)['verts']; bmesh.ops.translate(bm, vec=(x, y, 0.22), verts=v); [(setattr(f, 'material_index', m_[c]), setattr(f, 'smooth', True)) for w in v for f in w.link_faces]
# the parasol: pole through a stone foot, sixteen ribs, paper sagging between them
foot, top = Vector((1.18, -0.16, -0.1)), Vector((0.86, -0.10, 2.52)); ax = (top - foot).normalized(); beam(bm, foot, top + ax * 0.10, 0.045, 0.045, m_['POLE'], 0.003, 3); box(bm, 1.17, -0.16, 0.06, 0.42, 0.38, 0.20, 0.3, m_['STONE'])
F = ax.to_track_quat('Z', 'Y').to_matrix(); R, n = 1.42, 32; at = lambda a, q: top + F @ Vector((math.cos(a) * q * R, math.sin(a) * q * R, -0.50 * q ** 1.35 - (0.035 * q if a_odd(a) else 0))); a_odd = lambda a: round(a / 6.28318 * n) % 2 == 1
rows = [0.03, 0.30, 0.55, 0.70, 0.78, 1.0]
for i in range(n):
    a0, a1 = i / n * 6.28318, (i + 1) / n * 6.28318
    for j, (q0, q1) in enumerate(zip(rows, rows[1:])):
        k = m_['RING' if j == 3 else 'RED']; quad(bm, [at(a0, q0), at(a0, q1), at(a1, q1), at(a1, q0)], k); d = -0.008 * ax; quad(bm, [at(a0, q0) + d, at(a0, q1) + d, at(a1, q1) + d, at(a1, q0) + d], k, True)
    if i % 2 == 0: beam(bm, at(a0, 0.05) - ax * 0.018, at(a0, 1.02) - ax * 0.018, 0.012, 0.014, m_['POLE'], 0, 2); beam(bm, top - ax * 0.62, at(a0, 0.5) - ax * 0.02, 0.010, 0.010, m_['POLE'])
turned(bm, tuple(top + ax * 0.0), [(0.075, -0.05), (0.06, 0.03), (0.03, 0.09), (0.0, 0.13)], m_['IRON'], 10)
finish('bench', bm, mats, 0.0, 0.002)

# ---------- water bowl on a flat stone ----------
bm = bmesh.new(); box(bm, 0, 0, 0.0, 0.62, 0.54, 0.10, 0.2, m_['STONE']); turned(bm, (0, 0, 0.05), [(0.20, 0), (0.175, 0.13), (0.182, 0.14), (0.165, 0.138), (0.150, 0.10)], m_['BLUE'], 24); disc(bm, (0, 0, 0.158), (0, 0, 1), 0.155, m_['WATER'], 24)
finish('bowl', bm, mats, 0.0)

# ---------- whirligig: a pole with a tail board; the wheel turns on the pin at z = 1.9, y = 0.16 ----------
bm = bmesh.new(); beam(bm, (0, 0, -0.4), (0, 0, 1.96), 0.07, 0.07, m_['LEG'], 0.006, 5); beam(bm, (0, 0.17, 1.9), (0, -0.62, 1.9), 0.035, 0.04, m_['WOOD'], 0.002, 2)
quad(bm, [(0.012, -0.40, 1.90), (0.012, -0.88, 2.12), (0.012, -0.80, 1.90), (0.012, -0.88, 1.68)], m_['RED']); quad(bm, [(-0.012, -0.40, 1.90), (-0.012, -0.88, 2.12), (-0.012, -0.80, 1.90), (-0.012, -0.88, 1.68)], m_['RED'], True)
for x, y, s in ((0.10, 0.05, 0.24), (-0.12, 0.08, 0.20), (0.02, -0.14, 0.26)): box(bm, x, y, 0.03, s, s * 0.8, 0.16, x * 9, m_['STONE'])
finish('mill', bm, mats, 0.0)
bm = bmesh.new()
for i in range(8): # eight bent vanes of painted tin
    a = i / 8 * 6.28318; u, v = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a))); y = Vector((0, 1, 0)); k = m_[('RED', 'WHITE', 'BLUE', 'GOLD', 'PINK', 'WHITE', 'BLUE', 'GOLD')[i]]
    P = [u * 0.05, u * 0.52 + v * 0.02, u * 0.56 + v * 0.18 + y * 0.03, u * 0.40 + v * 0.27 + y * 0.09, u * 0.12 + v * 0.08 + y * 0.03]; quad(bm, P, k, True); quad(bm, [p - y * 0.004 for p in P], k)
disc(bm, (0, 0.03, 0), (0, 1, 0), 0.055, m_['GOLD'], 14, 0.05)
finish('wheel', bm, mats, -4)
exec(HALT[HALT.index('# ---------- write ----------'):].replace('halt', 'rest'))
