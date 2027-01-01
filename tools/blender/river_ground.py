# Golden River ground, summer look: two tiling pictures seen from straight above (2.4 m wide) and a tiling light net.
# Run: python river_ground.py OUTDIR  -> bake/bed.webp (pebbles), bake/sand.webp (sand with a few pebbles), bake/net.webp (caustics)
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, noise
from PIL import Image

OUT = sys.argv[1]; T, PX = 2.4, 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2
sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = PX
def link(o): sc.collection.objects.link(o); return o
def soft_sky(sc, k=1.0): # no sun in the picture: the game lights the scene. Only a pale zenith over blue sides, for occlusion and blue shade
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; b.inputs[1].default_value = k
    t, s, r = (nt.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'ValToRGB')); nt.links.new(t.outputs['Generated'], s.inputs[0]); nt.links.new(s.outputs[2], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs[0])
    e = r.color_ramp.elements; e[0].position, e[0].color = 0.0, (0.30, 0.46, 0.95, 1); e[1].position, e[1].color = 0.75, (1.30, 1.24, 1.12, 1)
soft_sky(sc, 1.05) # picture up = world +z
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.data.ortho_scale = T; cam.location = (T / 2, T / 2, 5); sc.camera = cam

def ramp_mat(name, stops):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out, d, info, r, n, mx = (nt.nodes.new('ShaderNode' + k) for k in ('OutputMaterial', 'BsdfDiffuse', 'ObjectInfo', 'ValToRGB', 'TexNoise', 'Mix'))
    r.color_ramp.interpolation = 'CONSTANT'
    while len(r.color_ramp.elements) < len(stops): r.color_ramp.elements.new(0.5)
    for i, (e, c) in enumerate(zip(r.color_ramp.elements, stops)): e.position = i / len(stops); e.color = (*c, 1)
    L(info.outputs['Random'], r.inputs[0]); co = nt.nodes.new('ShaderNodeTexCoord'); L(co.outputs['Object'], n.inputs['Vector']); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 5
    mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; vr = nt.nodes.new('ShaderNodeValToRGB'); vr.color_ramp.elements[0].position = 0.42; vr.color_ramp.elements[1].position = 0.60
    vr.color_ramp.elements[0].color = (0.62, 0.66, 0.74, 1); vr.color_ramp.elements[1].color = (1.12, 1.08, 1.0, 1); L(n.outputs[0], vr.inputs[0]); L(r.outputs[0], mx.inputs[6]); L(vr.outputs[0], mx.inputs[7])
    L(mx.outputs[2], d.inputs[0]); L(d.outputs[0], out.inputs[0]); return m
stones = ramp_mat('stones', [(0.30, 0.36, 0.42), (0.70, 0.62, 0.47), (0.20, 0.27, 0.33), (0.84, 0.79, 0.66), (0.50, 0.33, 0.21), (0.42, 0.47, 0.46), (0.92, 0.89, 0.80), (0.60, 0.50, 0.36), (0.26, 0.36, 0.36), (0.74, 0.55, 0.38)])

r = random.Random(4); meshes = []
for k in range(16):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); off = Vector((k * 9.1, 3, 0)); e = r.uniform(0.62, 1)
    for v in bm.verts: p = v.co * (1 + 0.38 * noise.noise(v.co * 0.9 + off)); v.co = (p.x, p.y * e, p.z * 0.5)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); me.materials.append(stones); meshes.append(me)

def ground(name, amp, cols):
    n = 256; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n, y_segments=n, size=0.5); a = 2 * math.pi
    lay = bm.verts.layers.float_color.new('c')
    def per(u, v, f, o): return noise.noise(Vector((math.cos(a * u) * f + o, math.sin(a * u) * f, math.cos(a * v) * f))) + noise.noise(Vector((math.sin(a * v) * f + o, math.cos(a * u) * f, math.sin(a * u) * f + 5))) # repeats with the tile
    for v in bm.verts:
        u, w = v.co.x + 0.5, v.co.y + 0.5; h = per(u, w, 0.5, 1); rip = math.sin(a * (w * 9 + u * 2 + 0.55 * h)); g = per(u, w, 6, 3)
        v.co = (u * T, w * T, amp * (0.012 * rip + 0.02 * h + 0.006 * g)); k = min(max(0.5 + 0.35 * h + 0.22 * rip + 0.35 * g, 0), 1); v[lay] = (*(cols[0][i] * (1 - k) + cols[1][i] * k for i in range(3)), 1)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; nt.links.new(at.outputs[0], b.inputs[0]); me.materials.append(m)
    o = link(bpy.data.objects.new(name, me)); made = [o]
    for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1)): q = link(o.copy()); q.location = (ox * T, oy * T, 0); made.append(q)
    return made
def strew(n, lo, hi, power, gap, made):
    spots = []; tries = 0
    while len(spots) < n and tries < n * 60:
        tries += 1; s = lo + (hi - lo) * r.random() ** power * (1 - 0.75 * len(spots) / n) ; x, y = r.random() * T, r.random() * T
        if any(math.hypot((x - q[0] + T / 2) % T - T / 2, (y - q[1] + T / 2) % T - T / 2) < (s + q[2]) * gap for q in spots): continue
        spots.append((x, y, s)); me = r.choice(meshes); rot = (r.gauss(0, 0.2), r.gauss(0, 0.2), r.uniform(0, 6.28)); first = None
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1): # copies across the edges make it tile
                X, Y = x + ox * T, y + oy * T
                if -0.2 < X < T + 0.2 and -0.2 < Y < T + 0.2: made.append((me, (X, Y, s * 0.12), rot, s, len(spots)))
    return made
def shoot(name, made):
    objs = [o for o in made if not isinstance(o, tuple)]; by = {}
    for q in made:
        if isinstance(q, tuple): # wrapped copies must share one color: Object Info random follows the object, so the color is set per spot through instances of one mesh copy
            me, p, rot, s, k = q; key = k
            if key not in by: by[key] = me.copy(); m = stones; c = r.choice(range(10)); by[key].materials.clear(); by[key].materials.append(fixed(c))
            o = link(bpy.data.objects.new('p', by[key])); o.location, o.rotation_euler, o.scale = p, rot, (s, s, s); objs.append(o)
    sc.render.filepath = f'/tmp/_g_{os.getpid()}.png'; bpy.ops.render.render(write_still=True); os.makedirs(OUT + '/bake', exist_ok=True)
    Image.open(sc.render.filepath).convert('RGB').save(f'{OUT}/bake/{name}.webp', quality=80, method=6); os.remove(sc.render.filepath)
    for o in objs: bpy.data.objects.remove(o)
_f = {}
def fixed(c): # the stone material with one color of the ramp
    if c not in _f:
        m = stones.copy(); nt = m.node_tree; rp = next(n for n in nt.nodes if n.type == 'VALTORGB' and len(n.color_ramp.elements) == 10); nt.links.remove(rp.inputs[0].links[0]); rp.inputs[0].default_value = (c + 0.5) / 10; _f[c] = m
    return _f[c]

shoot('bed', strew(1150, 0.018, 0.125, 1.6, 0.80, ground('bedsand', 0.6, ((0.42, 0.38, 0.27), (0.70, 0.64, 0.47)))))
shoot('sand', strew(46, 0.008, 0.045, 2.5, 1.3, ground('sand', 1.0, ((0.66, 0.54, 0.36), (0.90, 0.80, 0.60)))))

# light net: rays through a repeating rippled surface, counted where they land
rng = np.random.default_rng(2); n, m = 512, 2560; u, v = np.meshgrid((np.arange(m) + 0.5) / m, (np.arange(m) + 0.5) / m); dx = np.zeros((m, m)); dy = np.zeros((m, m))
for _ in range(26):
    kx, ky = rng.integers(-6, 7, 2); k = math.hypot(kx, ky)
    if k < 2: continue
    ph = 2 * np.pi * (kx * u + ky * v + rng.random()); amp = 0.021 / k ** 1.0; dx += amp * kx / k * np.cos(ph) * 1.0; dy += amp * ky / k * np.cos(ph)
f = 2.3; hits = np.zeros(n * n)
hits += np.bincount((((u + dx * f) % 1 * n).astype(int) * 1 + ((v + dy * f) % 1 * n).astype(int) * n).ravel(), minlength=n * n); a = hits.reshape(n, n) / (m / n) ** 2
a = (a + np.roll(a, 1, 0) + np.roll(a, 1, 1) + np.roll(np.roll(a, 1, 0), 1, 1)) / 4; a = np.clip((a - 0.7) / 3.2, 0, 1) ** 0.8
Image.fromarray((a * 255).astype('uint8')).convert('RGB').save(OUT + '/bake/net.webp', quality=80, method=6)
