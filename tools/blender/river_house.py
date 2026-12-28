# The boathouse on the far bank of Golden River, summer look: board walls, tiled roof, striped awning, a deck on posts and steps into the water.
# Run: python river_house.py OUTDIR  (Blender 5.x as a module). Writes models/boathouse.glb and bake/boathouse.webp (1024 atlas).
# The front looks to -x, the bank edge is x = 0, the water z = 0, the bank's top z = 1.6.
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'river_props.py')).read()
exec(src.split('# ---- boulders and pebbles ----')[0].replace('SIZE = 2048', 'SIZE = 1024')) # the same light, materials and tools
exec(src[src.index('def lapped('):src.index('r = random.Random(3); bm = bmesh.new() # dock')])
TILES['house'] = (0, 0, 1024, 1024); r = random.Random(9); bm = bmesh.new()
WALL, TRIM, ROOF, DARK, GLASS, PLANK, BEAM, STONE, AWN, RED, GREEN = range(11)
def quad(pts, mi, flip=False):
    f = bm.faces.new([bm.verts.new(p) for p in (pts[::-1] if flip else pts)]); f.material_index = mi; return f
X0, X1, Y, F, E, R = 0.5, 6.0, 3.1, 1.55, 4.05, 6.0 # house: front, back, half width, floor, eaves, ridge (it runs along x)
quad([(X0, Y, F - 0.5), (X0, -Y, F - 0.5), (X0, -Y, E), (X0, Y, E)], WALL); quad([(X0, Y, E), (X0, -Y, E), (X0, 0, R)][:3], WALL)
for s in (-1, 1): quad([(X0, s * Y, F - 0.5), (X1, s * Y, F - 0.5), (X1, s * Y, E), (X0, s * Y, E)], WALL, s > 0)
def frame(y, z, w, h, mi, x=X0): # a dark or glass panel in a painted frame, on the front
    quad([(x - 0.02, y + w / 2, z - h / 2), (x - 0.02, y - w / 2, z - h / 2), (x - 0.02, y - w / 2, z + h / 2), (x - 0.02, y + w / 2, z + h / 2)], mi)
    for d in (-1, 1): box(bm, x - 0.05, y + d * w / 2, z, 0.12, 0.11, h + 0.11, mi=TRIM, skip_bottom=False); box(bm, x - 0.05, y, z + d * h / 2, 0.12, w + 0.2, 0.11, mi=TRIM, skip_bottom=False)
frame(0, F + 1.0, 1.9, 2.0, DARK); frame(0, 4.85, 0.8, 0.7, GLASS)
for s in (-1, 1): # an open door leaf, a window with bars and a flower box
    box(bm, X0 - 0.42, s * 1.12, F + 0.98, 0.80, 0.07, 1.9, s * 0.35, mi=TRIM, skip_bottom=False)
    frame(s * 2.2, F + 1.35, 1.0, 1.05, GLASS); box(bm, X0 - 0.05, s * 2.2, F + 1.35, 0.06, 0.05, 1.05, mi=TRIM); box(bm, X0 - 0.05, s * 2.2, F + 1.35, 0.06, 1.0, 0.05, mi=TRIM)
    box(bm, X0 - 0.18, s * 2.2, F + 0.66, 0.26, 1.05, 0.2, mi=PLANK, skip_bottom=False)
    for k in range(9): v = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r.uniform(0.08, 0.13))['verts']; bmesh.ops.translate(bm, vec=(X0 - 0.2 + r.uniform(-0.07, 0.07), s * 2.2 + (k - 4) * 0.115, F + 0.82 + r.uniform(-0.03, 0.08)), verts=v); [setattr(f, 'material_index', RED if k % 3 == 1 else GREEN) for q in v for f in q.link_faces]
    box(bm, X0 - 0.03, s * Y, (F + E) / 2, 0.16, 0.2, E - F + 0.2, mi=TRIM)
    # the roof: rows of tiles that step down to the eaves
    n = 7; run, drop = Y + 0.55, (R - E) / Y * (Y + 0.55)
    for i in range(n):
        a, b = i / n, (i + 1) / n + 0.02; top = lambda q, lift: (s * run * q, R + 0.10 - drop * q + lift)
        (ya, za), (yb, zb) = top(a, 0.02), top(b, 0.09); lo = top(b, 0.0)
        for k in range(8): xa, xb = X0 - 0.75 + k * 0.87, X0 - 0.75 + (k + 1) * 0.87; j = r.uniform(-0.012, 0.02); quad([(xa, ya, za + j), (xb, ya, za + j), (xb, yb, zb + j), (xa, yb, zb + j)], ROOF, s > 0); quad([(xa, yb, zb + j), (xb, yb, zb + j), (xb, lo[0], lo[1]), (xa, lo[0], lo[1])], ROOF, s > 0)
    v = [(X0 - 0.77, 0, R + 0.12), (X0 - 0.77, s * run, R + 0.12 - drop), (X0 - 0.77, s * run, R - 0.10 - drop), (X0 - 0.77, 0, R - 0.10)]; quad(v, TRIM, s < 0)  # barge board
    u = [(X0 - 0.75, 0, R - 0.06), (X0 - 0.75, s * run, R - 0.06 - drop), (X0, s * run, R - 0.06 - drop), (X0, 0, R - 0.06)]; quad(u, BEAM, s > 0)
box(bm, (X0 - 0.77 + 6.2) / 2, 0, R + 0.16, 7.0, 0.26, 0.14, mi=ROOF); box(bm, 3.9, 1.5, 5.75, 0.6, 0.6, 1.7, mi=STONE)
for k in range(8): # striped awning over the door
    y0, y1 = 1.35 - k * 0.3375, 1.35 - (k + 1) * 0.3375; f = AWN if k % 2 else RED; quad([(X0 - 0.03, y0, 4.0), (X0 - 1.0, y0, 3.62), (X0 - 1.0, y1, 3.62), (X0 - 0.03, y1, 4.0)], f); quad([(X0 - 1.0, y0, 3.62), (X0 - 1.0, y0, 3.44), (X0 - 1.0, y1, 3.44), (X0 - 1.0, y1, 3.62)], f)
y = -4.3 # deck
while y < 4.2: w = r.uniform(0.26, 0.34); box(bm, -1.35 + r.uniform(-0.03, 0.03), y + w / 2, 1.42 + r.uniform(-0.01, 0.01), 3.8, w - 0.03, 0.07, mi=PLANK); y += w
box(bm, -3.2, 0, 1.27, 0.14, 8.5, 0.2, mi=BEAM, skip_bottom=False)
for y in (-4.2, -1.5, 1.5, 4.2):
    post(bm, -3.15, y, -1.6, 2.35 if abs(y) > 4 else 2.2, 0.10, BEAM); post(bm, -0.6, y, -1.0, 1.35, 0.10, BEAM)
for a, b in ((-4.2, -1.5), (1.5, 4.2)): [box(bm, -3.15, (a + b) / 2, z, 0.07, b - a, 0.09, mi=BEAM, skip_bottom=False) for z in (2.15, 1.8)]
for k in range(5): box(bm, -3.45 - k * 0.32, 0, 1.15 - k * 0.28, 0.36, 2.3, 0.3, mi=STONE)
for q in range(12): # a lifebuoy on the rail
    a, b = q / 12 * 6.283, (q + 1) / 12 * 6.283; f = RED if q % 3 == 0 else TRIM; quad([(-3.24, 2.85 + math.cos(t) * k, 1.95 + math.sin(t) * k) for t, k in ((a, 0.30), (b, 0.30), (b, 0.17), (a, 0.17))], f, True)
for x, y, h in ((-2.3, 3.5, 0.55), (-1.8, 3.7, 0.4), (0.0, -3.6, 0.6)): post(bm, x, y, 1.45, 1.45 + h, 0.27, PLANK, 9) # barrels
o = mesh_obj('house', bm); flat = lambda n, a, b: mat(n, lambda nt, N, rp, mx, m: rp(noise_out(nt, N, 5, 5), [(0.4, a), (0.62, b)]))
def tiles(nt, N, ramp, mix, m):
    p = N('SeparateXYZ'); nt.links.new(N('TexCoord').outputs['Object'], p.inputs[0]); f = m('FRACT', m('MULTIPLY', p.outputs[0], 3.45)) # rounded tiles, 29 cm wide
    col = ramp(noise_out(nt, N, 3.0, 3), [(0.36, (0.46, 0.11, 0.05)), (0.5, (0.76, 0.24, 0.10)), (0.66, (0.95, 0.46, 0.22))]); return mix(ramp(f, [(0.0, (0.85,) * 3), (0.16, (0, 0, 0)), (0.9, (0, 0, 0)), (1, (0.85,) * 3)]), col, (0.13, 0.05, 0.09))
[o.data.materials.append(m) for m in (wood('boards', (0.55, 0.50, 0.42), (0.86, 0.80, 0.68), (0.97, 0.93, 0.82), (1, 0.3, 1), seams=0.22), flat('trim', (0.05, 0.36, 0.46), (0.10, 0.52, 0.58)), mat('tiles', tiles), flat('dark', (0.03, 0.05, 0.10), (0.07, 0.10, 0.16)), flat('glass', (0.10, 0.34, 0.62), (0.62, 0.86, 0.98)),
    wood('plank', (0.24, 0.18, 0.15), (0.52, 0.40, 0.30), (0.74, 0.60, 0.45), (0.05, 0.35, 1)), wood('beam', (0.13, 0.10, 0.10), (0.30, 0.23, 0.18), (0.48, 0.38, 0.28), (1, 1, 0.12), 0.0), stone(0.0), flat('cream', (0.90, 0.88, 0.80), (0.98, 0.96, 0.90)), flat('red', (0.72, 0.10, 0.08), (0.90, 0.20, 0.14)), flat('green', (0.06, 0.20, 0.03), (0.22, 0.44, 0.08)))]
bed = floor(-1.6); bank = floor(1.5); bank.location.x = 30.3; sc.cycles.samples = 48; to_tile(o, 'house', 0.004); bake(o, 'house')
rgb = np.clip(atlas_np[..., :3], 0, 1); out = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
from PIL import Image
Image.fromarray((out[::-1] * 255 + 0.5).astype('uint8')).save(OUT + '/bake/boathouse.webp', quality=84, method=6)
o.data.materials.clear(); print('tris', sum(len(p.vertices) - 2 for p in o.data.polygons)); activate(o)
bpy.ops.export_scene.gltf(filepath=OUT + '/models/boathouse.glb', use_selection=True, export_materials='NONE', export_apply=True, export_animations=False)
