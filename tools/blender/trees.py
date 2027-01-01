"""Summer trees and bushes, grown, modelled and baked by script: python trees.py [far] [crown] [leaf] [glb]
far  -> bake/trees.webp: 16 whole trees and bushes, one card each in the far lines
crown -> bake/trees-open.webp: the same with one closed, round-headed tree more, for creek and swimming hole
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
BARK, BLOOM = np.array([.80, .22, .80]), np.array([1.5, 1.5, .15]); TWIG = BARK * .38 # dark, or a crown is full of brown specks
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
NEEDLE = (np.array([[0, 0, 0], [-.10, .5, .03], [0, 1, 0], [.10, .5, .03]]), np.array([[0, 1, 2], [0, 2, 3]]))

# ---------- growing: limbs [(points, radii)], pads of leaves [(centre, radii)], all in shares of the height ----------
def curve(p, q, sag, wob, n=5): # a limb: rises first, then reaches out
    t = np.linspace(0, 1, n)[:, None]; m = np.array([.38, .38, .62 + sag]); a = p + (q - p) * m; c = (1 - t) ** 2 * p + 2 * t * (1 - t) * a + t * t * q
    return c + np.sin(t * np.pi) * R.normal(0, wob, (n, 3))
BROAD = dict( # W reach, lo..hi of the crown, n main limbs, pad size and how much it varies, flat = pad height / width, lean, r trunk, stems from one foot, side = one half reaches further, hang = length of weeping strands
    oak=dict(W=.44, lo=.15, hi=.82, n=9, pad=.128, mix=.35, flat=.60, lean=.04, r=.030, side=.25), oak2=dict(W=.38, lo=.20, hi=.90, n=8, pad=.112, mix=.45, flat=.66, lean=-.12, r=.024, side=-.60, snag=1),
    wide=dict(W=.45, lo=.44, hi=.76, n=9, pad=.112, mix=.40, flat=.44, lean=.05, r=.017, stems=3), pecan=dict(W=.27, lo=.10, hi=.88, n=12, pad=.106, mix=.40, flat=.74, lean=.02, r=.022, side=.15),
    pecan2=dict(W=.22, lo=.30, hi=.97, n=10, pad=.105, mix=.45, flat=.70, lean=.05, r=.015, stems=2), airy=dict(W=.17, lo=.20, hi=.96, n=15, pad=.068, mix=.35, flat=.75, lean=.03, r=.0085, stems=3),
    airy2=dict(W=.33, lo=.46, hi=.90, n=9, pad=.100, mix=.30, flat=.60, lean=-.05, r=.022, hang=.17))
def broad(k, near): # a broad tree: pads come in fours, the first of each four sits at the end of a limb
    if near: k = dict(k, pad=k['pad'] * .80, W=k['W'] * 1.08, hi=min(.96, k['hi'] + .08), n=min(k['n'], 9 if k['r'] > .01 else 13)) # to walk under: more sky between the clumps
    limbs, pads = [], []; W, hi, n, m = k['W'], k['hi'], k['n'], k.get('stems', 1); lo = max(k['lo'], .26) if near else k['lo']; t = np.linspace(0, 1, 7)[:, None]; stems = []
    for q in range(m): # stems part from one foot and end at their own heights
        b = q * TAU / m + .5; far_ = 0 if m == 1 else W * .42; top = np.array([k['lean'] + math.cos(b) * far_, math.sin(b) * far_ + U(-.02, .02), lo + (hi - lo) * (.74 - .17 * q)]); foot = np.array([math.cos(b), math.sin(b), 0]) * (0 if m == 1 else .018)
        tr = foot + (top - foot) * np.hstack([t ** 1.3, t ** 1.3, t]) + np.sin(t * 7 + U(0, 6)) * np.array([.012, .012, 0]) * t; tr[0, 2] = -.03; stems.append(tr); limbs.append((tr, k['r'] * np.array([1.9, 1.15, 1., .85, .68, .5, .3])))
    for i in range(n):
        tr = stems[i % m]; u = (i + .5) / n; a = i * 2.4 + U(-.45, .45); prof = math.sin(math.pi * (.20 + .74 * u ** .85)) ** .75; d = W * prof * U(.55, 1.05) * (1 + k.get('side', 0) * math.cos(a)); ze = lo + .05 + (hi - lo - .10) * u * (1 - .17 * (i % m)) + U(-.05, .05)
        f = .36 + .58 * u; s = np.array([np.interp(f, t[:, 0], tr[:, j]) for j in range(3)]); e = np.array([math.cos(a) * d + s[0], math.sin(a) * d + s[1], ze]); c = curve(s, e, .14, .008)
        r = k['r'] * (.74 - .28 * u); limbs.append((c, r * np.array([1, .82, .62, .40, .05]))); big = 1 + k['mix'] * U(-1, 1.2); z = k['pad'] * big * (1.12 - .3 * u); pads.append((e, np.array([z * U(.95, 1.3), z, z * k['flat']])))
        for j in range(3): # side limbs near the end of the limb: their pads and its own make one big clump, and between two limbs the sky and the wood show
            q = c[2 + j % 3]; b = a + (-1) ** j * U(.6, 1.2); g = q + np.array([math.cos(b), math.sin(b), U(-.15, .75)]) * min(W, .34) * U(.20, .50); limbs.append((curve(q, g, .1, .006, 4), r * np.array([.5, .36, .22, .03]))); z = k['pad'] * big * U(.34, .85); pads.append((g, np.array([z * U(.9, 1.4), z, z * k['flat'] * U(.8, 1.3)])))
    more = [] # what breaks the outline: weeping strands, vines, ivy on the stem, a dead limb, brush round the foot
    if k.get('hang'):
        for c, r in pads:
            for _ in range(2 if near else 4): L = k['hang'] * U(.45, 1.15); more.append((c + [U(-.9, .9) * r[0], U(-.9, .9) * r[1], -L * .8], np.array([.016, .016, L * .75])))
    else:
        for c, r in pads[:len(pads) // 2:3]: L = U(.03, .075); more.append((c + [U(-.7, .7) * r[0], U(-.7, .3) * r[1], -r[2] * .6 - L], np.array([.010, .010, L])))
    if k.get('snag'): q = stems[0][5]; limbs += [(curve(q, q + [.20, -.03, .34], -.1, .012), k['r'] * np.array([.42, .30, .2, .12, .02])), (curve(q + [.10, -.015, .16], q + [.24, -.02, .20], 0, .008, 4), k['r'] * np.array([.18, .12, .07, .01]))]
    if not near:
        for i in range(9 if k['r'] > .02 else 0): z = .02 + .032 * i; x = np.array([np.interp(z, stems[0][:, 2], stems[0][:, j]) for j in range(2)]); more.append((np.array([x[0] + U(-.018, .014), x[1] - k['r'] * .9, z]), np.array([.020, .010, .026]) * U(.6, 1.3)))
        for i in range(10): a = i * 2.4; d = .04 + .024 * i; z = U(.045, .100) * (1.15 - .06 * i); more.append((np.array([math.cos(a) * d, -.05 + math.sin(a) * d * .4, z * .55]), np.array([z * 1.25, z, z])))
    return limbs, pads, more
def grow(kind, near=False):
    limbs, pads, more = [], [], []
    if kind in BROAD: limbs, pads, more = broad(BROAD[kind], near)
    elif kind in ('spruce', 'spruce2'):
        limbs.append((np.array([[0, 0, -.03], [.004, 0, .3], [-.004, 0, .65], [0, 0, .99]]), .013 * np.array([1.7, 1, .6, .15]))); n, w0 = (56, .250) if near else (92, .215) if kind == 'spruce' else (66, .285)
        for i in range(n): # drooping boughs in ragged tiers
            u = (i / n) ** .9; z = min(.985, .07 + .91 * (u + .013 * math.sin(u * 60))); z = z * .35 + (.09 + round((z - .09) * 11) / 11) * .65 if near else z; a = i * 2.4 + U(-.5, .5); L = (w0 * (1 - u) ** .95 + .012) * U(.40, 1.30); d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([0, 0, z]); e = s + d * L + [0, 0, U(-.42, .02) * L]
            limbs.append((np.array([s, s + d * L * .5 + [0, 0, -.03 * L], e]), .0035 * np.array([1, .7, .2]))); pads.append((s, e))
    elif kind in ('cypress', 'poplar'):
        w0 = .075 if kind == 'cypress' else .110; tops = [(0, 0, 1.)] if kind == 'cypress' else [(0, 0, 1.), (.095, .02, .74), (-.085, -.02, .58)]; limbs.append((np.array([[0, 0, -.03], [.004, 0, .3], [0, 0, .9]]), .013 * np.array([1.4, 1, .2])))
        for i in range(30 if kind == 'cypress' else 48): # a poplar is three spires of unequal height
            u = i / 30 if kind == 'cypress' else (i // 3) / 16; tx, ty, th = tops[i % len(tops)]; a = i * 2.4; w = w0 * math.sin(math.pi * (.14 + .84 * u) ** .8) ** .8 + .008; z = w * U(.45, .95); pads.append((np.array([tx + math.cos(a) * w * .55, ty + math.sin(a) * w * .55, .05 + (.91 * u) * th]), np.array([z, z, z * 2.1])))
    else: # bushes: many low stems, uneven heads
        W, top, n, z0 = dict(bush=(.50, .46, 15, .13), bloom=(.46, .44, 14, .12), shrub=(.42, .84, 17, .12), scrub=(.52, .34, 16, .10))[kind]
        for i in range(n): a = i * 2.4; d = W * math.sqrt((i + .3) / n) * .82; z = z0 * U(.7, 1.3); c = np.array([math.cos(a) * d, math.sin(a) * d * .6, max(z * .5, top * (1 - .8 * (d / W) ** 2 if kind != 'shrub' else max(1 - abs(math.cos(a) * d - .13) / .34, .74 - abs(math.cos(a) * d + .19) / .40, .2)) * U(.45, 1.) - z * .5)]); pads.append((c, np.array([z, z, z * .85]))); limbs.append((np.array([[c[0] * .5, c[1] * .5, -.02], c * [.75, .75, .6], c]), [.005, .004, .002])); pads.append((np.array([c[0] * 1.05, c[1] - .05, z * .45]), np.array([z, z, z * .7]))); pads += [(c + np.array([U(-.8, .8), U(-.6, .3), U(.5, 1.)]) * z, np.array([z * .22, z * .22, z * U(.5, .9)])) for _ in range(3)]
    if 'spruce' not in kind: # nothing may touch the edge of its picture
        f = min(1, .455 / max(abs(c[0]) + r[0] for c, r in pads + more)); limbs = [(p * [f, f, 1], r) for p, r in limbs]; pads = [(c * [f, f, 1], r) for c, r in pads]; more = [(c * [f, f, 1], r) for c, r in more]
    return limbs, pads, more

def sheet(me, c, r, n, size, leaf=(LV, LF), jitter=.34, loose=.16, tuft=5, k0=1.): # tufts of leaves on the shell of a pad, turned out and up together: the top of a pad is lit, its underside stays in shade; a few loose ones outside it
    m = max(3, n // tuft); d = unit(R.normal(0, 1, (m, 3))); d = d[d[:, 2] > U(-1.0, .1, m)]; m = len(d); rr = np.where(U(0, 1, m) < loose, U(1., 1.12 + loose, m), U(.62, 1.04, m) ** .5); lump = 1 + .22 * np.sin(d[:, :1] * 6 + c[0] * 40) * np.sin(d[:, 2:] * 7 + c[1] * 50) + .12 * np.sin(d[:, 1:2] * 13)
    p = np.asarray(c) + d * r * rr[:, None] * lump; tone = k0 * U(.72, 1.10, m); k = np.repeat(np.arange(m), tuft); n = len(k)
    me.scatter(*leaf, p[k] + R.normal(0, .62 * size, (n, 3)), frames(unit(d[k] + [0, 0, .55]), jitter), U(.70, 1.35, n) * size, np.ones((n, 3)) * (tone[k] * U(.86, 1.10, n))[:, None])
def shape(leaf): return leaf[0], leaf[1], np.ones((len(leaf[0]), 3)) * np.linspace(.9, 1.06, len(leaf[0]))[:, None]
def heart(me, c, r, n, size): d = unit(R.normal(0, 1, (n, 3))); me.scatter(LV, LF, np.ones((5, 3)), np.asarray(c) + d * r * U(.1, .50, n)[:, None], frames(d, .6), np.full(n, size), np.full((n, 3), .30) * U(.6, 1.3, n)[:, None]) # near-black, closes the gaps
def bough(me, s, e, size, n=26, k0=1.): # a conifer bough: needles in a flat fan along both sides, tips hanging
    s, e = np.asarray(s), np.asarray(e); L = np.linalg.norm(e - s); f = unit(e - s); side = unit(np.cross(f, [0, 0, 1.])); t = U(.12, 1.04, n); q = R.choice([-1, 1], n); w = L * .42 * (1.08 - t) ** .7; x = U(0, 1, n)
    p = s + f * (t * L)[:, None] + side * (q * w * x)[:, None] + np.c_[np.zeros(n), np.zeros(n), -.28 * w * x + U(-.006, .006, n)]; d = unit(f + side * (q * U(.3, 1.1, n))[:, None] + np.c_[np.zeros(n), np.zeros(n), U(-.6, .15, n)])
    N = unit(np.cross(np.cross(d, [0, 0, 1.]), d) + R.normal(0, .25, (n, 3))); X = unit(np.cross(d, N)); me.scatter(*shape(NEEDLE), p, np.stack([X, d, np.cross(X, d)], -1), U(.7, 1.4, n) * size, np.ones((n, 3)) * k0 * (.45 + .6 * t * U(.7, 1.1, n))[:, None])

# ---------- light, not color ----------
SUN = (-.46, .16, .86)
def lit(sun=SUN, power=3.4, sky=.26, glow=.36): m = pl.stage(sun, power, ('#ffffff', sky), glow); bpy.data.lights['sun'].color = (1, 1, 1); bpy.data.lights['sun'].angle = .008; return m
def light(im, lo=.12, hi=.90): # sRGB picture to the three channels; hard steps between shade and sun
    c, a = im[..., :3], im[..., 3:]; r = np.maximum(c[..., 0], 1e-3); bark = np.clip(1.25 - c[..., 1] / r, 0, 1) * (c[..., 1] < r * .8); blossom = np.clip(1.2 - c[..., 2] / r, 0, 1) * (c[..., 2] < r * .75); L = np.clip((r - lo) / (hi - lo), 0, 1); L = L ** 1.25
    return np.dstack([L, L * (1 - bark), L * (1 - blossom), a])
def preview(A, path, hue=(1, 1, 1)): # what src/flora.js makes of it
    L = A[..., 0]; s = lambda a, b: step(a, b, L)[..., None]; K = [np.array(k) for k in ((.010, .034, .028), (.028, .105, .036), (.135, .270, .026), (.60, .72, .08))]
    c = K[0] + (K[1] - K[0]) * s(.03, .26); c = c + (K[2] - c) * s(.22, .46); c = c + (K[3] - c) * s(.42, .80); b = np.clip((A[..., 0] - A[..., 1]) / (L + .02), 0, 1)[..., None]; c = c * (1 - b) + b * (np.array([.015, .012, .022]) + np.array([.42, .29, .19]) * L[..., None])
    c = np.clip(c * hue, 0, 1) ** (1 / 2.2); a = (A[..., 3:] > .45); bg = np.array([.25, .50, .92]); pl.Image.fromarray((np.where(a, c, bg) * 255).astype('u1')).save(path, quality=92)

FAR = ('oak', 'oak2', 'wide', 'pecan', 'pecan2', 'airy', 'airy2', 'poplar', 'spruce', 'spruce2', 'cypress', 'grove', 'bush', 'bloom', 'shrub', 'scrub')
def masses(pads, sun): # light by the clump, not by the leaf: most of a crown is one dark mass, and the few clumps that nothing covers toward the sun stand bright
    C = np.array([c for c, _ in pads]); r_ = np.array([r for _, r in pads]); cover = np.array([sum(max(0, 1 - np.linalg.norm(np.cross(q - c, sun)) / (.9 * k[0] + .5 * r[0])) * k[0] for q, k in zip(C, r_) if (q - c) @ sun > .3 * r[0]) for c, r in zip(C, r_)])
    k = np.argsort(np.argsort(cover * U(.7, 1.3, len(C)) - .05 * (C[:, 2] - C[:, 2].min()))) / max(1, len(C) - 1); return np.where(k < .20, U(1.0, 1.16, len(C)), np.where(k < .42, U(.60, .78, len(C)), U(.34, .52, len(C))))
def stray(me, T, c, r, mid, s, size, k0): # thin twigs with a few small leaves that leave the outline
    for _ in range(3):
        d = unit(c - mid + R.normal(0, .10, 3) + [0, 0, .03]) * [1, .5, 1]; a = c + d * r * .7; e = a + d * U(.045, .115) + [0, 0, U(-.03, .03)]; e[2] = min(e[2], .945 + .02 * _); q = curve(a, e, .1, .006, 5); me.tube(T(q), np.linspace(.0026, .0008, 5) * s, 4, TWIG)
        for j in range(2, 5): sheet(me, T(q[j]), np.array([.013, .013, .010]) * s, 12, size, shape((LV, LF)), .5, .5, 2, k0)
def tree(me, kind, at=(0, 0, 0), s=1.): # leaves counted per pad area; every size in shares of the tree height
    limbs, pads, more = grow(kind); at = np.asarray(at, float); T = lambda p: np.asarray(p) * s + at
    for p, r in limbs: me.tube(T(p), np.asarray(r) * s, 8, BARK)
    airy = kind == 'airy'; low = kind in ('bush', 'bloom', 'shrub', 'scrub'); z = dict(oak=.0135, oak2=.0145, wide=.012, pecan=.0145, pecan2=.0125, airy=.012, airy2=.0105).get(kind, .017 if low else .013); con = 'spruce' in kind; K = None if con else masses(pads, unit(np.array(SUN))); mid = None if con else np.mean([c for c, _ in pads], 0)
    for i, (c, r) in enumerate(pads):
        if con: bough(me, T(c), T(r), (.013 + .026 * min(1, np.linalg.norm(np.subtract(r, c)) / .12)) * s, 105, U(.9, 1.1) if U(0, 1) < .3 else U(.42, .68)); continue
        area = (r[0] * max(r[2], r[0] * .7)); sheet(me, T(c), r * s, int(area * (44000 if airy else 58000 if low else 105000 if kind in ('poplar', 'cypress') else 78000)), z * s, shape((LV, LF)), loose=.30 if low else .16, k0=K[i])
        if kind in BROAD and i % 2 == 0: stray(me, T, c, r, mid, s, z * s, max(K[i], .6))
        if not airy and r[0] > (.035 if low else .02 if kind in ('poplar', 'cypress') else .07): heart(me, T(c), r * s, int(area * 14000), .021 * s)
        if kind == 'bloom': n = 16; d = unit(R.normal(0, 1, (n, 3)) * [1, 1, .8] + [0, -.5, .3]); me.scatter(LV * [1.8, .9, 1], LF, np.ones((5, 3)), T(c) + d * r * 1.05 * s, frames(d, .2), U(.022, .036, n) * s, np.tile(BLOOM, (n, 1)))
    for c, r in more: sheet(me, T(c), r * s, int((r[0] + .012) * (r[2] + .012) * 60000), .012 * s, shape((LV, LF)), loose=.10, k0=U(.45, .85))
    if 'spruce' in kind: [heart(me, T([0, 0, .14 + .8 * q]), np.array([.10, .10, .10]) * (1.02 - q) * s, 46, .032 * s) for q in np.linspace(0, .9, 10)]
def far():
    cells = []
    for kind in FAR:
        mat = lit(); me = Mesh()
        if kind == 'grove': [tree(me, k, a, s) for k, a, s in (('pecan', (-.20, .1, 0), .92), ('oak', (.17, 0, 0), .56), ('airy', (.02, .12, 0), .74), ('scrub', (-.10, -.2, 0), .42), ('shrub', (.33, -.2, 0), .30))]
        else: tree(me, kind)
        cells.append(light(pl.shot(me, mat, 512, 1.06, (0, 1, -.05), (0, 0, .50)))); print(kind, flush=True)
    pl.save(cells, 4, 'trees', 84); preview(np.vstack([np.hstack(cells[i:i + 4]) for i in range(0, 16, 4)]), os.environ.get('PREVIEW', '/tmp') + '/trees.jpg')

def crown(): # for the woods that stand open: the far pictures again, with one closed tree of four round heads in the place of the group (cell 11). far first
    me = Mesh(); s = .95; T = lambda p: np.asarray(p) * s; mat = lit(); heads = [((.0, .03, .775), (.185, .17, .165)), ((-.215, 0, .575), (.195, .17, .150)), ((.225, .02, .545), (.190, .17, .150)), ((.015, -.06, .500), (.235, .17, .170)), ((-.03, .0, .335), (.235, .16, .105))]
    me.tube(T([[0, 0, -.03], [.006, 0, .15], [-.004, 0, .35], [0, 0, .7]]), .030 * np.array([1.5, 1, .8, .3]), 8, BARK)
    for c, r in heads:
        c, r = np.array(c), np.array(r); sheet(me, T(c), r * s, 4200, .0145, shape((LV, LF)), loose=.05, k0=.50); heart(me, T(c), r * s, 420, .030)
        for i in range(13): # small heads over the large one: lit on the sunny shoulder, dark below, so each of the four reads as a ball
            d = unit(R.normal(0, 1, 3) * [1, .6, 1] + [0, -.45, .15]); q = r[0] * U(.30, .44); sheet(me, T(c + d * r * .80), np.array([q, q, q * .8]) * s, int(q * q * 62000), .0145, shape((LV, LF)), loose=.10, k0=float(np.clip(.60 + .52 * (d @ unit(np.array(SUN))) + U(-.10, .10), .30, 1.14)))
    for i in range(10): a = i * 2.4; d = .04 + .024 * i; z = U(.045, .100) * (1.15 - .06 * i); sheet(me, T([math.cos(a) * d, -.05 + math.sin(a) * d * .4, z * .55]), np.array([z * 1.25, z, z]) * s, int(z * z * 60000), .012, shape((LV, LF)), k0=U(.45, .85))
    A = np.asarray(pl.Image.open(os.path.join(pl.ROOT, 'bake', 'trees.webp')).convert('RGBA')).astype('f') / 255; A = A.copy(); A[1024:1536, 1536:] = pl.bleed(light(pl.shot(me, mat, 512, 1.06, (0, 1, -.05), (0, 0, .50)))); pl.put(A, 'trees-open', 84)

def leaf():
    cells = []; S = 2.3 # metres across a picture whose clump reaches about 1 m
    for k in range(3): # clumps: a bough that forks into eight or nine heads of leaves, each lit on top; wood and sky between them, single leaves round the rim
        mat = lit(); me = Mesh(); n = 9; foot = np.array([U(-.2, .2), .35, -.42])
        for i in range(n):
            a = i * 2.4 + k; d = .76 * math.sqrt((i + .25) / n); q = U(.21, .31) * (1.15 - .40 * d); c = np.array([math.cos(a) * d * 1.12, U(-.30, .25) - .2 * (i < 3), math.sin(a) * d * .86 + .04]); m = curve(foot, c, .1, .03, 7); me.tube(m, np.linspace(.034, .008, 7), 5, TWIG)
            sheet(me, c, np.array([q * 1.15, q, q * .74]), 560, .060, shape((OV, OF)), .36, .26, k0=U(.95, 1.12) if math.sin(a - .5) * d > .40 else U(.45, .72)); heart(me, c + [0, .06, -.05], np.array([q, q * .8, q * .5]), 9, .13)
            for h in range(3): b = a + U(-1, 1); e = c + np.array([math.cos(b), 0, math.sin(b) * .8]) * q * U(1.1, 1.45); me.tube(curve(c, e, .06, .02, 4), [.010, .007, .005, .003], 4, TWIG); sheet(me, e, np.array([.09, .08, .07]), 26, .056, shape((OV, OF)), .5, .5, 2)
        cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0))))
    y, x = np.mgrid[0:512, 0:512] / 512; w = x + .035 * np.sin(y * TAU * 2 + x * 12) + .02 * np.sin(y * TAU * 5 + x * 31); r = np.abs(np.sin(w * TAU * 4)) ** .5 * (.66 + .34 * np.abs(np.sin(y * TAU * 5 + np.floor(w * 8) * 2.3 + np.sin(x * 20))) ** .6)
    n = pl.Image.fromarray((R.uniform(0, 255, (64, 64))).astype('u1')).resize((512, 512), 3); r = np.clip(r * .85 + (np.asarray(n) / 255. - .5) * .30, .04, 1); cells.append(np.dstack([r, r * 0, r, np.ones_like(r)]))
    for k in range(3): # loose sprays: twigs with single leaves and sky between them
        mat = lit(); me = Mesh()
        for i in range(15):
            a = i * TAU / 15 + U(-.25, .25); L = U(.60, 1.04); s = np.array([math.cos(a + 2.2) * .30, U(0, .3), math.sin(a + 2.2) * .24]); e = np.array([math.cos(a) * L, U(-.3, .3), math.sin(a) * L * .86]); c = curve(s, e, .08, .03, 9); me.tube(c, np.linspace(.011, .003, 9), 4, TWIG)
            for j in range(44): # leaves in tufts along the twig
                p = c[min(8, 1 + j // 5)] + U(-.07, .07, 3); D = unit(unit(e - s) + R.normal(0, .8, 3)); N = unit(np.array([0, -.45, .8]) + R.normal(0, .55, 3)); X = unit(np.cross(D, N))
                for h in range(2): me.scatter(*shape((OV, OF)), (p + D * .05 * h + U(-.03, .03, 3))[None], np.stack([X, D, np.cross(X, D)], -1)[None], np.array([U(.036, .070)]), np.full((1, 3), U(.40, 1.12)))
        cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0))))
    mat = lit(); me = Mesh() # conifer: hanging boughs, one behind the other
    for i in range(30): # rows of boughs, the upper ones behind
        row = i // 10; x = (i % 10 + .5) / 5 - 1; s = np.array([x * .42, .35 - .3 * row, .62 - .42 * row - .30 * abs(x) + U(-.14, .14)]); e = np.array([x * U(.6, 1.08), s[1] - .3, s[2] - .16 - .22 * abs(x) + U(-.22, .10)]); me.tube([s, (s + e) / 2 + [0, 0, .04], e], [.006, .004, .002], 4, BARK); bough(me, s, e, .13, 200); bough(me, (s + e) / 2, e + [0, 0, -.1], .13, 90)
    cells.append(light(pl.shot(me, mat, 512, S, (0, 1, -.05), (0, 0, 0)))); pl.save(cells, 4, 'leaf', 86); preview(np.vstack([np.hstack(cells[:4]), np.hstack(cells[4:])]), os.environ.get('PREVIEW', '/tmp') + '/leaf.jpg')

NEAR = dict(oak=10, wide=9, pecan=11, airy=9, spruce=12)
def near(kind, H):
    me = Mesh(); limbs, pads, more = grow(kind, True); sun = unit(np.array([-.35, -.4, .85])); con = kind == 'spruce'
    if con: pads = [((s + 2 * e) / 3, np.array([1, 1, .6]) * max(.022, np.linalg.norm(e - s) * .50)) for s, e in pads] + [(np.array([0, 0, .97]), np.array([.03, .03, .05]))]
    heads = [] if con else [c for c, r in pads[::4]]; pads += more; B = [(np.asarray(c) * H, np.asarray(r) * H) for c, r in pads]; mid = np.mean([c for c, _ in B], 0)
    def seen(p): # how much sun reaches p through the pads
        T = np.zeros(len(p))
        for c, r in B: o, d = (p - c) / r, sun / r; A, b, C = d @ d, (o @ d), (o * o).sum(1) - 1; D = np.maximum(b * b - A * C, 0) ** .5; T += np.maximum((-b + D) / A, 0) - np.maximum((-b - D) / A, 0)
        return np.exp(-T / (.09 * H))
    rows = [i for i, (p, r) in enumerate(limbs) if not (con and i)]
    for i in rows:
        # the bark is mirrored round the limb; the fold lies on a corner: between two corners one side would show a single line of it, drawn out into bands
        p, r = limbs[i]; P = np.asarray(p) * H; n = 7 if i == 0 else 5 if r[0] > .006 else 3; k = len(me.v); me.tube(P, np.asarray(r) * H, n, (1, 1, 1), lambda T, X_: np.stack([(3 + .03 + .94 * np.abs(np.round(X_ * n) * 2 / (n + 1) - 1)) / 4, .52 + .46 * np.abs((T * (.9 if i == 0 else .6)) % 2 - 1)], -1))
        v, N = me.v[k], me.n[k]; l = np.clip(.30 + .52 * np.clip(N @ sun * .7 + .3, 0, 1) * (.25 + .75 * seen(v + N * .05)), .05, 1); me.c[k] = np.c_[l, l * 0, l * 0]
    def quad(c, z, l, cell): u, v = cell % 4, cell // 4; q = U(0, 1); me.add(np.repeat(c[None], 4, 0), np.array([[0, 1, 2, 3]]), np.array([[np.clip(l * e, 0, 1), z / 4, q] for e in (.35, .35, 1.45, 1.45)]), (np.array([[.015, .015], [.985, .015], [.985, .985], [.015, .985]]) + [u, 1 - v]) / [4, 2])
    order = sorted(B, key=lambda b: -np.linalg.norm(b[0] - mid)) # outside first: it hides the inside
    for c, r in order:
        out = unit(c - mid); l = .12 + .72 * seen((c + sun * r[0] * .8)[None])[0] + .22 * (out @ sun)
        if con: quad(c, r[0] * U(1.0, 1.5), l * U(.95, 1.55), 7); continue
        if r[2] > 2 * r[0]: quad(c, r[2] * U(.8, 1.1), l * .9, 4 + int(R.integers(3))); continue # a strand or a vine: one hanging spray
        head = kind != 'airy' and any(np.allclose(c, e * H) for e in heads) # one full clump at the end of each limb, loose sprays on its side twigs: sky between them
        if head: quad(c, r[0] * 1.30, l, int(R.integers(3)))
        for j in range(3 if kind == 'airy' else 2 if head else 1): d = unit(R.normal(0, 1, 3) * [1, 1, .6] + out * 1.1 + [0, 0, .25]); quad(c + d * r * U(.45, .90), r[0] * U(.95, 1.35), l + .10 + .18 * (d @ sun), 4 + int(R.integers(3))) # loose sprays break the rim
    return me
def glb():
    pl.stage(); mat = bpy.data.materials.new('tree')
    for k, H in NEAR.items():
        m = near(k, H); o = m.obj(k); o.data.materials.append(mat); o.data.normals_split_custom_set_from_vertices(np.concatenate(m.n).tolist()); print(k, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
    for o in bpy.data.objects: o.select_set(o.type == 'MESH')
    p = os.path.join(pl.ROOT, 'models', 'trees.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_yup=True); print('trees.glb', os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    for k in sys.argv[1:] or ['far', 'leaf', 'glb']: globals()[k]()
