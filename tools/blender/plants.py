"""Summer plants (?look=summer), modelled and baked by script: python plants.py [trees] [leaf] [bloom] [meadow] [glb]
Every plant is a grid ribbon (petal, leaf, blade) with vertex colors, lit in Cycles. trees/leaf/bloom/meadow write
public/bake/*.webp, glb writes the low-triangle meshes that wear those pictures to public/models/plants.glb."""
import sys, os, math, tempfile
import numpy as np, bpy
from mathutils import Vector
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public')
TMP = tempfile.mkdtemp()
R = np.random.default_rng(7)
U = lambda a, b, *s: R.uniform(a, b, s or None)
TAU = math.tau

def hexc(h): # sRGB hex to linear
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mix(a, b, t): return a + (b - a) * np.asarray(t)[..., None]
def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

# ---------- geometry ----------
def turn(axis, a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); i, j = [(1, 2), (2, 0), (0, 1)][axis]
    m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def move(x, y, z): m = np.eye(4); m[:3, 3] = x, y, z; return m
def scale(s): m = np.eye(4); m[0, 0] = m[1, 1] = m[2, 2] = s; return m
def aim(d): # +Z to direction d
    m = np.eye(4); m[:3, :3] = Vector((0, 0, 1)).rotation_difference(Vector(d)).to_matrix(); return m

class Mesh:
    def __init__(s): s.v, s.f, s.c, s.uv, s.n, s.k = [], [], [], [], [], 0
    def add(s, v, f, c, uv=None, n=None):
        s.v.append(v); s.f.append(f + s.k); s.c.append(np.broadcast_to(c, (len(v), 3))); s.uv.append(np.zeros((len(v), 2)) if uv is None else uv)
        s.n.append(np.tile([0., 0, 1], (len(v), 1)) if n is None else n); s.k += len(v)
    def put(s, o, m): # another Mesh, placed
        k = s.k
        for v, f, c, uv, n in zip(o.v, o.f, o.c, o.uv, o.n): s.add(v @ m[:3, :3].T + m[:3, 3], f + k - s.k, c, uv, n @ m[:3, :3].T)
        return s
    def grid(s, m, P, col, uv=None, up=0.):
        a, b = P.shape[:2]; i = np.arange((a - 1) * b).reshape(a - 1, b)[:, :-1]
        f = np.stack([i, i + 1, i + b + 1, i + b], -1).reshape(-1, 4); N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)).reshape(-1, 3) @ m[:3, :3].T
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; N *= np.where(N[:, 2:] < 0, -1, 1); N = N * (1 - up) + np.array([0, 0, up]); N /= np.linalg.norm(N, axis=1, keepdims=True)
        s.add(P.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3], f, np.broadcast_to(col, (a, b, 3)).reshape(-1, 3), None if uv is None else uv.reshape(-1, 2), N)
    def ribbon(s, m, L, w, shape, n, k, a=.3, bend=.8, fold=.2, ruffle=0., wave=(5, 7), ph=0., col=(1, 1, 1), uv=None, edge=None, up=0.):
        """Grows along +Z and leans to +Y by a, then by bend more at the tip. col(t, x), uv(t, x, half width in L)."""
        t = np.linspace(0, 1, n + 1); x = np.linspace(-1, 1, k + 1); an = a + bend * t; h = shape(t) * w / 2
        z = np.concatenate([[0], np.cumsum(np.cos(an[1:]) * L / n)]); y = np.concatenate([[0], np.cumsum(np.sin(an[1:]) * L / n)]); T, X_ = np.meshgrid(t, x, indexing='ij')
        lift = fold * np.abs(X_) * h[:, None] + ruffle * L * T ** 1.5 * np.abs(X_) ** 1.3 * np.sin(X_ * wave[0] + T * wave[1] + ph)
        far = 0 if edge is None else edge(X_) * T ** 3 * L
        P = np.stack([X_ * h[:, None], y[:, None] - np.cos(an)[:, None] * lift + np.sin(an)[:, None] * far, z[:, None] + np.sin(an)[:, None] * lift + np.cos(an)[:, None] * far], -1)
        s.grid(m, P, col(T, X_) if callable(col) else col, uv and uv(T, X_, h[:, None] / L), up); return m @ move(0, y[-1], z[-1]) @ turn(0, -(a + bend))
    def tube(s, pts, rad, sides, col, uv=None): # rings along a polyline
        pts = np.asarray(pts, float); q = np.linspace(0, TAU, sides + 1); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)
        e1 = np.cross(d, [.31, .95, .07]); e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e2 = np.cross(d, e1); ring = np.cos(q)[None, :, None] * e1[:, None] + np.sin(q)[None, :, None] * e2[:, None]
        P = pts[:, None] + ring * np.asarray(rad)[:, None, None]; T, X_ = np.meshgrid(np.arange(len(pts)), q / TAU, indexing='ij'); s.grid(np.eye(4), P, col(T, X_) if callable(col) else col, uv and uv(T, X_))
        s.n[-1] = ring.reshape(-1, 3)
    def scatter(s, v, f, c, pos, rot, size, tint): # many copies of one small shape
        n, k = len(pos), len(v); V = np.einsum('nij,kj->nki', rot, v) * size[:, None, None] + pos[:, None]
        s.add(V.reshape(-1, 3), (f[None] + np.arange(n)[:, None, None] * k).reshape(-1, f.shape[1]), (c[None] * tint[:, None]).reshape(-1, 3))
    def obj(s, name='o'):
        me = bpy.data.meshes.new(name); v = np.concatenate(s.v); F = [f for a in s.f for f in a.tolist()]; me.from_pydata(v.tolist(), [], F); me.polygons.foreach_set('use_smooth', [True] * len(F))
        c = np.concatenate(s.c); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f').ravel())
        uv = np.concatenate(s.uv); idx = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', idx); me.uv_layers.new(name='UV').data.foreach_set('uv', uv[idx].astype('f').ravel())
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

leafW = lambda t: np.sin(np.pi * np.minimum(1, t * .94 + .06) ** .62)
bladeW = lambda t: (1 - t) ** .7 + 1e-3
petalW = lambda t: np.sin(np.pi * (.06 + t * .94) ** 1.25) ** .75 + 1e-3
one = lambda t: np.ones_like(t)

# ---------- render ----------
def stage(sun=(-.45, -.55, .85), power=4.4, sky=('#7fb0ff', .7), glow=.22):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = 40; c.use_denoising = True; c.max_bounces = 5; c.transparent_max_bounces = 4
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (*hexc(sky[0]), 1); b.inputs[1].default_value = sky[1]
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = .02; l.color = (1, .95, .84); o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
    m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); a, d, t, x, out = [N.new('ShaderNode' + k) for k in ('VertexColor', 'BsdfDiffuse', 'BsdfTranslucent', 'MixShader', 'OutputMaterial')]
    a.layer_name = 'Col'; x.inputs[0].default_value = glow; L.new(a.outputs[0], d.inputs[0]); L.new(a.outputs[0], t.inputs[0]); L.new(d.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], out.inputs[0]); return m
def shot(mesh, mat, px, size, look, mid): # orthographic; look = direction of view
    sc = bpy.context.scene; o = mesh.obj(); o.data.materials.append(mat); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = size; cam.clip_end = 500; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    look = Vector(look).normalized(); co.location = Vector(mid) - look * 100; co.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x = sc.render.resolution_y = px; sc.render.filepath = os.path.join(TMP, 's.png')
    bpy.ops.render.render(write_still=True); im = np.asarray(Image.open(sc.render.filepath).convert('RGBA')).astype('f') / 255; bpy.data.objects.remove(o); bpy.data.objects.remove(co); return im
def grade(im): # clear groups: sunlit leaves warm and bright, shade deep blue-green
    l = im[..., :3] @ [.3, .59, .11]; t = step(.17, .42, l); im[..., :3] *= mix(np.array([.55, .80, 1.05]), np.array([1.38, 1.24, 1.0]), t); return im
def mass(im, soft, k): # painted as masses: single leaves melt a little into their group
    f = bleed(im.copy()); b = np.asarray(Image.fromarray((np.clip(f[..., :3], 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(soft))) / 255.
    im[..., :3] = f[..., :3] * (1 - k) + b * k; return im
def bleed(im): # push the edge color out into the clear texels, so mipmaps never pull in black
    H = im.shape[0]; rgb = im[..., :3] * im[..., 3:]; a = im[..., 3:].copy(); out = im[..., :3] * (a > .5); have = a > .5; k = 1
    while not have.all() and k < H:
        c = np.concatenate([rgb * (a > .3), a * (a > .3)], -1); h, w = [s // k for s in c.shape[:2]]; s = c[:h * k, :w * k].reshape(h, k, w, k, 4).mean((1, 3))
        s = np.repeat(np.repeat(s, k, 0), k, 1); ok = (s[..., 3:] > .02) & ~have; out = np.where(ok, s[..., :3] / np.maximum(s[..., 3:], 1e-4), out); have |= ok; k *= 2
    return np.concatenate([out, np.where(im[..., 3:] < .04, 0, im[..., 3:])], -1)
def save(cells, cols, name, q=88): # cells: list of equal squares
    px = cells[0].shape[0]; rows = -(-len(cells) // cols); A = np.zeros((rows * px, cols * px, 4), 'f')
    for i, c in enumerate(cells): A[i // cols * px:(i // cols + 1) * px, i % cols * px:(i % cols + 1) * px] = bleed(c)
    put(A, name, q)
def put(A, name, q=88):
    im = Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype('u1')); p = os.path.join(ROOT, 'bake', name + '.webp'); im.save(p, quality=q, method=6, exact=True, alpha_quality=90); print(name, im.size, os.path.getsize(p) // 1024, 'KB')

# ---------- leaves in bulk ----------
OV = np.array([[0, 0, 0], [-.17, .16, .05], [-.29, .42, .09], [-.20, .74, .05], [0, 1, -.08], [.20, .74, .05], [.29, .42, .09], [.17, .16, .05], [0, .42, 0], [0, .74, -.02]]) # the leaf below with a round outline, for close pictures
OF = np.array([[0, 2, 1], [0, 8, 2], [2, 8, 9], [2, 9, 3], [3, 9, 4], [0, 7, 6], [0, 6, 8], [8, 6, 9], [6, 5, 9], [5, 4, 9]]); OC = np.array([[1.] * 3] * 4 + [[1.08] * 3] + [[.94] * 3] * 3 + [[1.12] * 3] * 2)
LV = np.array([[0, 0, 0], [-.30, .45, .10], [0, .42, 0], [.30, .45, .10], [0, 1, -.06]]); LF = np.array([[0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 3, 4]]) # a folded pointed leaf along +Y, face up +Z
def frames(nrm, jitter): # random leaf frames whose face looks along nrm
    n = nrm + R.normal(0, jitter, nrm.shape); n /= np.linalg.norm(n, axis=1, keepdims=True); d = R.normal(0, 1, nrm.shape) + [0, 0, -.5]; d -= (d * n).sum(1, keepdims=True) * n; d /= np.linalg.norm(d, axis=1, keepdims=True)
    return np.stack([np.cross(d, n), d, n], -1)
GREENS = [hexc(h) for h in ('#5f9e2c', '#79b636', '#4a8a2c', '#93c840', '#3f7d30')]
def foliage(me, blobs, per, size, hue=1., inner=.55, leaf=(LV, LF, np.array([[.9] * 3, [.85] * 3, [1.12] * 3, [.85] * 3, [1.1] * 3]))):
    for (c, r) in blobs: # leaves on the shell of each ellipsoid, thinner below
        n = int(per * (r[0] * r[2]) ** .9); d = R.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d[d[:, 2] > U(-1.1, -.1, len(d))]; n = len(d); rr = U(inner, 1.06, n) ** .6
        pos = c + d * r * rr[:, None] * (1 + .12 * np.sin(d[:, :1] * 7 + d[:, 2:] * 9 + c[0])); base = GREENS[R.integers(5)] * .5 + GREENS[R.integers(5)] * .5
        me.scatter(*leaf, pos, frames(d + [0, 0, .5], .45), U(.7, 1.3, n) * size, base * hue * U(.8, 1.25, n)[:, None])
        n //= 3; d = R.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); me.scatter(LV, LF, np.ones((5, 3)), c + d * r * .45, frames(d, .5), np.full(n, size * 1.7), np.tile(hexc('#1f5a34') * hue, (n, 1))) # the dark heart that closes the gaps
def crown(kind, H): # ellipsoids of one tree of height H: list of (centre, radii)
    B = []
    def blob(x, y, z, r, f=.8): B.append((np.array([x, y, z]) * H, np.array([r, r, r * f]) * H))
    if kind in ('oak', 'wide', 'pecan'):
        W, lo, hi, n = {'oak': (.31, .24, .84, 20), 'wide': (.39, .22, .70, 24), 'pecan': (.27, .24, .90, 18)}[kind]
        for i in range(n):
            u = (i + .5) / n; a = i * 2.4 + U(-.4, .4); s = math.sqrt(max(.05, 1 - (2 * u - .85) ** 2 * .8)); d = W * s * U(.55, 1.); blob(math.cos(a) * d, math.sin(a) * d, lo + (hi - lo) * u + U(-.03, .03), U(.10, .165) * (1.1 - .25 * u), .70)
        blob(0, 0, (lo + hi) / 2, W * .62, .9)
    elif kind == 'poplar':
        for i in range(16): u = i / 15; a = i * 2.4; w = .105 * math.sin(math.pi * (.16 + .8 * u)) ** .7; blob(math.cos(a) * w * .6, math.sin(a) * w * .6, .14 + .78 * u, w * U(.75, 1.), 1.3)
    elif kind == 'cypress':
        for i in range(26): u = i / 25; a = i * 2.4; w = .23 * (1 - u) ** .8 + .015; blob(math.cos(a) * w * .7, math.sin(a) * w * .7, .12 + .82 * u, w * U(.45, .6) + .028, .8)
    elif kind == 'bush':
        for i in range(12): a = i * 2.4; d = .36 * math.sqrt((i + .3) / 12); blob(math.cos(a) * d, math.sin(a) * d * .6, .16 + U(0, .2) * (1 - d), U(.12, .19), .85)
    return B
BARK = lambda T, X_: mix(hexc('#4a3a30'), hexc('#a08870'), .5 + .5 * np.sin(X_ * 40 + T * 1.7))
def limbs(H, blobs, n, r0=.019, reach=1.):
    """trunk and main limbs as polylines: [(points, radii)]"""
    top = np.array([.02, .01, .5]) * H; out = [(np.array([[0, 0, -.03], [.008, 0, .12], [-.006, .008, .30], [.02, .01, .5]]) * [1, 1, reach] * H, np.array([1.7, 1, .8, .45]) * r0 * H)]
    for c, r in sorted(blobs, key=lambda b: -b[1][0])[1:n + 1]:
        s = np.array([.0, .0, min(.34, c[2] / H * .42) * reach]) * H; c = s + (c - s) * np.array([.55, .55, .8]) * reach; m = (s + c) / 2 + np.array([0, 0, -.02 * H]) + (c - s) * [.1, .1, 0]; out.append((np.array([s, m, c]), np.array([.6, .38, .12]) * r0 * H))
    return out

def trees(): # whole trees for the far lines
    cells = []
    for kind, H in (('oak', 10), ('wide', 9), ('poplar', 12), ('cypress', 11), ('pecan', 11), ('oak', 10), ('bush', 4), ('bush', 4)):
        mat = stage(); me = Mesh(); B = crown(kind, H); foliage(me, B, 1000 * (10 / H) ** 1.8, H * .0155, hue=np.array([.75, .95, .95]) if kind in ('cypress',) else 1.)
        if kind != 'bush':
            for p, r in limbs(H, B, 6): me.tube(p, r, 10, BARK)
        elif len(cells) == 7: # one bush in flower
            for c, r in B:
                d = R.normal(0, 1, (60, 3)); d[:, 1] = -abs(d[:, 1]); d /= np.linalg.norm(d, axis=1, keepdims=True); me.scatter(LV * [2, .9, 1], LF, np.ones((5, 3)), c + d * r * 1.06, frames(d, .2), U(.07, .11, 60), hexc('#ff7fa8') * U(.8, 1.2, 60)[:, None])
        S = H * (1.06 if kind != 'bush' else 1.08); cells.append(mass(grade(shot(me, mat, 512, S, (0, 1, -.06), (0, 0, S * .485 - .02 * H if kind != 'bush' else S * .40))), 5, .35))
    save(cells, 4, 'trees')

def leaf(): # the near trees are built from three pictures of a whole leafy clump (sunlit top, blue underside) and one of bark
    cells = []
    for k in range(3):
        mat = stage(); me = Mesh(); B = [(np.array([0, 0, -.05]), np.array([.98, .9, .72]))] + [(np.array([math.cos(a) * .72, U(-.6, .1), math.sin(a) * .52]), np.array([1, 1, .8]) * U(.38, .55)) for a in (i * TAU / 8 + U(-.3, .3) for i in range(8))]
        foliage(me, B, 1500, .125, leaf=(OV, OF, OC)); im = mass(grade(shot(me, mat, 512, 2.6, (0, 1, -.06), (0, 0, -.02))), 9, .42)
        im[..., :3] *= mix(np.array([.52, .72, 1.12]), np.array([1.12, 1.08, .95]), step(.24, .62, np.linspace(1, 0, 512)[:, None] + .10 * np.sin(np.linspace(0, 17, 512) + k)[None])); cells.append(im)
    y, x = np.mgrid[0:512, 0:512] / 512; w = x + .02 * np.sin(y * TAU * 2 + x * 20) + .012 * np.sin(y * TAU * 5); ridge = np.abs(np.sin(w * 38)) ** .6 * (.75 + .25 * np.sin(y * TAU * 4 + np.floor(w * 12.1) * 2.3))
    cells.append(np.dstack([np.clip(mix(hexc('#3d3438'), hexc('#c3a07c'), ridge), 0, 1) ** (1 / 2.2), np.ones((512, 512))]).astype('f')); save(cells, 2, 'leaf')

# ---------- flowers: heads open to +Z, radius 1 ----------
def florets(me, r, h, n, col, size): # seeds in the sunflower spiral over a low dome
    i = np.arange(n) + .5; q = np.sqrt(i / n); a = i * 2.39996; pos = np.stack([np.cos(a) * q * r, np.sin(a) * q * r, h * (1 - q ** 2)], -1); nr = pos / r * .7 + [0, 0, 1]; V = np.array([[-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], [0, 0, 1.1]]); F = np.array([[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
    me.scatter(V, F, np.array([[.35] * 3] * 4 + [[1.25] * 3]), pos, frames(nr / np.linalg.norm(nr, axis=1, keepdims=True), .08), np.full(n, size) * U(.8, 1.2, n), col(q))
teeth = lambda k, d: lambda x: -d * (1 - np.abs(np.cos(x * k)))
def rays(c0, c1, k=7, dark=.8, grad=.45): # petal color: base to tip with fine grooves
    a, b = hexc(c0), hexc(c1); return lambda T, X_: mix(a, b, T ** grad) * (1 - (1 - dark) * step(.6, 1, np.abs(np.sin(X_ * k)))[..., None] * (1 - .5 * T[..., None]))
def ringof(me, n, r0, L, w, shape, col, a=1.35, bend=.3, jit=.06, edge=None, fold=.12, ruffle=.012, turn0=0.):
    for i in range(n): me.ribbon(turn(2, turn0 + i * TAU / n + U(-jit, jit)) @ move(0, r0, 0), L * U(.92, 1.03), w, shape, 14, 12, a + U(-.05, .05), bend, fold, ruffle, (9, 6), U(0, 6), col, edge=edge)
wide = lambda t: np.clip(t, 0, 1) ** .55 * (1 - t ** 7) ** .5 + .12 * (1 - t) + 1e-3
def head(kind):
    m = Mesh(); y = hexc('#ffb400'); o = hexc('#e07a00')
    if kind == 'daisy': ringof(m, 13, .18, .82, .34, wide, rays('#c9c6e0', '#ffffff', 5, .86), a=1.45); ringof(m, 11, .15, .72, .32, wide, rays('#cfc6d8', '#ffffff', 5, .86), a=1.2, turn0=.2); florets(m, .27, .13, 110, lambda q: mix(y, o, q ** 2), .05)
    if kind == 'cosmos': ringof(m, 8, .1, .88, .78, wide, rays('#b01878', '#ff78bc', 9, .78), a=1.3, edge=teeth(5, .09), ruffle=.03); florets(m, .17, .09, 60, lambda q: mix(y, o, q ** 2), .05)
    if kind == 'coreopsis': ringof(m, 8, .12, .86, .72, wide, rays('#e85a00', '#ffd820', 8, .82, .3), a=1.32, edge=teeth(4.5, .13), ruffle=.03); florets(m, .2, .1, 80, lambda q: mix(hexc('#8a3a08'), y, q), .05)
    if kind == 'cornflower':
        for n, L, a, c in ((11, .95, 1.4, ('#3a48d0', '#7ea6ff')), (9, .72, 1.05, ('#3a3ac0', '#94b4ff'))): ringof(m, n, .06, L, .42, lambda t: t ** 1.6 + .07, rays(*c, 6, .75), a=a, edge=teeth(7.5, .38), fold=.35, jit=.12)
        for i in range(26): a = i * 2.4; m.ribbon(turn(2, a), U(.3, .42), .035, one, 3, 2, U(.2, .9), .4, col=mix(hexc('#4a1a90'), hexc('#c070ff'), U(0, 1)))
    if kind == 'sun':
        for k, (L, a) in enumerate(((.60, 1.5), (.56, 1.3), (.46, 1.1))): ringof(m, 17, .40, L, .235, leafW, rays('#f07800', '#ffd21c', 5, .74, .6), a=a, turn0=k * .13, fold=.3)
    if kind in ('sun', 'disc'): r = .47; florets(m, r, .16, 620, lambda q: mix(mix(hexc('#5a6a1c'), hexc('#4a2208'), step(.15, .45, q)), hexc('#c86a10'), step(.72, .95, q)), .034)
    return m
def veined(dark, light, rib, n=9): # a leaf quilted between its side veins
    d, l, v = hexc(dark), hexc(light), hexc(rib)
    def f(T, X_):
        q = T * n - np.abs(X_) * 1.7; c = np.abs(np.sin(q * np.pi)); base = mix(d, l, .25 + .5 * c ** .7 + .25 * T) * (.86 + .2 * (X_ < 0))[..., None]; return mix(base, v, np.maximum(step(.24, .06, c) * .7, step(.055, .02, np.abs(X_))))
    return f
def flat_leaf(L, w, col, edge=None, n=200, k=80, shape=lambda t: np.sin(np.pi * (t * .985 + .01) ** .64)): m = Mesh(); m.ribbon(np.eye(4), L, w, shape, n, k, 1.42, .2, .16, .012, (7, 12), 0, col, edge=edge); return m
def hib_petal(base='#6a0428', body='#fb2f45', tip='#ff9c86', vein='#c4102c'):
    b, m_, t_ = hexc(base), hexc(body), hexc(tip)
    def col(T, X_):
        v = np.abs(np.sin(X_ * 13 + .5 * np.sin(T * 5 + X_ * 3))); c = mix(mix(m_, t_, step(.35, 1., T)), hexc('#ffc4ae'), step(.6, 1, np.abs(X_)) * .55 * T); c = c * (1 + .20 * np.cos(X_ * 13 + T * 2) * step(.1, .5, T))[..., None]; c = mix(c, hexc(vein), step(.34, .0, v) * .75 * (1.1 - .7 * T)); return mix(b, c, step(.05, .36, T + .05 * np.sin(X_ * 13)))
    m = Mesh(); m.ribbon(np.eye(4), .97, .96, lambda t: .12 + .86 * np.sin(np.pi / 2 * np.minimum(1, t / .80)) ** 1.05 - .16 * step(.8, 1.1, t), 140, 140, 1.45, .12, .10, .075, (13, 9), 1., col, edge=lambda x: -.34 * np.abs(x) ** 2.3 + .022 * np.sin(x * 12) + .014 * np.sin(x * 25 + 1)); return m
def frond():
    m = Mesh(); m.tube([(0, 0, 0), (0, .5, 0), (0, .95, -.02)], [.008, .005, .002], 5, hexc('#7fae3a'))
    for k in range(1, 20):
        y = .02 + k * .049; q = k / 20; L = .43 * min(1, .55 + q * 2.2) * (1 - q) ** .75 + .015; c = mix(hexc('#2f8a34'), hexc('#9ad84a'), q) * U(.85, 1.15)
        for s in (-1, 1):
            base = move(0, y, 0) @ turn(2, -s * (1.25 - .35 * q)); N = max(4, int(L * 26))
            for j in range(N): # pinnules along each leaflet
                for h in (-1, 1): m.ribbon(base @ move(0, L * (j + .3) / N, 0) @ turn(2, h * 1.05), .046 * (1.1 - .8 * j / N), .030, leafW, 3, 2, 1.5, .1, .3, col=c * U(.9, 1.1))
            m.ribbon(base, L * 1.04, .010, bladeW, 3, 1, 1.5, .1, 0, col=c)
    return m
def column(): # stamens of the hibiscus
    m = Mesh(); m.tube([(0, 0, 0), (.02, .4, 0), (0, .82, 0)], [.045, .032, .02], 10, lambda T, X_: mix(hexc('#ff5a50'), hexc('#ffb090'), T / 2))
    for i in range(46): a = i * 2.4; y = .36 + .5 * i / 46; e = np.array([math.cos(a) * .13, y + .05, abs(math.sin(a)) * .1]); m.tube([(0, y, 0), e], [.006, .005], 4, hexc('#ffc0a0')); m.tube([e - [0, .02, 0], e, e + [0, .024, 0]], [.004, .025, .004], 6, hexc('#ffc814'))
    for i in range(5): m.tube([(0, .82, 0), ((i - 2) * .05, .93, .02)], [.008, .02], 5, hexc('#c8102a'))
    return m
def sprig(dense=16, L=.13):
    m = Mesh(); m.tube([(0, 0, 0), (.02, .5, 0), (0, .95, 0)], [.012, .008, .003], 5, hexc('#5a8a30'))
    for i in range(dense): y = .06 + .84 * i / dense; m.ribbon(move(0, y, 0) @ turn(2, (-1) ** i * U(.6, 1.) ), L * 2.6 * (1.15 - y * .6), L * .8, leafW, 6, 4, 1.4, .3, .3, col=GREENS[i % 5] * 1.1)
    return m

SLOT = {'petal': (0, 0, 2), 'sun': (2, 0, 2), 'hibleaf': (4, 0, 2), 'broad': (6, 0, 2), 'sunleaf': (0, 2, 2), 'petal2': (2, 2, 2), 'daisy': (4, 2, 1), 'cosmos': (5, 2, 1), 'cornflower': (6, 2, 1), 'coreopsis': (7, 2, 1), 'disc': (4, 3, 1), 'stem': (5, 3, 1), 'column': (6, 3, 1), 'sprig': (7, 3, 1)}
def bloom(): # close-up pictures for the low-triangle flowers
    A = np.zeros((1024, 2048, 4), 'f'); top = dict(sun=(-.5, .45, .75), power=3.3, sky=('#c4d6ff', .9), glow=.3)
    flat = {'petal': hib_petal, 'hibleaf': lambda: flat_leaf(.94, .62, veined('#175a26', '#4fae3a', '#b8e07a'), lambda x: .012 * np.sin(x * 40)), 'broad': lambda: flat_leaf(.94, .56, veined('#1f7a30', '#8fd84a', '#e0f7a0', 11)), 'sunleaf': lambda: flat_leaf(.94, .78, veined('#2a7a26', '#86c83c', '#d8f09a', 7), shape=lambda t: np.sin(np.pi * (.12 + .88 * t) ** .55) ** .9 + 1e-3), 'petal2': lambda: hib_petal('#a00840', '#ff86a4', '#fff0ea', '#f0507c'), 'column': column, 'sprig': sprig}
    for k, (x, y, n) in SLOT.items():
        px = 256 * n
        if k == 'stem': v, u = np.mgrid[0:px, 0:px] / px; im = np.dstack([np.clip(np.where((u < .5)[..., None], mix(hexc('#8cc84a'), hexc('#2f6a22'), v), mix(hexc('#ffd84a'), hexc('#c87a10'), v)), 0, 1) ** (1 / 2.2), np.ones_like(u)])
        else: mat = stage(**top); im = shot(flat[k](), mat, px, 1.12, (0, 0, -1), (0, .49, 0)) if k in flat else shot(head(k), mat, px, 1.2 if k == 'disc' else 2.5, (0, 0, -1), (0, 0, 0))
        A[y * 256:y * 256 + px, x * 256:x * 256 + px] = bleed(im.astype('f'))
    put(A, 'bloom', 90)

# ---------- clumps for the middle distance ----------
def clump(g=230, h=.62, mixn=(), tuft=(), wet=0):
    m = Mesh(); env = lambda x: 1 - .62 * (abs(x) / .44) ** 2.2
    for i in range(g):
        x = np.clip(R.normal(0, .19), -.40, .40); b = move(x, U(-.13, .13), .11 * (x / .4) ** 2) @ turn(2, -math.copysign(math.pi / 2, x) * U(.2, 1.2) + U(-.7, .7) + (math.pi if U(0, 1) < .25 else 0)); L = h * U(.5, 1.12) * env(x); c1 = hexc(('#8fcf3c', '#a8dc4a', '#6fb436', '#d4ec7c', '#5aa038')[R.integers(5)]); c0 = hexc('#1d5a26')
        m.ribbon(b, L, U(.010, .019), bladeW, 7, 1, U(.02, .25), U(.3, 1.25), col=lambda T, X_: mix(c0, c1, T ** .8) * (1 + .12 * X_[..., None]))
    for kind, n, r in mixn:
        H = head(kind) if kind in ('daisy', 'cosmos', 'cornflower', 'coreopsis') else None
        for i in range(n):
            x = np.clip(R.normal(0, .19), -.37, .37); L = U(.45, 1.22) * h * env(x); lean = U(-.25, .25); p = np.array([[x, 0, 0], [x + lean * .06, -.02, L * .5], [x + lean * .2, -.05, L]]) + [0, U(-.12, .08), 0]; m.tube(p, [.005, .0045, .003], 4, hexc('#4a8a30'))
            if H: m.put(H, move(*p[-1]) @ aim((U(-.6, .6), U(-1.3, -.3), .8)) @ turn(2, U(0, 6)) @ scale(r * U(.75, 1.15)))
            elif kind == 'spike': # lupin, salvia
                for j in range(34): a = j * 2.4; q = j / 34; e = p[-1] + [math.cos(a) * r * (1.1 - q), math.sin(a) * r * (1.1 - q), (q - .8) * .22]; m.put(BELL[tintof(i)], move(*e) @ aim((math.cos(a), math.sin(a), .6)) @ scale(.018 * (1.15 - .6 * q)))
            elif kind == 'seed': # feathery grass heads
                for j in range(26): q = j / 26; m.ribbon(move(*(p[-1] + [0, 0, (q - .7) * .2])) @ turn(2, U(0, 6)), .035, .008, leafW, 2, 1, .5, .4, col=hexc('#f0dc9a') * U(.8, 1.1))
    for kind, n, L in tuft:
        P = {'fern': frond, 'broad': lambda: flat_leaf(.94, .5, veined('#1f7a30', '#7fd048', '#d8f59a', 9), n=60, k=24), 'sprig': lambda: sprig(18, .12)}[kind]()
        for i in range(n): m.put(P, move(U(-.12, .12), U(-.1, .1), 0) @ turn(2, U(-2.2, 2.2) + (0 if i % 3 else math.pi)) @ turn(0, U(.35, 1.25)) @ scale(L * U(.75, 1.1)))
    return m
BELL = []; tintof = lambda i: i % 2
def meadow():
    for c in (('#4a3ad0', '#9a86ff'), ('#e0408a', '#ffa0cc')): m = Mesh(); ringof(m, 5, .0, 1., .9, wide, rays(*c, 4, .8), a=.8, bend=.5); BELL.append(m)
    cells = []
    for a in (dict(g=300, h=.78), dict(g=230, h=.72, mixn=(('seed', 12, 0),)), dict(g=330, h=.52, mixn=(('daisy', 4, .03),)), dict(h=.66, mixn=(('cornflower', 17, .045), ('daisy', 4, .036))),
              dict(h=.60, mixn=(('daisy', 14, .046), ('coreopsis', 5, .04))), dict(h=.68, mixn=(('cosmos', 10, .055), ('coreopsis', 6, .042), ('cornflower', 4, .04))), dict(h=.66, mixn=(('spike', 6, .026), ('coreopsis', 6, .045), ('daisy', 5, .04))), dict(g=110, h=.42, tuft=(('fern', 8, .62), ('broad', 9, .40), ('sprig', 5, .6)), mixn=(('daisy', 5, .034),))):
        cells.append(shot(clump(**a), stage(power=4., sky=('#a8c8ff', .8), glow=.3), 512, 1.0, (0, 1, -.22), (0, 0, .475)))
    save(cells, 4, 'meadow')

# ---------- low-triangle meshes ----------
def cell(k): # cell coordinates (0..1, v up) to the atlas
    x, y, n = SLOT[k]; return lambda u, v: np.stack([(x + np.clip(u, .01, .99) * n) / 8, 1 - (y + n - np.clip(v, .01, .99) * n) / 4], -1)
def card(me, m, k, L, w, n=2, x=2, **o): # a leaf or petal that wears its picture; w = share of the picture it covers
    c = cell(k); me.ribbon(m, L, w * L, o.pop('shape', one), n, x, uv=lambda T, X_, h: c(.5 + X_ * h / 1.12, (T + .07) / 1.12), up=o.pop('up', .55), **o)
def dish(me, m, k, r, cup=.25, seg=7, span=2.5): # a whole head on a shallow bowl
    c = cell(k); a = np.linspace(0, TAU, seg + 1); q = np.array([0., .5, 1.1]); P = np.stack([np.outer(q, np.cos(a)), np.outer(q, np.sin(a)), np.outer(q ** 2 * cup, one(a))], -1); me.grid(m, P * r, (1, 1, 1), c(.5 + P[..., 0] / span, .5 + P[..., 1] / span), .55)
def stem(me, p, r, sides=3, gold=0): c = cell('stem'); me.tube(p, r, sides, (1, 1, 1), lambda T, X_: c(.1 + gold * .5 + X_ * .3, T / T.max()))
def tilted(p, d): return move(*p) @ aim(d)
def hibiscus():
    m = Mesh()
    for i in range(28): a = i * 2.4; q = i / 28; d = .10 + .24 * math.sqrt(1 - q ** 2); card(m, move(math.cos(a) * d, math.sin(a) * d, .08 + .52 * q) @ turn(2, a - math.pi / 2), 'hibleaf', U(.20, .29), .68, a=1.0 - q * .6, bend=.75, fold=.3)
    for i in range(6):
        a = i * 2.4 + .5; d = np.array([math.cos(a), math.sin(a), U(.45, .95)]); d /= np.linalg.norm(d); b = tilted(d * [.36, .36, .34] + [0, 0, .33], d) @ turn(2, U(0, 6))
        z = U(.125, .195); g = U(.35, .8) # no two blooms the same size or equally open
        for k in range(5): card(m, b @ turn(2, k * TAU / 5 + U(-.08, .08)) @ turn(0, .09 * (k % 2)), 'petal2' if i % 3 == 2 else 'petal', z * U(.94, 1.06), 1.0, n=3, x=4, a=g, bend=1.75 - g, fold=.10, ruffle=.12, wave=(5.2, 3), ph=k * 2, up=.2, shape=lambda t: .35 + .65 * np.minimum(1, t * 2.2))
        for k in range(2): card(m, b @ turn(2, k * 1.571), 'column', z * .95, .34, n=1, x=1, a=.1, bend=.1)
    return m
def sunflower():
    m = Mesh(); p = [(0, 0, 0), (.01, .0, .5), (0, .02, .95), (0, -.05, 1.14)]; stem(m, p, [.02, .017, .014, .012], 4)
    for i in range(7): card(m, move(0, .01, .16 + i * .125) @ turn(2, i * 2.4), 'sunleaf', .34 - i * .018, .84, n=3, a=.85, bend=.95, fold=.22)
    b = tilted((0, -.07, 1.15), (0, -.9, .55)); dish(m, b, 'sun', .225, -.16, 9); dish(m, b @ move(0, 0, .02) @ turn(2, .3) @ scale(.84), 'sun', .225, .22, 9); dish(m, b @ move(0, 0, .045), 'disc', .105, -.35, 8, 1.2); return m
def small(kinds, n=4, h=.32):
    m = Mesh()
    for i in range(n): x, y = U(-.13, .13, 2); L = h + i * .08; kind, r = kinds[i % 2]; p = [(x, y, 0), (x * 1.3, y * 1.3, L * .6), (x * 1.9, y * 1.9 - .03, L)]; stem(m, p, [.005, .004, .003]); dish(m, tilted(p[-1], (U(-.5, .5), U(-.9, .1), .8)) @ turn(2, U(0, 6)), kind, r * U(.75, 1.2), .32)
    for i in range(3): card(m, turn(2, i * 2.1), 'sprig', .30, .5, n=2, x=1, a=.25, bend=.7)
    return m
def rosette(m, k, n, L, w, a0, bend, seg):
    for i in range(n): card(m, turn(2, i * 2.4), k, L * U(.75, 1.15), w, n=seg, a=a0 + .055 * i, bend=bend, fold=.2)
    return m
def tree(kind, H):
    m = Mesh(); B = crown(kind, H); s = np.array([-.35, -.4, .85]); s /= np.linalg.norm(s)
    def light(p): # how much sun reaches p through the other clumps of the crown
        T = np.zeros(len(p))
        for c, r in B:
            o, d = (p - c) / r, s / r; A, b, C = d @ d, o @ d, (o * o).sum(1) - 1; D = np.maximum(b * b - A * C, 0) ** .5; T += np.maximum((-b + D) / A, 0) - np.maximum((-b - D) / A, 0)
        return np.exp(-T / (.10 * H))
    for p, r in limbs(H, B, 3, .022, .7): m.tube(p, r, 6, lambda T, X_: (.42 - .3 * step(.8, 2., T) * (T.max() > 2))[..., None] * (.6 + .8 * (np.abs(X_ - .5) < .25))[..., None] * [1., 0, 0], lambda T, X_: np.stack([.52 + .46 * np.abs(X_ * 2 - 1), .02 + .46 * (T % 2 if T.max() < 2 else T / T.max())], -1))
    C = [(c, r[0] * 1.32) for c, r in B]
    for c, r in B[:-1]: # smaller tufts break up the outline
        for _ in range(2): d = R.normal(0, 1, 3) * [1, 1, .7] + (c - B[-1][0]) / H * 3 + [0, 0, .3]; C.append((c + d / np.linalg.norm(d) * r[0] * .95, r[0] * U(.55, .8)))
    for c, z in C: # one card per clump: all four corners sit in its middle, the shader opens them toward the lens. color = light, half size / 4 m
        d = c - B[-1][0]; d /= np.linalg.norm(d) + .3; l = float(np.clip(.25 + .5 * light(c[None] + s * z * .75)[0] + .4 * (d @ s), 0, 1)); u, v = [(0, .5), (.5, .5), (0, 0)][R.integers(3)]
        m.add(np.repeat(c[None], 4, 0), np.array([[0, 1, 2, 3]]), np.tile([l, z / 4, 0], (4, 1)), np.array([[.02, .02], [.98, .02], [.98, .98], [.02, .98]]) * .5 + [u, v])
    return m
def glb():
    stage(); bpy.ops.object.select_all(action='DESELECT') if bpy.context.scene.objects else None; mat = bpy.data.materials.new('plant')
    for k, m in dict(hibiscus=hibiscus(), sunflower=sunflower(), daisy=small((('daisy', .062), ('coreopsis', .05))), cosmos=small((('cosmos', .058), ('cornflower', .048)), 4, .36), leafy=rosette(rosette(Mesh(), 'broad', 8, .5, .62, .2, 1.05, 2), 'hibleaf', 6, .42, .62, .5, 1.0, 2), oak=tree('oak', 10), wide=tree('wide', 9), pecan=tree('pecan', 11)).items():
        o = m.obj(k); o.data.materials.append(mat); o.data.normals_split_custom_set_from_vertices(np.concatenate(m.n).tolist()); o.select_set(True); print(k, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
    for o in bpy.data.objects: o.select_set(o.type == 'MESH')
    os.makedirs(os.path.join(ROOT, 'models'), exist_ok=True); p = os.path.join(ROOT, 'models', 'plants.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_yup=True); print('plants.glb', os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    for k in sys.argv[1:] or ['trees', 'leaf', 'bloom', 'meadow', 'glb']: globals()[k]()
