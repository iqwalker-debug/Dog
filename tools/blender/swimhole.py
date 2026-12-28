# Swimming hole, summer look: the painted stone wall (13.5 m, seen square on) and the reef on the floor of the pool (52 x 39 m, seen from above).
# Run: python swimhole.py OUTDIR [--reef] (Blender 5.x as a module; --reef keeps the wall that is there). Writes bake/swimhole.webp: rows 0-511 the wall, rows 512-2047 the reef,
# whose alpha is where foam gathers (0.5 none .. 1 most: browsers may drop the color of clear pixels).
import sys, os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1]; PX = 2048; W, H, Z0 = 13.5, 3.375, -0.35 # metres of wall in the picture; Z0 = height of its lowest row
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
rn = np.random.default_rng(7)
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(w, h, cells_x, cells_y, seed): # smooth noise 0..1, cells across and down
    a = np.random.default_rng(seed).random((int(cells_y) + 3, int(cells_x) + 3)).astype('f')
    return np.clip(np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC, box=(1, 1, 1 + cells_x, 1 + cells_y))), 0, 1)
def fbm(w, h, cx, cy, seed, n=4, fall=0.5): return sum(noise(w, h, cx * 2 ** k, cy * 2 ** k, seed + k) * fall ** k for k in range(n)) / sum(fall ** k for k in range(n))
lin = lambda c: np.where(np.asarray(c) <= 0.04045, np.asarray(c) / 12.92, ((np.asarray(c) + 0.055) / 1.055) ** 2.4)
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])

def lettering(): # fat hand-painted letters: halo, outline, streaky two-tone fill, a wet highlight; paint worn away in flakes
    w, h = PX * 2, 1024; ppm = w / W; rgb = np.zeros((h, w, 3), 'f'); alpha = np.zeros((h, w), 'f'); r = random.Random(4)
    row = lambda z: h - (z - Z0) * ppm
    font = ImageFont.truetype(FONT, int(1.95 * ppm)); words = [('WOOF', '#ff5d8f', '#ffd166', '#5a1846'), ('ATX', '#19b5c9', '#b8f5dc', '#123a6b'), ('SWIM', '#ff8a3d', '#fff08a', '#7a2233')]
    total = sum(font.getlength(c) for t, *_ in words for c in t); gap = 0.42 * ppm; x0 = 0.42 * ppm; k = (w - 1.55 * ppm - x0 - gap * 2) / total; x = x0
    ys, xs = np.mgrid[0:h, 0:w].astype('f')
    streak = np.asarray(Image.fromarray(noise(w, h, 40, 210, 3)).rotate(8, Image.BICUBIC)) * 0.6 + noise(w, h, 90, 60, 5) * 0.4
    for wi, (word, lo, hi, line) in enumerate(words):
        for ch in word:
            cw = font.getlength(ch) * k; tile = Image.new('L', (w, h)); d = ImageDraw.Draw(tile); cy = row(1.22 + r.uniform(-0.07, 0.09))
            d.text((x + cw / 2, cy), ch, font=font, fill=255, anchor='mm'); tile = tile.transform((w, h), Image.AFFINE, (1 / k, 0, (x + cw / 2) * (1 - 1 / k), 0, 1, 0), Image.BICUBIC).rotate(r.uniform(-9, 9), Image.BICUBIC, center=(x + cw / 2, cy))
            b = lambda rad, cut: sm(np.asarray(tile.filter(ImageFilter.GaussianBlur(rad)), 'f') / 255 + (streak - 0.5) * 0.22 * cut, cut * 0.8, cut * 1.2)
            fill, out, halo = b(9, 0.40), b(18, 0.10), b(32, 0.03)
            t = np.clip((ys - (cy - 0.6 * ppm)) / (1.2 * ppm) + (streak - 0.5) * 0.55, 0, 1)[..., None]
            shade = hexc(hi) * (1 - t) + hexc(lo) * t; shade = shade * (0.86 + 0.28 * streak[..., None])
            gl = np.asarray(tile.filter(ImageFilter.GaussianBlur(7)), 'f') / 255; up = np.roll(gl, (13, 9), (0, 1)); shine = sm(gl - up, 0.35, 0.7)[..., None] * (ys < cy + 0.1 * ppm)[..., None]
            for m, c in ((halo, hexc('#fff6e2')), (out, hexc(line)), (fill, shade)): m3 = m[..., None]; rgb = rgb * (1 - m3) + c * m3; alpha = np.maximum(alpha, m)
            m3 = shine * fill[..., None] * 0.85; rgb = rgb * (1 - m3) + m3
            for _ in range(2): # paint runs
                dx, dl = x + r.uniform(0.2, 0.8) * cw, r.uniform(0.15, 0.5) * ppm; top = cy + 0.55 * ppm; run = sm(np.abs(xs - dx - np.sin(ys * 0.03) * 2), 7, 4) * (ys > top) * sm(ys, top + dl, top + dl - 12); m3 = run[..., None]; rgb = rgb * (1 - m3) + hexc(line) * m3; alpha = np.maximum(alpha, run)
            x += cw
        x += gap
    wash = np.zeros((h, w), 'f'); band = sm(ys, row(2.22), row(2.05)) * sm(ys, row(0.12), row(0.36)) * sm(xs, 0, 0.5 * ppm) * sm(xs, w - 1.0 * ppm, w - 1.6 * ppm) # loose color sprayed behind
    for i, c in enumerate(('#7fd6cf', '#ffc6d6', '#ffe08a', '#a9b7ff')):
        m = sm(fbm(w, h, 14, 4, 30 + i, 3) + (streak - 0.5) * 0.25, 0.58, 0.66) * band * 0.4 * (1 - alpha); m3 = m[..., None]; rgb = np.where(wash[..., None] > 0, rgb * (1 - m3) + hexc(c) * m3, np.where(alpha[..., None] > 0, rgb, hexc(c))); wash = np.maximum(wash, m)
    alpha = np.maximum(alpha, wash); flake = sm(fbm(w, h, 60, 15, 50, 4, 0.7), 0.70, 0.66) * (0.90 + 0.10 * sm(streak, 0.35, 0.45)); alpha = alpha * flake
    p = os.path.join('/tmp', f'_letters_{os.getpid()}.png'); Image.fromarray((np.clip(np.dstack([rgb, alpha]), 0, 1) * 255).astype('uint8')).save(p); return p

def wall():
    import bpy, bmesh
    from mathutils import Vector, noise as bn
    sys.argv = ['x', '/tmp/_unused', '--helpers']; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'river_props.py')).read().split('# ---- boulders and pebbles ----')[0]
    env = {'__name__': 'helpers'}; exec(src, env); mat, stone, noise_out, mesh_obj, link, sc = (env[k] for k in ('mat', 'stone', 'noise_out', 'mesh_obj', 'link', 'sc')) # the river's stone and light, so both levels match
    img = bpy.data.images.load(lettering()); r = random.Random(12)
    def painted(base, moss): # the river's limestone with the lettering laid over it
        m = stone(moss, base).copy(); m.name = f'painted{len(bpy.data.materials)}'; nt = m.node_tree; d = next(n for n in nt.nodes if n.type == 'BSDF_DIFFUSE'); old = d.inputs[0].links[0].from_socket
        g, s, c, t, mx = (nt.nodes.new('ShaderNode' + n) for n in ('NewGeometry', 'SeparateXYZ', 'CombineXYZ', 'TexImage', 'Mix')); t.image = img; t.extension = 'CLIP'
        nt.links.new(g.outputs['Position'], s.inputs[0])
        for i, (o, k, a) in enumerate(((0, 1 / W, 0), (2, 1 / H, -Z0 / H))):
            q = nt.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; nt.links.new(s.outputs[o], q.inputs[0]); q.inputs[1].default_value = k; q.inputs[2].default_value = a; nt.links.new(q.outputs[0], c.inputs[i])
        nt.links.new(c.outputs[0], t.inputs[0]); mx.data_type = 'RGBA'; S = [x for x in mx.inputs if x.enabled]; nt.links.new(t.outputs[1], S[0]); nt.links.new(old, S[1]); nt.links.new(t.outputs[0], S[2]); nt.links.new([o for o in mx.outputs if o.enabled][0], d.inputs[0]); return m
    lime = [painted(b, k) for k, b in ((0, ((0.42, 0.40, 0.37), (0.68, 0.62, 0.52), (0.86, 0.80, 0.66))), (0.03, ((0.36, 0.37, 0.39), (0.56, 0.53, 0.48), (0.74, 0.69, 0.58))), (0, ((0.52, 0.43, 0.31), (0.76, 0.65, 0.48), (0.90, 0.82, 0.67))))]
    top = lambda x: 2.32 if x < 11.4 else 1.62 if x < 12.35 else 0.85 # the right end has tumbled down
    z = Z0 - 0.25
    while z < 2.25:
        h = r.uniform(0.42, 0.66); h = 2.32 - z if 2.32 - z - h < 0.3 else h; x = -r.uniform(0, 0.8); cap = z + h > 2.25
        while x < W:
            w = r.uniform(0.8, 1.9); w = min(w, 11.4 - x if x < 11.0 and x + w > 11.0 else w)
            if z + h * 0.6 < top(x + w / 2):
                bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=22, use_grid_fill=True); hh = h + (r.uniform(-0.06, 0.10) if cap else 0); dep = r.uniform(-0.05, 0.05) - (0.10 if cap else 0); off = Vector((r.uniform(0, 99), r.uniform(0, 99), 0)); tilt = r.uniform(-0.12, 0.12) if x > 11.2 else r.uniform(-0.012, 0.012)
                for v in bm.verts:
                    p = Vector((v.co.x * (w - 0.03), v.co.y * 0.6, v.co.z * (hh - 0.028))); e = min((w - 0.03) / 2 - abs(p.x), (hh - 0.028) / 2 - abs(p.z), 0.08)
                    chip = max(0, bn.noise(p * 1.7 + off) - 0.28) * 0.5 # broken faces
                    p.y += (0.08 - e) * 0.9 + 0.05 * bn.noise(p * 2.4 + off) + 0.022 * bn.noise(p * 9 + off) + chip; p.x += 0.03 * bn.noise(p * 4 + off); p.z += 0.03 * bn.noise(p * 4 - off) + p.x * tilt
                    v.co = p + Vector((x + w / 2, dep + 0.3, z + hh / 2))
                for f in bm.faces: f.smooth = True
                mesh_obj('blk', bm, lime[r.choice((0, 0, 1, 2))])
            x += w
        z += h
    for x0, x1, t in ((-1, 11.2, 2.1), (11.2, 12.2, 1.4), (12.2, W - 0.15, 0.7)):
        bm = bmesh.new(); env['box'](bm, (x0 + x1) / 2, 0.55, (t - 1) / 2, x1 - x0, 0.5, t + 1, skip_bottom=False) if 'box' in env else bmesh.ops.create_cube(bm, size=1, matrix=__import__('mathutils').Matrix.Translation(((x0 + x1) / 2, 0.55, (t - 1) / 2)) @ __import__('mathutils').Matrix.Diagonal((x1 - x0, 0.5, t + 1, 1)))
        mesh_obj('core', bm, mat('mortar', lambda nt, N, rp, mx, m: rp(noise_out(nt, N, 8), [(0.4, (0.16, 0.18, 0.26)), (0.6, (0.34, 0.32, 0.32))])))
    leaf = mat('ivy', lambda nt, N, ramp, mix, m: ramp(N('ObjectInfo').outputs['Random'], [(0, (0.02, 0.11, 0.03)), (0.4, (0.07, 0.25, 0.04)), (0.75, (0.20, 0.42, 0.07)), (1, (0.48, 0.64, 0.14))]))
    def shape(name, pts, faces, m):
        me = bpy.data.meshes.new(name); me.from_pydata(pts, [], faces); me.materials.append(m); return me
    ivy = shape('leaf', [(0, 0, 0), (-0.06, 0.012, -0.03), (-0.033, 0.022, -0.06), (0, 0, -0.13), (0.033, 0.022, -0.06), (0.06, 0.012, -0.03)], [(0, 1, 2, 3), (0, 3, 4, 5)], leaf)
    def bloom(name, a, b): # five round petals and a pale heart, facing the pool
        pts, fs = [(0, -0.01, 0)], []
        for k in range(5):
            q = k * 1.2566; o = len(pts); pts += [(math.sin(q + s) * R, -0.05 * R / 0.075, math.cos(q + s) * R) for s, R in ((-0.5, 0.045), (-0.36, 0.075), (0, 0.086), (0.36, 0.075), (0.5, 0.045))]; fs.append((0, o, o + 1, o + 2, o + 3, o + 4))
        me = shape(name, pts, fs, mat(name, lambda nt, N, ramp, mix, m: ramp(N('ObjectInfo').outputs['Random'], [(0, a), (1, b)]))); return me
    blooms = [bloom('coral', (0.90, 0.10, 0.07), (1.0, 0.36, 0.20)), bloom('pink', (0.95, 0.16, 0.38), (1.0, 0.52, 0.66)), bloom('gold', (1.0, 0.55, 0.05), (1.0, 0.80, 0.22))]
    def curtain(cx, span, long_, z_top, flower): # vines over the top edge
        ph = r.uniform(0, 6)
        for i in range(int(330 * span * (0.5 + long_))):
            u = max(-1.2, min(1.2, r.gauss(0, 0.5))); reach = long_ * (0.45 + 0.55 * abs(math.sin(u * 7 + ph))) * (1 - 0.45 * u * u); d = r.random() ** 1.3 * reach; X = cx + u * span
            if not 0.1 < X < W - 0.2: continue
            fl = r.random() < 0.07; o = link(bpy.data.objects.new('vine', blooms[flower] if fl else ivy)); s = r.uniform(0.9, 1.5) if fl else r.uniform(0.9, 1.9); o.scale = (s, s, s); o.location = (X, -0.16 - r.random() * 0.16 - (0.1 if fl else 0), z_top + 0.14 - d + r.uniform(-0.04, 0.12))
            o.rotation_euler = (r.uniform(-0.5, 0.4), r.uniform(-3, 3) if fl else r.uniform(-0.7, 0.7), r.uniform(-0.5, 0.5)) if fl else (r.uniform(-0.9, 0.1), r.uniform(-0.7, 0.7), r.uniform(-0.5, 0.5))
    for c in ((0.1, 0.45, 1.8, 2.34, 0), (2.6, 0.9, 0.42, 2.34, 1), (4.62, 0.32, 1.5, 2.34, 2), (6.4, 0.9, 0.38, 2.34, 0), (7.95, 0.30, 1.3, 2.34, 1), (9.9, 0.8, 0.42, 2.34, 0), (11.75, 0.35, 0.95, 1.9, 2)): curtain(*c)
    cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); cam.data.type = 'ORTHO'; cam.data.ortho_scale = W; cam.location = (W / 2, -6, H / 2 + Z0); cam.rotation_euler = (math.pi / 2, 0, 0); sc.camera = cam
    sun = link(bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))); sun.data.energy = 2.6; sun.data.angle = 0.02; sun.data.color = (1, 0.90, 0.72); sun.rotation_euler = (math.radians(38), 0, math.radians(64)) # raking from the upper right: every joint and leaf throws a shadow
    sc.render.resolution_x, sc.render.resolution_y = PX, 512; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.samples = 48; path = f'/tmp/_wall_{os.getpid()}.png'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(path).convert('RGBA'), 'f') / 255; os.remove(path); a = a.copy()
    yy, xx = np.mgrid[0:512, 0:PX]; zz = Z0 + (512 - yy) / 512 * H; wob = fbm(PX, 512, 20, 3, 77) * 0.3; wet = sm(zz, 0.42 + wob, 0.16 + wob)[..., None]; a[..., :3] *= 1 - wet * np.array([0.52, 0.36, 0.40]) # tide mark
    slime = sm(zz, 0.75 + wob, 0.1 + wob) * sm(fbm(PX, 512, 90, 6, 78), 0.45, 0.6); a[..., :3] = a[..., :3] * (1 - 0.55 * slime[..., None]) + slime[..., None] * 0.55 * np.array([0.20, 0.36, 0.12]) * (0.5 + a[..., 1:2]); return a

def shore(x, z): # metres out from the waterline and the ledges under it: the same formulas as pool.js
    sin, exp = np.sin, np.exp
    left = -8.3 - 9 * sm(-z, -3, 20) + 1.2 * sm(z, 2, 5) - 3 * sm(z, 8, 14) + 2.6 * sm(-z, 17, 19.4) + exp(-((z - 5.2) / 1.9) ** 2) + sin(z * 0.9) * 0.25 + sin(z * 0.37 + 2) * 0.4
    right = 21 + sin(z * 0.3) * 0.9 + sin(z * 0.83 + 1) * 0.35; south = 16.5 + sin(x * 0.4) * 0.8; north = -20.5 + 6 * sm(x, 8.5, 21) + sin(x * 0.9) * 0.4
    e = -np.maximum.reduce([left - x, x - right, z - south, np.where(x > 8.5, np.minimum(north - z, (x - 8.5) * 1.2), -9)]); w = 0.45 * sin(x * 0.9 + z * 1.3) + 0.3 * sin(z * 2.3 - x * 0.6)
    return e, w

def reef():
    w, h = 2048, 1536; X, Z = np.meshgrid(np.linspace(-24, 28, w), np.linspace(-21, 18, h)); ppm = w / 52; TX = 4 - X # the picture is turned at the end; TX = where each column will lie
    wx, wz = (fbm(w, h, 26, 20, s, 4) - 0.5 for s in (1, 11)); Zs = np.where(Z < 0, Z / 1.45, Z / 1.1) # patches are longer away from the start, so that they still read at a flat angle
    def cells(size, seed, k): # nearest two centres, scattered on a warped grid: distance to the first, to the border between them, and the first one's number
        x, z = X + wx * k, Zs + wz * k; gx, gz = x / size, z / size; ix, iz = np.floor(gx).astype(int), np.floor(gz).astype(int); f1 = np.full(X.shape, 9.0, 'f'); f2 = f1.copy(); ident = np.zeros(X.shape, 'f'); tab = np.random.default_rng(seed).random((96, 96, 3)).astype('f')
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                t = tab[(iz + j) % 96, (ix + i) % 96]; d = np.hypot(ix + i + 0.15 + 0.7 * t[..., 0] - gx, iz + j + 0.15 + 0.7 * t[..., 1] - gz); near = d < f1; f2 = np.where(near, f1, np.minimum(f2, d)); ident = np.where(near, t[..., 2], ident); f1 = np.where(near, d, f1)
        return f1 * size, (f2 - f1) * size, ident
    big, mid, fine = fbm(w, h, 7, 5, 21, 3), fbm(w, h, 40, 30, 31, 4), fbm(w, h, 260, 195, 41, 3, 0.7)
    e, wob = shore(TX, Z); ragged = (mid - 0.5) * 1.6 + (fine - 0.5) * 0.35; near = sm(e, 5.6, 2.6)               # near = 1 on the ledges of the shore
    ledge = lambda a, b: sm(e + ragged - wob, a, b); terr = -0.55 * ledge(1.8, 2.05) - 0.78 * ledge(3.6, 3.9)
    deep = sm(big + (mid - 0.5) * 0.35, 0.53, 0.64) * (1 - near) * (1 - 0.9 * sm(-Z, 6, 11))                                                 # cobalt channels
    f1, edge, ident = cells(3.4, 5, 2.4); g1, gedge, gid = cells(0.85, 6, 1.5); q1, qedge, qid = cells(1.5, 8, 1.2)
    head = np.maximum(sm(f1 + (mid - 0.5) * 2.0 + deep * 0.45 - 0.35 * sm(-Z, 6, 11), 1.65, 1.40) * (ident > 0.16 - 0.1 * sm(-Z, 6, 11)), sm(q1 + (mid - 0.5) * 0.9, 0.62, 0.50) * (qid > 0.45) * near * sm(e, 0.7, 1.1)) # coral heads, flat on top; small ones crowd the ledges
    small = sm(g1 + (mid - 0.5) * 0.5, 0.30, 0.20) * (gid > 0.84 - 0.34 * near) * (1 - head)                      # loose rocks on the sand
    crack = sm(gedge, 0.02, 0.10); knob = sm(g1, 0.42, 0.05)
    hgt = head * (0.50 + 0.22 * knob * crack + 0.24 * fine) + small * 0.32 + 0.05 * mid + 0.05 * fine + terr
    dz, dx = np.gradient(hgt * ppm); lit = np.clip(0.62 + (dx * 0.35 - dz * 0.75) * 0.75, 0.16, 1.55); k = hgt.copy() # light from ahead and to one side
    sh = np.zeros_like(hgt)
    for s in range(1, 26): sh = np.maximum(sh, np.roll(hgt, (s, -s // 3), (0, 1)) - s / ppm * 0.85 - hgt) # each head throws a shadow toward the viewer
    shadow = sm(sh, 0.0, 0.16); c = lambda s: lin(hexc(s))
    sand = c('#74efe0') * (1 - deep[..., None]) + c('#1b74dc') * deep[..., None]; sand = sand * (0.80 + 0.45 * mid[..., None]); pale = (near * sm(e + ragged - wob, 4.2, 1.2))[..., None]; sand = sand * (1 - pale) + c('#d6f2c4') * (0.72 + 0.5 * mid[..., None]) * pale
    kind = np.where(qid * near > 0.45, qid, ident); tone = np.clip(((kind * 7.3) % 1) * 0.85 + (mid - 0.5) * 1.3 + (fine - 0.5) * 0.9, 0, 1)[..., None]
    A, B, C, D = c('#0f8f86'), c('#3f9a4c'), c('#a8a83e'), c('#dcb457')                                          # teal, green, olive, ochre: each head leans to one of them
    coral = np.where(tone < 0.33, A + (B - A) * tone * 3, np.where(tone < 0.66, B + (C - B) * (tone * 3 - 1), C + (D - C) * np.clip(tone * 3 - 2, 0, 1)))
    coral = coral * (0.6 + 0.4 * crack[..., None]) * (1 - deep[..., None] * np.array([0.60, 0.38, 0.05])); m = np.maximum(head, small)[..., None]
    face = (sm(np.hypot(*np.gradient(terr * ppm)), 0.6, 1.6) * (1 - m[..., 0]))[..., None]; col = sand * (1 - face) + c('#2f7f78') * (0.5 + fine[..., None]) * face # rock shows on the steps of the ledges
    col = (col * (1 - m) + coral * m) * lit[..., None]; col = col * (1 - shadow[..., None] * (1 - m * 0.4) * np.array([0.93, 0.80, 0.50]))
    # foam: along the coral, along the steps, round the flower rocks, and in long lines that break over the reef
    rim = head * (1 - head) * 4; lace = (fine - 0.5) * 1.5 + (mid - 0.5) * 0.8; ridge = lambda n, wd: sm(np.abs(n - 0.5), wd, wd * 0.25)
    lines = ridge(fbm(w, h, 5, 11, 81, 4, 0.55), 0.020) * sm(fbm(w, h, 11, 8, 83, 2), 0.44, 0.56); rocks = sum(ridge((np.hypot(TX - a, Z - b) - r * 1.32 + (mid - 0.5) * 0.7) + 0.5, 0.20) for a, b, r in ((1.6, -9.6, 1.9), (-3.3, 3.9, 0.75)))
    edges = ridge((e + ragged * 0.6 - wob - 1.8) * 0.5 + 0.5, 0.10) * near + ridge((e + ragged * 0.6 - wob - 3.6) * 0.5 + 0.5, 0.10) * near + ridge(e + ragged * 0.35 - 0.55 + 0.5, 0.20)
    foam = np.clip(np.maximum.reduce([rim * sm(fbm(w, h, 9, 7, 71, 2), 0.42, 0.58), lines * 1.1, rocks, edges * 0.8]) * np.clip(0.75 + lace, 0, 1.3), 0, 1)
    dry = e < -0.6; col[dry] = c('#8fae8a'); foam[dry] = 0                                                       # dry land never shows the reef: flat, so the file stays small
    srgb = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.clip(col, 1e-6, None) ** (1 / 2.4) - 0.055)
    return np.dstack([np.clip(srgb, 0, 1), 0.5 + 0.5 * foam]).astype('f')[:, ::-1]

file = OUT + '/bake/swimhole.webp'
keep = '--reef' in sys.argv; top = np.asarray(Image.open(file).convert('RGBA'), 'f')[:512] / 255 if keep else None
low = reef(); top = top if keep else wall()
Image.fromarray((np.clip(np.vstack([top, low]), 0, 1) * 255 + 0.5).astype('uint8')).save(file, quality=80, method=6, exact=True); print(os.path.getsize(file) // 1024, 'KB')
