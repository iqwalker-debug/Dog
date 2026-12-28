"""Models, paints and exports the summer people (src/people.js draws and walks them).

  python tools/blender/people.py public      (needs the bpy module; about three minutes)

Writes public/models/people.glb (one skinned mesh for each adult: 'hat', 'pack', 'bob') and public/bake/people.webp, which
all three share: color, and in alpha the drawn light (above .75 a ridge that catches the sun, below it a fold or a covered place).

Game space: +z is where the person looks, +y up, origin on the ground between the feet, metres; +x is the person's left.
Each part is a soft shape (surface nets on a distance field, then reduced) or a loft (skirt, hat). Folds are one function per cloth: it moves
the surface and paints the relief, so the two agree. Every texel is painted from its place in 3D, so no seam shows.
"""
import sys, os, math, time, json, struct
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT, SIZE = sys.argv[1], 1024
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:4.0f}s]', *a, flush=True)
A3 = lambda *v: np.array(v, float)
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])

# ---------------------------------------------------------------- the rig, the same for all three
D = A3(math.sin(.42), -math.cos(.42), 0)                       # the arms hang a little out while they are modelled
SH, UP, LOW = A3(.146, 1.368, -.018), .265, .235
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

def cloth(P, sleeve):    # hanging folds from chest and shoulder blades, crushed rings on the sleeve
    y, x, z = P[:, 1], P[:, 0], P[:, 2]; bend = (noise(P * 7) - .5) * .10
    long = ridge(np.stack([(x + bend + np.sign(x) * (1.38 - y) * -.42) * 11, y * 3.0, z * 10 + bend * 9], 1)) * sm(1.42 - y, .03, .16)
    waist = np.sin(np.arctan2(x, z) * 11 + noise(P * 9) * 5) * np.exp(-((y - 1.06) / .055) ** 2)
    t, q = arm_at(P); rings = ridge(np.stack([t * 24 + np.arctan2(q[:, 2], q[:, 0]) * 1.1, q[:, 0] * 7, q[:, 2] * 7], 1)); a = sleeve(P)
    return np.clip((long * .95 + waist * .5) * (1 - a) + rings * .7 * a, -1, 1)
def legcloth(P):
    y = P[:, 1]; q = mir(P); th = np.arctan2(q[:, 0] - .088, q[:, 2])
    drop = ridge(np.stack([th * 1.5 + y * 2.4, y * 4.2, th * 0 + np.sign(P[:, 0]) * 9], 1)); knee = ridge(np.stack([y * 22 + th * 1.4, th * .8, np.sign(P[:, 0]) * 5], 1)) * (np.exp(-((y - .50) / .07) ** 2) + np.exp(-((y - .22) / .06) ** 2) + .8 * np.exp(-((y - .86) / .05) ** 2))
    return np.clip(drop * .55 + knee * .6, -1, 1)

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

PARTS = []      # dict(who, V, T, N, w, paint, tint, flap, big)
def keep(who, V, T, N, w, paint, tint=0, flap=None, big=1.): PARTS.append(dict(who=who, V=V, T=T, N=N, w=w(V), paint=paint, tint=tint, flap=flap(V) if flap else np.zeros(len(V)), big=big))
def soft(who, f, lo, hi, vox, count, w, paint, **k):
    V, Q = surface(f, lo, hi, vox); V = V - np.clip(f(V), -vox * .4, vox * .4)[:, None] * grad(f, V); o = mesh(V, Q); apply(o, 'SMOOTH', factor=.5, iterations=1); apply(o, 'DECIMATE', ratio=count / (2 * len(Q)))
    V, T = verts(o), tris(o); keep(who, V, T, grad(f, V, .006), w, paint, **k); log(who, 'part', len(T))
def loft(who, P, w, paint, **k):          # rows x cols of points, closed round
    n, m = P.shape[:2]; I = np.arange(n * m).reshape(n, m); r = lambda i: np.roll(i, -1, 1); a, b, c, d = I[:-1], r(I)[:-1], r(I)[1:], I[1:]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); V = P.reshape(-1, 3); T = T if (np.cross(V[T[:, 0]], V[T[:, 1]]) * V[T[:, 2]]).sum() > 0 else T[:, ::-1]; keep(who, V, T, norms(V, T), w, paint, **k); log(who, 'loft', len(T))

# ---------------------------------------------------------------- paint: returns color and drawn light h (-1 fold ... +1 crest)
def flat(P, c): return np.broadcast_to(hexc(c), (len(P), 3)).copy()
def over(c, d, m): return c + (hexc(d) - c) * np.clip(m, 0, 1)[:, None]
def line(d, w): return 1 - sm(np.abs(d), w * .5, w * 1.2)
def skin_paint(tone, blush):
    def f(P, N): c = flat(P, tone); t, _ = arm_at(P); c = over(c, blush, .5 * np.exp(-((t - UP) / .03) ** 2) * (P[:, 1] > 1) + .55 * np.exp(-((P[:, 1] - .49) / .035) ** 2) * sm(N[:, 2], 0, .8) + .5 * sm(t, UP + LOW + .08, UP + LOW + .14)); return c, 0 * t
    return f
def face_paint(tone, blush, iris, brow, lash):
    def f(P, N):
        c = flat(P, tone); x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; front = (N[:, 2] > .15) & (z > .03)
        c = over(c, blush, .75 * np.exp(-(((x - .044) / .015) ** 2 + ((y - 1.553) / .009) ** 2)) * front); c = over(c, blush, .7 * line(np.hypot(P[:, 0], y - 1.546), .005) * front)
        ex, ey = (x - .0315) / .0150, (y - 1.583) / .0125; in_ = (1 - sm(np.hypot(ex, ey * (1 + .25 * (ey > 0))), .92, 1.06)) * front
        c = over(c, '#fbfaf8', in_); ir = np.hypot(ex + .04, ey * .86) ; c = over(c, iris[0], in_ * (1 - sm(ir, .66, .76))); c = over(c, iris[1], in_ * (1 - sm(np.hypot(ex + .04, ey * .9 + .28), .34, .52))); c = over(c, '#120d12', in_ * (1 - sm(np.hypot(ex, ey), .24, .34))); c = over(c, '#ffffff', in_ * (1 - sm(np.hypot(ex + .30 * np.sign(P[:, 0]), ey - .42), .16, .26)))
        lid = ey - .98 * np.sqrt(np.clip(1.15 - ex ** 2, 0, 1)) + .04; c = over(c, lash, (np.abs(ex) < 1.14) * (ey > -.1) * line(lid, .20 + .09 * np.clip(ex, -1, 1)) * front); c = over(c, lash, .55 * (np.abs(ex) < .7) * line(ey + 1.0, .08) * front)
        c = over(c, brow, line(y - 1.6085 + (x - .031) ** 2 * 7, .0022) * (np.abs(x - .032) < .0165) * front * .9)
        c = over(c, '#a8433f', .9 * line(y - 1.5265 - x ** 2 * 5, .0014) * (x < .0145) * front); c = over(c, '#e08a7c', .5 * np.exp(-((y - 1.5215) / .003) ** 2) * (x < .009) * front)
        c = over(c, blush, .5 * (x > .074)); return c, -.9 * np.exp(-((y - 1.494) / .02) ** 2) * (z > -.02)
    return f
def hair_paint(dark, mid, light, top=1.60):      # strands run down from the crown; a broken band of shine lies round the head
    def f(P, N):
        x, y, z = P[:, 0], P[:, 1], P[:, 2] + .012; a = np.arctan2(x, z); r = np.minimum(np.hypot(x, z) / .09, 1); s1 = noise(np.stack([np.sin(a) * 26, np.cos(a) * 26, y * 5], 1)); s2 = noise(np.stack([np.sin(a) * 62, np.cos(a) * 62, y * 9], 1)); s = s1 * .6 + s2 * .4
        c = flat(P, mid); c = over(c, dark, .8 * (1 - sm(s, .30, .50))); c = over(c, light, .32 * sm(s, .56, .70)); band = np.exp(-((y - top - (s1 - .5) * .05) / .016) ** 2) * r; c = over(c, light, .9 * band * sm(s2, .30, .6))
        c = over(c, dark, .5 * sm(top - .12 - y, 0, .12)); return c, np.clip((s - .5) * 1.7 + band * .8, -1, 1)
    return f

# ---------------------------------------------------------------- pieces the three have in common
TORSO = lambda q, wide=1., g=0.: melt(.06, ell(q, (0, 1.275, -.005), (.140 * wide + g, .165, .098 + g)), ell(q, (0, 1.06, 0), (.112 * (1 + (wide - 1) * 1.6) + g, .15, .080 + g)), cap(q, (0, 1.370, -.02), SH * (.86, 1, 1), .048 + g * .5, .042 + g * .5), cap(q, (0, 1.440, -.024), SH * (.80, 1, 1) + (0, .010, 0), .036 + g * .4, .034 + g * .4))
SKIRTED = lambda q: melt(.07, ell(q, (0, .90, -.012), (.158, .13, .115)), ell(q, (0, 1.02, 0), (.118, .09, .088)))
def arm_f(r=1.): return lambda P: (lambda q: melt(.03, cap(q, SH, SH + D * UP, .045 * r, .036 * r), cap(q, SH + D * (UP - .01), SH + D * (UP + LOW * .45), .037 * r, .036 * r), cap(q, SH + D * (UP + LOW * .4), SH + D * (UP + LOW + .01), .036 * r, .0245 * r)))(mir(P))
def hand_f(r=1.):
    O = SH + D * (UP + LOW); X, Z = A3(-D[1], D[0], 0), A3(0, 0, 1)          # the back of the hand looks out (X), the thumb lies in front (Z), fingers curl in
    at = lambda a, x, z: O + (D * a - X * x + Z * z) * r
    def f(P):
        q = mir(P); L = q - O; loc = np.stack([L @ X, L @ D, L @ Z], 1); d = melt(.012, cap(q, at(-.02, 0, 0), at(.02, 0, 0), .0235 * r, .024 * r), ell(loc, (0, .050 * r, .002), (.0165 * r, .046 * r, .038 * r)))
        for z, l, c in ((.027, .070, .004), (.0095, .078, .0), (-.008, .074, .002), (-.0245, .060, .006)): k = at(.088, .004, z); m = at(.088 + l * .48, .012 + c, z * .95); d = smin(smin(d, cap(q, k, m, .0098 * r, .0092 * r), .006), cap(q, m, at(.088 + l * .92, .036 + c, z * .9), .0092 * r, .0072 * r), .004)
        return smin(d, smin(cap(q, at(.028, .006, .030), at(.064, .018, .050), .0125 * r, .0105 * r), cap(q, at(.064, .018, .050), at(.094, .026, .050), .0105 * r, .008 * r), .006), .012)
    return f
def limbs(who, tone, blush, r=1., arms=True, upto=.62, from_=0., legs=True):
    p = skin_paint(tone, blush); f = arm_f(r)
    soft(who, lambda P: np.maximum(f(P), from_ - arm_at(P)[0]), (-.42, .86, -.08), (.42, 1.45, .06), .005, 300, arm_w, p); soft(who, hand_f(r), (-.50, .70, -.09), (.50, .98, .09), .0035, 440, arm_w, p)
    if legs: soft(who, lambda P: (lambda q: np.maximum(melt(.03, cap(q, (.088, .90, 0), (.087, .50, .008), .078 * r, .049 * r), ell(q, (.086, .485, .022), (.043 * r, .05, .042 * r)), cap(q, (.086, .47, .002), (.085, .30, -.012), .046 * r, .050 * r), cap(q, (.085, .32, -.010), (.084, .09, -.02), .049 * r, .031 * r)), np.maximum(q[:, 1] - upto, .075 - q[:, 1])))(mir(P)), (-.2, .05, -.12), (.2, .66, .12), .0055, 320, leg_w, p)
HEADF = lambda w=1.: lambda P: (lambda q: melt(.012, melt(.035, ell(q, (0, 1.618, -.012), (.076, .088, .093)), ell(q, (0, 1.565, .022), (.0600 * w, .072, .062)), ell(q, (0, 1.511, .052), (.024 * w, .020, .025)), ell(q, (.034, 1.545, .040), (.026 * w, .032, .034))), ell(q, (.075, 1.572, -.012), (.010, .027, .017)), cap(q, (0, 1.578, .083), (0, 1.553, .0935), .005, .0075), cap(q, (0, 1.38, -.024), (0, 1.52, -.010), .050 * w, .045 * w)))(mir(P))
def head(who, tone, blush, iris, brow, lash='#231518', w=1.): soft(who, HEADF(w), (-.11, 1.38, -.13), (.11, 1.73, .13), .0036, 620, neck_w, face_paint(tone, blush, iris, brow, lash), big=1.9)
def lock(P, pts, r0, r1):
    d = None; n = len(pts) - 1
    for i in range(n): e = cap(P, pts[i], pts[i + 1], r0 + (r1 - r0) * (i / n) ** 1.5, r0 + (r1 - r0) * ((i + 1) / n) ** 1.5); d = e if d is None else smin(d, e, .006)
    return d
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

# ================================================================ 1. 'hat': straw hat, white blouse, long sky-blue skirt, shoulder bag, sandals
SK1, BL1 = '#f6c9a2', '#ee9680'
sleeve = lambda P: sm(arm_at(P)[0], -.02, .05) * (1 - sm(np.linalg.norm(arm_at(P)[1], axis=1), .075, .10))
def split(P, end, reach=.078):          # arm or trunk, by whichever shape is nearer
    a = sm(TORSO(mir(P)) - (cap(mir(P), SH, SH + D * .4, .05, .05)), -.035, .03) * (1 - (1 - sm(P[:, 1], 1.06, 1.16)) * (1 - sm(np.abs(P[:, 0]), .20, .24))); a = a[:, None]; return trunk_w(P) * (1 - a) + arm_w(P) * a
fold1 = lambda P: cloth(P, sleeve)
def blouse(P):
    q = mir(P); t, a = arm_at(P); arm = np.maximum(melt(.03, cap(q, SH, SH + D * .07, .050, .060), cap(q, SH + D * .07, SH + D * .20, .061, .052)), t - .205); cuff = np.maximum(np.linalg.norm(a, axis=1) - .0495, np.abs(t - .205) - .016)
    puff = ell(q, (0, 1.075, 0), (.138, .045, .104)); d = melt(.03, np.minimum(melt(.045, TORSO(q, 1, .012), arm), smin(arm, cuff, .006)), puff); d = np.maximum(d, 1.0 - q[:, 1])
    neck = np.sqrt(q[:, 0] ** 2 + (P[:, 2] + .008) ** 2) - .062; col = np.maximum(np.maximum(neck - .012, -(neck - .001)), np.abs(q[:, 1] - 1.425 + P[:, 2] * .22) - .020); return np.minimum(np.maximum(d, -np.maximum(neck, 1.40 - P[:, 1])), col) - .0055 * fold1(P) * sm(P[:, 1], 1.02, 1.06)
def blouse_paint(P, N):
    h = fold1(P); c = flat(P, '#fbf8f0'); t, _ = arm_at(P); s = sleeve(P) > .5; c = over(c, '#dfe3ee', .8 * line(t - .188, .003) * s); h = h - 1.2 * line(t - .187, .005) * s; front = N[:, 2] > .3; x = P[:, 0]; h = h - .8 * line(x - .013, .003) * front * (P[:, 1] > 1.05); c = over(c, '#c9b48e', front * (np.hypot(x, np.mod(P[:, 1], .062) - .031) < .0055)); return c, h - 1. * line(P[:, 1] - 1.402 + P[:, 2] * .22, .006)
soft('hat', blouse, (-.36, .98, -.16), (.36, 1.48, .16), .0055, 800, lambda P: split(P, .2), blouse_paint, tint=1)
def skirt_pt(t, a):                 # t: 0 waist, 1 hem
    k = t ** .85; wave = .5 * np.sin(a * 8 + 1.1 * np.sin(a * 2 + .7)) + .5 * np.sin(a * 5 - 1.3 + t * .9); r = 1 + .13 * sm(t, .05, 1) * wave; y = 1.055 - .625 * t - .02 * t * np.sin(a * 3 + 1) + .035 * t ** 2 * np.sin(a - .4)
    return np.stack([np.sin(a) * (.116 + .185 * k) * r + .105 * t ** 2 * (1 + .5 * np.sin(a) + .25 * np.sin(a * 3)), y, np.cos(a) * (.090 + .170 * k) * r - .050 * t ** 2 - .012 * np.exp(-((t - .22) / .16) ** 2) * 0], -1), wave
aa = np.linspace(0, 2 * math.pi, 40, endpoint=False); rows = [skirt_pt(t, aa)[0] for t in (0, .05, .055, .16, .32, .50, .68, .85, 1.)]; rows[0] = rows[0] * (1.02, 1, 1.02); rows[1] = rows[1] * (1.03, 1, 1.03); rows += [rows[-1] * (.985, 1, .985) + (0, .006, 0)] + [skirt_pt(t, aa)[0] * (.93, 1, .93) for t in (.8, .5)]
def skirt_w(P):
    t = sm(1.05 - P[:, 1], .03, .22); a = np.arctan2(P[:, 0] / 1.1, P[:, 2]) / (2 * math.pi) * SK; w = np.zeros((len(P), len(BONES)))
    for i in range(SK): d = np.abs((a - i + SK / 2) % SK - SK / 2); w[:, B[f'skirt{i}']] = t * sm(1 - d, 0, 1)
    w[:, B['hips']] = 1 - w.sum(1); return w
def skirt_paint(P, N):
    t = np.clip((1.055 - P[:, 1]) / .625, 0, 1.05); a = np.arctan2(P[:, 0] - .105 * t ** 2, (P[:, 2] + .05 * t ** 2) * 1.13); w = skirt_pt(t, a)[1]; fine = ridge(np.stack([np.sin(a) * 9, np.cos(a) * 9, t * 1.5], 1)) * (.35 + .5 * np.exp(-(t / .25) ** 2)); inside = (N * np.stack([np.sin(a), 0 * a, np.cos(a)], 1)).sum(1) < -.05
    c = flat(P, '#8fbdec'); c = over(c, '#a4ccf3', .5 * sm(w, .1, .8)); c = over(c, '#82b1e6', .6 * sm(-w, .2, .8)); c = over(c, '#f4f7fb', .85 * line(t - .945, .009)); c = over(c, '#79a5dc', 1. * (t < .052)); c = over(c, '#5f86c6', .6 * inside); return c, np.where(inside, -1.2, np.clip(w * .95 + fine * .45, -1, 1) - 1.1 * line(t - .056, .008))
loft('hat', np.array(rows), skirt_w, skirt_paint, flap=lambda P: sm(1.0 - P[:, 1], .15, .6))
limbs('hat', SK1, BL1, .92, from_=.15, upto=.66); head('hat', SK1, BL1, ('#4a2a1c', '#a8683a'), '#5a3626')
rng = np.random.default_rng(3); L1 = []
for i in range(21):                 # long hair: down the back, the ends blown to the left
    a = -1.75 + 3.5 * i / 20; x, z = math.sin(a) * .078, -math.cos(a) * .088 - .010; ln = 1.13 + .10 * abs(a / 1.75) ** 1.5 + rng.random() * .05; g = .040 + .025 * rng.random()
    L1.append(([(x * .9, 1.635, z * .85), (x * 1.14, 1.54, z * 1.10), (x * 1.28, 1.42, z * 1.22 - .012), (x * 1.40 + g * .30, 1.30, z * 1.05 - .045), (x * 1.22 + g * 1.25, ln, z * .9 - .055)], .031, .010))
for x, dx in ((-.052, -.012), (-.030, -.006), (-.008, .004), (.016, .006), (.038, .010), (.058, .012)): L1.append(([(x * .8, 1.66, .062), (x * 1.05, 1.63, .086 - abs(x) * .25), (x + dx, 1.598 - abs(x) * .35, .094 - abs(x) * .42)], .0165, .003))
for s in (-1, 1): L1.append(([(s * .070, 1.64, .03), (s * .080, 1.57, .040), (s * .078, 1.49, .036), (s * .070 + .012, 1.43, .034)], .0135, .003))
def hairf(L, skull): return lambda P: melt(.007, ell(P, *skull), *[lock(P, *l) for l in L])
hair_w = lambda lo=1.60: lambda P: ramp(P, -P[:, 1], ['head', 'hair0', 'hair1'], [-1.53, -1.36], .05)
soft('hat', hairf(L1, ((0, 1.628, -.020), (.084, .090, .092))), (-.14, 1.08, -.22), (.24, 1.74, .13), .0042, 850, hair_w(), hair_paint('#3a2019', '#5b3425', '#a06a44', 1.545), flap=lambda P: sm(1.45 - P[:, 1], 0, .3) * .8, big=1.2)
prof = [(.086, 1.655, 0), (.120, 1.650, .3), (.215, 1.628, 1), (.2215, 1.6305, 1), (.215, 1.636, 1), (.150, 1.654, .5), (.103, 1.668, 0), (.098, 1.692, 0), (.0935, 1.722, 0), (.080, 1.748, 0), (.048, 1.760, 0), (.004, 1.757, 0)]
ab = np.linspace(0, 2 * math.pi, 28, endpoint=False); HAT = np.array([np.stack([np.sin(ab) * r, y + e * (.016 * np.sin(ab * 2 + .8) + .010 * np.sin(ab * 3) - .012 * np.cos(ab)), np.cos(ab) * r * 1.10 - .012], 1) for r, y, e in prof]); c_, s_ = math.cos(-.10), math.sin(-.10); Y, Z = HAT[..., 1] - 1.65, HAT[..., 2]; HAT[..., 1], HAT[..., 2] = 1.65 + Y * c_ - Z * s_, Y * s_ + Z * c_
def hat_paint(P, N):
    Y, Z = P[:, 1] - 1.65, P[:, 2]; y, z = 1.65 + Y * c_ + Z * s_, (-Y * s_ + Z * c_ + .012) / 1.10; r, a = np.hypot(P[:, 0], z), np.arctan2(P[:, 0], z); u = np.where(r > .101, r, .101 + (y - 1.668)); under = N[:, 1] < -.2
    ring = np.sin(u * 2 * math.pi / .0115); plait = np.sin(a * 58 + np.floor(u / .0115) * 2.1); c = flat(P, '#f0c878'); c = over(c, '#d9a556', .75 * sm(-ring, .2, .9)); c = over(c, '#fbe3a4', .7 * sm(plait * (ring > -.2), .3, .9)); c = over(c, '#c98f4b', .35 * under); rib = (r < .1045) * (y > 1.665) * (1 - sm(y, 1.697, 1.6985)); c = over(c, '#34508f', rib); return c, np.where(under, -.9, .15 * ring - 1.0 * line(y - 1.700, .004) * (r < .11))
loft('hat', HAT, lambda P: W(P, head=1), hat_paint)
def sandal(P, N):
    x, y, z = np.abs(P[:, 0]) - .086 - .1 * P[:, 2], P[:, 1], P[:, 2]; c = flat(P, SK1); st = np.maximum(line(z - .062 + np.abs(x) * .25, .010), np.maximum(line(y - .084, .0065), (z < -.02) * line(z + .055 + (y - .05) * .1, .009))); c = over(c, '#6b4433', st); c = over(c, '#8a5b41', sm(.029 - y, 0, .001)); c = over(c, '#4c3128', sm(.010 - y, 0, .001)); return c, -.8 * line(y - .031, .004)
feet('hat', sandal, fat=.94)
BAG = (-.175, .93, .030)
bag = lambda P: smin(box(P, BAG, (.030, .062, .082), .022), box(P, (BAG[0] - .010, BAG[1] + .018, BAG[2]), (.030, .044, .084), .020), .004)
def bag_paint(P, N): y, z = P[:, 1] - BAG[1], P[:, 2] - BAG[2]; c = flat(P, '#c98d55'); c = over(c, '#7a4a2e', line(y + .024, .004) * (np.abs(z) < .085)); c = over(c, '#f6dc9a', np.hypot(y + .018, z) < .009); return c, .5 * sm(y, .02, .05) - 1. * line(y + .028, .004)
soft('hat', bag, (-.23, .84, -.07), (-.12, 1.02, .13), .005, 200, lambda P: W(P, hips=1), bag_paint)
def strap(who, pts, wide, thick, w, color, body, lift=.004):  # a band laid on the cloth under it
    P = np.array(pts, float); t = np.linspace(0, len(P) - 1, 13); P = np.stack([np.interp(t, np.arange(len(P)), P[:, i]) for i in range(3)], 1); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    for _ in range(12): P = P + (np.clip(lift - body(P), -.03, .03) * .8)[:, None] * grad(body, P, .01)
    up = grad(body, P, .02); tn = np.gradient(P, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); sd = np.cross(tn, up); sd /= np.linalg.norm(sd, axis=1, keepdims=True)
    loft(who, np.stack([P + sd * wide + up * -.004, P + sd * wide * .9 + up * thick, P - sd * wide * .9 + up * thick, P - sd * wide + up * -.004], 1), w, lambda P, N: (flat(P, color), 0 * P[:, 0]))
under1 = lambda P: melt(.04, blouse(P), SKIRTED(mir(P)))
for z in (1, -1): strap('hat', [(-.150, .985, BAG[2] + z * .055), (-.100, 1.09, z * .085), (0, 1.21, z * .11), (.075, 1.33, z * .085), (.098, 1.42, z * .018)], .0085, .004, trunk_w, '#8a5836', under1)

# ================================================================ 2. 'pack': blue T-shirt, khaki shorts, backpack, short black hair, trainers
SK2, BL2 = '#eeb891', '#dc8a6c'
def tee(P):
    q = mir(P); t, a = arm_at(P); arm = np.maximum(cap(q, SH + (.010, 0, 0), SH + D * .22, .056, .064), t - .190); low = melt(.06, ell(q, (0, 1.0, 0), (.158, .20, .110)), TORSO(q, 1.14, .014)); d = np.maximum(melt(.045, low, arm), .895 + .012 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 3) - P[:, 1]); neck = np.hypot(q[:, 0], P[:, 2] + .014) - .066
    d = np.maximum(d, -np.maximum(neck, 1.395 - P[:, 1])) - .0060 * cloth(P, sleeve) * (.25 + .75 * sm(P[:, 1], .90, 1.0)); hollow = np.maximum(low + .020, P[:, 1] - .93); return np.maximum(d, -hollow)
def tee_paint(P, N):
    h = cloth(P, sleeve); c = flat(P, '#5f9fd6'); t, _ = arm_at(P); s = sleeve(P) > .5; h = h - .9 * line(t - .176, .003) * s - .9 * line(P[:, 1] - .915, .003); band = line(P[:, 1] - 1.235, .030); c = over(c, '#fbf7ee', sm(band, .4, .6) * (~s)); return c, h - .9 * line(np.hypot(P[:, 0], P[:, 2] + .014) - .080, .003) * (P[:, 1] > 1.38)
soft('pack', tee, (-.38, .86, -.18), (.38, 1.46, .18), .0055, 900, lambda P: split(P, .2), tee_paint, tint=1, flap=lambda P: sm(1.0 - P[:, 1], 0, .1) * .4)
def shorts(P):
    q = mir(P); d = melt(.04, ell(q, (0, .92, -.012), (.150, .10, .112)), cap(q, (.078, .86, -.002), (.098, .56, .004), .098, .098)); d = np.maximum(d, np.maximum(.535 - q[:, 1], q[:, 1] - 1.0)) - .0055 * legcloth(P); leg = cap(q, (.090, .7, 0), (.098, .5, .004), .086, .086); return np.maximum(d, -np.maximum(leg, q[:, 1] - .575))
def leg_split(P): h = sm(P[:, 1], .80, .95)[:, None]; return leg_w(P) * (1 - h) + W(P, hips=1) * h
def shorts_paint(P, N):
    q = mir(P); c = flat(P, '#dcc79a'); h = legcloth(P) * .9; h -= .9 * line(P[:, 1] - .562, .003); side = N[:, 0] * np.sign(P[:, 0]); pocket = (P[:, 2] < -.03) * (np.maximum(np.abs(q[:, 0] - .078) - .040, np.abs(P[:, 1] - .865) - .043)); h -= .9 * (P[:, 2] < -.03) * line(pocket, .003); return over(c, '#c3aa7c', .5 * (P[:, 2] < -.03) * line(pocket, .004)), h - .7 * line(P[:, 0], .003) * (P[:, 1] > .8)
soft('pack', shorts, (-.23, .51, -.17), (.23, 1.02, .17), .0055, 600, leg_split, shorts_paint)
limbs('pack', SK2, BL2, 1.10, from_=.13, upto=.66); head('pack', SK2, BL2, ('#2f1d18', '#7a4a30'), '#1d1a22', w=1.07)
rng = np.random.default_rng(8); L2 = []
for ring, (y, r, n, ln) in enumerate(((1.700, .045, 9, .075), (1.675, .078, 13, .085), (1.630, .090, 15, .080), (1.585, .088, 12, .060))):
    for i in range(n):
        a = 2 * math.pi * (i + .5 * (ring % 2)) / n + rng.normal() * .10; f = math.cos(a)
        if ring > 1 and f > .35: continue
        s, z = math.sin(a), f; out = .024 + .016 * rng.random(); drop = ln * (.85 + .3 * rng.random()); sw = .018
        L2.append(([(s * r * .8, y + .014, z * r * .92 - .014), (s * (r + out * .7) + sw * .4, y - drop * .35, z * (r + out * .7) - .014), (s * (r + out * .8) + sw, y - drop, z * (r + out * .55) - .016)], .0235, .003))
for x in (-.05, -.028, -.004, .022, .046): L2.append(([(x * .8, 1.690, .045), (x * 1.1 + .006, 1.665, .090 - abs(x) * .3), (x * 1.1 + .020, 1.618 - abs(x) * .2, .098 - abs(x) * .5)], .019, .003))
for s in (-1, 1): L2.append(([(s * .076, 1.63, .018), (s * .080, 1.59, .022), (s * .078, 1.555, .018)], .011, .003))
soft('pack', hairf(L2, ((0, 1.634, -.018), (.083, .088, .096))), (-.15, 1.48, -.17), (.15, 1.77, .15), .0040, 850, lambda P: W(P, head=1), hair_paint('#1f1b2a', '#383444', '#7683a8', 1.655), big=1.2)
feet('pack', sneaker('#e4553f'), fat=1.10)
def pack(P): q = mir(P); return melt(.012, box(P, (0, 1.215, -.190), (.140, .200, .072), .060), box(P, (0, 1.12, -.262), (.105, .085, .034), .028), cap(q, (0, 1.405, -.20), (.085, 1.385, -.195), .046, .040), cap(q, (.138, 1.06, -.19), (.138, 1.14, -.19), .030, .030)) - .003 * ridge(P * (9, 5, 9))
def pack_paint(P, N):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; back = N[:, 2] < -.2; c = flat(P, '#e98a3a'); c = over(c, '#c96a2c', .9 * (y < 1.055)); flapl = y - 1.300 - .02 * np.cos(x * 14); c = over(c, '#f6a94e', sm(flapl, 0, .003) * (N[:, 2] < .4)); h = .4 * ridge(P * (9, 5, 9)) - 1.1 * line(flapl + .006, .005) * back - .9 * line(y - 1.198, .003) * back * (np.abs(x) < .1) - .9 * line(np.abs(x) - .110, .005) * back * (y < 1.21)
    st = (np.abs(np.abs(x) - .055) < .0095) * (y > 1.20) * back; c = over(c, '#4a3a36', st); c = over(c, '#f7e6c0', (np.abs(np.abs(x) - .055) < .013) * (np.abs(y - 1.245) < .011) * back); c = over(c, '#4a3a36', (np.abs(x) < .06) * line(y - 1.19, .003) * back); return c, h
soft('pack', pack, (-.2, .98, -.32), (.2, 1.49, -.08), .0060, 520, lambda P: ramp(P, P[:, 1], ['spine', 'chest'], [1.10], .05), pack_paint)
for s in (-1, 1): strap('pack', [(s * .100, 1.36, -.13), (s * .102, 1.42, -.04), (s * .105, 1.40, .05), (s * .118, 1.29, .10), (s * .145, 1.17, .07), (s * .165, 1.10, -.03), (s * .14, 1.07, -.13)], .021, .010, trunk_w, '#c96a2c', tee)

# ================================================================ 3. 'bob': loose yellow shirt with rolled sleeves, rolled blue jeans, short black hair, trainers
SK3, BL3 = '#f3c09a', '#e88a74'
def shirt(P):
    q = mir(P); t, a = arm_at(P); arm = np.maximum(melt(.03, cap(q, SH + (.006, 0, 0), SH + D * UP, .053, .052), cap(q, SH + D * UP, SH + D * .34, .052, .050)), t - .335); roll = np.maximum(np.linalg.norm(a, axis=1) - .056, np.abs(t - .325) - .021)
    low = melt(.08, ell(q, (0, .96, -.012), (.190, .25, .140)), TORSO(q, 1.03, .020)); an = np.arctan2(P[:, 0], P[:, 2]); hem = .835 + .022 * np.cos(an * 2); d = melt(.045, low - .010 * np.sin(an * 5 + 1) * sm(1.08 - P[:, 1], 0, .22), arm); d = np.maximum(np.minimum(d, roll), np.maximum(hem - P[:, 1], -9)); neck = np.hypot(q[:, 0], P[:, 2] + .010) - .060
    d = np.maximum(d, -np.maximum(neck, 1.40 - P[:, 1])); col = np.maximum(np.maximum(neck - .024 + (P[:, 1] - 1.41) * .35, -(neck - .002)), np.abs(P[:, 1] - 1.428 + P[:, 2] * .28) - .024); return np.maximum(np.minimum(d, col) - .0065 * cloth(P, sleeve) * (.25 + .75 * sm(P[:, 1], .84, .96)), -np.maximum(low + .024, P[:, 1] - .860))
def shirt_paint(P, N):
    h = cloth(P, sleeve); c = flat(P, '#f7dc8c'); t, _ = arm_at(P); s = (sleeve(P) > .5) | (t > .24) * (np.abs(P[:, 0]) > .2); an = np.arctan2(P[:, 0], P[:, 2]); w = np.sin(an * 5 + 1) * sm(1.08 - P[:, 1], 0, .22); h = np.clip(h + w * .5, -1, 1); h -= 1.1 * line(t - .303, .004) * s; c = over(c, '#fbeab4', .7 * (t > .305) * s); front = N[:, 2] > .3
    h -= .8 * line(P[:, 0] - .015, .003) * front; c = over(c, '#ffffff', front * (np.hypot(P[:, 0], np.mod(P[:, 1], .075) - .037) < .006)); h -= .8 * line(P[:, 1] - 1.335, .003) * (N[:, 2] < -.2); return c, h - 1. * line(P[:, 1] - 1.402 + P[:, 2] * .28, .006) * (np.abs(P[:, 0]) < .1)
soft('bob', shirt, (-.42, .77, -.18), (.42, 1.48, .18), .0055, 1500, lambda P: split(P, .3), shirt_paint, tint=1, flap=lambda P: sm(1.02 - P[:, 1], 0, .18) * .7)
def jeans(P):
    q = mir(P); d = melt(.04, ell(q, (0, .91, -.012), (.146, .11, .112)), cap(q, (.076, .85, -.004), (.088, .52, .010), .094, .063), cap(q, (.088, .52, .010), (.086, .17, -.012), .063, .062)); d = np.maximum(d, .165 - q[:, 1]); cuff = np.maximum(np.hypot(q[:, 0] - .086, P[:, 2] + .013) - .071, np.abs(q[:, 1] - .185) - .027); d = np.minimum(d - .0060 * legcloth(P), cuff); leg = np.hypot(q[:, 0] - .086, P[:, 2] + .013) - .059; return np.maximum(np.maximum(d, q[:, 1] - 1.0), -np.maximum(leg, q[:, 1] - .20))
def jeans_paint(P, N):
    q = mir(P); y = P[:, 1]; h = legcloth(P); side = q[:, 0] - .088; wear = np.exp(-((y - .60) / .13) ** 2) * sm(np.abs(N[:, 2]), .5, 1); c = flat(P, '#6f9ed2'); c = over(c, '#9cc3ea', .6 * wear * noise(P * (60, 14, 60))); c = over(c, '#c3dcf3', y < .213); h -= 1.2 * line(y - .214, .004); seam = line(P[:, 2] + .005, .0025) * (N[:, 0] * np.sign(P[:, 0]) > .5); h -= .8 * seam; c = over(c, '#48719f', .6 * seam)
    pk = np.maximum(np.abs(q[:, 0] - .072) - .040, np.abs(y - .865) - .044); return over(c, '#48719f', .7 * line(pk, .003) * (N[:, 2] < -.3)), h
soft('bob', jeans, (-.2, .14, -.16), (.2, 1.02, .16), .0055, 900, lambda P: leg_split(P), jeans_paint)
limbs('bob', SK3, BL3, .98, from_=.28, legs=False)
soft('bob', lambda P: np.maximum(cap(mir(P), (.085, .26, -.012), (.084, .09, -.02), .043, .033), np.maximum(P[:, 1] - .24, .08 - P[:, 1])), (-.15, .06, -.08), (.15, .26, .05), .005, 130, leg_w, skin_paint(SK3, BL3))
head('bob', SK3, BL3, ('#2c1a18', '#8a5236'), '#2a2028')
rng = np.random.default_rng(12); L3 = []
for ring, (r, y0, y1, n) in enumerate(((.080, 1.66, 1.475, 19), (.055, 1.70, 1.52, 13))):
    for i in range(n):
        a = 2 * math.pi * (i + .5) / n + rng.normal() * .05; s, z = math.sin(a), math.cos(a)
        if z > .52: continue
        e = y1 + rng.random() * .03 + .012 * z; k = 1 + ring * .30; L3.append(([(s * r * .85, y0 + .01, z * r * .92 - .012), (s * r * 1.17 * k, y0 - .065, z * r * 1.20 * k - .014), (s * r * 1.24 * k, (y0 + e) / 2 - .03, z * r * 1.27 * k - .014), (s * r * 1.02 * k + .010, e + .012, z * r * 1.02 * k - .010)], .0245, .006))
for i, x in enumerate((-.062, -.044, -.024, -.004, .018, .038, .058)): L3.append(([(x * .7, 1.700, .040), (x * 1.0, 1.665, .086 - abs(x) * .28), (x * 1.10 + .004, 1.600 - .006 * (i % 2) - abs(x) * .55, .098 - abs(x) * .50)], .0185, .003))
soft('bob', hairf(L3, ((0, 1.636, -.018), (.086, .092, .098))), (-.15, 1.43, -.17), (.15, 1.78, .15), .0040, 950, lambda P: ramp(P, -P[:, 1], ['head', 'hair0'], [-1.535], .045), hair_paint('#231d2c', '#403947', '#8890b0', 1.640), flap=lambda P: sm(1.56 - P[:, 1], 0, .1) * .5, big=1.2)
feet('bob', sneaker('#e3cf9f', lace='#fffaf0', sock='#f3c09a'), fat=1.0)

# ---------------------------------------------------------------- one atlas for all: join, unwrap, pack
V = np.concatenate([p['V'] for p in PARTS]); off = np.cumsum([0] + [len(p['V']) for p in PARTS]); T = np.concatenate([p['T'] + o for p, o in zip(PARTS, off)]); PID = np.concatenate([np.full(len(p['T']), i) for i, p in enumerate(PARTS)]); N = np.concatenate([p['N'] for p in PARTS]); WT = np.concatenate([p['w'] for p in PARTS])
big = np.concatenate([np.full(len(p['V']), p['big']) for p in PARTS]); o = mesh(V * big[:, None] + (off.searchsorted(np.arange(len(V)), 'right') * 5.)[:, None], T); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='ADD', margin=.0011, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
UV = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2); LI = np.empty(len(o.data.polygons) * 3, int); o.data.polygons.foreach_get('vertices', LI); assert (LI.reshape(-1, 3) == T).all(); UV = UV.reshape(-1, 3, 2); log('unwrapped', len(T))

# covered places: rays from each vertex against its own person
occ = np.ones(len(V)); rng = np.random.default_rng(1); RAY = rng.normal(size=(40, 3)); RAY /= np.linalg.norm(RAY, axis=1, keepdims=True)
for who in ('hat', 'pack', 'bob'):
    f = np.array([PARTS[i]['who'] == who for i in PID]); tree = BVHTree.FromPolygons(V.tolist(), T[f].tolist())
    for v in np.unique(T[f]):
        R_ = RAY + N[v] * 1.02; R_ /= np.linalg.norm(R_, axis=1, keepdims=True); p = Vector(V[v] + N[v] * .008); s = 0
        for r in R_: h = tree.ray_cast(p, Vector(r), .35); s += 1 if h[0] is None else min(1, h[3] / .35) ** .7 * .8
        occ[v] = s / 40
log('covered places')

# ---------------------------------------------------------------- paint each texel from its place in 3D
S = SIZE; img = np.zeros((S, S, 4)); hit = np.zeros((S, S), bool); rows_, bcs, tid = [], [], []
for i, t in enumerate(UV * S):
    lo, hi = np.floor(t.min(0) - .5).astype(int).clip(0, S - 1), np.ceil(t.max(0) + .5).astype(int).clip(0, S - 1); X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); X, Y = X.ravel(), Y.ravel(); a, b, c = t; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-9: continue
    u = ((b[1] - c[1]) * (X + .5 - c[0]) + (c[0] - b[0]) * (Y + .5 - c[1])) / d; v = ((c[1] - a[1]) * (X + .5 - c[0]) + (a[0] - c[0]) * (Y + .5 - c[1])) / d; m = (u > -1e-3) & (v > -1e-3) & (u + v < 1.001); rows_.append(np.stack([X[m], Y[m]], 1)); bcs.append(np.stack([u[m], v[m], 1 - u[m] - v[m]], 1)); tid.append(np.full(m.sum(), i))
XY, bc, tid = np.concatenate(rows_), np.concatenate(bcs), np.concatenate(tid); at = lambda A: (A[T[tid]] * (bc[..., None] if A.ndim > 1 else bc)).sum(1); P_, N_, O_ = at(V), at(N), at(occ); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); log('texels', len(XY) / S / S)
for i, p in enumerate(PARTS):
    m = PID[tid] == i; c, h = p['paint'](P_[m], N_[m]); h = np.clip(h, -1.2, 1.1) * .5 + 1.5 * (np.clip(O_[m], 0, .85) - .62); X, Y = XY[m].T; img[Y, X, :3] = c; img[Y, X, 3] = .75 + .25 * np.clip(h, -1, 1); hit[Y, X] = True
for _ in range(10):      # bleed the islands outwards so mip levels stay clean
    s, n = np.zeros_like(img), np.zeros((S, S))
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(hit, d, (0, 1)); s += np.roll(img, d, (0, 1)) * r[..., None]; n += r
    m = ~hit & (n > 0); img[m] = s[m] / n[m][:, None]; hit |= m
img[~hit] = (.7, .7, .75, .75); from PIL import Image
a8 = np.round(img[..., 3] * 255 / 4) * 4; Image.fromarray(np.dstack([np.round(img[..., :3].clip(0, 1) * 255), a8.clip(0, 255)]).astype('u1')[::1], 'RGBA').save(OUT + '/bake/people.webp', quality=66, alpha_quality=60, method=6, exact=True); log('people.webp', os.path.getsize(OUT + '/bake/people.webp') // 1024, 'KB')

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
TINT = np.concatenate([np.full(len(p['V']), p['tint']) for p in PARTS]); FLAP = np.concatenate([p['flap'] for p in PARTS])
for who in ('hat', 'pack', 'bob'):
    f = np.array([PARTS[i]['who'] == who for i in PID]); key = np.concatenate([T[f].reshape(-1, 1), np.round(UV[f].reshape(-1, 2) * 65535)], 1).astype(int); K, idx = np.unique(key, axis=0, return_inverse=True); vi = K[:, 0]; w = WT[vi]; j = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, j, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1)
    at_ = dict(POSITION=put(V[vi].astype('<f4'), 5126, 'VEC3', box_=True), NORMAL=put(np.hstack([np.round(N[vi] * 127), 0 * N[vi][:, :1]]).astype('i1'), 5120, 'VEC3', norm=True), TEXCOORD_0=put(K[:, 1:].astype('<u2'), 5123, 'VEC2', norm=True), COLOR_0=put(np.round(np.stack([TINT[vi], FLAP[vi], occ[vi], 1 + 0 * occ[vi]], 1).clip(0, 1) * 255).astype('u1'), 5121, 'VEC4', norm=True), JOINTS_0=put(j.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=put(w.astype('u1'), 5121, 'VEC4', norm=True))
    meshes.append(dict(name=who, primitives=[dict(attributes=at_, indices=put(idx.reshape(-1).astype('<u2'), 5123, 'SCALAR', 34963))])); nodes.append(dict(name=who, mesh=len(meshes) - 1, skin=0)); log(who, f.sum(), 'triangles', len(K), 'vertices')
j = dict(asset=dict(version='2.0', generator='people.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], buffers=[dict(byteLength=len(out))], bufferViews=views, accessors=acc, meshes=meshes, nodes=nodes, skins=[dict(joints=list(range(len(BONES))), inverseBindMatrices=ib)], scenes=[dict(nodes=[i for i, n in enumerate(nodes) if n['name'] not in par])], scene=0)
J_ = json.dumps(j, separators=(',', ':')).encode(); J_ += b' ' * (-len(J_) % 4); open(OUT + '/models/people.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J_) + len(out)) + struct.pack('<II', len(J_), 0x4E4F534A) + J_ + struct.pack('<II', len(out), 0x004E4942) + out); log('people.glb', os.path.getsize(OUT + '/models/people.glb') // 1024, 'KB')
