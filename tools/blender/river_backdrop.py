# Golden River horizon, summer look: a distant river city (invented towers, no signs) and a repeating line of wooded hills.
# Run: python river_backdrop.py OUTDIR -> bake/horizon.webp 2048 x 1024: skyline on top (120 x 41.25 m), hills below (240 m x 37.5 m, repeats sideways)
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image

OUT = sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
def link(o): sc.collection.objects.link(o); return o
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.42, 0.62, 1, 1); bg.inputs[1].default_value = 0.75
sun = link(bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))); sun.data.energy = 2.4; sun.data.angle = 1.6; sun.data.color = (1, 0.94, 0.82); sun.rotation_euler = Vector((1.0, -0.35, 0.95)).to_track_quat('Z', 'Y').to_euler()
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 900; sc.camera = cam

def glass(name, pane, frame, bw, bh, mortar): # floors and window bays drawn in the wall's own metres
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out, d, uv, br = (nt.nodes.new('ShaderNode' + k) for k in ('OutputMaterial', 'BsdfDiffuse', 'UVMap', 'TexBrick'))
    br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = bw; br.inputs['Row Height'].default_value = bh; br.inputs['Mortar Size'].default_value = mortar; br.inputs['Mortar Smooth'].default_value = 0.1
    br.inputs['Color1'].default_value = (*pane, 1); br.inputs['Color2'].default_value = (*[min(1, c * 1.5) for c in pane], 1); br.inputs['Mortar'].default_value = (*frame, 1)
    L(uv.outputs[0], br.inputs['Vector']); L(br.outputs[0], d.inputs[0]); L(d.outputs[0], out.inputs[0]); return m
M = [glass('blue', (0.10, 0.26, 0.45), (0.55, 0.68, 0.78), 0.7, 0.8, 0.07), glass('stone', (0.10, 0.16, 0.26), (0.80, 0.72, 0.60), 0.8, 0.9, 0.22), glass('teal', (0.10, 0.36, 0.44), (0.40, 0.60, 0.66), 1.6, 0.7, 0.06), glass('white', (0.16, 0.24, 0.36), (0.88, 0.88, 0.85), 1.1, 0.8, 0.28), glass('plain', (0.62, 0.60, 0.56), (0.62, 0.60, 0.56), 9, 9, 0)]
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
    for w, d, z0, z1, mi, *t in blocks: prism(rect(x + (t[1] if len(t) > 1 else 0), y, w, d, turn), z0, z1, mi, t[0] if t else None)
tower(48, 10, 0.62, [(6.6, 6.6, 0, 24, 0), (5.6, 5.6, 24, 29, 0), (4.4, 4.4, 29, 32.5, 0), (4.4, 4.4, 32.5, 36.5, 2, 0.12)])                 # stepped, with a folded glass crown
tower(63, 14, 0.70, [(5.4, 5.4, 0, 13, 1), (5.6, 5.6, 13, 22, 0, 1, 0.9), (5.2, 5.2, 22, 31, 2, 1, -0.5), (4.8, 4.8, 31, 38.5, 0, 1, 0.5), (1.2, 1.2, 38.5, 40, 4)]) # shifted blocks
prism(ngon(38, 16, 3.4, 18, 0.8), 0, 27, 2); prism(ngon(38, 16, 2.6, 18, 0.8), 27, 29, 4)                                                    # round tower
tower(73, 8, 0.52, [(7, 4.6, 0, 19, 3), (5.6, 3.8, 19, 25.5, 3), (3.2, 2.4, 25.5, 27.5, 4)]); tower(30, 6, 0.8, [(5.6, 5, 0, 17, 1), (4.2, 3.8, 17, 21, 1), (4.2, 3.8, 21, 24, 4, 0.05)])
tower(81, 18, 0.66, [(4.4, 4.4, 0, 29, 0, 0.82), (0.25, 0.25, 29, 33.5, 4)]); tower(56, 22, 0.58, [(5, 5, 0, 27, 3), (3.8, 3.8, 27, 28.6, 4)]); tower(90, 12, 0.7, [(6, 4.4, 0, 16.5, 2), (4, 3.6, 16.5, 19.5, 1)]); tower(22, 14, 0.55, [(4.6, 4, 0, 18.5, 3)]); tower(43, 24, 0.7, [(3.6, 3.6, 0, 33, 1, 0.94), (2.6, 2.6, 33, 34.6, 4)]); tower(100, 20, 0.6, [(4.6, 4.6, 0, 14, 0)])
for x, y, z in ((63, 14, 40), (56, 22, 28.6)): prism(ngon(x, y, 0.12, 5), z, z + 1.2 if x == 63 else z + 4, 4) # masts
def shoot(w, h, wide, cx, cz):
    sc.render.resolution_x, sc.render.resolution_y = w, h; cam.data.ortho_scale = wide; cam.location = (cx, -200, cz); p = f'/tmp/_h_{os.getpid()}.png'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = p; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(p)).astype('f') / 255; os.remove(p); return a.copy()
def haze(a, col, k0, k1): # air: more of it near the ground
    k = np.linspace(k0, k1, a.shape[0])[:, None, None]; a[..., :3] = a[..., :3] * (1 - k) + np.array(col) * k; return a
sky = haze(shoot(2048, 704, 120, 60, 20.625), (0.60, 0.79, 0.97), 0.30, 0.62)
for o in [o for o in sc.objects if o.type == 'MESH']: bpy.data.objects.remove(o)

# hills: three ridges with tree crowns, on a circle in noise space so that the strip repeats
W = 240.0; hm = bpy.data.materials.new('hill'); hm.use_nodes = True; nt = hm.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; nt.links.new(at.outputs[0], b.inputs[0])
layers = []
for k, (y0, base, amp, f) in enumerate(((60, 19, 10, 1.3), (30, 14, 8, 1.9), (0, 8, 6, 2.6))):
    nx, ny = 1100, 26; bm = bmesh.new(); lay = bm.verts.layers.float_color.new('c'); g = []
    for i in range(nx + 81):
        a = (i - 40) / nx * 2 * math.pi; ca, sa = math.cos(a), math.sin(a); H = base + amp * (noise.noise(Vector((ca * f, sa * f, k * 7.7))) + 0.35 * noise.noise(Vector((ca * f * 4, sa * f * 4, k * 3.1)))); col = []
        for j in range(ny + 1):
            t = j / ny; q = Vector((ca * 38, sa * 38, j * 0.62 + k * 9)); d = noise.voronoi(q)[0][0]; crown = max(0, 0.75 - d); s = noise.noise(q * 0.31)
            v = bm.verts.new(((i - 40) / nx * W, y0 + 16 * t - crown * 1.0, H * math.sin(t * math.pi / 2) - 1 + crown * 1.5)); c = 0.5 + 0.9 * s + crown * 0.5; c = min(max(c, 0), 1); v[lay] = (0.06 + 0.16 * c, 0.20 + 0.24 * c, 0.07 + 0.03 * c, 1); col.append(v)
        g.append(col)
    for i in range(nx + 80):
        for j in range(ny): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])).smooth = True
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); me.materials.append(hm); layers.append(link(bpy.data.objects.new('h', me)))
strip = np.zeros((320, 2048, 4), 'f')
for k, o in enumerate(layers): # far to near, each with its own share of air
    for q in layers: q.hide_render = q is not o
    a = shoot(2048, 320, W, W / 2, 18.75); air = (0.72, 0.52, 0.34)[k]; a[..., :3] = a[..., :3] * (1 - air) + np.array((0.47, 0.70, 0.93)) * air
    al = a[..., 3:]; strip[..., :3] = strip[..., :3] * (1 - al) + a[..., :3] * al; strip[..., 3:] = np.maximum(strip[..., 3:], al)
full = np.concatenate([sky, strip])
flat = full[..., 3] < 0.02; full[flat, :3] = (0.55, 0.74, 0.93) # no dark fringe where the edge is filtered
os.makedirs(OUT + '/bake', exist_ok=True); Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype('uint8')).save(OUT + '/bake/horizon.webp', quality=84, method=6, exact=True)
