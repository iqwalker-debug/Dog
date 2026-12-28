"""Summer trees and bushes, grown, modelled and baked by script: python trees.py [far] [leaf] [glb]
far  -> bake/trees.webp: 16 whole trees and bushes, one card each in the far lines
leaf -> bake/leaf.webp: leafy clumps, loose sprays, a conifer bough and bark, worn by the near trees
glb  -> models/trees.glb: the near trees (trunk, limbs, one quad per clump that the shader opens toward the lens)
The pictures hold no color, only light: red = how sunlit; green below red = bark; blue below red = blossom. src/flora.js turns
light into color (black-green shade, green, lime rim), so one picture serves a dark oak, a yellow tree and a tree in shade."""
import sys, os, math
import numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plants as pl
from plants import Mesh, LV, LF, OV, OF, TAU, step, mix, frames, turn, move, aim, leafW

R = np.random.default_rng(11); pl.R = R
U = lambda a, b, *s: R.uniform(a, b, s or None)
BARK, BLOOM = np.array([.80, .22, .80]), np.array([1.5, 1.5, .15])
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
NEEDLE = (np.array([[0, 0, 0], [-.10, .5, .03], [0, 1, 0], [.10, .5, .03]]), np.array([[0, 1, 2], [0, 2, 3]]))

# ---------- growing: limbs [(points, radii)], pads of leaves [(centre, radii)], all in shares of the height ----------
def curve(p, q, sag, wob, n=5): # a limb: rises first, then reaches out
    t = np.linspace(0, 1, n)[:, None]; m = np.array([.38, .38, .62 + sag]); a = p + (q - p) * m; c = (1 - t) ** 2 * p + 2 * t * (1 - t) * a + t * t * q
    return c + np.sin(t * np.pi) * R.normal(0, wob, (n, 3))
BROAD = dict( # W reach, lo..hi of the crown, n main limbs, pad size, flat = pad height / width, lean, r trunk
    oak=dict(W=.33, lo=.26, hi=.93, n=9, pad=.125, flat=.62, lean=.03, r=.021), oak2=dict(W=.36, lo=.22, hi=.90, n=10, pad=.115, flat=.66, lean=-.07, r=.023),
    wide=dict(W=.47, lo=.24, hi=.74, n=10, pad=.12, flat=.50, lean=.05, r=.026), pecan=dict(W=.25, lo=.30, hi=.96, n=11, pad=.10, flat=.72, lean=.03, r=.017),
    pecan2=dict(W=.23, lo=.36, hi=.97, n=10, pad=.092, flat=.66, lean=.12, r=.015), airy=dict(W=.29, lo=.24, hi=.95, n=12, pad=.074, flat=.55, lean=.05, r=.012),
    airy2=dict(W=.24, lo=.20, hi=.95, n=12, pad=.070, flat=.60, lean=-.08, r=.011))
def grow(kind):
    limbs, pads = [], []
    if kind in BROAD:
        k = BROAD[kind]; W, lo, hi, n = k['W'], k['lo'], k['hi'], k['n']; top = np.array([k['lean'], U(-.02, .02), lo + (hi - lo) * .72])
        t = np.linspace(0, 1, 7)[:, None]; trunk = top * np.hstack([t ** 1.6, t, t]) + np.sin(t * 7 + U(0, 6)) * np.array([.010, .010, 0]) * t; trunk[0, 2] = -.03
        limbs.append((trunk, k['r'] * np.array([1.9, 1.15, 1., .85, .68, .5, .3])))
        for i in range(n):
            u = (i + .5) / n; a = i * 2.4 + U(-.35, .35); prof = math.sin(math.pi * (.20 + .74 * u ** .85)) ** .75; ze = lo + .05 + (hi - lo - .10) * u + U(-.03, .03); d = W * prof * U(.72, 1.)
            f = np.clip((ze - .20) / top[2] * .72, .30, .97); s = np.array([np.interp(f, t[:, 0], trunk[:, j]) for j in range(3)]); e = np.array([math.cos(a) * d + s[0], math.sin(a) * d + s[1], ze]); c = curve(s, e, .14, .008)
            r = k['r'] * (.62 - .25 * u); limbs.append((c, r * np.array([1, .8, .6, .4, .2]))); z = k['pad'] * U(.8, 1.25) * (1.12 - .3 * u); pads.append((e, np.array([z, z, z * k['flat']])))
            for j in range(3): # side limbs
                q = c[2 + j % 2]; b = a + (-1) ** j * U(.5, 1.2); g = q + np.array([math.cos(b), math.sin(b), U(.05, .75)]) * W * U(.26, .52); limbs.append((curve(q, g, .1, .006, 4), r * np.array([.5, .36, .24, .1]))); z = k['pad'] * U(.55, 1.05); pads.append((g, np.array([z, z, z * k['flat']])))
        if 'airy' not in kind: pads += [(np.array([k['lean'] * .6, 0, lo + (hi - lo) * q]), np.array([W * .5, W * .5, (hi - lo) * .2])) for q in (.38, .66)] # the shaded heart
    elif kind in ('spruce', 'spruce2'):
        limbs.append((np.array([[0, 0, -.03], [.004, 0, .3], [-.004, 0, .65], [0, 0, .99]]), .013 * np.array([1.7, 1, .6, .15]))); n, w0 = (74, .20) if kind == 'spruce' else (62, .25)
        for i in range(n): # drooping boughs in ragged tiers
            u = (i / n) ** .9; z = .11 + .87 * u + U(-.012, .012); a = i * 2.4; L = (w0 * (1 - u) ** .85 + .018) * U(.62, 1.18); d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([0, 0, z]); e = s + d * L + [0, 0, -.22 * L]
            limbs.append((np.array([s, s + d * L * .5 + [0, 0, -.03 * L], e]), .0035 * np.array([1, .7, .2]))); pads.append((s, e))
    elif kind in ('cypress', 'poplar'):
        w0 = .075 if kind == 'cypress' else .115; limbs.append((np.array([[0, 0, -.03], [.004, 0, .3], [0, 0, .9]]), .013 * np.array([1.4, 1, .2])))
        for i in range(30 if kind == 'cypress' else 24):
            u = i / 30 if kind == 'cypress' else i / 24; a = i * 2.4; w = w0 * math.sin(math.pi * (.14 + .84 * u) ** .8) ** .8 + .008; z = w * U(.5, .85); pads.append((np.array([math.cos(a) * w * .55, math.sin(a) * w * .55, .08 + .88 * u]), np.array([z, z, z * 2.1])))
    else: # bushes: many low stems, uneven heads
        W, top, n, z0 = dict(bush=(.50, .46, 15, .13), bloom=(.46, .44, 14, .12), shrub=(.32, .80, 15, .12), scrub=(.52, .34, 16, .10))[kind]
        for i in range(n): a = i * 2.4; d = W * math.sqrt((i + .3) / n) * .82; z = z0 * U(.7, 1.3); c = np.array([math.cos(a) * d, math.sin(a) * d * .6, max(z * .5, top * (1 - .8 * (d / W) ** 2) * U(.45, 1.) - z * .5)]); pads.append((c, np.array([z, z, z * .85]))); limbs.append((np.array([[c[0] * .2, c[1] * .2, -.02], c * .6, c]), [.008, .006, .003]))
    return limbs, pads

def sheet(me, c, r, n, size, leaf=(LV, LF), jitter=.5): # leaves on the shell of a pad, a few loose ones outside it
    d = unit(R.normal(0, 1, (n, 3))); d = d[d[:, 2] > U(-1.0, .0, n)]; n = len(d); rr = np.where(U(0, 1, n) < .16, U(1., 1.26, n), U(.55, 1.04, n) ** .5); lump = 1 + .20 * np.sin(d[:, :1] * 6 + c[0] * 40) * np.sin(d[:, 2:] * 7 + c[1] * 50) + .10 * np.sin(d[:, 1:2] * 13)
    me.scatter(*leaf, np.asarray(c) + d * r * rr[:, None] * lump, frames(unit(d + [0, 0, .55]), jitter), U(.65, 1.35, n) * size, np.ones((n, 3)) * U(.42, 1.12, n)[:, None])
def shape(leaf): return leaf[0], leaf[1], np.ones((len(leaf[0]), 3)) * np.linspace(.9, 1.06, len(leaf[0]))[:, None]
def heart(me, c, r, n, size): d = unit(R.normal(0, 1, (n, 3))); me.scatter(LV, LF, np.ones((5, 3)), np.asarray(c) + d * r * U(.2, .62, n)[:, None], frames(d, .6), np.full(n, size), np.full((n, 3), .16)) # near-black, closes the gaps
def bough(me, s, e, size, n=26): # a conifer bough: needles in a flat fan along both sides, tips hanging
    s, e = np.asarray(s), np.asarray(e); L = np.linalg.norm(e - s); f = unit(e - s); side = unit(np.cross(f, [0, 0, 1.])); t = U(.12, 1.04, n); q = R.choice([-1, 1], n); w = L * .42 * (1.08 - t) ** .7; x = U(0, 1, n)
    p = s + f * (t * L)[:, None] + side * (q * w * x)[:, None] + np.c_[np.zeros(n), np.zeros(n), -.28 * w * x + U(-.006, .006, n)]; d = unit(f + side * (q * U(.3, 1.1, n))[:, None] + np.c_[np.zeros(n), np.zeros(n), U(-.6, .15, n)])
    N = unit(np.cross(np.cross(d, [0, 0, 1.]), d) + R.normal(0, .25, (n, 3))); X = unit(np.cross(d, N)); me.scatter(*shape(NEEDLE), p, np.stack([X, d, np.cross(X, d)], -1), U(.7, 1.4, n) * size, np.ones((n, 3)) * (.45 + .6 * t * U(.7, 1.1, n))[:, None])

# ---------- light, not color ----------
def lit(sun=(-.46, .16, .86), power=3.4, sky=.26, glow=.36): m = pl.stage(sun, power, ('#ffffff', sky), glow); bpy.data.lights['sun'].color = (1, 1, 1); bpy.data.lights['sun'].angle = .008; return m
def light(im, lo=.12, hi=.98): # sRGB picture to the three channels; hard steps between shade and sun
    c, a = im[..., :3], im[..., 3:]; r = np.maximum(c[..., 0], 1e-3); bark = np.clip(1.25 - c[..., 1] / r, 0, 1) * (c[..., 1] < r * .8); blossom = np.clip(1.2 - c[..., 2] / r, 0, 1) * (c[..., 2] < r * .75); L = np.clip((r - lo) / (hi - lo), 0, 1); L = L ** 1.25
    return np.dstack([L, L * (1 - bark), L * (1 - blossom), a])
def preview(A, path, hue=(1, 1, 1)): # what src/flora.js makes of it
    L = A[..., 0]; s = lambda a, b: step(a, b, L)[..., None]; K = [np.array(k) for k in ((.004, .017, .016), (.012, .062, .030), (.085, .190, .022), (.50, .62, .07))]
    c = K[0] + (K[1] - K[0]) * s(.04, .36); c = c + (K[2] - c) * s(.34, .62); c = c + (K[3] - c) * s(.60, .96); b = np.clip((A[..., 0] - A[..., 1]) / (L + .02), 0, 1)[..., None]; c = c * (1 - b) + b * (np.array([.015, .012, .022]) + np.array([.42, .29, .19]) * L[..., None])
    c = np.clip(c * hue, 0, 1) ** (1 / 2.2); a = (A[..., 3:] > .45); bg = np.array([.25, .50, .92]); pl.Image.fromarray((np.where(a, c, bg) * 255).astype('u1')).save(path, quality=92)

FAR = ('oak', 'oak2', 'wide', 'pecan', 'pecan2', 'airy', 'airy2', 'poplar', 'spruce', 'spruce2', 'cypress', 'grove', 'bush', 'bloom', 'shrub', 'scrub')
def tree(me, kind, at=(0, 0, 0), s=1.): # leaves counted per pad area; every size in shares of the tree height
    limbs, pads = grow(kind); at = np.asarray(at, float); T = lambda p: np.asarray(p) * s + at
    for p, r in limbs: me.tube(T(p), np.asarray(r) * s, 8, BARK)
    airy = 'airy' in kind; z = .019 if airy else .0165
    for c, r in pads:
        if 'spruce' in kind: bough(me, T(c), T(r), .030 * s, 46); continue
        area = (r[0] * max(r[2], r[0] * .7)); sheet(me, T(c), r * s, int(area * (26000 if airy else 52000)), z * s, shape((LV, LF)))
        if not airy: heart(me, T(c), r * s, int(area * 9000), .034 * s)
        if kind == 'bloom': n = 16; d = unit(R.normal(0, 1, (n, 3)) * [1, 1, .8] + [0, -.5, .3]); me.scatter(LV * [1.8, .9, 1], LF, np.ones((5, 3)), T(c) + d * r * 1.05 * s, frames(d, .2), U(.022, .036, n) * s, np.tile(BLOOM, (n, 1)))
    if 'spruce' in kind: heart(me, T([0, 0, .35]), np.array([.05, .05, .30]) * s, 300, .05 * s)
def far():
    cells = []
    for kind in FAR:
        mat = lit(); me = Mesh()
        if kind == 'grove': [tree(me, k, a, s) for k, a, s in (('pecan', (-.20, .1, 0), .92), ('oak', (.20, 0, 0), .70), ('airy', (.02, -.12, 0), .55))]
        else: tree(me, kind)
        cells.append(light(pl.shot(me, mat, 512, 1.06, (0, 1, -.05), (0, 0, .50)))); print(kind, flush=True)
    pl.save(cells, 4, 'trees', 84); preview(np.vstack([np.hstack(cells[i:i + 4]) for i in range(0, 16, 4)]), os.environ.get('PREVIEW', '/tmp') + '/trees.jpg')

def leaf():
    cells = []; S = 2.3 # metres across a picture whose clump reaches about 1 m
    for k in range(3): # dense clumps with a ragged, leafy rim
        mat = lit(); me = Mesh(); sheet(me, (0, .1, -.05), np.array([.74, .6, .50]), 1500, .105, shape((OV, OF))); heart(me, (0, .2, -.08), np.array([1.05, .8, .80]), 420, .22)
        for i in range(11): a = i * TAU / 11 + U(-.25, .25); d = U(.42, .74); q = U(.20, .34); c = np.array([math.cos(a) * d, U(-.45, .2), math.sin(a) * d * .78]); sheet(me, c, np.array([q, q, q * .75]), 230, .10, shape((OV, OF))); heart(me, c, np.array([q, q, q]), 24, .13)
        cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0))))
    y, x = np.mgrid[0:512, 0:512] / 512; w = x + .035 * np.sin(y * TAU * 2 + x * 12) + .02 * np.sin(y * TAU * 5 + x * 31); r = np.abs(np.sin(w * TAU * 4)) ** .5 * (.66 + .34 * np.abs(np.sin(y * TAU * 5 + np.floor(w * 8) * 2.3 + np.sin(x * 20))) ** .6)
    n = pl.Image.fromarray((R.uniform(0, 255, (64, 64))).astype('u1')).resize((512, 512), 3); r = np.clip(r * .85 + (np.asarray(n) / 255. - .5) * .30, .04, 1); cells.append(np.dstack([r, r * 0, r, np.ones_like(r)]))
    for k in range(3): # loose sprays: twigs with single leaves and sky between them
        mat = lit(); me = Mesh()
        for i in range(15):
            a = i * TAU / 15 + U(-.25, .25); L = U(.60, 1.04); s = np.array([math.cos(a + U(-.9, .9)) * .22, U(0, .3), math.sin(a + U(-.9, .9)) * .18]); e = np.array([math.cos(a) * L, U(-.3, .3), math.sin(a) * L * .86]); c = curve(s, e, .08, .03, 9); me.tube(c, np.linspace(.011, .003, 9), 4, BARK)
            for j in range(26): # leaves in tufts along the twig
                p = c[min(8, 1 + j // 3)] + U(-.07, .07, 3); D = unit(unit(e - s) + R.normal(0, .8, 3)); N = unit(np.array([0, -.45, .8]) + R.normal(0, .55, 3)); X = unit(np.cross(D, N))
                for h in range(2): me.scatter(*shape((OV, OF)), (p + D * .07 * h + U(-.03, .03, 3))[None], np.stack([X, D, np.cross(X, D)], -1)[None], np.array([U(.055, .105)]), np.full((1, 3), U(.45, 1.12)))
        cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0))))
    mat = lit(); me = Mesh() # conifer: hanging boughs, one behind the other
    for i in range(30): # rows of boughs, the upper ones behind
        row = i // 10; x = (i % 10 + .5) / 5 - 1; s = np.array([x * .42, .35 - .3 * row, .42 - .30 * row + U(-.06, .06)]); e = np.array([x * U(.9, 1.08), s[1] - .3, s[2] - .24 - .22 * abs(x) + U(-.10, .10)]); me.tube([s, (s + e) / 2 + [0, 0, .04], e], [.014, .010, .004], 4, BARK); bough(me, s, e, .13, 170); bough(me, (s + e) / 2, e + [0, 0, -.1], .13, 90)
    cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0)))); pl.save(cells, 4, 'leaf', 86); preview(np.vstack([np.hstack(cells[:4]), np.hstack(cells[4:])]), os.environ.get('PREVIEW', '/tmp') + '/leaf.jpg')

NEAR = dict(oak=10, wide=9, pecan=11, airy=9, spruce=12)
def near(kind, H):
    me = Mesh(); limbs, pads = grow(kind); sun = unit(np.array([-.35, -.4, .85])); con = kind == 'spruce'
    if con: pads = [((s + 2 * e) / 3, np.array([1, 1, .6]) * max(.05, np.linalg.norm(e - s) * .62)) for s, e in pads] + [(np.array([0, 0, .97]), np.array([.03, .03, .05]))]
    B = [(np.asarray(c) * H, np.asarray(r) * H) for c, r in pads]; mid = np.mean([c for c, _ in B], 0)
    def seen(p): # how much sun reaches p through the pads
        T = np.zeros(len(p))
        for c, r in B: o, d = (p - c) / r, sun / r; A, b, C = d @ d, (o @ d), (o * o).sum(1) - 1; D = np.maximum(b * b - A * C, 0) ** .5; T += np.maximum((-b + D) / A, 0) - np.maximum((-b - D) / A, 0)
        return np.exp(-T / (.09 * H))
    rows = [i for i, (p, r) in enumerate(limbs) if not (con and i)]
    for i in rows:
        p, r = limbs[i]; P = np.asarray(p) * H; n = 7 if i == 0 else 5 if r[0] > .006 else 3; k = len(me.v); me.tube(P, np.asarray(r) * H, n, (1, 1, 1), lambda T, X_: np.stack([(3 + .03 + .94 * np.abs(X_ * 2 - 1)) / 4, .02 + .46 * np.abs((T * (.9 if i == 0 else .6)) % 2 - 1)], -1))
        v, N = me.v[k], me.n[k]; l = np.clip(.16 + .62 * np.clip(N @ sun * .7 + .3, 0, 1) * (.25 + .75 * seen(v + N * .05)), .05, 1); me.c[k] = np.c_[l, l * 0, l * 0]
    def quad(c, z, l, cell): u, v = cell % 4, cell // 4; me.add(np.repeat(c[None], 4, 0), np.array([[0, 1, 2, 3]]), np.tile([float(np.clip(l, 0, 1)), z / 4, U(0, 1)], (4, 1)), (np.array([[.015, .015], [.985, .015], [.985, .985], [.015, .985]]) + [u, 1 - v]) / [4, 2])
    order = sorted(B, key=lambda b: -np.linalg.norm(b[0] - mid)) # outside first: it hides the inside
    for c, r in order:
        out = unit(c - mid); l = .12 + .72 * seen((c + sun * r[0] * .8)[None])[0] + .22 * (out @ sun)
        if con: quad(c, r[0] * 1.25, l, 7); continue
        if kind != 'airy': quad(c, r[0] * 1.30, l, int(R.integers(3)))
        for j in range(3 if kind == 'airy' else 2): d = unit(R.normal(0, 1, 3) * [1, 1, .6] + out * 1.1 + [0, 0, .25]); quad(c + d * r * U(.55, .95), r[0] * U(.85, 1.2), l + .10 + .18 * (d @ sun), 4 + int(R.integers(3))) # loose sprays break the rim
    return me
def glb():
    pl.stage(); mat = bpy.data.materials.new('tree')
    for k, H in NEAR.items():
        m = near(k, H); o = m.obj(k); o.data.materials.append(mat); o.data.normals_split_custom_set_from_vertices(np.concatenate(m.n).tolist()); print(k, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
    for o in bpy.data.objects: o.select_set(o.type == 'MESH')
    p = os.path.join(pl.ROOT, 'models', 'trees.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_yup=True); print('trees.glb', os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    for k in sys.argv[1:] or ['far', 'leaf', 'glb']: globals()[k]()
