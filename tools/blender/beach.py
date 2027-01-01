# Things to use at the swimming hole, summer look: a parasol, two towels, a cool box with its lid, a rope that hangs from a leaning mast over the water, a rock to slide down, a field gate. Same paint and light as rest.py.
# Run: python beach.py OUTDIR [--fast]  (Blender 5.x as a module). Writes models/beach.glb and bake/beach.webp (one 1024 atlas). z = 0 is the ground.
import os
here = os.path.dirname(os.path.abspath(__file__)); REST = open(os.path.join(here, 'rest.py')).read()
exec(REST.split('# ---------- bench,')[0].replace('TILES.update(bench=(0, 0, 1024, 640), mill=(0, 640, 320, 384), wheel=(320, 640, 384, 384), bowl=(704, 640, 256, 256))',
    'TILES.update(parasol=(0, 0, 512, 448), towel0=(512, 0, 256, 448), towel1=(768, 0, 256, 448), slide=(0, 448, 640, 576), cooler=(640, 448, 384, 256), lid=(640, 704, 192, 160), gate=(640, 864, 192, 160), mast=(832, 704, 96, 320), rope=(928, 704, 96, 320))'))
assert 'parasol' in TILES
cloth = lambda name, a, b: mat(name, lambda nt, N, ramp, mix, m: mix(1.0, ramp(noise_out(nt, N, 6, 5), [(0.36, a), (0.62, b)]), ramp(noise_out(nt, N, 90, 2), [(0.40, (0.86,) * 3), (0.6, (1.06,) * 3)]), 'MULTIPLY')) # terry: a short nap
def slick(nt, N, ramp, mix, m): # stone worn smooth by water and by dogs: pale, with wet blue streaks down the run
    c = ramp(noise_out(nt, N, 5, 6, stretch=(1.6, 0.25, 0.4)), [(0.34, (0.40, 0.42, 0.44)), (0.50, (0.74, 0.70, 0.60)), (0.66, (0.96, 0.90, 0.76))]); return mix(ramp(noise_out(nt, N, 9, 4, stretch=(2.4, 0.10, 0.2)), [(0.50, (0, 0, 0)), (0.60, (0.75,) * 3)]), c, (0.36, 0.62, 0.72))
M.update(CORAL=cloth('coral', (0.86, 0.16, 0.14), (0.98, 0.30, 0.22)), CREAM=cloth('cream', (0.92, 0.86, 0.72), (1.0, 0.96, 0.86)), SEA=cloth('sea', (0.04, 0.36, 0.52), (0.10, 0.54, 0.68)), SUNNY=cloth('sunny', (0.95, 0.60, 0.06), (1.0, 0.78, 0.18)), TEAL=painted('teal', (0.03, 0.34, 0.42), (0.08, 0.52, 0.58), 2, 0.10, RUST, True), ICE=plain('ice', (0.62, 0.82, 0.92), (0.94, 0.98, 1.0), 22),
    HEMP=mat('hemp', lambda nt, N, ramp, mix, m: ramp(noise_out(nt, N, 30, 2, stretch=(1, 1, 3)), [(0.40, (0.42, 0.28, 0.14)), (0.54, (0.80, 0.62, 0.36)), (0.64, (0.95, 0.82, 0.56))])), BARK=timber('bark', (0.15, 0.10, 0.07), (0.42, 0.30, 0.20), (0.70, 0.56, 0.40), 2, 0.12), SLICK=mat('slick', slick), ROCK=stone(0.12, ((0.34, 0.28, 0.24), (0.66, 0.55, 0.41), (0.92, 0.82, 0.63))))
m_ = {k: i for i, k in enumerate(M)}; mats = list(M.values())

# ---------- parasol: the pole leans a little; 16 gores, coral and cream, a scalloped edge ----------
bm = bmesh.new(); foot, top = Vector((0, 0, -0.35)), Vector((0.26, 0.10, 2.30)); ax = (top - foot).normalized(); beam(bm, foot, top + ax * 0.08, 0.045, 0.045, m_['POLE'], 0.0, 3); F = ax.to_track_quat('Z', 'Y').to_matrix(); R, n = 1.45, 32
def at(i, q): a = i / n * 6.28318; return top + F @ Vector((math.cos(a) * q * R, math.sin(a) * q * R, -0.52 * q ** 1.5 - (0.04 * q if i % 2 else 0)))
rows = [0.03, 0.35, 0.7, 1.0]
for i in range(n):
    k = m_['CORAL' if (i // 4) % 2 else 'CREAM']; j_ = i + 1; d = -0.008 * ax
    for q0, q1 in zip(rows, rows[1:]): P = [at(i, q0), at(i, q1), at(j_, q1), at(j_, q0)]; quad(bm, P, k); quad(bm, [p + d for p in P], k, True)
    e0, e1 = at(i, 1), at(j_, 1); dr = lambda i: -ax * (0.10 + 0.07 * abs(math.sin(i * math.pi / 4))); P = [e0, e0 + dr(i), e1 + dr(j_), e1]; quad(bm, P, k); quad(bm, [p + (top - p) * 0.004 for p in P], k, True) # the hanging edge
    if i % 4 == 0: beam(bm, at(i, 0.05) - ax * 0.02, at(i, 0.98) - ax * 0.02, 0.012, 0.014, m_['POLE'], 0, 2); beam(bm, top - ax * 0.60, at(i, 0.5) - ax * 0.02, 0.010, 0.010, m_['POLE'])
turned(bm, tuple(top), [(0.05, -0.02), (0.045, 0.06), (0.0, 0.12)], m_['GOLD'], 10)
finish('parasol', bm, mats, 0.0, 0.002)

# ---------- towels: stripes, a few soft folds, one corner turned over ----------
for t, (a, b, c) in enumerate((('CORAL', 'CREAM', 'SUNNY'), ('SEA', 'CREAM', 'SUNNY'))):
    bm = bmesh.new(); nx, ny = 12, 24; G = []
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = (i / nx - 0.5) * 1.02, (j / ny - 0.5) * 1.86; p = Vector((x + 0.025 * math.sin(y * 3.1 + t), y + 0.02 * math.sin(x * 5), 0.030 + 0.020 * noise.noise(Vector((x * 2.6 + t * 9, y * 1.7, 0))) + 0.016 * max(0, math.sin(x * 9 + y * 3 + t * 2)) ** 3)); f = max(0, (x if t else -x) + y * 0.6 - 0.88)
            p.z += min(f * 1.2, 0.05); p.x -= f * 1.5 * (1 if t else -1); p.y -= f * 1.1; G.append(bm.verts.new(p))
    for i in range(nx):
        for j in range(ny): s = (j * 2 // 3) % 8 if t else i % 6; f = bm.faces.new([G[i * (ny + 1) + j], G[(i + 1) * (ny + 1) + j], G[(i + 1) * (ny + 1) + j + 1], G[i * (ny + 1) + j + 1]]); f.smooth = True; f.material_index = m_[a if s in ((0, 1, 4, 5) if t else (0, 1, 3, 4)) else c if s == (6 if t else 5) else b]
    finish(f'towel{t}', bm, mats, 0.0)

# ---------- cool box, open: the lid turns on the line y = 0.20, z = 0.40 ----------
bm = bmesh.new()
for y in (-0.19, 0.19): beam(bm, (-0.34, y, 0.20), (0.34, y, 0.20), 0.03, 0.40, m_['TEAL'], 0, 1)
for x in (-0.325, 0.325): beam(bm, (x, -0.19, 0.20), (x, 0.19, 0.20), 0.03, 0.40, m_['TEAL'], 0, 1); beam(bm, (x * 1.08, -0.10, 0.30), (x * 1.08, 0.10, 0.30), 0.03, 0.035, m_['WHITE'])
for y in (-0.207, 0.207): beam(bm, (-0.345, y, 0.115), (0.345, y, 0.115), 0.006, 0.07, m_['WHITE']); beam(bm, (-0.345, y, 0.385), (0.345, y, 0.385), 0.012, 0.03, m_['WHITE'])
quad(bm, [(-0.31, -0.175, 0.31), (0.31, -0.175, 0.31), (0.31, 0.175, 0.31), (-0.31, 0.175, 0.31)], m_['ICE'])
for i in range(16): x, y = r.uniform(-0.27, 0.27), r.uniform(-0.14, 0.14); box(bm, x, y, 0.32 + r.uniform(0, 0.03), 0.07, 0.06, 0.06, r.uniform(0, 3), m_['ICE'], False)
for x, y, c in ((-0.20, 0.05, 'CORAL'), (-0.05, -0.07, 'SUNNY'), (0.10, 0.06, 'SEA'), (0.22, -0.05, 'CORAL')): turned(bm, (x, y, 0.25), [(0.036, 0), (0.036, 0.13), (0.014, 0.18), (0.014, 0.225), (0.0, 0.226)], m_[c], 10)
finish('cooler', bm, mats, 0.0)
bm = bmesh.new(); beam(bm, (-0.355, -0.20, 0.025), (0.355, -0.20, 0.025), 0.43, 0.05, m_['WHITE'], 0, 1); beam(bm, (-0.29, -0.20, 0.053), (0.29, -0.20, 0.053), 0.30, 0.012, m_['TEAL']); finish('lid', bm, mats, -2)

# ---------- the mast: a debarked trunk, wedged with stones, that leans over the water; the rope hangs from (2.9, 0, 3.7) ----------
bm = bmesh.new(); P = [(-0.25, 0, -0.5), (0.25, 0.02, 0.7), (1.0, 0.05, 1.9), (2.0, 0.02, 2.95), (3.0, 0, 3.72), (3.35, -0.02, 3.92)]; W = [0.21, 0.19, 0.16, 0.135, 0.11, 0.05]; K = 9; Rg = []
for i, (p, w) in enumerate(zip(P, W)): d = (Vector(P[min(i + 1, 5)]) - Vector(P[max(i - 1, 0)])).normalized().to_track_quat('Z', 'Y').to_matrix(); Rg.append([bm.verts.new(Vector(p) + d @ Vector((math.cos(q / K * 6.283) * w * r.uniform(0.92, 1.08), math.sin(q / K * 6.283) * w, 0))) for q in range(K)])
for a, b in zip(Rg, Rg[1:]):
    for q in range(K): f = bm.faces.new((a[q], a[(q + 1) % K], b[(q + 1) % K], b[q])); f.material_index = m_['BARK']; f.smooth = True
for k in range(5): turned(bm, (2.9 + k * 0.03 - 0.06, 0, 3.655 + k * 0.022), [(0.122, -0.014), (0.130, 0), (0.122, 0.014)], m_['HEMP'], 12) # rope wound round the end
for x, y, s in ((0.18, 0.24, 0.36), (-0.22, 0.20, 0.32), (0.05, -0.28, 0.40), (0.42, -0.10, 0.30)): box(bm, x, y, 0.06, s, s * 0.8, s * 0.7, x * 9, m_['STONE'])
finish('mast', bm, mats, 0.0)
bm = bmesh.new(); K = 7 # the rope: hung at 0, a knot to hold, a big wooden bead below
for i in range(12): a, b = -3.2 * i / 12, -3.2 * (i + 1) / 12; turned(bm, (0, 0, 0), [(0.030, b), (0.037, (a + b) / 2), (0.030, a)], m_['HEMP'], K)
for z in (-1.9, -2.5): turned(bm, (0, 0, z), [(0.02, -0.07), (0.058, -0.03), (0.058, 0.03), (0.02, 0.07)], m_['HEMP'], 9)
turned(bm, (0, 0, -3.10), [(0.03, -0.10), (0.15, -0.06), (0.19, 0), (0.15, 0.05), (0.03, 0.08)], m_['CORAL'], 14); turned(bm, (0, 0, -3.10), [(0.187, -0.018), (0.196, 0), (0.187, 0.016)], m_['CREAM'], 14)
finish('rope', bm, mats, -5)

# ---------- the rock to slide down: y = metres from the foot of its back, along the run; the same profile stands in src/levels/pool.js (slideTop) ----------
sm_ = lambda t: (lambda t: t * t * (3 - 2 * t))(min(max(t, 0), 1)); prof = lambda y: 0.95 + 1.0 * sm_(y / 1.3) if y < 1.7 else 1.95 - 2.45 * sm_((y - 1.7) / 4.3) ** 0.92
bm = bmesh.new(); nx, ny = 20, 34; G = []
for i in range(nx + 1):
    for j in range(ny + 1):
        u, y = i / nx * 2 - 1, -0.25 + 6.25 * j / ny; e = abs(u); w = 1.75 + 0.45 * noise.noise(Vector((y * 0.8, u * 2, 3))); x = u * w; z = prof(max(y, 0)); rim = 0.17 * sm_((e - 0.33) / 0.14) * (0.7 + 0.6 * noise.noise(Vector((x * 1.4, y * 1.3, 8)))); drop = sm_((e - 0.50) / 0.50) ** 1.1
        end = max(0, -y / 0.25, (y - 5.6) / 0.4); z = z + rim * sm_((y - 0.9) / 0.6); z = z - drop * (z + 1.1) - 1.0 * sm_(end); lump = 0.13 * noise.noise(Vector((x * 1.5, y * 1.1, z * 1.6))) + 0.05 * noise.noise(Vector((x * 4, y * 3.6, z * 4))); rough = 1.7 * sm_((e - 0.36) / 0.2); G.append(bm.verts.new((x + lump * rough, y + (0.05 * lump), z + lump * rough)))
for i in range(nx):
    for j in range(ny): u = abs((i + 0.5) / nx * 2 - 1); f = bm.faces.new([G[i * (ny + 1) + j], G[(i + 1) * (ny + 1) + j], G[(i + 1) * (ny + 1) + j + 1], G[i * (ny + 1) + j + 1]]); f.smooth = True; f.material_index = m_['SLICK' if u < 0.36 and j > 7 else 'ROCK']
finish('slide', bm, mats, -0.6)

# ---------- field gate: two posts, five bars, standing open ----------
bm = bmesh.new()
for x in (-1.45, 1.45): beam(bm, (x, 0, -0.4), (x, 0, 1.42), 0.17, 0.17, m_['LEG'], 0.012, 4)
G_ = lambda s, z: (-1.38 + s * 0.74, 0.08 + s * 2.10, z)
for z in (0.28, 0.48, 0.70, 0.94, 1.18): beam(bm, G_(0, z), G_(1, z), 0.035, 0.085, m_['WOOD'], 0.004, 3)
for s in (0.02, 0.98): beam(bm, G_(s, 0.20), G_(s, 1.26), 0.05, 0.09, m_['WOOD'], 0.004, 2)
beam(bm, G_(0.04, 0.26), G_(0.94, 1.16), 0.03, 0.08, m_['WOOD'], 0.004, 2); finish('gate', bm, mats, 0.0)
exec(HALT[HALT.index('# ---------- write ----------'):].replace('halt', 'beach'))
