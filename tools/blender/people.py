"""Models, paints and exports the summer people (src/people.js draws and walks them).

  python tools/blender/people.py public      (needs the bpy module; about three minutes)

Writes public/models/people.glb (one skinned mesh for each adult: 'hat', 'pack', 'bob', 'bun') and public/bake/people.webp, which
all share: color, and in alpha the drawn light (above .75 a ridge that catches the sun, below it a fold or a covered place).

Game space: +z is where the person looks, +y up, origin on the ground between the feet, metres; +x is the person's left.
Each part is a soft shape (surface nets on a distance field, then reduced) or a loft (skirt, hat). Folds are one function per cloth: it moves
the surface and paints the relief, so the two agree. Every texel is painted from its place in 3D, so no seam shows.
"""
import sys, os, math, time, json, struct
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT, SIZE = sys.argv[1], 1792
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:4.0f}s]', *a, flush=True)
A3 = lambda *v: np.array(v, float)
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])

# ---------------------------------------------------------------- the rig, the same for all three
D = A3(math.sin(.62), -math.cos(.62), 0)                       # the arms hang a little out while they are modelled
SH, UP, LOW = A3(.128, 1.360, -.018), .265, .235
JOINT = dict(hips=A3(0, .93, 0), spine=A3(0, 1.06, -.005), chest=A3(0, 1.2, -.01), neck=A3(0, 1.43, -.022), head=A3(0, 1.51, -.005), hair0=A3(0, 1.58, -.07), hair1=A3(0, 1.40, -.11),
             arm=SH, fore=SH + D * UP, hand=SH + D * (UP + LOW), thigh=A3(.088, .90, 0), shin=A3(.086, .49, .012), foot=A3(.084, .085, -.02), toe=A3(.088, .03, .078))
BONES, HEAD = [], []
for k, p in JOINT.items():
    if k in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'):
        for s, n in ((-1, 'R'), (1, 'L')): BONES.append(k + n); HEAD.append(p * (s, 1, 1))
    else: BONES.append(k); HEAD.append(p)
SK = 6                                                          # skirt panels, clockwise from the front
for i in range(SK): a = 2 * math.pi * i / SK; BONES.append(f'skirt{i}'); HEAD.append(A3(math.sin(a) * .11, 1.03, math.cos(a) * .09))
B = {n: i for i, n in enumerate(BONES)}

# ---------------------------------------------------------------- shapes
def ell(P, c, r, pitch=0):
    d = P - A3(*c); r = A3(*r)
    if pitch: ca, sa = math.cos(pitch), math.sin(pitch); d = np.stack([d[:, 0], d[:, 1] * ca - d[:, 2] * sa, d[:, 1] * sa + d[:, 2] * ca], 1)
    k0 = np.sqrt(((d / r) ** 2).sum(1)); k1 = np.sqrt(((d / r ** 2) ** 2).sum(1)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(P, a, b, ra, rb):
    a, b = A3(*a), A3(*b); ba = b - a; h = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1); return np.sqrt(((P - a - h[:, None] * ba) ** 2).sum(1)) - (ra + (rb - ra) * h)
def box(P, c, h, r): q = np.abs(P - A3(*c)) - (A3(*h) - r); return np.sqrt((np.maximum(q, 0) ** 2).sum(1)) + np.minimum(q.max(1), 0) - r
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def melt(k, *d):
    o = d[0]
    for e in d[1:]: o = smin(o, e, k)
    return o
def mir(P): return np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)
def hash3(I): return np.modf(np.abs(np.sin(I[:, 0] * 127.1 + I[:, 1] * 311.7 + I[:, 2] * 74.7) * 43758.5453))[0]
def noise(P):
    I = np.floor(P); f = P - I; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + hash3(I + (a, b, c)) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def ridge(P): n = noise(P + 17.3); return 1 - 2 * np.minimum(1, np.abs(2 * n - 1) * 2.2) ** .8        # -1 on wide calm cloth, +1 along thin crests
def arm_at(P): Q = mir(P) - SH; t = Q @ D; return t, Q - t[:, None] * D                               # metres down the arm, and across it

def legcloth(P):
    y = P[:, 1]; q = mir(P); th = np.arctan2(q[:, 0] - .088, q[:, 2])
    drop = ridge(np.stack([th * 1.5 + y * 2.4, y * 4.2, th * 0 + np.sign(P[:, 0]) * 9], 1)); knee = ridge(np.stack([y * 22 + th * 1.4, th * .8, np.sign(P[:, 0]) * 5], 1)) * (np.exp(-((y - .50) / .07) ** 2) + np.exp(-((y - .22) / .06) ** 2) + .8 * np.exp(-((y - .86) / .05) ** 2))
    return np.clip(drop * .22 + knee * .55, -1, 1)

def drawn(P, L):         # folds as an artist sets them: a dark wedge that thins out, with a light crest along one side
    h = np.zeros(len(P))
    for x0, y0, x1, y1, bend, wd in L:
        a, d = A3(x0, y0), A3(x1 - x0, y1 - y0); ln = math.hypot(*d); d = d / ln; Q = P[:, :2] - a; t = Q @ d / ln; o = Q[:, 0] * d[1] - Q[:, 1] * d[0] + bend * 4 * t * (1 - t); k = 1.55 * wd * np.clip(1.08 - t, 0, 1) ** .7 * sm(t, -.06, .10) * (t < 1.08) + 1e-5; u = o / k
        h += -1.45 * sm(u, -.60, .60) * (1 - sm(u, .45, 1.9)) * sm(k, .001, .006) + .60 * np.exp(-((u + .60) / .50) ** 2) * (k > .001)
    return np.clip(h, -1.5, 1)
# ---------------------------------------------------------------- weights
def W(P, **k):
    w = np.zeros((len(P), len(BONES)))
    for n, v in k.items(): w[:, B[n]] = v
    return w
def ramp(P, t, names, cuts, soft):     # along t: the first bone, then each next one after its cut
    w = np.zeros((len(P), len(BONES))); left = np.ones(len(P))
    for n, c in zip(names[::-1], [*cuts[::-1], None]):
        v = left * (sm(t, c - soft, c + soft) if c is not None else 1); w[:, B[n]] += v; left = left - v
    return w
trunk_w = lambda P: ramp(P, P[:, 1], ['hips', 'spine', 'chest', 'neck'], [1.05, 1.18, 1.44], .06)
neck_w = lambda P: ramp(P, P[:, 1], ['chest', 'neck', 'head'], [1.415, 1.50], .025)
def pair(P, f): L = f('L'); R = f('R'); s = .006 + .016 * sm(P[:, 1], .74, .84); l = sm(P[:, 0] / s, -1, 1)[:, None]; return L * l + R * (1 - l)
arm_w = lambda P: pair(P, lambda s: ramp(P, arm_at(P)[0], ['arm' + s, 'fore' + s, 'hand' + s], [UP, UP + LOW], .032))
leg_w = lambda P: pair(P, lambda s: ramp(P, -P[:, 1], ['thigh' + s, 'shin' + s], [-.49], .05))
foot_w = lambda P: pair(P, lambda s: ramp(P, P[:, 2] + 0 * P[:, 1], ['foot' + s, 'toe' + s], [.078], .02))
def shin_foot(P): f = sm(.115 - P[:, 1], -.015, .015)[:, None]; return leg_w(P) * (1 - f) + foot_w(P) * f

# ---------------------------------------------------------------- surface nets (as in dogs.py) and Blender helpers
def grad(f, P, e=.002): G = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1); return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)
def surface(f, lo, hi, vox):
    lo, hi = A3(*lo), A3(*hi); n = np.ceil((hi - lo) / vox / 4).astype(int) * 4 + 1; cn = (n - 1) // 4 + 1; gi = lambda k_, v: np.stack(np.meshgrid(*[np.arange(k) for k in k_], indexing='ij'), -1).reshape(-1, 3) * v + lo
    E = f(gi(cn, vox * 4)).reshape(cn).repeat(4, 0).repeat(4, 1).repeat(4, 2)[2:, 2:, 2:]; E = np.pad(E, [(0, max(0, k - s)) for k, s in zip(n, E.shape)], mode='edge')[:n[0], :n[1], :n[2]].copy()
    near = np.abs(E) < vox * 10; E[near] = f(np.argwhere(near) * vox + lo); ins = E < 0; cor = np.array([[i, j, k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]); c = n - 1
    cnt = sum(ins[a:a + c[0], b:b + c[1], e:e + c[2]].astype(int) for a, b, e in cor); cells = np.argwhere((cnt > 0) & (cnt < 8)); acc, w = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for i in range(8):
        for ax in range(3):
            if cor[i][ax]: continue
            q = cor[i].copy(); q[ax] = 1; a, b = cells + cor[i], cells + q; da, db = E[tuple(a.T)], E[tuple(b.T)]; m = (da < 0) != (db < 0); t = np.where(m, da / np.where(m, da - db, 1), 0); pt = a.astype(float); pt[:, ax] += t; acc[m] += pt[m]; w[m] += 1
    V = acc / w[:, None] * vox + lo; ID = -np.ones(c, int); ID[tuple(cells.T)] = np.arange(len(cells)); Q = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; e, eu, ev = np.eye(3, dtype=int)[[ax, u, v]]; a = ins[:n[0] - e[0], :n[1] - e[1], :n[2] - e[2]]; b = ins[e[0]:, e[1]:, e[2]:]
        for flip in (0, 1):
            X = np.argwhere((~a & b) if flip else (a & ~b)); X = X[(X[:, u] > 0) & (X[:, v] > 0) & (X[:, u] < c[u]) & (X[:, v] < c[v])]; q = [ID[tuple((X - o).T)] for o in (eu + ev, ev, 0 * eu, eu)]; Q.append(np.stack(q[::-1] if flip else q, 1))
    return V, np.concatenate(Q)
toB = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
toR = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(V, F): me = bpy.data.meshes.new('p'); me.from_pydata(toB(np.asarray(V, float)).tolist(), [], [list(map(int, q)) for q in F]); me.update(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); return o
def verts(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return toR(a.reshape(-1, 3))
def tris(o): me = o.data; me.calc_loop_triangles(); a = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def only(*os):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active = os[0]
def apply(o, kind, **kw):
    md = o.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(md, k, v)
    only(o); bpy.ops.object.modifier_apply(modifier='m')
def norms(V, T):
    N = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for i in range(3): np.add.at(N, T[:, i], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

PARTS = []      # dict(who, V, T, N, w, paint, tint, flap, skin, lock, big); lock: along, across, chance and wind phase of a lock of hair
def keep(who, V, T, N, w, paint, tint=0, flap=None, big=1., skin=0, lock=None): PARTS.append(dict(who=who, V=V, T=T, N=N, w=w(V), paint=paint, tint=tint, flap=flap(V) if flap else np.zeros(len(V)), big=big, skin=skin, lock=lock))
def soft(who, f, lo, hi, vox, count, w, paint, calm=None, smooth=1, **k):      # calm: the same shape without folds, for the normals
    V, Q = surface(f, lo, hi, vox); V = V - np.clip(f(V), -vox * .4, vox * .4)[:, None] * grad(f, V); o = mesh(V, Q); apply(o, 'SMOOTH', factor=.5, iterations=smooth); apply(o, 'DECIMATE', ratio=count / (2 * len(Q)))
    V, T = verts(o), tris(o); keep(who, V, T, grad(calm or f, V, .010 if calm else .006), w, paint, **k); e = np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); log(who, 'part', len(T), 'open edges', int((np.unique(e, axis=0, return_counts=True)[1] == 1).sum()))
def outward(V, T): C = V - V.mean(0); return T if (np.cross(C[T[:, 0]], C[T[:, 1]]) * C[T[:, 2]]).sum() > 0 else T[:, ::-1]
def loft(who, P, w, paint, **k):          # rows x cols of points, closed round
    n, m = P.shape[:2]; I = np.arange(n * m).reshape(n, m); r = lambda i: np.roll(i, -1, 1); a, b, c, d = I[:-1], r(I)[:-1], r(I)[1:], I[1:]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); V = P.reshape(-1, 3); T = outward(V, T); keep(who, V, T, norms(V, T), w, paint, **k); log(who, 'loft', len(T))

# ---------------------------------------------------------------- paint: returns color and drawn light h (-1 fold ... +1 crest)
def flat(P, c): return np.broadcast_to(hexc(c), (len(P), 3)).copy()
def over(c, d, m): return c + (hexc(d) - c) * np.clip(m, 0, 1)[:, None]
def line(d, w): return 1 - sm(np.abs(d), w * .5, w * 1.2)
def skin_paint(tone, blush):
    def f(P, N):
        c = flat(P, tone); t, _ = arm_at(P); c = over(c, blush, .5 * np.exp(-((t - UP) / .03) ** 2) * (P[:, 1] > 1) + .55 * np.exp(-((P[:, 1] - .49) / .035) ** 2) * sm(N[:, 2], 0, .8) + .30 * sm(t, UP + LOW + .11, UP + LOW + .16))
        _, q = arm_at(P); a = np.arctan2(q[:, 2], q[:, 0]); m = mir(P); y = P[:, 1]; b = np.arctan2(P[:, 2], m[:, 0] - .086)          # one large soft plane of shade: inside and behind the arm and the leg, and right under a sleeve or a hem
        arm = sm(-np.cos(a - .5) + .16 * np.sin(t * 17), -.10, .55); leg = np.maximum(sm(-np.cos(b - .7) + .20 * np.sin(y * 19), -.05, .55), sm(y, .50, .60))
        return c, np.where(y > .70, np.where(np.abs(P[:, 0]) > .13, -1.1 * arm, 0), -1.1 * leg)
    return f
def face_paint(tone, blush, iris, brow, lash, eye_=1., long=1., grown=0, brim=0):     # drawn, not modelled: large calm eyes, a tick for the nose, a small mouth; each line tapers
    def f(P, N):
        c = flat(P, tone); x, y, z = np.abs(P[:, 0]), unstretch(P, long)[:, 1], P[:, 2]; s = np.sign(P[:, 0]); front = (N[:, 2] > .05) & (z > .03); deep = hexc(tone) * (.80, .60, .58); dark = '#%02x%02x%02x' % tuple(int(v * 255) for v in deep)
        edge = 1.5225 + .80 * np.maximum(0, x - .020) + .0004 * np.sin(x * 900); beard = (sm(edge + .004 - y, -.004, .030) * (z > -.03) * (1 - (np.hypot(x / .0125, (y - 1.5262) / .0042) < 1)) * (1 - sm(x, .060, .078)) + .8 * sm(y, 1.5298, 1.5322) * (1 - sm(y, 1.5352 - x * .12, 1.5384 - x * .12)) * (x > .0012) * (x < .021) * (z > .05)) * sm(y, 1.478, 1.506) if grown == 1 else 0 * x; c = over(c, blush, (.34 if grown == 1 else .56) * np.exp(-(((x - .043) / .019) ** 2 + ((y - 1.5480) / .0095) ** 2)) * front); c = over(c, '#fff1dc', .34 * np.exp(-(((x - .046) / .012) ** 2 + ((y - 1.5590) / .0050) ** 2)) * front)
        side_ = P[:, 0]; c = over(c, dark, .38 * front * np.exp(-(((side_ + .0030) / .0050) ** 2 + ((y - 1.5478) / .0026) ** 2))); c = over(c, dark, .50 * front * (1 - sm(np.abs(side_ + .0018 - (y - 1.5490) * .5) / .0030 + np.abs(y - 1.5480) / .0020, .5, 1.3)))      # the nose: a soft shade under the tip, light down the bridge
        c = over(c, blush, .22 * front * np.exp(-((x / .0070) ** 2 + ((y - 1.5530) / .0060) ** 2))); c = over(c, '#fff6ea', front * (.30 * np.exp(-(((side_ - .0010) / .0024) ** 2 + ((y - 1.5680) / .0100) ** 2)) + .55 * np.exp(-(((side_ - .0012) / .0018) ** 2 + ((y - 1.5560) / .0024) ** 2))))
        ex, y0 = (x - .0335) / (.0192 * eye_), (y - 1.5770) / eye_; arch = lambda e: np.sqrt(np.clip(1 - np.abs(e * .97 + .06) ** 2.6, 0, 1)); top = .0142 * arch(ex) + .0012 * ex; low = -.0112 * np.sqrt(np.clip(1 - np.abs(ex * .98 - .04) ** 2.3, 0, 1)) + .0008 * ex; eye = sm(y0 - low, -.0004, .0004) * (1 - sm(y0 - top, -.0004, .0004)) * (np.abs(ex) < 1) * front
        c = over(c, '#fbf9f8', eye); c = over(c, '#b7b4cf', .9 * eye * sm(y0 - top + .0058, 0, .0024)); ix, iy = (x - .0325) / (.0122 * eye_), (y0 - .0012) / .0148; r = np.hypot(ix, iy); I = eye * (1 - sm(r, .93, 1.02))
        c = over(c, iris[0], I); c = over(c, iris[1], I * sm(-iy, -.10, .60) * (1 - sm(r, .78, .90))); c = over(c, '#ffe9c8', .66 * I * np.exp(-((r - .60) / .15) ** 2) * sm(-iy, .15, .55)); c = over(c, '#1a1016', .70 * I * sm(r, .74, .93)); c = over(c, '#1a1016', I * (1 - sm(np.hypot(ix, iy), .36, .44))); c = over(c, '#1a1016', .75 * I * sm(iy, .20, .55)); glint = np.hypot((ix * s + .36) / .30, (iy - .40) / .26); c = over(c, '#ffffff', eye * (1 - sm(glint, .80, 1.05))); c = over(c, '#fff0dc', .85 * eye * (1 - sm(np.hypot((ix * s - .38) / .17, (iy + .50) / .14), .75, 1.1)))
        lid = y0 - top; e1 = np.clip(ex, 0, 1.2); reach_ = sm(ex, -1.02, -.6) * (1 - sm(ex, 1.10, 1.20)); lift = .0085 * np.clip(ex - .8, 0, 1); c = over(c, lash, front * reach_ * sm(lid - lift, -.0014, -.0006) * (1 - sm(lid - lift, .0029 + .0024 * e1, .0038 + .0026 * e1)))
        c = over(c, lash, .7 * front * (ex > -.1) * (ex < .95) * line(y0 - low, .0013)); c = over(c, dark, .75 * front * (np.abs(ex + .05) < .80) * line(y0 - top - .0066, .0008))      # lower lid, crease
        if grown: c = over(c, dark, .45 * front * line(P[:, 0] + .0075 - (1.578 - y) * .06, .0016) * sm(y, 1.553, 1.557) * (1 - sm(y, 1.572, 1.584))); c = over(c, dark, .30 * front * line(x - .0225 - (1.549 - y) * .35, .0012) * sm(y, 1.530, 1.536) * (1 - sm(y, 1.545, 1.551)) * (grown > 1))      # bridge of the nose; a line beside the mouth
        c = over(c, brow, .95 * line(y - 1.6120 + .004 * (grown > 0) + (x - .030) ** 2 * 10, .0030 * (1 + .5 * (grown == 1)) * (1 - sm(x, .030, .050) * .7)) * (x > .0170) * (x < .0480) * front)
        c = over(c, dark, .42 * front * np.exp(-((x / .0085) ** 2 + ((y - 1.5165) / .0022) ** 2))); throat = np.hypot(x, z + .020); c = over(c, dark, .45 * (throat < .064) * sm(1.516 - y, 0, .006) * sm(y - 1.464 - .35 * x, 0, .005) * sm(z, -.05, -.01))      # shade under the lip; the head's shade on the neck, one plane with a clear lower edge
        mw = .0118 * (1 + .15 * (grown > 0)); mt = y - 1.5262 - x ** 2 * 26; mb = .0050 * np.clip(1 - (x / (mw * .86)) ** 2, 0, 1); c = over(c, '#c4605a', front * (x < mw) * (mt < 0) * sm(mt + mb, 0, .0005)); c = over(c, '#e0807a', .40 * front * np.exp(-((x / (mw * .62)) ** 2 + ((mt + .0062) / .0028) ** 2))); c = over(c, '#8a3a38', .80 * line(mt, .0019 * (1 - .5 * x / mw)) * (1 - sm(x, mw * .85, mw * 1.05)) * front); c = over(c, dark, .30 * front * (x < .004) * line(y - 1.5165, .0010))      # a small open smile
        c = over(c, '#a98078', .34 * np.clip(beard, 0, 1)); c = over(c, blush, .35 * (x > .073)); hl = 1.671 - .088 * np.clip((x - .028) / .047, 0, 1) ** 1.6 + .005 * noise(np.stack([P[:, 0] * 260 + 40, 0 * x, 0 * x], 1)); c = over(c, '#c0b5a9', (grown == 2) * sm(y - hl, -.010, .008) * (z > -.03)); zig = np.abs(np.mod(P[:, 0] / .017 + .3, 1) - .5) * .014; veil = (grown != 2) * sm(y - (1.604 - zig if not brim else 1.599 - .16 * P[:, 0]), 0, .0006) * (z > .02); return c, .30 * front * (1 - veil) - 1.7 * veil - 1.0 * np.exp(-((y - 1.480) / .024) ** 2) * sm(z, -.06, 0) * (1 - sm(z, .045, .075))
    return f

# ---------------------------------------------------------------- pieces the three have in common
TORSO = lambda q, wide=1., g=0.: melt(.085, ell(q, (0, 1.275, -.005), (.122 * wide + g, .165, .094 + g)), ell(q, (0, 1.06, 0), (.100 * (1 + (wide - 1) * 1.6) + g, .15, .080 + g)), cap(q, (0, 1.370, -.02), SH * (.78, .990, 1), .048 + g * .4, .034 + g * .4), cap(q, (0, 1.440, -.024), SH * (.80, 1, 1) + (0, -.004, 0), .032 + g * .4, .034 + g * .4))
SKIRTED = lambda q: melt(.07, ell(q, (0, .90, -.012), (.146, .13, .110)), ell(q, (0, 1.02, 0), (.106, .09, .088)))
def arm_f(r=1.): return lambda P: (lambda q: melt(.03, cap(q, SH, SH + D * UP, .045 * r, .036 * r), cap(q, SH + D * (UP - .01), SH + D * (UP + LOW * .45), .037 * r, .036 * r), cap(q, SH + D * (UP + LOW * .4), SH + D * (UP + LOW + .01), .036 * r, .0245 * r)))(mir(P))
def hand_f(r=1.):
    O = SH + D * (UP + LOW); X, Z = A3(-D[1], D[0], 0), A3(0, 0, 1)          # the back of the hand looks out (X), the thumb lies in front (Z), fingers curl in
    at = lambda a, x, z: O + (D * a - X * x + Z * z) * r
    def f(P):
        q = mir(P); L = q - O; loc = np.stack([L @ X, L @ D, L @ Z], 1); w = .0215 + .0165 * sm(loc[:, 1], -.004, .060 * r); palm = (np.abs(loc[:, 0] / (.0140 * r)) ** 2.4 + np.abs((loc[:, 1] - .048 * r) / (.048 * r)) ** 2.8 + np.abs((loc[:, 2] - .001) / (w * r)) ** 2.8) ** (1 / 2.5); d = melt(.012, cap(q, at(-.035, 0, 0), at(.030, 0, 0), .0246 * r, .0200 * r), (palm - 1) * .0140 * r)
        for z, l, c in ((.0270, .066, .004), (.0092, .076, .001), (-.0088, .070, .003), (-.0258, .054, .008)): k = at(.080, .002, z); m = at(.090 + l * .45, .007 + c, z * 1.22); d = smin(smin(d, cap(q, k, m, .0094 * r, .0082 * r), .003), cap(q, m, at(.090 + l * .97, .022 + c * 1.6, z * 1.46), .0082 * r, .0060 * r), .002)      # they lie close together, a little bent, the middle one longest
        return smin(d, smin(cap(q, at(.016, .004, .020), at(.054, .012, .049), .0145 * r, .0118 * r), cap(q, at(.054, .012, .049), at(.090, .018, .057), .0108 * r, .0080 * r), .005), .014)
    return f
def hand_paint(p, r=1.):      # a soft dark line where two fingers meet, a crease over each knuckle
    O = SH + D * (UP + LOW); X, Z = A3(-D[1], D[0], 0), A3(0, 0, 1)
    def f(P, N):
        c, h = p(P, N); loc = (mir(P) - O) / r; y, z = loc @ D, loc @ Z; g = 1 + .46 * sm(y, .080, .150); k = sm(y, .070, .086)
        gap = k * np.max([line(z - m * g, .0021) for m in (.0181, .0002, -.0173)], 0); fold = .5 * sm(np.abs(z), .040, .030) * np.max([line(y - q, .0016) for q in (.084, .118)], 0) * (N @ X < 0)
        return over(c, '#a8543f', np.clip(.62 * gap + .30 * fold, 0, 1)), h - .55 * gap - .3 * fold
    return f
def limbs(who, tone, blush, r=1., arms=True, upto=.62, from_=0., legs=True):
    p = skin_paint(tone, blush); f = arm_f(r)
    soft(who, lambda P: np.maximum(f(P), from_ - arm_at(P)[0]), (-.50, .88, -.08), (.50, 1.45, .06), .005, 560, arm_w, p, skin=1); soft(who, hand_f(max(.9, r)), (-.60, .74, -.09), (.60, 1.02, .09), .0024, 1500, arm_w, hand_paint(p, max(.9, r)), skin=1, big=1.4)
    if legs: soft(who, lambda P: (lambda q: np.maximum(melt(.03, cap(q, (.088, .90, 0), (.087, .50, .008), .074 * r, .046 * r), ell(q, (.086, .487, .018), (.039 * r, .05, .039 * r)), cap(q, (.086, .47, .002), (.085, .33, -.012), .042 * r, .046 * r), cap(q, (.085, .34, -.012), (.084, .09, -.02), .045 * r, .027 * r)), np.maximum(q[:, 1] - upto, .075 - q[:, 1])))(mir(P)), (-.2, .05, -.12), (.2, .66, .12), .0055, 400, leg_w, p, skin=1)
def unstretch(P, k): y = P[:, 1]; return np.stack([P[:, 0], np.where(y < 1.577, 1.577 + np.maximum(y - 1.577, -.095 * k) / k + np.minimum(0, y - 1.577 + .095 * k), y), P[:, 2]], 1)      # a longer face: everything from the eyes to the chin is k times as tall
HEADF = lambda w=1.: lambda P: (lambda q: melt(.010, melt(.030, ell(q, (0, 1.618, -.012), (.076, .088, .093)), ell(q, (0, 1.566, .020), (.0545 * w, .070, .060)), ell(q, (0, 1.504, .058), (.0125 * w, .013, .016)), ell(q, (.030, 1.553, .038), (.0215 * w, .030, .033))), ell(q, (.074, 1.572, -.012), (.009, .025, .015)), cap(q, (0, 1.572, .080), (0, 1.5535, .0905), .0030, .0042), cap(q, (0, 1.38, -.026), (0, 1.52, -.018), .040 * w, .0345 * w), ell(q, (0, 1.385, -.024), (.062, .034, .048))))(mir(P))
CALM = lambda P: melt(.02, ell(P, (0, 1.585, -.010), (.080, .115, .098)), cap(P, (0, 1.38, -.024), (0, 1.50, -.014), .041, .037))      # the face is lit as one round form: no patches round nose and mouth
def head(who, tone, blush, iris, brow, lash='#231518', w=1., eye_=1., long=1., grown=0, jaw=0, brim=0): soft(who, lambda P: smin(HEADF(w)(unstretch(P, long)), melt(.02, cap(unstretch(mir(P), long), (.046, 1.548, .004), (.012, 1.507, .052), .012, .0135)) + (0 if jaw else 1), .014), (-.11, 1.38, -.13), (.11, 1.73, .13), .0036, 900, neck_w, face_paint(tone, blush, iris, brow, lash, eye_, long, grown, brim), calm=CALM, skin=1, big=2.6)
def feet(who, paint, count=440, fat=1.):
    def f(P):
        q = mir(P) - A3(.086, 0, 0); q = q - np.stack([.10 * q[:, 2] * 1, 0 * q[:, 2], 0 * q[:, 2]], 1)     # toes point a little out
        sole = box(q, (0, .0165, .036), (.041 * fat, .0165, .132), .016); sole = np.maximum(sole, np.hypot(q[:, 0] / 1., np.maximum(q[:, 2] - .09, 0) * .62) - .041 * fat)
        up = melt(.03, ell(q, (0, .045, -.040), (.034 * fat, .042, .052)), cap(q, (0, .046, -.02), (0, .036, .108), .037 * fat, .027 * fat), cap(q, (0, .06, -.026), (0, .115, -.022), .036 * fat, .037 * fat)); return np.maximum(smin(sole, up, .008), np.maximum(-q[:, 1], q[:, 1] - .125))
    soft(who, f, (-.2, -.02, -.13), (.2, .14, .20), .0042, count, shin_foot, paint)
def sneaker(main, lace='#fbfbf8', sole='#fdfcf6', sock='#ffffff'):
    def f(P, N):
        x, y, z = np.abs(P[:, 0]) - .086 - .1 * P[:, 2], P[:, 1], P[:, 2]; c = flat(P, main); c = over(c, sock, sm(y - .092, 0, .002)); c = over(c, sole, sm(.104 + y * .25 - z, 0, .002) * 0 + sm(z - .118 + y * .3, 0, .002)); c = over(c, lace, (np.abs(x) < .017) * (z > .0) * (z < .10) * sm(np.sin((z + y) * 300), .1, .4)); low = sm(.031 - y, 0, .001); c = over(c, sole, low); c = over(c, main, low * line(y - .021, .003)); c = over(c, '#8d8f9c', sm(.006 - y, 0, .001)); return c, -.7 * line(y - .034, .004) - .5 * line(y - .095, .005)
    return f

CROWN, SKULL = A3(0, 1.632, -.018), A3(.085, .092, .098)
def off(P):          # out of head, neck, shoulders and hanging arms
    for _ in range(6):
        f = lambda X: (lambda q: np.minimum(np.minimum(ell(X, (0, 1.618, -.014), (.081, .092, .096)), cap(q, (0, 1.40, -.024), (0, 1.53, -.012), .048, .046)), np.minimum(TORSO(q, 1.03, .022), cap(q, SH, SH + A3(.05, -.24, 0), .082, .078))))(mir(X)); P = P + np.maximum(0, .016 - f(P))[:, None] * grad(f, P, .006)
    return P
def flow(rng, n, a, e, long, wind, back, wd, r=1.02, curl=.3, jit=.5, m=10):
    """n locks between the azimuths a (degrees from the face, + is the person's left): over the skull between the heights e, then `long` metres on the wind (to the left and back)."""
    out = []
    for i in range(n):
        az = math.radians(a[0] + (a[1] - a[0]) * (i + .5 + jit * (rng.random() - .5)) / n); e0, e1 = math.radians(e[0] + rng.uniform(-6, 6)), math.radians(e[1] + rng.uniform(-9, 9)); P = []
        for t in np.linspace(0, 1, 5): h = e0 + (e1 - e0) * t; P.append(CROWN + A3(math.sin(az) * math.cos(h), math.sin(h), math.cos(az) * math.cos(h)) * SKULL * (r - .05 * (1 - t)))
        go = (P[-1] - P[-2]) / np.linalg.norm(P[-1] - P[-2]); L = long * rng.uniform(.72, 1.12); gust = .95 + .30 * math.sin(az * 3 + 1) + rng.uniform(-.12, .12); aim = A3(wind * gust, -1, -back * gust); aim /= np.linalg.norm(aim); ph = az * 1.6 + rng.uniform(-.4, .4); side = A3(math.cos(az), 0, -math.sin(az))
        for k in range(m): u = (k + 1) / m; v = go * (1 - u ** .6) + aim * u ** .6 + side * curl * math.sin(u * 3.2 + ph) * u + A3(0, .4 * curl * u * u, 0); P.append(P[-1] + v / np.linalg.norm(v) * L / m)
        P = np.array(P); P[2:] = off(P[2:])
        for _ in range(4):
            for _ in range(4): P[4:-1] = (P[3:-2] + 2 * P[4:-1] + P[5:]) / 4; P[-1] = 2 * P[-2] - P[-3]
            P[3:] = off(P[3:])
        out.append((P, wd * rng.uniform(.8, 1.2), (math.degrees(az) % 360) / 360 * .8 + .1 + rng.uniform(-.05, .05)))
    return out
def loose(rng, n, a, e, long, wd=.0100, wind=1.1, back=.4): return flow(rng, n, a, e, long, wind, back, wd, 1.06, .6, 1.)          # a few strands that leave the head and move on their own; never thinner than a pixel, or they break into dots
def hair(who, L, w, paint, big=.85):          # each lock: a tapering blade with three sides, lit as part of one round head of hair
    Vs, Ts, Ns, As, Fs = [], [], [], [], []; rng = np.random.default_rng(5)
    for P, wd, phase in L:
        P = np.asarray(P, float); k = len(P); t = np.linspace(0, 1, k); tn = np.gradient(P, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); ra = P - (CROWN - (0, .02, 0)); ra = ra * (1, .35, 1); ra /= np.linalg.norm(ra, axis=1, keepdims=True); sd = np.cross(tn, ra); sd /= np.linalg.norm(sd, axis=1, keepdims=True); up = np.cross(sd, tn); wi = (wd * np.minimum(1, .34 + 2.6 * t) * 1.10 * (1 - t ** (3.4 if wd > .014 else 5.)) ** .8 + .0004)[:, None]
        G = np.stack([P + sd * wi, P + up * wi * (.30 if wd > .014 else 1.), P - sd * wi], 1); I = np.arange(k * 3).reshape(k, 3); q = np.roll(I, -1, 1); T = np.concatenate([np.stack([I[:-1], q[:-1], q[1:]], -1).reshape(-1, 3), np.stack([I[:-1], q[1:], I[1:]], -1).reshape(-1, 3)]); V = G.reshape(-1, 3); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); mid = np.repeat(P - up * wi * .05, 3, 0)
        if (fn * (V[T].mean(1) - mid[T[:, 0]])).sum() < 0: T = T[:, ::-1]
        N = np.repeat(ra, 3, 0) + .45 * np.stack([sd, 0 * sd, -sd], 1).reshape(-1, 3); Ts.append(T + sum(map(len, Vs))); Vs.append(V); Ns.append(N / np.linalg.norm(N, axis=1, keepdims=True)); As.append(np.stack([np.repeat(t * (.3 if who == 'bun' and phase == .1 else 1), 3), np.tile([1., 0, -1], k), np.full(3 * k, rng.random()), np.full(3 * k, phase)], 1)); Fs.append(np.repeat(np.clip((t - .42) / .58, 0, 1) ** 1.6 * min(1, np.linalg.norm(P[-1] - P[4]) / (.30 if wd > .005 else .12)), 3))
    F = np.concatenate(Fs); keep(who, np.concatenate(Vs), np.concatenate(Ts), np.concatenate(Ns), w, paint, flap=lambda V: F, lock=np.concatenate(As), big=big); log(who, 'locks', len(L), sum(map(len, Ts)))
def lock_paint(dark, mid, light, top, gap=1.):      # one calm mass: fine hairs along each lock, a soft dark where locks part, and one soft band of sheen round the head
    def f(P, N, A):
        t, c_, r = A[:, 0], np.abs(A[:, 1]), A[:, 2]; s = noise(np.stack([A[:, 1] * 3.2 + r * 40, t * .8, r * 90], 1)); c = flat(P, mid); c = over(c, dark, gap * (.30 * (r < .4) + .62 * sm(c_, .70, 1.) * (1 - .6 * sm(t, .4, .8)))); c = over(c, light, .10 * sm(s, .55, .80))
        return c, np.clip(-.75 * gap * sm(c_, .66, 1.) + .34 * (r - .5) + .25 * sm(.30 - t, 0, .3), -1.2, 1)
    return f
def cap_paint(dark, light=-.5): return lambda P, N: (flat(P, dark), 0 * P[:, 0] + light)
def scalp(who, dark, low, light=-.5, front=.052): soft(who, lambda P: np.maximum(ell(P, (0, 1.624, -.018), (.082, .091, .094)), np.maximum(low - P[:, 1], P[:, 2] - front - 1.2 * np.maximum(P[:, 1] - 1.655, 0))), (-.1, 1.5, -.13), (.1, 1.73, .1), .005, 220, lambda P: W(P, head=1), cap_paint(dark, light), big=.5)
def fringe(rng, xs, y, sweep, wd=.0175, z=.094):          # pointed locks over the brow
    out = []
    for i, x in enumerate(xs): e = y + rng.uniform(-.006, .006) - .30 * abs(x) * (abs(x) > .045); P = np.array([(x * .35, 1.716, .016), (x * .70, 1.702, .049), (x * .95, 1.674, .073 - abs(x) * .22), (x * 1.08 + sweep * .3, 1.643, z - .003 - abs(x) * .40), (x * 1.14 + sweep * .7, (1.643 + e) / 2, z - abs(x) * .46), (x * 1.16 + sweep * 1.1, e, z - .003 - abs(x) * .50)]); out.append((P, wd * rng.uniform(.85, 1.2), .1))
    return out

OPEN = lambda a, vee: vee * np.exp(-(a / .42) ** 2)          # an open collar: the ring widens in front, so it runs down on the chest
lining = lambda P, N, c: over(c, '#ffdcc2', .8 * (P[:, 1] > 1.28) * (np.hypot(P[:, 0], P[:, 2] + .01) < .090) * (N[:, 0] * P[:, 0] + N[:, 2] * (P[:, 2] + .01) < 0))      # inside the neck of a shirt: light that comes through the cloth and off the skin, not grey
def collar(who, body, r, z, up, flare, thick, color, at=.012, vee=0.):          # a clean band round the neck; it covers the cut edge of the cloth, so neck, collar and shoulder make one line
    a = np.linspace(0, 2 * math.pi, 32, endpoint=False); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); y = np.full(32, 1.47); ring = r; r = np.full(32, r) + OPEN(np.arctan2(np.sin(a), np.cos(a)), vee); radial = lambda e: d * (r + e)[..., None]
    for _ in range(140): y = np.where(body(radial(at) + np.stack([0 * a, y, 0 * a + z], 1)) > 0, y - .001, y)
    F = np.fft.rfft(y); F[4 + 4 * (vee > 0):] = 0; y = np.fft.irfft(F, 32); row = lambda e, h: radial(e) + np.stack([0 * a, y + h, 0 * a + z], 1)
    loft(who, np.array([row(at + thick, -.010), row(at + thick, .001), row(at + thick * .7 + flare, up * .8), row(at + flare, up), row(at - thick * .6 + flare, up * .85), row(at - thick, -.020)]), trunk_w, lambda P, N: (over(flat(P, color), '#ffd9ba', .7 * (np.hypot(P[:, 0], P[:, 2] - z) < ring + OPEN(np.arctan2(P[:, 0], P[:, 2] - z), vee) + .002)), np.full(len(P), .15)), tint=who in ('hat', 'pack', 'bob'))

# ================================================================ 1. 'hat': straw hat, white blouse, long sky-blue skirt, shoulder bag, sandals
SK1, BL1 = '#fbdac2', '#f09a90'
ROUND = A3(-.024, -.022, 0)              # a sleeve begins inside and below the joint: the shoulder slopes and rounds off, it is no box corner
sleeve = lambda P: sm(arm_at(P)[0], -.02, .05) * (1 - sm(np.linalg.norm(arm_at(P)[1], axis=1), .075, .10))
def chest_skin(who, tone, blush): soft(who, lambda P: np.maximum(TORSO(mir(P), 1, .001), np.maximum(np.maximum(1.27 - P[:, 1], P[:, 1] - 1.42), .02 - P[:, 2])), (-.09, 1.25, 0), (.09, 1.44, .13), .006, 130, trunk_w, skin_paint(tone, blush), skin=1)
def split(P):          # arm or trunk: over the shoulder the arm begins at the joint, under it only past the armpit, so a raised arm draws no wing out of the side
    q = mir(P); t = arm_at(P)[0]; p = (q - SH) @ A3(-D[1], D[0], 0); a = (sm(t - .080 * sm(-p, -.040, .045), -.050, .050) * (1 - sm(-p - .055 - .08 * t, 0, .034)))[:, None]; return trunk_w(P) * (1 - a) + arm_w(P) * a
def placed(front, back, rings=((.060, 1.3), (.130, 1.0))):          # a few large folds, each set by hand; on a sleeve they start in the armpit and the bend and run out toward the front
    def f(P):
        s = sleeve(P); t, q = arm_at(P); a = np.arctan2(q[:, 2], q[:, 0]); body = np.where(P[:, 2] < 0, drawn(P, back), drawn(P, front)); arm = sum(-k * np.exp(-((t - c - .018 * np.sin(a + i)) / .0085) ** 2) + .5 * k * np.exp(-((t - c - .020 - .018 * np.sin(a + i)) / .010) ** 2) for i, (c, k) in enumerate(rings)); return body * (1 - s) + arm * sm(-np.cos(a), -.35, .60) * s
    return f
def planes(P):          # one large calm shade with a drawn edge: under the arms and along the inside of the sleeve
    s = sleeve(P); t, q = arm_at(P); a = np.arctan2(q[:, 2], q[:, 0]); x, y = np.abs(P[:, 0]), P[:, 1]
    return -.62 * (1 - s) * sm(x - .098 - .016 * np.sin(y * 31 + 4 * np.sign(P[:, 0])) + .10 * np.maximum(0, y - 1.18), -.016, .024) * sm(1.285 - y, 0, .03) - .60 * s * sm(-np.cos(a) + .18 * np.sin(t * 22 + a), .10, .60)
def wash(c, P, cool, warm): return over(over(c, cool, .42 * sm(1.27 - P[:, 1], 0, .26)), warm, .45 * sm(P[:, 1], 1.30, 1.42))      # a cloth is never one flat color: warmer at the shoulders, cooler below
fold1 = placed(((-.115, 1.310, -.010, 1.110, .014, .046), (.120, 1.280, .050, 1.050, -.012, .042), (-.085, 1.020, -.040, 1.120, .010, .032)),
               ((-.115, 1.320, -.020, 1.110, -.014, .046), (.115, 1.280, .045, 1.060, .012, .042)))
def blouse(P, folds=.0050):
    q = mir(P); t, a = arm_at(P); arm = np.maximum(melt(.03, cap(q, SH + ROUND, SH + D * .10, .042, .057), cap(q, SH + D * .10, SH + D * .20, .058, .052)), t - .205); cuff = np.maximum(np.linalg.norm(a, axis=1) - .0495, np.abs(t - .205) - .016)
    puff = ell(q, (0, 1.075, 0), (.138, .045, .104)); d = melt(.03, np.minimum(melt(.050, TORSO(q, 1, .012), arm), smin(arm, cuff, .006)), puff); d = np.maximum(d, 1.0 - q[:, 1])
    neck = np.sqrt(q[:, 0] ** 2 + (P[:, 2] + .008) ** 2) - .062 - OPEN(np.arctan2(P[:, 0], P[:, 2] + .008), .024); return np.maximum(d, -np.maximum(neck, 1.300 - P[:, 1])) - folds * fold1(P) * sm(P[:, 1], 1.00, 1.04)
def blouse_paint(P, N):
    h = fold1(P) + planes(P); c = wash(flat(P, '#fbf8f0'), P, '#e4e9f7', '#fffaf0'); t, _ = arm_at(P); s = sleeve(P) > .5; c = over(c, '#dfe3ee', .8 * line(t - .188, .003) * s); h = h - 1.2 * line(t - .187, .005) * s; front = N[:, 2] > .3; x = P[:, 0]; h = h - .8 * line(x - .013, .003) * front * (P[:, 1] > 1.05); c = over(c, '#c9b48e', front * (np.hypot(x, np.mod(P[:, 1], .062) - .031) < .0055)); return lining(P, N, c), h
soft('hat', blouse, (-.36, .98, -.16), (.36, 1.48, .16), .0055, 1900, lambda P: split(P), blouse_paint, calm=lambda P: blouse(P, 0), tint=1, flap=lambda P: .55 * sm(1.34 - P[:, 1], 0, .14) * sm(P[:, 1], 1.01, 1.10) * (1 - .5 * sleeve(P)))
collar('hat', lambda P: blouse(P, 0), .062, -.008, .024, -.004, .005, '#fffaf0', .006, .024); chest_skin('hat', SK1, BL1)
def skirt_pt(t, a):                 # t: 0 waist, 1 hem
    k = t ** .85; u = a * 9 + 1.2 * np.sin(a * 2 + .7) + .6 * t; wave = (.75 + .25 * np.sin(a * 4 + 1)) * np.sin(u + .55 * np.sin(u)); r = 1 + .12 * sm(t, .05, 1) * wave; y = 1.055 - .625 * t - .02 * t * np.sin(a * 3 + 1) + .035 * t ** 2 * np.sin(a - .4)
    return np.stack([np.sin(a) * (.116 + .185 * k) * r + .105 * t ** 2 * (1 + .5 * np.sin(a) + .25 * np.sin(a * 3)), y, np.cos(a) * (.090 + .170 * k) * r - .050 * t ** 2 - .012 * np.exp(-((t - .22) / .16) ** 2) * 0], -1), wave
aa = np.linspace(0, 2 * math.pi, 60, endpoint=False); rows = [skirt_pt(t, aa)[0] for t in (0, .05, .055, .16, .32, .50, .68, .85, 1.)]; rows[0] = rows[0] * (1.02, 1, 1.02); rows[1] = rows[1] * (1.03, 1, 1.03); rows += [rows[-1].mean(0) + (rows[-1] - rows[-1].mean(0)) * (.975, 1, .975) + (0, .006, 0)] + [(lambda q: q.mean(0) + (q - q.mean(0)) * (.90, 1, .90))(skirt_pt(t, aa)[0]) for t in (.8, .5)]
def skirt_w(P):
    t = sm(1.05 - P[:, 1], .03, .22); a = np.arctan2(P[:, 0] / 1.1, P[:, 2]) / (2 * math.pi) * SK; w = np.zeros((len(P), len(BONES)))
    for i in range(SK): d = np.abs((a - i + SK / 2) % SK - SK / 2); w[:, B[f'skirt{i}']] = t * sm(1 - d, 0, 1)
    w[:, B['hips']] = 1 - w.sum(1); return w
def skirt_paint(P, N):
    t = np.clip((1.055 - P[:, 1]) / .625, 0, 1.05); a = np.arctan2(P[:, 0] - .105 * t ** 2, (P[:, 2] + .05 * t ** 2) * 1.13); w = skirt_pt(t, a)[1]; fine = ridge(np.stack([np.sin(a) * 9, np.cos(a) * 9, t * 1.5], 1)) * (.35 + .5 * np.exp(-(t / .25) ** 2)); inside = (N * np.stack([np.sin(a), 0 * a, np.cos(a)], 1)).sum(1) < -.05
    c = flat(P, '#8fbdec'); c = over(c, '#a4ccf3', .6 * sm(w, .45, .60)); c = over(c, '#79a8e2', .8 * sm(-w, .30, .42)); c = over(c, '#f4f7fb', .85 * line(t - .945, .009)); c = over(c, '#79a5dc', 1. * (t < .052)); c = over(c, '#5f86c6', .6 * inside); return c, np.where(inside, -1.2, np.clip(np.where(w > 0, w * .8, w * 1.4) + fine * .25, -1.3, 1) - 1.1 * line(t - .056, .008))
loft('hat', np.array(rows), skirt_w, skirt_paint, flap=lambda P: sm(1.0 - P[:, 1], .15, .6), big=1.3)
limbs('hat', SK1, BL1, .82, from_=.15, upto=.66); head('hat', SK1, BL1, ('#4a2a1c', '#a8683a'), '#5a3626', brim=1)
rng = np.random.default_rng(3); HAIR1 = ('#3a2019', '#5f3626', '#d09a6c')     # long hair: down the back and over one shoulder, the ends carried off to the left
L1 = flow(rng, 9, (56, 294), (62, -4), .43, .12, .14, .058, 1.00, .10, .25) + flow(rng, 8, (62, 280), (50, -2), .47, .34, .26, .056, 1.045, .22, .3) + flow(rng, 7, (62, 250), (42, 4), .51, .78, .40, .046, 1.085, .32, .4) + flow(rng, 4, (74, 215), (32, 0), .54, 1.05, .46, .032, 1.10, .3, .5)
L1 += flow(rng, 2, (54, 74), (50, -8), .20, .10, -.02, .020, 1.03, .15) + flow(rng, 2, (-74, -54), (50, -8), .22, .04, -.02, .021, 1.03, .15) + loose(rng, 2, (60, 230), (40, 0), .44, .0150) + fringe(rng, (-.058, -.036, -.013, .012, .036, .060), 1.597, .010, .0195) + fringe(rng, (-.024, .024), 1.588, .018, .0085)
hair_w = lambda P: ramp(P, -P[:, 1], ['head', 'hair0', 'hair1'], [-1.53, -1.36], .05)
scalp('hat', HAIR1[0], 1.53); hair('hat', L1, hair_w, lock_paint(*HAIR1, 1.602))
prof = [(.086, 1.655, 0), (.120, 1.650, .3), (.215, 1.628, 1), (.2215, 1.6305, 1), (.215, 1.636, 1), (.150, 1.654, .5), (.103, 1.668, 0), (.098, 1.692, 0), (.0935, 1.722, 0), (.080, 1.748, 0), (.048, 1.760, 0), (.004, 1.757, 0)]
ab = np.linspace(0, 2 * math.pi, 28, endpoint=False); HAT = np.array([np.stack([np.sin(ab) * r, y + e * (.016 * np.sin(ab * 2 + .8) + .010 * np.sin(ab * 3) - .012 * np.cos(ab)), np.cos(ab) * r * 1.10 - .012], 1) for r, y, e in prof]); c_, s_ = math.cos(-.10), math.sin(-.10); Y, Z = HAT[..., 1] - 1.65, HAT[..., 2]; HAT[..., 1], HAT[..., 2] = 1.65 + Y * c_ - Z * s_, Y * s_ + Z * c_
def hat_paint(P, N):
    Y, Z = P[:, 1] - 1.65, P[:, 2]; y, z = 1.65 + Y * c_ + Z * s_, (-Y * s_ + Z * c_ + .012) / 1.10; r, a = np.hypot(P[:, 0], z), np.arctan2(P[:, 0], z); u = np.where(r > .101, r, .101 + (y - 1.668)); under = N[:, 1] < -.2
    ring = np.sin(u * 2 * math.pi / .0115); plait = np.sin(a * 58 + np.floor(u / .0115) * 2.1); c = flat(P, '#f0c878'); c = over(c, '#d9a556', .75 * sm(-ring, .2, .9)); c = over(c, '#fbe3a4', .7 * sm(plait * (ring > -.2), .3, .9)); c = over(c, '#c98f4b', .35 * under); rib = (r < .1045) * (y > 1.665) * (1 - sm(y, 1.697, 1.6985)); c = over(c, '#34508f', rib); return c, np.where(under, -.9, .15 * ring - 1.0 * line(y - 1.700, .004) * (r < .11))
loft('hat', HAT, lambda P: W(P, head=1), hat_paint)
def sandal(P, N):
    x, y, z = np.abs(P[:, 0]) - .086 - .1 * P[:, 2], P[:, 1], P[:, 2]; c = flat(P, SK1); st = np.maximum(line(z - .062 + np.abs(x) * .25, .010), np.maximum(line(y - .084, .0065), (z < -.02) * line(z + .055 + (y - .05) * .1, .009))); c = over(c, '#6b4433', st); c = over(c, '#8a5b41', sm(.029 - y, 0, .001)); c = over(c, '#4c3128', sm(.010 - y, 0, .001)); return c, -.8 * line(y - .031, .004)
feet('hat', sandal, fat=.94)
BAG = (-.172, .93, -.062)
bag = lambda P: smin(box(P, BAG, (.030, .062, .082), .022), box(P, (BAG[0] - .010, BAG[1] + .018, BAG[2]), (.030, .044, .084), .020), .004)
def bag_paint(P, N): y, z = P[:, 1] - BAG[1], P[:, 2] - BAG[2]; c = flat(P, '#c98d55'); c = over(c, '#7a4a2e', line(y + .024, .004) * (np.abs(z) < .085)); c = over(c, '#f6dc9a', np.hypot(y + .018, z) < .009); return c, .5 * sm(y, .02, .05) - 1. * line(y + .028, .004)
soft('hat', bag, (-.23, .84, -.17), (-.11, 1.02, .04), .005, 200, lambda P: W(P, hips=1), bag_paint)
def strap(who, pts, wide, thick, w, color, body, lift=.004):  # a band laid on the cloth under it
    P = np.array(pts, float); t = np.linspace(0, len(P) - 1, 13); P = np.stack([np.interp(t, np.arange(len(P)), P[:, i]) for i in range(3)], 1); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    for _ in range(12): P = P + (np.clip(lift - body(P), -.03, .03) * .8)[:, None] * grad(body, P, .01)
    up = grad(body, P, .02); tn = np.gradient(P, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); sd = np.cross(tn, up); sd /= np.linalg.norm(sd, axis=1, keepdims=True)
    loft(who, np.stack([P + sd * wide + up * -.004, P + sd * wide * .9 + up * thick, P - sd * wide * .9 + up * thick, P - sd * wide + up * -.004], 1), w, lambda P, N: (flat(P, color), 0 * P[:, 0]))
under1 = lambda P: melt(.04, blouse(P), SKIRTED(mir(P)))
for z in (1, -1): strap('hat', [(-.150, .985, BAG[2] + z * .055), (-.100, 1.09, z * .085), (0, 1.21, z * .11), (.075, 1.33, z * .085), (.098, 1.42, z * .018)], .0085, .005, trunk_w, '#8a5836', under1, .013)

# ================================================================ 2. 'pack': blue T-shirt, khaki shorts, backpack, short black hair, trainers
SK2, BL2 = '#f0c3a4', '#df9080'
fold2 = placed(((-.140, 1.290, -.020, 1.060, .014, .048), (.138, 1.260, .050, 1.010, -.014, .046), (-.095, 1.060, -.050, .905, .012, .036)),
               ((-.135, 1.300, -.020, 1.060, -.014, .048), (.135, 1.260, .045, 1.000, .014, .046)))
def tee(P, folds=.0055):          # cut straight: it hangs from chest and shoulder blades, wider at the hem, with short wide sleeves
    q = mir(P); t, a = arm_at(P); y = P[:, 1]; k = [.88, 1.06, 1.20, 1.32]; rx, rz = np.interp(y, k, [.166, .152, .150, .146]), np.interp(y, k, [.125, .110, .109, .100]); tube = (((q[:, 0] / rx) ** 2.4 + np.abs((P[:, 2] + .004) / rz) ** 2.4) ** (1 / 2.4) - 1) * rz
    low = melt(.035, np.maximum(tube, y - 1.30), TORSO(q, 1.06, .012)); arm = np.maximum(cap(q, SH + (-.036, -.030, 0), SH + D * .21 + (.012, .009, 0), .042, .064), t - .185); d = np.maximum(melt(.045, low, arm), .895 + .006 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 3) - y); neck = np.hypot(q[:, 0], P[:, 2] + .014) - .066
    d = np.maximum(d, -np.maximum(neck, 1.395 - y)) - folds * fold2(P) * (.25 + .75 * sm(y, .90, 1.0)); return np.maximum(d, -np.maximum(low + .020, y - .93))
def sewn(P, N, h, c):          # what makes it a garment: seam at the shoulder, turned hems, a ribbed collar, dark inside the sleeve
    t, a = arm_at(P); s = sleeve(P) > .5; y = P[:, 1]; rim = np.hypot(P[:, 0], P[:, 2] + .014); seam = line(np.abs(P[:, 0]) - .128 - .10 * (1.40 - y), .0035) * (y > 1.27) * (y < 1.41); inside = s * (t > .172) * sm((N * np.stack([np.sign(P[:, 0]) * D[0], 0 * y + D[1], 0 * y], 1)).sum(1), .60, .80)
    rib = (rim < .080) * (y > 1.375); c = c * (1 - .16 * line(t - .166, .0022) * s - .16 * line(y - .918, .0022) - .20 * seam - .10 * rib)[:, None]; c = c * (1 - .45 * inside)[:, None]; return c, h - .55 * line(t - .166, .003) * s - .45 * line(y - .918, .003) - .60 * seam - .8 * inside - .6 * line(rim - .081, .003) * (y > 1.375)
def tee_paint(P, N):
    c = wash(flat(P, '#5f9fd6'), P, '#4f8bcf', '#7db9e4'); band = line(P[:, 1] - 1.235, .030); c = over(c, '#fbf7ee', sm(band, .4, .6) * (np.abs(P[:, 0]) < .110)); return sewn(P, N, fold2(P) + planes(P), c)
soft('pack', tee, (-.38, .86, -.18), (.38, 1.46, .18), .0055, 1900, lambda P: split(P), tee_paint, calm=lambda P: tee(P, 0), tint=1, flap=lambda P: sm(1.14 - P[:, 1], 0, .24) * .8)
collar('pack', lambda P: tee(P, 0), .064, -.014, .011, -.004, .008, '#6aa8dc')
parted = lambda q: .009 - q[:, 0] - 1.2 * np.maximum(0, q[:, 1] - .765)      # a gap between the legs: what joins them there would stretch into a web in the walk
def shorts(P):
    q = mir(P); d = melt(.04, ell(q, (0, .92, -.012), (.150, .10, .112)), cap(q, (.078, .86, -.002), (.098, .56, .004), .098, .098)); d = np.maximum(d, np.maximum(.535 - q[:, 1], q[:, 1] - 1.0)) - .0055 * legcloth(P) + .032 * sm(q[:, 1], .84, .90); leg = cap(q, (.090, .7, 0), (.098, .5, .004), .086, .086); return np.maximum(np.maximum(d, parted(q)), -np.maximum(leg, q[:, 1] - .575))
def leg_split(P): h = sm(P[:, 1], .80, .95)[:, None]; return leg_w(P) * (1 - h) + W(P, hips=1) * h
def shorts_paint(P, N):
    q = mir(P); c = flat(P, '#dcc79a'); h = legcloth(P) * .9; h -= .9 * line(P[:, 1] - .562, .003); side = N[:, 0] * np.sign(P[:, 0]); pocket = (P[:, 2] < -.03) * (np.maximum(np.abs(q[:, 0] - .078) - .040, np.abs(P[:, 1] - .865) - .043)); h -= .9 * (P[:, 2] < -.03) * line(pocket, .003); return over(c, '#c3aa7c', .5 * (P[:, 2] < -.03) * line(pocket, .004)), h - .7 * line(P[:, 0], .003) * (P[:, 1] > .8)
soft('pack', shorts, (-.23, .51, -.17), (.23, 1.02, .17), .0055, 600, leg_split, shorts_paint)
limbs('pack', SK2, BL2, 1.02, from_=.13, upto=.66); head('pack', SK2, BL2, ('#2f1d18', '#7a4a30'), '#1d1a22', w=1.10, eye_=.84, long=1.28, grown=1, jaw=1)
HAIR2 = ('#1b1822', '#39323a', '#b4b0c0'); rng = np.random.default_rng(8)          # short hair, ruffled by the wind
L2 = flow(rng, 11, (112, 248), (-10, -32), .042, .5, .2, .016, 1.0, .4, .7) + flow(rng, 10, (62, 298), (60, -14), .050, .25, .10, .042, 1.00, .22, .6) + flow(rng, 9, (52, 308), (68, 18), .088, .9, .35, .042, 1.05, .32, .6) + flow(rng, 7, (30, 325), (84, 42), .115, 1.4, .5, .038, 1.10, .45, .7) + flow(rng, 4, (30, 215), (72, 34), .130, 1.8, .6, .026, 1.13, .5, .8) + loose(rng, 2, (40, 220), (60, 30), .14, .0140) + loose(rng, 4, (30, 330), (86, 58), .10, .0120, 1.3, .6) + loose(rng, 3, (95, 265), (20, -20), .075, .0120) + fringe(rng, (-.054, -.028, .002, .030, .052), 1.616, .036, .0230) + fringe(rng, (-.016, .030), 1.604, .046, .0095)
scalp('pack', HAIR2[0], 1.575); hair('pack', L2, lambda P: W(P, head=1), lock_paint(*HAIR2, 1.672))
feet('pack', sneaker('#e4553f'), fat=1.10)
def pack(P): q = mir(P); return melt(.012, box(P, (0, 1.215, -.190), (.140, .200, .072), .060), box(P, (0, 1.12, -.262), (.105, .085, .034), .028), cap(q, (0, 1.405, -.20), (.085, 1.385, -.195), .046, .040), cap(q, (.138, 1.06, -.19), (.138, 1.14, -.19), .030, .030)) - .003 * ridge(P * (9, 5, 9))
def pack_paint(P, N):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; back = N[:, 2] < -.2; c = flat(P, '#e98a3a'); c = over(c, '#c96a2c', .9 * (y < 1.055)); flapl = y - 1.300 - .02 * np.cos(x * 14); c = over(c, '#f6a94e', sm(flapl, 0, .003) * (N[:, 2] < .4)); h = .4 * ridge(P * (9, 5, 9)) - 1.1 * line(flapl + .006, .005) * back - .9 * line(y - 1.198, .003) * back * (np.abs(x) < .1) - .9 * line(np.abs(x) - .110, .005) * back * (y < 1.21)
    st = (np.abs(np.abs(x) - .055) < .0095) * (y > 1.20) * back; c = over(c, '#4a3a36', st); c = over(c, '#f7e6c0', (np.abs(np.abs(x) - .055) < .013) * (np.abs(y - 1.245) < .011) * back); c = over(c, '#4a3a36', (np.abs(x) < .06) * line(y - 1.19, .003) * back); return c, h
soft('pack', pack, (-.2, .98, -.32), (.2, 1.49, -.08), .0060, 520, lambda P: ramp(P, P[:, 1], ['spine', 'chest'], [1.10], .05), pack_paint)
for s in (-1, 1): strap('pack', [(s * .100, 1.36, -.13), (s * .102, 1.42, -.04), (s * .105, 1.40, .05), (s * .118, 1.29, .10), (s * .145, 1.17, .07), (s * .165, 1.10, -.03), (s * .14, 1.07, -.13)], .021, .010, split, '#c96a2c', tee)      # the strap moves with the cloth under it

# ================================================================ 3. 'bob': loose yellow shirt with rolled sleeves, rolled blue jeans, short black hair, trainers
SK3, BL3 = '#f9d3b9', '#ec9488'
FOLD3 = placed(((.165, 1.280, .020, 1.000, .024, .052), (-.160, 1.215, -.055, .930, -.022, .050), (-.105, 1.395, -.040, 1.230, .014, .032)),
               ((-.165, 1.280, -.020, 1.000, .024, .052), (.160, 1.215, .055, .930, -.022, .050), (.010, 1.310, -.015, 1.100, .014, .030)), ((.060, 1.3), (.150, .9), (.225, 1.2)))       # x, y from, x, y to, bend, width
blown = lambda P: P - (.012, 0, -.008) * sm(1.12 - P[:, 1], 0, .27)[:, None]       # the wind takes the loose hem
shirt_folds = lambda P: FOLD3(np.where((arm_at(P)[0] < .10)[:, None], blown(P), P))
def shirt(P, folds=.0030):
    q = mir(P); t, a = arm_at(P); rr = np.linalg.norm(a, axis=1); arm = np.maximum(melt(.03, cap(q, SH + ROUND, SH + D * .20, .044, .061), cap(q, SH + D * .20, SH + D * .30, .061, .055)), t - .312); roll = np.minimum(np.hypot(np.maximum(rr - .050, 0), np.maximum(np.abs(t - .298) - .010, 0)) - .0105, np.hypot(np.maximum(rr - .047, 0), np.maximum(np.abs(t - .330) - .010, 0)) - .0105)
    B_ = blown(P); b = mir(B_); low = melt(.08, np.maximum((np.hypot(b[:, 0] / (.160 + .008 * sm(1.2 - b[:, 1], 0, .3)), (b[:, 2] + .010) / .126) - 1) * .13, b[:, 1] - 1.23), TORSO(q, .98, .018)); an = np.arctan2(B_[:, 0], B_[:, 2]); hem = .838 + .016 * np.cos(an * 2) + .008 * np.sin(an - .3); wave = np.sin(an * 4 + 1) * sm(1.08 - P[:, 1], 0, .22)
    d = melt(.050, low - .012 * wave, arm); d = np.maximum(np.minimum(d, roll), hem - P[:, 1]); neck = np.hypot(q[:, 0], P[:, 2] + .010) - .060 - OPEN(np.arctan2(P[:, 0], P[:, 2] + .010), .034); d = np.maximum(d, -np.maximum(neck, 1.290 - P[:, 1]))
    return np.maximum(d - folds * shirt_folds(P) * (.25 + .75 * sm(P[:, 1], .84, .96)), -np.maximum(low + .024, P[:, 1] - .860))
def shirt_paint(P, N):
    h = shirt_folds(P) + planes(P); c = wash(flat(P, '#f8df94'), P, '#f0c673', '#fdebb0'); t, q = arm_at(P); s = (sleeve(P) > .5) | (t > .2) * (np.abs(P[:, 0]) > .2) * (np.linalg.norm(q, axis=1) < .09); roll = s & (t > .284); h = np.where(roll, .5 - 2. * line(t - .285, .006) - 2. * line(t - .3145, .005) + .5 * np.sin(t * 60 + np.arctan2(q[:, 2], q[:, 0]) * 3) * .6, h); c = over(c, '#fdeebb', .8 * roll)
    front, back = N[:, 2] > .3, (N[:, 2] < .1) & (P[:, 2] < .01) & ~s; yoke = P[:, 1] - 1.325; back = (P[:, 2] < -.005) & (np.abs(P[:, 0]) < .160); c = over(c, '#c99f4c', .9 * back * line(yoke, .0040)); h = h - .7 * back * line(yoke + .004, .0055); h = np.where(back & (yoke > .003), h * .5 + .25, h)
    h -= .9 * line(P[:, 0] - .015, .003) * front; c = over(c, '#ffffff', front * (np.hypot(P[:, 0], np.mod(P[:, 1], .075) - .037) < .006)); hem = P[:, 1] - (.853 + .008 * np.sin(np.arctan2(P[:, 0], P[:, 2]) - .3)); c = over(c, '#dcb35e', .6 * line(hem, .003) * ~s); return lining(P, N, c), h
soft('bob', shirt, (-.42, .77, -.22), (.42, 1.48, .20), .0055, 2300, lambda P: split(P), shirt_paint, calm=lambda P: shirt(P, 0), tint=1, flap=lambda P: .35 * sm(1.16 - P[:, 1], 0, .30))
collar('bob', lambda P: shirt(P, 0), .060, -.010, .020, .010, .006, '#fbe6a4', .008, .034); chest_skin('bob', SK3, BL3)
def jeans(P):
    q = mir(P); d = melt(.04, ell(q, (0, .91, -.012), (.146, .11, .112)), cap(q, (.076, .85, -.004), (.088, .52, .010), .094, .063), cap(q, (.088, .52, .010), (.086, .17, -.012), .063, .062)); d = np.maximum(d, .165 - q[:, 1]); cuff = np.maximum(np.hypot(q[:, 0] - .086, P[:, 2] + .013) - .071, np.abs(q[:, 1] - .185) - .027); d = np.minimum(d - .0060 * legcloth(P) + .042 * sm(q[:, 1], .825, .885), cuff); leg = np.hypot(q[:, 0] - .086, P[:, 2] + .013) - .059; return np.maximum(np.maximum(np.maximum(d, parted(q)), q[:, 1] - 1.0), -np.maximum(leg, q[:, 1] - .20))
def jeans_paint(P, N):
    q = mir(P); y = P[:, 1]; h = legcloth(P); side = q[:, 0] - .088; wear = np.exp(-((y - .60) / .13) ** 2) * sm(np.abs(N[:, 2]), .5, 1); c = flat(P, '#6f9ed2'); c = over(c, '#9cc3ea', .6 * wear * noise(P * (60, 14, 60))); c = over(c, '#c3dcf3', y < .213); h -= 1.2 * line(y - .214, .004); seam = line(P[:, 2] + .005, .0025) * (N[:, 0] * np.sign(P[:, 0]) > .5); h -= .8 * seam; c = over(c, '#48719f', .6 * seam)
    pk = np.maximum(np.abs(q[:, 0] - .072) - .040, np.abs(y - .865) - .044); return over(c, '#48719f', .7 * line(pk, .003) * (N[:, 2] < -.3)), h
soft('bob', jeans, (-.2, .14, -.16), (.2, 1.02, .16), .0055, 900, lambda P: leg_split(P), jeans_paint)
limbs('bob', SK3, BL3, .90, from_=.28, legs=False)
soft('bob', lambda P: np.maximum(cap(mir(P), (.085, .26, -.012), (.084, .09, -.02), .043, .033), np.maximum(P[:, 1] - .24, .08 - P[:, 1])), (-.15, .06, -.08), (.15, .26, .05), .005, 130, leg_w, skin_paint(SK3, BL3), skin=1)
head('bob', SK3, BL3, ('#2c1a18', '#8a5236'), '#2a2028')
HAIR3 = ('#2a1d24', '#493639', '#c9a79a'); rng = np.random.default_rng(12)          # hair to the jaw: hangs on the lee side, flies on the other
L3 = flow(rng, 9, (108, 252), (-4, -26), .100, .10, .06, .030, 1.00, .10, .4) + flow(rng, 10, (50, 310), (62, -10), .135, .10, .08, .040, 1.02, .08, .3) + flow(rng, 10, (58, 298), (56, -2), .138, .50, .25, .038, 1.06, .20, .4) + flow(rng, 7, (56, 235), (50, 4), .168, 1.35, .5, .035, 1.09, .28, .4) + flow(rng, 4, (64, 200), (38, 6), .19, 1.7, .6, .026, 1.10, .28, .5) + loose(rng, 1, (60, 220), (40, 10), .19, .0140) + fringe(rng, (-.058, -.036, -.012, .013, .038, .058), 1.598, .014, .0195) + fringe(rng, (-.026, .026), 1.589, .024, .0085)
scalp('bob', HAIR3[0], 1.548); hair('bob', L3, lambda P: ramp(P, -P[:, 1], ['head', 'hair0'], [-1.535], .045), lock_paint(*HAIR3, 1.655))
feet('bob', sneaker('#e3cf9f', lace='#fffaf0', sock='#f9d3b9'), fat=1.0)

# ================================================================ 4. 'bun': an older adult, silver hair in a knot, striped top, wide sand trousers, navy canvas shoes
SK4, BL4 = '#f4cdb3', '#e09a8c'
def stripes(P, N):
    h = fold2(P) + planes(P); t, _ = arm_at(P); s = sleeve(P) > .5; u = np.where(s, t * 1.0 + .006, P[:, 1]); c = wash(flat(P, '#fbf8ef'), P, '#e2e7f6', '#fffaf0'); c = over(c, '#35548f', sm(line(np.mod(u, .040) - .020, .0075), .3, .7) * np.where(s, t > .03, P[:, 1] < 1.33) * (1 - sm(-((mir(P) - SH) @ A3(-D[1], D[0], 0)), .020, .045) * (1 - sm(np.abs(sleeve(P) - .5), .30, .46)))); c, h = sewn(P, N, h, c); return lining(P, N, c), h      # under the arm the stripes of sleeve and body end in a seam, they do not run into each other
soft('bun', tee, (-.38, .86, -.18), (.38, 1.46, .18), .0055, 1900, lambda P: split(P), stripes, calm=lambda P: tee(P, 0), flap=lambda P: sm(1.14 - P[:, 1], 0, .24) * .8)
collar('bun', lambda P: tee(P, 0), .064, -.014, .011, -.004, .008, '#fffaf0')
def slacks(P):
    q = mir(P); d = melt(.04, ell(q, (0, .92, -.012), (.146, .10, .112)), cap(q, (.078, .86, -.002), (.090, .50, .004), .095, .080), cap(q, (.090, .50, .004), (.098, .12, -.010), .078, .084)); d = np.maximum(d, np.maximum(.135 - q[:, 1], q[:, 1] - 1.0)) - .0055 * legcloth(P) + .032 * sm(q[:, 1], .84, .90); leg = cap(q, (.090, .5, 0), (.098, .10, -.010), .066, .072); return np.maximum(np.maximum(d, parted(q)), -np.maximum(leg, q[:, 1] - .20))
def slacks_paint(P, N): q = mir(P); c = flat(P, '#e4d3b0'); h = legcloth(P) - .8 * line(q[:, 0] - .088, .003) * (np.abs(N[:, 2]) > .5) * (P[:, 1] < .80) - .9 * line(P[:, 1] - .160, .003); return c, h
soft('bun', slacks, (-.21, .11, -.17), (.21, 1.02, .17), .0055, 900, leg_split, slacks_paint, flap=lambda P: sm(.42 - P[:, 1], 0, .28) * .30)
limbs('bun', SK4, BL4, .88, from_=.13, legs=False)
soft('bun', lambda P: np.maximum(cap(mir(P), (.085, .26, -.012), (.084, .09, -.02), .040, .030), np.maximum(P[:, 1] - .24, .08 - P[:, 1])), (-.15, .06, -.08), (.15, .26, .05), .005, 130, leg_w, skin_paint(SK4, BL4), skin=1)
head('bun', SK4, BL4, ('#2c3c4c', '#7196ad'), '#85828c', lash='#3a3038', eye_=.88, long=1.08, grown=2)
HAIR4 = ('#6d6573', '#b6adb0', '#fffaf0'); rng = np.random.default_rng(21); L4, KNOT = [], A3(0, 1.722, -.060)          # combed up from brow, temples and nape into a knot on the crown; the ears and the neck stay free
up_ = (KNOT - CROWN) / SKULL; up_ /= np.linalg.norm(up_)
for r, n, w_ in ((1.000, 30, .0215), (1.030, 21, .0185)):
    for i in range(n):
        a = 2 * math.pi * (i + .5 + rng.uniform(-.25, .25)) / n; e = math.radians(-17 + 48 * max(0, math.cos(a)) ** .6 - 44 * max(0, -math.cos(a)) ** .8 + rng.uniform(-3, 3)); d0 = A3(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)); side = np.cross(d0, up_) * rng.uniform(-.10, .10); P = []
        for t in np.linspace(0, .97, 9): d = d0 * (1 - t) + up_ * t + side * math.sin(math.pi * t); P.append(CROWN + d / np.linalg.norm(d) * SKULL * (r + rng.uniform(.012, .032) * math.sin(math.pi * t)))
        L4.append((np.array(P), w_ * rng.uniform(.75, 1.2), .1))
L4 += flow(rng, 3, (54, 84), (20, 0), .115, .22, .10, .0085, 1.03, .16) + flow(rng, 3, (-84, -54), (20, 0), .100, .12, .10, .0085, 1.03, .16) + loose(rng, 7, (-100, 100), (70, 34), .060, .0075, 1.2, .5) + loose(rng, 5, (130, 230), (-16, -32), .050, .0075)          # locks before the ears, a few that got away
for i in range(11): a = 2 * math.pi * i / 11; L4.append((np.array([KNOT + A3(math.cos(a + u * 1.7) * .041 * math.sin(.30 + u * 2.4), -.018 + .052 * u, math.sin(a + u * 1.7) * .041 * math.sin(.30 + u * 2.4)) for u in np.linspace(0, 1, 7)]), .0175, .1))
soft('bun', lambda P: np.maximum(ell(P, (0, 1.624, -.018), (.080, .089, .092)), np.maximum(1.546 + .062 * sm(P[:, 2], -.070, -.010) - P[:, 1], P[:, 2] + .004 - 1.6 * np.maximum(P[:, 1] - 1.655, 0))), (-.1, 1.5, -.13), (.1, 1.73, .1), .005, 220, lambda P: W(P, head=1), cap_paint('#9d949c', .0), big=.5); soft('bun', lambda P: ell(P, KNOT + (0, .006, 0), (.038, .030, .038)), (-.06, 1.67, -.13), (.06, 1.78, .02), .005, 120, lambda P: W(P, head=1), cap_paint('#8d848e'), big=.5); hair('bun', L4, lambda P: W(P, head=1), lock_paint(*HAIR4, 1.700, 1.05))
feet('bun', sneaker('#35548f', sock='#f4cdb3'), fat=.98)

# ---------------------------------------------------------------- one atlas for all: join, unwrap, pack
V = np.concatenate([p['V'] for p in PARTS]); off = np.cumsum([0] + [len(p['V']) for p in PARTS]); T = np.concatenate([p['T'] + o for p, o in zip(PARTS, off)]); PID = np.concatenate([np.full(len(p['T']), i) for i, p in enumerate(PARTS)]); N = np.concatenate([p['N'] for p in PARTS]); WT = np.concatenate([p['w'] for p in PARTS])
big = np.concatenate([np.full(len(p['V']), p['big']) for p in PARTS]); o = mesh(V * big[:, None] + (off.searchsorted(np.arange(len(V)), 'right') * 5.)[:, None], T); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='ADD', margin=.0011, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
UV = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2); LI = np.empty(len(o.data.polygons) * 3, int); o.data.polygons.foreach_get('vertices', LI); assert (LI.reshape(-1, 3) == T).all(); UV = UV.reshape(-1, 3, 2); log('unwrapped', len(T))

# covered places: rays from each vertex against its own person
occ = np.ones(len(V)); rng = np.random.default_rng(1); RAY = rng.normal(size=(40, 3)); RAY /= np.linalg.norm(RAY, axis=1, keepdims=True)
for who in ('hat', 'pack', 'bob', 'bun'):
    f = np.array([PARTS[i]['who'] == who for i in PID]); tree = BVHTree.FromPolygons(V.tolist(), T[f].tolist())
    for v in np.unique(T[f]):
        R_ = RAY + N[v] * 1.02; R_ /= np.linalg.norm(R_, axis=1, keepdims=True); p = Vector(V[v] + N[v] * .008); s = 0
        for r in R_: h = tree.ray_cast(p, Vector(r), .35); s += 1 if h[0] is None else min(1, h[3] / .35) ** .7 * .8
        occ[v] = s / 40
for p, o_ in zip(PARTS, off): occ[o_:o_ + len(p['V'])] = np.where(p['lock'] is None, occ[o_:o_ + len(p['V'])], np.maximum(.34, occ[o_:o_ + len(p['V'])]))
log('covered places')

# ---------------------------------------------------------------- paint each texel from its place in 3D
S = SIZE; img = np.zeros((S, S, 4)); hit = np.zeros((S, S), bool); rows_, bcs, tid = [], [], []
for i, t in enumerate(UV * S):
    lo, hi = np.floor(t.min(0) - .5).astype(int).clip(0, S - 1), np.ceil(t.max(0) + .5).astype(int).clip(0, S - 1); X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); X, Y = X.ravel(), Y.ravel(); a, b, c = t; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-9: continue
    u = ((b[1] - c[1]) * (X + .5 - c[0]) + (c[0] - b[0]) * (Y + .5 - c[1])) / d; v = ((c[1] - a[1]) * (X + .5 - c[0]) + (a[0] - c[0]) * (Y + .5 - c[1])) / d; m = (u > -1e-3) & (v > -1e-3) & (u + v < 1.001); rows_.append(np.stack([X[m], Y[m]], 1)); bcs.append(np.stack([u[m], v[m], 1 - u[m] - v[m]], 1)); tid.append(np.full(m.sum(), i))
XY, bc, tid = np.concatenate(rows_), np.concatenate(bcs), np.concatenate(tid); at = lambda A: (A[T[tid]] * (bc[..., None] if A.ndim > 1 else bc)).sum(1); P_, N_, O_ = at(V), at(N), at(occ); LK = np.concatenate([p['lock'] if p['lock'] is not None else np.zeros((len(p['V']), 4)) for p in PARTS]); K_ = at(LK); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); log('texels', len(XY) / S / S)
for i, p in enumerate(PARTS):
    m = PID[tid] == i; c, h = p['paint'](P_[m], N_[m]) if p['lock'] is None else p['paint'](P_[m], N_[m], K_[m]); h = np.clip(h, -1.6, 1.1) * .5 + 1.5 * (np.clip(O_[m], 0, .85) - .62); X, Y = XY[m].T; img[Y, X, :3] = c; img[Y, X, 3] = .75 + .25 * np.clip(h, -1, 1); hit[Y, X] = True
for _ in range(10):      # bleed the islands outwards so mip levels stay clean
    s, n = np.zeros_like(img), np.zeros((S, S))
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(hit, d, (0, 1)); s += np.roll(img, d, (0, 1)) * r[..., None]; n += r
    m = ~hit & (n > 0); img[m] = s[m] / n[m][:, None]; hit |= m
img[~hit] = (.7, .7, .75, .75); from PIL import Image
a8 = np.round(img[..., 3] * 255 / 4) * 4; Image.fromarray(np.dstack([np.round(img[..., :3].clip(0, 1) * 255), a8.clip(0, 255)]).astype('u1')[::1], 'RGBA').save(OUT + '/bake/people.webp', quality=66, alpha_quality=80, method=6, exact=True); log('people.webp', os.path.getsize(OUT + '/bake/people.webp') // 1024, 'KB')

# ---------------------------------------------------------------- export: one glb, plain and small
out, views, acc, meshes, nodes = b'', [], [], [], []
def put(X, kind, typ, target=34962, norm=False, box_=False):
    global out
    views.append(dict(buffer=0, byteOffset=len(out), byteLength=X.nbytes, **({'target': target} if target else {}), **({'byteStride': 4} if kind == 5120 else {}))); a = dict(bufferView=len(views) - 1, componentType=kind, count=X.size if typ == 'SCALAR' else len(X), type=typ, **({'normalized': True} if norm else {}))
    if box_: a.update(min=X.min(0).tolist(), max=X.max(0).tolist())
    acc.append(a); out += X.tobytes() + b'\0' * (-X.nbytes % 4); return len(acc) - 1
par = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'hair0': 'head', 'hair1': 'hair0'}      # legs hang on nothing: people.js puts each of their joints itself
for s in 'LR': par.update({f'arm{s}': 'chest', f'fore{s}': f'arm{s}', f'hand{s}': f'fore{s}'})
for i in range(SK): par[f'skirt{i}'] = 'hips'
for n, h in zip(BONES, HEAD): nodes.append(dict(name=n, translation=(h - (HEAD[B[par[n]]] if n in par else 0)).tolist(), **({'children': [B[k] for k in BONES if par.get(k) == n]} if n in par.values() else {})))
inv = np.stack([np.eye(4)] * len(BONES)); inv[:, 3, :3] = -np.array(HEAD); ib = put(inv.astype('<f4').reshape(-1, 16), 5126, 'MAT4', None)
TINT = np.concatenate([np.full(len(p['V']), p['tint']) if p['lock'] is None else p['lock'][:, 1] * .5 + .5 for p in PARTS]); FLAP = np.concatenate([p['flap'] for p in PARTS]); SKIN = np.concatenate([np.full(len(p['V']), p['skin']) if p['lock'] is None else p['lock'][:, 0] for p in PARTS])      # hair keeps its place across and along the lock there instead
for who in ('hat', 'pack', 'bob', 'bun'):
    f = np.array([PARTS[i]['who'] == who for i in PID]); key = np.concatenate([T[f].reshape(-1, 1), np.round(UV[f].reshape(-1, 2) * 65535)], 1).astype(int); K, idx = np.unique(key, axis=0, return_inverse=True); vi = K[:, 0]; w = WT[vi]; j = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, j, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1)
    at_ = dict(POSITION=put(V[vi].astype('<f4'), 5126, 'VEC3', box_=True), NORMAL=put(np.hstack([np.round(N[vi] * 127), 0 * N[vi][:, :1]]).astype('i1'), 5120, 'VEC3', norm=True), TEXCOORD_0=put(K[:, 1:].astype('<u2'), 5123, 'VEC2', norm=True), COLOR_0=put(np.round(np.stack([TINT[vi], FLAP[vi], SKIN[vi], LK[vi, 3]], 1).clip(0, 1) * 255).astype('u1'), 5121, 'VEC4', norm=True), JOINTS_0=put(j.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=put(w.astype('u1'), 5121, 'VEC4', norm=True))
    meshes.append(dict(name=who, primitives=[dict(attributes=at_, indices=put(idx.reshape(-1).astype('<u2'), 5123, 'SCALAR', 34963))])); nodes.append(dict(name=who, mesh=len(meshes) - 1, skin=0)); log(who, f.sum(), 'triangles', len(K), 'vertices')
j = dict(asset=dict(version='2.0', generator='people.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], buffers=[dict(byteLength=len(out))], bufferViews=views, accessors=acc, meshes=meshes, nodes=nodes, skins=[dict(joints=list(range(len(BONES))), inverseBindMatrices=ib)], scenes=[dict(nodes=[i for i, n in enumerate(nodes) if n['name'] not in par])], scene=0)
J_ = json.dumps(j, separators=(',', ':')).encode(); J_ += b' ' * (-len(J_) % 4); open(OUT + '/models/people.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J_) + len(out)) + struct.pack('<II', len(J_), 0x4E4F534A) + J_ + struct.pack('<II', len(out), 0x004E4942) + out); log('people.glb', os.path.getsize(OUT + '/models/people.glb') // 1024, 'KB')
