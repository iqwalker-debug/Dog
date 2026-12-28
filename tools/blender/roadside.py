# Man-made things for the trail and the bluff: a railway crossing sign, a sleeper with its rail plates, a playground swing.
# Run: python roadside.py OUTDIR -> models/roadside.glb. Vertex colors only; dirt, rust and shade in the corners are painted into them. Metres, z up, front = -y.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, noise
OUT = sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
hexc = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)])
BLUE, YEL, BLACK, STEEL, RUST, WOOD, WHITE, RED = (hexc(h) for h in ('2f8fd0', 'f2c21c', '23262c', 'b9c4cc', '8a4a28', 'a88462', 'f4f1e6', 'e0261e'))
class Thing: # parts added one by one, each with its own paint(p, n) -> rgb
    def __init__(self, name): self.name, self.bm = name, bmesh.new(); self.col = self.bm.loops.layers.float_color.new('Color')
    def add(self, make, M, paint, bevel=0.0):
        b = bmesh.new(); make(b); bmesh.ops.transform(b, matrix=M, verts=b.verts)
        if bevel: bmesh.ops.bevel(b, geom=b.edges[:], offset=bevel, segments=1, affect='EDGES')
        b.normal_update(); me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); n = len(self.bm.faces); self.bm.from_mesh(me); self.bm.faces.ensure_lookup_table()
        for f in self.bm.faces[n:]:
            for l in f.loops: c = paint(l.vert.co, f.normal); l[self.col] = (*np.clip(c, 0, 1), 1)
        bpy.data.meshes.remove(me)
    def done(self):
        me = bpy.data.meshes.new(self.name); self.bm.normal_update(); self.bm.to_mesh(me); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0; o = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(o)
        for p in me.polygons: p.use_smooth = False
        print(self.name, sum(len(p.vertices) - 2 for p in me.polygons)); return o
def box(x, y, z, cuts=0):
    def f(b):
        bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(x, y, z), verts=b.verts)
        if cuts: bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if abs((e.verts[0].co - e.verts[1].co).normalized().x) > 0.9], cuts=cuts)
    return f
def tube(r, h, n=8, r2=None, caps=True): return lambda b: bmesh.ops.create_cone(b, cap_ends=caps, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
def bar(a, b): # matrix that lays a z-long part between two points; and its length
    a, b = Vector(a), Vector(b); return Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), (b - a).length
T = Matrix.Translation; Rx = lambda d: Matrix.Rotation(math.radians(d), 4, 'X'); Ry = lambda d: Matrix.Rotation(math.radians(d), 4, 'Y'); Rz = lambda d: Matrix.Rotation(math.radians(d), 4, 'Z')
def worn(c, wear=0.62, f=6.0, dirt=0.6): # paint with rust where it has chipped, darker near the ground
    def p(co, n):
        k = noise.noise(co * f) * 0.5 + 0.5; q = noise.noise(co * f * 3.1 + Vector((9, 4, 2))) * 0.5 + 0.5
        v = c * (0.88 + 0.24 * q) * (0.80 + 0.2 * max(n.z, 0) + 0.1 * n.x); v = RUST * (0.7 + 0.7 * q) if k > wear else v; return v * (1 - dirt * max(0, 0.35 - co.z) if co.z > -0.2 else 1)
    return p
flat = lambda c: (lambda co, n: c * (0.86 + 0.14 * max(n.z, 0)))
# ---------- crossing sign ----------
s = Thing('sign'); s.add(box(0.5, 0.5, 0.22), T((0, 0, 0.05)), flat(hexc('b9b2a4')), 0.02)
for i in range(7): s.add(tube(0.055, 0.46, 10), T((0, 0, 0.39 + i * 0.46)), worn(YEL if i % 2 else BLACK, 0.74)) # striped post
s.add(tube(0.07, 0.05, 10, 0.02), T((0, 0, 3.40)), flat(STEEL))
for a in (-1, 1): # the crossed boards, striped yellow and black
    M = T((0, -0.075 - 0.02 * a, 2.92)) @ Ry(a * 38)
    for i in range(8): s.add(box(0.1875, 0.028, 0.2), M @ T(((i - 3.5) * 0.1875, 0, 0)), worn(YEL if i % 2 else BLACK, 0.76, 5))
s.add(box(0.92, 0.05, 0.10), T((0, -0.06, 2.10)), worn(BLACK, 0.8))
for x in (-0.33, 0.33): # lamps: black disc, hood; the red glass is a thing of its own
    s.add(tube(0.19, 0.03, 18), T((x, -0.10, 2.10)) @ Rx(90), flat(BLACK)); s.add(tube(0.115, 0.20, 14, 0.125, False), T((x, -0.21, 2.10)) @ Rx(90), flat(BLACK * 1.6))
s.add(box(0.30, 0.16, 0.40), T((0, 0.10, 1.25)), worn(hexc('9aa39a'), 0.7), 0.015); s.add(box(0.62, 0.03, 0.22), T((0, -0.07, 1.66)), worn(WHITE, 0.78, 5), 0.006); s.add(box(0.40, 0.034, 0.045), T((-0.03, -0.072, 1.66)), flat(BLACK)); s.done()
for k, x in (('lampA', -0.33), ('lampB', 0.33)): l = Thing(k); l.add(tube(0.105, 0.03, 14, 0.07), T((x, -0.13, 2.10)) @ Rx(90), flat(RED)); l.done()
# ---------- sleeper, 2.1 m, top at z = 0 ----------
def oldwood(co, n):
    g = noise.noise(Vector((co.x * 2.2, co.y * 38, co.z * 30))) * 0.5 + 0.5; w = noise.noise(co * 5) * 0.5 + 0.5; return (WOOD * (0.62 + 0.6 * g) + (hexc('c9bfb2') - WOOD) * 0.35 * w) * (1 if n.z > 0.5 else 0.5)
p = Thing('sleeper'); p.add(lambda b: (bmesh.ops.create_grid(b, x_segments=5, y_segments=4, size=0.5), bmesh.ops.scale(b, vec=(2.1, 0.215, 1), verts=b.verts), [setattr(v.co, 'z', 0.006 * noise.noise(Vector((v.co.x * 3, v.co.y * 30, 0))) - (0.02 if abs(v.co.y) > 0.1 else 0)) for v in b.verts]), T((0, 0, 0)), oldwood)
for sg in (-1, 1): p.add(box(2.1, 0.012, 0.13, 2), T((0, sg * 0.104, -0.082)), oldwood)
for sg in (-1, 1): p.add(box(0.012, 0.2, 0.13), T((sg * 1.046, 0, -0.08)), lambda co, n: hexc('cdb592') * (0.75 + 0.4 * noise.noise(co * 30)))
for x in (-0.6, 0.6):
    p.add(box(0.30, 0.17, 0.018), T((x, 0, 0.008)), worn(RUST * 0.8, 2))
    for dx in (-0.09, 0.09): p.add(box(0.042, 0.042, 0.05), T((x + dx, 0.03 if dx > 0 else -0.03, 0.03)), flat(RUST * 0.6))
p.done()
# ---------- swing: a frame of blue pipe with yellow clamps, two seats on chains ----------
f = Thing('swing'); H, L = 2.55, 3.4
def pipe(t, a, b, r, paint, n=9): M, ln = bar(a, b); t.add(tube(r, ln, n), M, paint)
pipe(f, (-L / 2 - 0.15, 0, H), (L / 2 + 0.15, 0, H), 0.05, worn(BLUE, 0.70, 7))
for x in (-1, 1):
    for y in (-1, 1): 
        a, b = Vector((x * L / 2, 0, H)), Vector((x * (L / 2 + 0.12), y * 1.05, -0.1))
        for i in range(4): pipe(f, a.lerp(b, i / 4), a.lerp(b, (i + 1) / 4), 0.045, worn(BLUE, 0.68, 7, 1.2))
    pipe(f, (x * (L / 2 + 0.05), -0.55, H * 0.48), (x * (L / 2 + 0.05), 0.55, H * 0.48), 0.03, worn(BLUE, 0.6))
    f.add(tube(0.085, 0.18, 10), T((x * L / 2, 0, H)) @ Ry(90), worn(YEL, 0.72, 8))
    for y in (-1, 1): M, ln = bar((x * L / 2, 0, H), (x * (L / 2 + 0.02), y * 0.17, H - 0.4)); f.add(tube(0.066, 0.36, 10), M, worn(YEL, 0.74, 8))
for cx in (-0.8, 0.8):
    for dx in (-0.26, 0.26): f.add(tube(0.072, 0.07, 10), T((cx + dx, 0, H)) @ Ry(90), worn(YEL, 0.75, 9))
f.done()
q = Thing('seat'); D = 1.98 # hangs from its origin
for dx in (-0.26, 0.26): # chain: flat links turned a quarter each
    n = 30
    for i in range(n):
        z0 = -0.06 - i * (D - 0.22) / n; M = T((dx, 0, z0 - 0.03)) @ Rz(90 * (i % 2) + 20)
        for e in (-1, 1): q.add(box(0.008, 0.010, 0.078), M @ T((e * 0.015, 0, 0)), flat(STEEL))
    for y in (-1, 1): pipe(q, (dx, 0, -D + 0.17), (dx, y * 0.085, -D + 0.02), 0.009, flat(STEEL), 5)
q.add(box(0.60, 0.21, 0.045, 5), T((0, 0, -D)), worn(BLUE, 0.60, 6), 0.012); q.done()
m = bpy.data.materials.new('paint'); 
for o in bpy.data.objects: o.data.materials.append(m)
os.makedirs(OUT + '/models', exist_ok=True); bpy.ops.export_scene.gltf(filepath=OUT + '/models/roadside.glb', export_format='GLB', export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE')
print(os.path.getsize(OUT + '/models/roadside.glb'))
