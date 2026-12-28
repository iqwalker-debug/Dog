"""Models, paints and exports the baked summer dogs (src/dogmesh.js draws them).

  python tools/blender/dogs.py BUILD public      (needs the bpy module; two to four minutes a build)

BUILD is a file in tools/blender/dogs/: one file per build, one entry in its PAINTS per breed that wears it.
Writes public/models/dog-BUILD.glb, public/bake/dog-BREED.webp (one paint per breed) and public/bake/dog-BUILD-n.webp.

To add or change a breed (touch only the breed's own file and its own block in src/breeds.js):
  1. tools/blender/dogs/BUILD.py. SPEC: coat 'short', 'long' (feathers and tufts) or 'wool' (curls); W width; g sole height below the
     torso centre (about -(legH / size) + 0.07); sn, fl and tail = (n, len, root, bend) MUST repeat snout, furLen (x 0.6 under 0.04) and
     the tail table of src/dog.js, because the skin hangs on that rig; tr tail radius at root and tip; ear 'flop', 'erect', 'bat', 'tipped';
     ear_size: flop = length, half width, thickness, how far it stands out; standing = length, half width, lean; fringe = how much feather;
     gear 'harness', 'collar', 'both' or ''; tris = near, far. The other keys and their defaults are at SPEC = dict(...) below.
     Optional: extra() adds shapes, head() and jaws() replace the face, grooves() cuts, marks(name, c) returns [(ramp, mask)] layers.
     Shapes: E(bone, centre, radii, pitch, blend), C(bone, from, to, radius, radius, blend); H(x, y, z) is head space. x is mirrored.
     PAINTS: coat = five colors, shade to light, close together: the light draws the fur, the paint stays calm. White is 'white', black 'black'.
  2. src/breeds.js: add  model: 'BUILD',  to the breed's block. Without it the game shows the dog built in code.
  3. npm run build, serve dist, then  node tools/dog_sheet.cjs http://127.0.0.1:PORT OUT_DIR breed,breed : front, side, behind and face.
  Tune in this order: silhouette from behind and the side, ears, markings, face, then color. Light, shade and rim are shared in src/dogmesh.js.

Everything is in the game's rig space: +z forward, +y up, origin at the torso centre, x mirrored.
A dog is a list of soft shapes, each owned by a bone. The shapes melt into one skin (surface nets on a distance
field), the skin is reduced in Blender, unwrapped, weighted by how near each bone's shapes are, and painted texel by
texel in 3D, so no seam shows. Curly and long coats also get a groom: real locks on the skin, projected into the maps,
and the skin follows their height, so the outline shows them too, while its normals stay those of the smooth body.
"""
import sys, os, math, time
import numpy as np, bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

BREED, OUT = sys.argv[1], sys.argv[2]
SPEC = dict(back=0, head=1.08, elbow=-.205, knee=-.225, hock=.185, muscle=1, bulk=None, eye=(.065, .05, .096), eye_r=.027, eye_big=.92, socket=.0352, nose=None, nose_size=1, fringe=1, lift=None)
BROWN, BLUE = ('#38190d', '#8a5230'), ('#3f7fae', '#a9dcf5')      # eyes: deep, glow
def extra(): return []        # a breed file may add shapes, replace head() or jaws(), cut grooves, and paint markings
def grooves(): return []
def marks(name, c): return []
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dogs', BREED + '.py'); OWN = {}; exec(compile(open(FILE).read(), FILE, 'exec'), globals(), OWN)
SPEC.update(OWN.pop('SPEC')); globals().update(OWN); SPEC['eye_r'] *= SPEC['eye_big']
COAT = SPEC['coat']; WOOL, LONG = COAT == 'wool', COAT == 'long'; LOCKS = WOOL or LONG
rng = np.random.default_rng(5)
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)

# ---------------------------------------------------------------- the rig, same numbers as src/dog.js
W, GROUND = SPEC['W'], SPEC['g']
NECK, HEAD_S = np.array([0, 0.4, 0.64]), SPEC['head']
SN = SPEC['sn'] * 0.92
TAIL = dict(zip(('n', 'len', 'root', 'bend'), SPEC['tail']))
BACK = SPEC['back']                         # how far the hind end sits behind the usual place
TAIL_AT = np.array([0, 0.14, -0.6 if BACK else -0.4016])
EYE = np.array(SPEC['eye']) * (W, 1, 1)
EAR = np.array({'flop': (0.112 * W + SPEC['fl'] * 0.3, 0.115, -0.03), 'tipped': (0.112 * W + SPEC['fl'] * 0.3, 0.115, -0.03), 'erect': (0.075, 0.15, -0.04), 'bat': (0.1, 0.14, -0.03)}[SPEC['ear']])
JAW = np.array([0, -0.065, 0.02])
LEG_X = 0.13 * W
g = GROUND; ELBOW, KNEE, HOCK, MUS = SPEC['elbow'], SPEC['knee'], SPEC['hock'], SPEC['muscle']
JOINT = {                                     # bone heads; the legs are mirrored
    'body': (0, 0, 0), 'neck': (0, 0.12, 0.42), 'head': tuple(NECK), 'jaw': tuple(NECK + HEAD_S * JAW), 'tongue': tuple(NECK + HEAD_S * (JAW + (0, 0.012, SN * 0.5))),
    'fu': (LEG_X + 0.008, -0.05, 0.405), 'fl': (LEG_X, ELBOW, 0.300), 'fm': (LEG_X - 0.004, g + 0.110, 0.338), 'fp': (LEG_X - 0.004, g + 0.045, 0.354),
    'hu': (LEG_X - 0.025, 0.0, BACK - 0.205), 'hl': (LEG_X + 0.004, KNEE, BACK - 0.150), 'hm': (LEG_X - 0.006, g + HOCK, BACK - 0.325 + (.03 if BACK else 0)), 'hp': (LEG_X - 0.006, g + 0.045, BACK - 0.2504),
}
J = {k: np.array(v, float) for k, v in JOINT.items()}
def rx(a):
    c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
tail_pts, m, p = [TAIL_AT], rx(TAIL['root']), TAIL_AT
for i in range(TAIL['n']):
    if i: m = m @ rx(TAIL['bend'])
    J[f'tail{i}'] = p; p = p + m @ np.array([0, 0, -TAIL['len']]); tail_pts.append(p)
H = lambda x, y, z: tuple(NECK + HEAD_S * np.array([x, y, z]))

# ---------------------------------------------------------------- shapes: e = ellipsoid (centre, radii, pitch), c = tapered capsule
F = 0.032 if WOOL else 0.014 if LONG else 0.0                      # wool adds bulk under the locks
LF = 0.017 if WOOL else 0.004 if LONG else SPEC['bulk'] or 0.0                    # and turns the legs into columns
def E(b, c, r, pitch=0, k=0.05): return ('e', b, np.array(c, float), np.array(r, float), pitch, k)
def C(b, a, d, ra, rb, k=0.05): return ('c', b, np.array(a, float), np.array(d, float), (ra, rb), k)
x = LEG_X
SHAPES = [
    E('body', (0, -0.012, 0.21), (0.192 * W + F, 0.232 + F, 0.31), 0.05),                     # rib cage, deepest behind the elbows
    E('body', (0, -0.02, 0.415), (0.125 + F, 0.175 + F, 0.135), 0, 0.07),                     # breastbone
    C('body', (0, 0.128, 0.33), (0, 0.112, -0.20 + BACK), 0.108 + F, 0.108 + F, 0.07),               # back
    E('body', (0, 0.048, -0.08 + BACK / 2), (0.142 * W + F, 0.142 + F, 0.24 - BACK / 2), -0.10, 0.08),              # loin, tucked up
    E('body', (0, 0.068, -0.275 + BACK), (0.142 * W + F, 0.148 + F, 0.165), 0.12, 0.07),             # croup
    C('neck', (0, 0.115, 0.42), (0, 0.33, 0.575), 0.146 + F, 0.118 + F, 0.09),                # neck
    C('neck', (0, 0.00, 0.47), (0, 0.27, 0.61), 0.102 + F, 0.092 + F, 0.07),                  # throat line
    E('body', (0.098 * W, 0.055, 0.335), (0.064 + F, 0.165, 0.092 + F), 0.42, 0.045),         # shoulder blade
    # foreleg
    C('fu', (x + 0.006, -0.045, 0.40), (x, ELBOW + 0.005, 0.305), 0.060 + F, 0.050 + LF, 0.06),
    E('fu', (x + 0.002, -0.085, 0.305), (0.050 + F, 0.105, 0.066 + F), 0.25, 0.035),          # triceps
    C('fl', (x, ELBOW, 0.305), (x - 0.004, g + 0.115, 0.338), 0.049 + LF, 0.0295 + LF, 0.03),
    E('fl', (x + 0.006, ELBOW - 0.060, 0.318), (0.040 + LF, 0.085 * MUS, 0.047 + LF), 0.1, 0.03),          # forearm muscle
    C('fm', (x - 0.004, g + 0.110, 0.338), (x - 0.004, g + 0.052, 0.352), 0.0315 + LF, 0.032 + LF, 0.02),
    # hind leg
    C('hu', (x - 0.028, -0.005, BACK - 0.215), (x - 0.002, KNEE + 0.010, BACK - 0.155), 0.106 + F, 0.062 + LF * 0.6, 0.085),
    E('hu', (x - 0.020, -0.075, BACK - 0.300), (0.062 + F, 0.165 * (1 + MUS) / 2, 0.092 + F), -0.18, 0.04),         # hamstrings
    E('hu', (x + 0.002, KNEE - 0.010, BACK - 0.145), (0.044 + F, 0.050, 0.046 + F), 0, 0.03),             # knee
    C('hl', (x + 0.002, KNEE - 0.010, BACK - 0.165), (x - 0.006, g + HOCK + 0.005, J['hm'][2] + 0.007), 0.056 + LF * 0.7, 0.0265 + LF, 0.035),
    E('hl', (x + 0.000, KNEE - 0.060, BACK - 0.232), (0.037 + LF, 0.080 * MUS, 0.043 + LF), 0.85, 0.03),        # calf
    E('hm', (x - 0.006, g + HOCK + 0.007, J['hm'][2] - 0.009), (0.022 + LF, 0.030, 0.024 + LF), 0.3, 0.02),      # point of the hock
    C('hm', (x - 0.006, g + HOCK - 0.005, J['hm'][2] + 0.005), (x - 0.006, g + 0.052, BACK - 0.258), 0.0285 + LF, 0.029 + LF, 0.022),
]
for b, z in (('fp', 0.366), ('hp', BACK - 0.240)):   # paws: a pad and four arched toes
    px, f = J[b][0], LF * 0.35
    SHAPES.append(E(b, (px, g + 0.040, z), (0.041 + f, 0.036 + f, 0.047 + f), 0, 0.02))
    for dx, dz in ((-0.034, 0.030), (-0.0125, 0.045), (0.0125, 0.045), (0.034, 0.030)):
        SHAPES.append(E(b, (px + dx * (1 + f * 4), g + 0.026, z + dz), (0.0155 + f * 0.6, 0.0255 + f * 0.4, 0.032 + f * 0.6), 0.25, 0.007))
r0, r1 = SPEC['tr']
for i in range(TAIL['n']):
    a, b = r0 + (r1 - r0) * i / TAIL['n'], r0 + (r1 - r0) * (i + 1) / TAIL['n']
    SHAPES.append(C(f'tail{i}', tail_pts[i], tail_pts[i + 1], a, b, 0.05 if i == 0 else 0.006))
if LONG:   # feathers: chest, belly, breeches, backs of the forelegs, and a flag on the tail that hangs from the bone
    big = SPEC['fringe']
    SHAPES += [
        E('neck', (0, 0.19, 0.50), (0.150, 0.165, 0.130), 0.5, 0.08), E('body', (0, -0.085, 0.455), (0.100, 0.165, 0.105), 0.1, 0.07),
        E('body', (0, -0.185, 0.10), (0.080, 0.050 + 0.045 * big, 0.24), 0.10, 0.07),
        E('hu', (x - 0.016, -0.105, -0.345), (0.058, 0.165, 0.070 + 0.020 * big), -0.12, 0.05), E('fl', (x, -0.265, 0.268), (0.020, 0.095, 0.022 + 0.020 * big), 0.1, 0.03),
    ]
    for i in range(TAIL['n']):
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, -d[2], d[1]]); dn = dn if dn[1] < 0 else -dn; hang = (.35 + .65 * math.sin(math.pi * min(1, (i + .8) / TAIL['n']))) * 0.055 * big ** 2
        SHAPES.append(C(f'tail{i}', tail_pts[i] + dn * hang * .8, tail_pts[i + 1] + dn * hang, 0.030, 0.030, 0.03))
def teddy(): return [   # round skull, full cheeks, soft square muzzle
        E('head', H(0, 0.052, -0.032), (0.158, 0.156, 0.142), 0, 0.06), E('head', H(0, -0.03, -0.04), (0.125, 0.12, 0.12), 0, 0.06),
        C('head', H(0, -0.010, 0.05), H(0, -0.022, 0.06 + SN - 0.004), 0.082, 0.070, 0.045),
        E('head', H(0.036, -0.040, 0.05 + SN * 0.75), (0.046, 0.046, 0.062), 0, 0.03), E('head', H(0.078, -0.030, 0.030), (0.074, 0.088, 0.085), 0, 0.05)]
def hound(): return [
        E('head', H(0, 0.044, -0.022), (0.128, 0.112, 0.138), 0, 0.05), E('head', H(0, -0.030, -0.045), (0.100, 0.095, 0.105), 0, 0.06),
        E('head', H(0, 0.075, -0.105), (0.050, 0.045, 0.045), 0, 0.05),                       # occiput
        C('head', H(0, -0.004, 0.06), H(0, -0.014, 0.06 + SN - 0.010), 0.072, 0.062, 0.035),  # muzzle
        E('head', H(0.030, -0.040, 0.04 + SN * 0.72), (0.036, 0.038, 0.074), 0, 0.022),       # lips
        E('head', H(0.070, -0.020, 0.030), (0.046, 0.058, 0.074), 0, 0.045)]                  # cheek; no brow: the eyes lie on a round forehead, so the look stays calm
def jaw_shapes(): return [C('jaw', H(0, -0.078, 0.02), H(0, -0.080, SN * 0.85 + 0.045), 0.047 + F * 0.5, 0.033 + F * 0.5, 0.03), E('jaw', H(0, -0.088, 0.0), (0.066, 0.040, 0.062), 0, 0.04)]
SHAPES += extra() + (OWN['head'] if 'head' in OWN else teddy if WOOL else hound)()
CUT = grooves()
JAWS = (OWN['jaws'] if 'jaws' in OWN else jaw_shapes)()

def prim(P, s):
    kind, _, a, b, q, _k = s
    if kind == 'e':
        d = P - a
        if q: d = d @ rx(q).astype(P.dtype)       # into the shape's own frame
        k0 = np.sqrt(((d / b) ** 2).sum(1)); k1 = np.sqrt(((d / (b * b)) ** 2).sum(1))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    ba = b - a; h = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1)
    return np.sqrt(((P - a - h[:, None] * ba) ** 2).sum(1)) - (q[0] + (q[1] - q[0]) * h)
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def field(P, shapes, cuts=()):
    P = np.array(P, np.float32); P[:, 0] = np.abs(P[:, 0]); d = None
    for s in shapes: e = prim(P, s); d = e if d is None else smin(d, e, s[5])
    for s in cuts: d = -smin(-d, prim(P, s), s[5])
    return d
skin_f = lambda P: field(P, SHAPES, CUT)
# an eye is a flat lens laid on the skull, so it can never stand out of the outline of the head, whatever head a breed file builds
EYE_R, EYE_DIR = HEAD_S * SPEC['eye_r'] * 1.13, np.array([math.sin(.42), 0, math.cos(.42)])
def on_skull(xy, height):     # points of the eye's own plane (across, up; right eye), pushed along its gaze until they are `height` above the skin
    P = NECK + HEAD_S * EYE + xy[:, :1] * np.array([math.cos(.42), 0, -math.sin(.42)]) + xy[:, 1:] * np.array([0, 1., 0]) + .05 * EYE_DIR
    for _ in range(40): P = P + np.clip(height - SKULL(P), -.02, .02)[:, None] * .8 * EYE_DIR
    return P
SKULL = lambda P: field(P, SHAPES, BARE)
BARE = list(CUT); eye_mid = on_skull(np.zeros((1, 2)), np.zeros(1))[0]; e = .002
eye_n = np.array([float((SKULL((eye_mid + d)[None]) - SKULL((eye_mid - d)[None]))[0]) for d in np.eye(3) * e]); eye_n /= np.linalg.norm(eye_n)
CUT = CUT + [('e', None, eye_mid + eye_n * (.085 - .010), np.full(3, .085), 0, .006)]     # a shallow bed under the lens
def eye_rho(P):               # distance from the middle of the eye, 1 at its rim; far behind the face it counts as far
    d = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1) - eye_mid; X = d @ np.array([math.cos(.42), 0, -math.sin(.42)]); return np.hypot(X, d[:, 1] / 1.08) / EYE_R + 9 * (d @ EYE_DIR < -.06)
def grad(f, P, e=0.002):
    G = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1); return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)

def surface(f, lo, hi, vox):
    """surface nets: one vertex per crossed cell, one quad per crossed edge; fine samples only near the skin"""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / vox / 4).astype(int) * 4 + 1
    cn = (n - 1) // 4 + 1; gi = lambda n_, v: np.stack(np.meshgrid(*[np.arange(k) for k in n_], indexing='ij'), -1).reshape(-1, 3) * v + lo
    coarse = f(gi(cn, vox * 4)).reshape(cn); D = coarse.repeat(4, 0).repeat(4, 1).repeat(4, 2)[2:, 2:, 2:]
    D = np.pad(D, [(0, max(0, k - s)) for k, s in zip(n, D.shape)], mode='edge')[:n[0], :n[1], :n[2]].copy()
    near = np.abs(D) < vox * 9; idx = np.argwhere(near); D[near] = f(idx * vox + lo)
    ins = D < 0; cor = np.array([[i, j, k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]); c = n - 1
    cnt = sum(ins[a:a + c[0], b:b + c[1], e:e + c[2]].astype(int) for a, b, e in cor); cells = np.argwhere((cnt > 0) & (cnt < 8))
    acc, w = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for i in range(8):
        for ax in range(3):
            if cor[i][ax]: continue
            q = cor[i].copy(); q[ax] = 1; A = cells + cor[i]; B = cells + q; da, db = D[tuple(A.T)], D[tuple(B.T)]; m = (da < 0) != (db < 0)
            t = np.where(m, da / np.where(m, da - db, 1), 0); pt = A.astype(float); pt[:, ax] += t; acc[m] += pt[m]; w[m] += 1
    V = acc / w[:, None] * vox + lo; ID = -np.ones(c, int); ID[tuple(cells.T)] = np.arange(len(cells)); Q = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; e = np.zeros(3, int); e[ax] = 1
        a = ins[:n[0] - e[0], :n[1] - e[1], :n[2] - e[2]]; b = ins[e[0]:, e[1]:, e[2]:]
        for flip in (0, 1):
            X = np.argwhere((a & ~b) if not flip else (~a & b)); X = X[(X[:, u] > 0) & (X[:, v] > 0) & (X[:, u] < c[u]) & (X[:, v] < c[v])]
            eu, ev = np.zeros(3, int), np.zeros(3, int); eu[u] = 1; ev[v] = 1
            q = [ID[tuple((X - o).T)] for o in (eu + ev, ev, 0 * eu, eu)]; Q.append(np.stack(q if not flip else q[::-1], 1))
    return V, np.concatenate(Q)

# ---------------------------------------------------------------- Blender helpers. rig (x, y, z) = Blender (x, -z, y)
toB = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
toR = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
bpy.ops.wm.read_factory_settings(use_empty=True)
def new_mesh(name, V, Fc):
    me = bpy.data.meshes.new(name); me.from_pydata(toB(np.asarray(V, float)).tolist(), [], [list(map(int, q)) for q in Fc]); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def verts(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return toR(a.reshape(-1, 3))
def put(o, V): o.data.vertices.foreach_set('co', toB(V).ravel()); o.data.update()
def only(*os):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active = os[0]
def apply(o, kind, **kw):
    md = o.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(md, k, v)
    only(o); bpy.ops.object.modifier_apply(modifier='m')
def tris(o): me = o.data; me.calc_loop_triangles(); a = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def vnormals(V, T):
    N = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for i in range(3): np.add.at(N, T[:, i], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def sm(x_, a, b): t = np.clip((x_ - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- 1. the parts
COAT_TRIS, FAR_TRIS = SPEC['tris']
def part(f, lo, hi, vox, count, density=None):
    V, Q = surface(f, lo, hi, vox)
    V = V - np.clip(f(V), -vox * .4, vox * .4)[:, None] * grad(f, V); o = new_mesh('p', V, Q); apply(o, 'SMOOTH', factor=.5, iterations=2)
    if density:   # more triangles where the player looks: face and paws
        apply(o, 'DECIMATE', ratio=2 * count / len(tris(o)))     # evenly first: the weighted pass keeps face and paws whole, and with a small budget it would eat the trunk
        vg = o.vertex_groups.new(name='d'); d = density(verts(o))
        for lv in np.unique(np.round(d, 1)): vg.add(np.nonzero(np.round(d, 1) == lv)[0].tolist(), float(lv), 'REPLACE')
        apply(o, 'DECIMATE', ratio=count / len(tris(o)), vertex_group='d', invert_vertex_group=True, vertex_group_factor=0.6)
    else: apply(o, 'DECIMATE', ratio=count / (2 * len(Q)))
    return o
def grid(P, close_u=False):   # rows x cols of points -> quads
    n, m = P.shape[:2]; I = np.arange(n * m).reshape(n, m); c = m if close_u else m - 1
    return P.reshape(-1, 3), [(I[a, b], I[a, (b + 1) % m], I[a + 1, (b + 1) % m], I[a + 1, b]) for a in range(n - 1) for b in range(c)]
def face_out(o, f=None):      # make the winding agree with the outside
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
def bulge(o):                 # an open cap: turn it away from its own middle
    V = verts(o); t = tris(o); n = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]])
    if (n * (V[t].mean(1) - V.mean(0))).sum() < 0: o.data.flip_normals()
def uvs(o, UV):               # per-vertex coordinates
    l = o.data.uv_layers.new(name='UVMap') if not o.data.uv_layers else o.data.uv_layers[0]
    vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.asarray(UV, float)[vi].ravel())
def rigid(o, bone): o.vertex_groups.clear(); o.vertex_groups.new(name=bone).add(list(range(len(o.data.vertices))), 1, 'REPLACE'); return o
def box(uv, r): return np.stack([r[0] + uv[:, 0] * (r[2] - r[0]), r[1] + uv[:, 1] * (r[3] - r[1])], 1)
TILE = dict(web=(0, .957, .62, .997), plate=(.64, .905, .80, .997), eye=(.82, .91, .90, .99), eye2=(.915, .91, .995, .99), metal=(.42, .908, .45, .948), nose=(0, .905, .12, .950), tongue=(.14, .905, .30, .950), lid=(.32, .905, .40, .950))
FUR_TOP = 0.9                 # coat islands stay below this line; the tiles above it are painted by hand

skin = part(skin_f, (-.42, GROUND - .03, -1.12), (.42, .92, 1.10), .0065, COAT_TRIS, lambda V: np.clip(0.25 + sm(V[:, 2], .60, .72) * sm(V[:, 1], .2, .32) + 0.6 * sm(-V[:, 1], -g - .12, -g - .05), 0, SPEC.get('face', 1)))
jaw_f = lambda P: field(P, JAWS); jaw = part(jaw_f, (-.16, .18, .55), (.16, .46, .95), .005, 900)
log('skin', len(tris(skin)), 'jaw', len(tris(jaw)))

NZ = SPEC['nose'] or 0.06 + SN + (0.062 if WOOL else 0.044); NS = SPEC['nose_size']
NOSE = [E('head', H(0, -0.002, NZ), np.array((0.034, 0.024, 0.023)) * 1.08 * NS, 0, 0.01), E('head', H(0, -0.020, NZ - 0.002), np.array((0.012, 0.020, 0.018)) * 1.08 * NS, 0, 0.012)]
NCUT = [('e', None, np.array(H(0.0175 * NS, -0.006 * NS, NZ + 0.020 * NS)), np.array([0.0088, 0.0075, 0.012]) * NS, 0, 0.005), ('c', None, np.array(H(0, -0.012, NZ + 0.026 * NS)), np.array(H(0, -0.045 * NS, NZ + 0.022 * NS)), (0.0025, 0.0025), 0.004)]
nose_f = lambda P: field(P, NOSE, NCUT); nose = rigid(part(nose_f, H(-.07, -.07, NZ - .05), H(.07, .05, NZ + .06), .0026, 520), 'head')
v = verts(nose); uvs(nose, box(np.stack([(v[:, 0] / HEAD_S / NS + .04) / .08, ((v[:, 1] - .4) / HEAD_S / NS + .05) / .08], 1).clip(0, 1), TILE['nose']))

ears = []
for s in (-1, 1):   # a folded flap: out from the skull, over, and down along the cheek
    rows = []
    L, wd, th, out_ = (*SPEC['ear_size'], 0)[:4]   # flop: length, half width, thickness, how far it stands out; standing: length, half width, lean outwards
    if SPEC['ear'] in ('erect', 'bat', 'tipped'):   # a standing shell, open to the front; 'tipped' folds its upper half over
        lean = th
        for t in np.linspace(0, 1, 15):
            w = wd * ((1 - t ** 1.7) if SPEC['ear'] != 'bat' else (1 - t ** 3.2)) ** .8 * (1.0 + .25 * math.sin(math.pi * t)) + .003; fold = max(0, t - .5) if SPEC['ear'] == 'tipped' else 0
            cx, cy, cz = lean * L * t + fold * .05, L * (t - fold * 1.75) - .030, .10 * fold * 1.6 - .012 * t; ring = []
            for a in np.linspace(0, 2 * math.pi, 14, endpoint=False):
                X, Z_ = math.cos(a) * w, math.sin(a) * .008 - .55 * w * (1 - (math.cos(a)) ** 2) * (1 - .8 * fold); Z_ += .25 * w
                X, Z_ = X * math.cos(.45) + Z_ * math.sin(.45), -X * math.sin(.45) + Z_ * math.cos(.45)
                ring.append((s * (cx + X), cy, cz + Z_))
            rows.append(ring[::s])
    for t in np.linspace(0, 1, 15) if SPEC['ear'] == 'flop' else ():
        w = wd * (0.42 + 0.72 * math.sin(math.pi * min(1, t * 0.95 + 0.05)) ** 0.8) * (1 - max(0, t - 0.55) ** 2 * (2.6 if not WOOL else 1.7)); w = max(w, 0.006) * (0.35 if t == 1 else 1)
        cx = -0.030 + out_ * float(sm(np.array(t), 0, 0.30)) - 0.016 * t * t; cy = 0.004 + (0.016 if WOOL else 0.007) * math.sin(min(1, t / 0.24) * math.pi) - L * t ** 1.15; cz = 0.014 * t - 0.004
        rows.append([(s * (cx + math.sin(a) * th * (0.35 if t == 1 else 1) - 0.16 * w * math.cos(a) ** 2 - math.cos(a) * w * (.20 if WOOL else .42) * sm(np.array(t), 0, .4)), cy, cz + math.cos(a) * w) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)])
    P, Q = grid(np.array(rows), True); n = len(P); P = np.vstack([P, P[:14].mean(0), P[-14:].mean(0)]); Q += [(b, (b + 1) % 14, n) for b in range(14)] + [(n - 14 + b, n - 14 + (b + 1) % 14, n + 1) for b in range(14)]
    o = new_mesh('ear', NECK + HEAD_S * (EAR * (s, 1, 1) + P), Q); face_out(o); rigid(o, 'ear0' if s < 0 else 'ear1'); ears.append(o)
extras = []
for s in (-1, 1):   # eye: a lens on the skull; lid: the same lens a little larger and higher. The lid is modelled shut; dog.js keeps it shrunk inside the head until a blink
    for nm, big, high, bone, tile in (('eye', 1., .0085, 'head', 'eye' if s < 0 else 'eye2'), ('lid', 1.07, .0115, 'lid0' if s < 0 else 'lid1', 'lid')):
        a, b = np.meshgrid(np.linspace(0, 1, 8), np.linspace(0, 2 * math.pi, 18, endpoint=False), indexing='ij'); X, Y = (a * np.cos(b)).ravel(), (a * np.sin(b)).ravel(); rr = a.ravel()
        P, Q = grid(np.stack([X, Y, 0 * X], -1).reshape(8, 18, 3), True)
        V = on_skull(np.stack([X * s, Y * 1.04], 1) * (1.06, 1) * EYE_R * big, high * (1 - rr ** 2.5) - .001 * rr ** 6) * (s, 1, 1)
        o = rigid(new_mesh(nm, V, Q), bone); uvs(o, box(np.stack([X, Y], 1) * (.5 if nm == 'eye' else .44) + .5, TILE[tile])); t = tris(o)
        if (np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]).sum(0) * EYE_DIR * (s, 1, 1)).sum() < 0: o.data.flip_normals()
        extras.append(o)
rows = []
for t in np.linspace(0, 1, 9):
    w = 0.030 * (0.85 + 0.25 * math.sin(t * 2.4)) * math.sqrt(max(1 - max(0, (t - 0.72) / 0.28) ** 2, 0.03)); z = -0.035 + 0.155 * t
    rows.append([(math.cos(a) * w, 0.0075 * math.sin(a) * (0.4 if t == 1 else 1) - (0.004 * (1 - abs(math.cos(a))) if math.sin(a) > 0 else 0) - 0.13 * max(0, t - .45) ** 2, z) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)])
P, Q = grid(np.array(rows), True); o = rigid(new_mesh('tongue', J['tongue'] + HEAD_S * P, Q), 'tongue'); face_out(o)
uvs(o, box(np.stack([(P[:, 2] + .035) / .155, P[:, 0] / .07 + .5], 1), TILE['tongue'])); extras.append(o)

# harness: a girth strap, a strap round the shoulders to the breastbone, a padded back plate with a handle and a ring
LIFT, bands, gear, collar = SPEC['lift'] or (0.019 if WOOL else 0.012 if LONG else 0.003), [], [], []
HARNESS, COLLAR = SPEC['gear'] in ('harness', 'both'), SPEC['gear'] in ('collar', 'both')
def reach(c, D, off):         # walk out from c along each direction until `off` above the coat
    r = np.full(len(D), 0.05)
    for _ in range(26): r += (off - skin_f(c + D * r[:, None])) * 0.8
    return r
def ribbon(o_pts, side, up, w, h, closed, u0=0., u1=1.):
    prof = [(-1, -.6), (-1, .35), (-.86, .9), (-.45, 1), (.45, 1), (.86, .9), (1, .35), (1, -.6)]
    P = np.stack([o_pts + side * (a * w) + up * (b * h) for a, b in prof], 1); n = len(P)
    if closed: P = np.concatenate([P, P[:1]])
    V, Q = grid(P); u = np.repeat(np.linspace(u0, u1, len(P)), 8); vv = np.tile([0, .08, .16, .3, .7, .84, .92, 1], len(P)); o = new_mesh('strap', V, Q); face_out(o); uvs(o, box(np.stack([u, vv], 1), TILE['web'])); return o
def strap(c, tilt, w, h, to=gear):
    a = np.linspace(0, 2 * math.pi, 56, endpoint=False) - math.pi / 2; D = np.stack([np.cos(a), np.sin(a), 0 * a], 1) @ rx(tilt).T; c = np.array(c)
    P = c + D * reach(c, D, LIFT)[:, None]
    for _ in range(3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4          # webbing pulls straight over hollows
    N = grad(skin_f, P); t = np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True); S_ = np.cross(t, N); S_ /= np.linalg.norm(S_, axis=1, keepdims=True)
    P += N * np.maximum(0, LIFT - skin_f(P))[:, None]; bands.append(P); to.append(ribbon(P, S_, N, w, h, True)); return P
if COLLAR: P = strap((0, 0.287, 0.527), -0.83, 0.017, 0.0050, collar); CLIP2 = P[np.argmax(P[:, 1])] + (0, .02, 0)
if HARNESS: strap((0, 0.0, 0.135), 0.06, 0.021, 0.0055); strap((0, 0.05, 0.425), -0.62, 0.021, 0.0055)
if HARNESS:
    zz, ph = np.linspace(0.105, 0.345, 13), np.linspace(-0.62, 0.62, 13); PL = []
    for z in zz:
        k = 1 - 0.28 * abs(z - .225) / .12; D = np.stack([np.sin(ph * k), np.cos(ph * k), 0 * ph], 1); c = np.array([0, 0.02, z]); P = c + D * reach(c, D, LIFT)[:, None]; PL.append(P)
    PL = np.array(PL); u, w_ = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(-1, 1, 13), indexing='ij'); pad = 0.012 * (1 - u ** 8) * (1 - w_ ** 8) - 0.003
    bands.append(PL.reshape(-1, 3)); NP = grad(skin_f, PL.reshape(-1, 3)); V, Q = grid(PL + NP.reshape(PL.shape) * pad[..., None]); o = new_mesh('plate', V, Q)
    if grad(skin_f, V[:1])[0] @ vnormals(V, tris(o))[84] < 0: o.data.flip_normals()
    uvs(o, box(np.stack([(u.ravel() + 1) / 2, (w_.ravel() + 1) / 2], 1), TILE['plate'])); gear.append(o)
    top = lambda z: float(reach(np.array([0, 0.02, z]), np.array([[0, 1., 0]]), LIFT)[0]) + 0.02
    t = np.linspace(0, 1, 13); hz = 0.165 + 0.13 * t; hy = np.array([top(z) for z in hz]) + 0.006 + 0.026 * np.sin(np.pi * t) ** 0.6
    P = np.stack([0 * t, hy, hz], 1); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); up = np.stack([0 * t, d[:, 2], -d[:, 1]], 1)
    gear.append(ribbon(P, np.tile([1., 0, 0], (13, 1)), up, 0.012, 0.004, False, 0, .25))
    a, b = np.meshgrid(np.linspace(0, 2 * math.pi, 15), np.linspace(0, 2 * math.pi, 6, endpoint=False), indexing='ij'); R = 0.017 + 0.0032 * np.cos(b); c = np.array([0, top(0.13) + 0.012, 0.128])
    P, Q = grid(np.stack([R * np.cos(a), R * np.sin(a) * .8, 0.0032 * np.sin(b) - R * np.sin(a) * .45], -1) + c, True); o = new_mesh('ring', P, Q); face_out(o); uvs(o, box(np.stack([a.ravel() / 6.3, b.ravel() / 6.3], 1), TILE['metal'])); gear.append(o)
    CLIP = c + (0, 0.012, 0)
bands = np.concatenate(bands) if bands else np.full((1, 3), 9.); log('gear', sum(len(tris(o)) for o in gear + collar))

# ---------------------------------------------------------------- 2. weights: each bone pulls by how near its shapes are
BONES = ['body', 'neck', 'head', 'jaw', 'tongue', 'ear0', 'ear1', 'lid0', 'lid1'] + [f'tail{i}' for i in range(TAIL['n'])] + [f'{a}{i}' for i in range(4) for a in (('fu', 'fl', 'fm', 'fp') if i < 2 else ('hu', 'hl', 'hm', 'hp'))]
def weights(V):
    A = np.array(V, np.float32); A[:, 0] = np.abs(A[:, 0]); D = np.full((len(V), len(BONES)), 9.0)
    for s in SHAPES:
        d = prim(A, s); b = s[1]
        if b[:2] in ('fu', 'fl', 'fm', 'fp', 'hu', 'hl', 'hm', 'hp'):
            for i, side in ((0, V[:, 0] < 0), (1, V[:, 0] >= 0)): j_ = BONES.index(b + str(i + (2 if b[0] == 'h' else 0))); D[side, j_] = np.minimum(D[side, j_], d[side])
        else: j_ = BONES.index(b); D[:, j_] = np.minimum(D[:, j_], d)
    w = np.exp(-(D - D.min(1, keepdims=True)) / (0.018 if not WOOL else 0.022)); w[w < 0.02] = 0; cut = np.sort(w, 1)[:, -4][:, None]; w[w < cut] = 0; w = np.where(np.cumsum(w > 0, 1) > 4, 0, w)
    return w / w.sum(1, keepdims=True)
def set_weights(o, Wt):
    o.vertex_groups.clear()
    for j_, b in enumerate(BONES):
        vg = o.vertex_groups.new(name=b); n = np.nonzero(Wt[:, j_] > 0)[0]
        for i in n: vg.add([int(i)], float(Wt[i, j_]), 'REPLACE')
one = lambda n, b: np.eye(len(BONES))[np.full(n, BONES.index(b))]
SV = verts(skin); SW = weights(SV); JV = verts(jaw)
def web_weights(o):            # straps give with the shoulders under them, but evenly: webbing bends in long curves and cannot kink
    Wt = weights(verts(o))
    if o.name[:5] == 'strap':
        R_ = Wt.reshape(-1, 8, len(BONES)).mean(1)[:-1]
        for _ in range(14): R_ = (np.roll(R_, 1, 0) + 2 * R_ + np.roll(R_, -1, 0)) / 4
        R_ = np.where(R_ < np.sort(R_, 1)[:, -4][:, None], 0, R_); R_ /= R_.sum(1, keepdims=True); Wt = np.repeat(np.vstack([R_, R_[:1]]), 8, 0)
    return Wt
for o in gear + collar: set_weights(o, web_weights(o)) if o.name[:5] in ('strap', 'plate') and len(o.data.vertices) > 120 else rigid(o, 'body')

# ---------------------------------------------------------------- 3. one coat mesh (skin, jaw, ears), unwrapped with the head enlarged so the face gets more texels
for o, nm in ((skin, 'skin'), (jaw, 'jaw'), (ears[0], 'ear0'), (ears[1], 'ear1')): o.vertex_groups.clear()
n_part = [len(o.data.vertices) for o in (skin, jaw, *ears)]
only(skin, jaw, *ears); bpy.ops.object.join(); coat = skin; V0 = verts(coat); T = tris(coat)
part_id = np.repeat([0, 1, 2, 3], n_part); CW = np.vstack([SW, one(n_part[1], 'jaw'), one(n_part[2], 'ear0'), one(n_part[3], 'ear1')])
hw = CW[:, [BONES.index(b) for b in ('head', 'jaw', 'ear0', 'ear1')]].sum(1); put(coat, NECK + (V0 - NECK) * (1 + 0.45 * hw[:, None]))
only(coat); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.004, area_weight=0.6); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', margin=0.004, shape_method='CONVEX')
bpy.ops.object.mode_set(mode='OBJECT'); put(coat, V0)
me = coat.data; UV = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2); UV[:, 1] *= FUR_TOP - .002; me.uv_layers[0].data.foreach_set('uv', UV.ravel())
TL = np.empty(len(me.loop_triangles) * 3, int); me.calc_loop_triangles(); me.loop_triangles.foreach_get('loops', TL); TU = UV[TL].reshape(-1, 3, 2)
det2 = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; log('uv fill', round(float(abs(det2(TU[:, 1] - TU[:, 0], TU[:, 2] - TU[:, 0])).sum() / 2), 3))
N0 = vnormals(V0, T)

# which way the hair lies, per bone
FLOW = {'body': (0, -.35, -1), 'neck': (0, -.75, -.75), 'head': (0, .15, -1), 'jaw': (0, -.1, -1), 'ear0': (0, -1, .1), 'ear1': (0, -1, .1)}
if SPEC['ear'] != 'flop': FLOW['ear0'] = FLOW['ear1'] = (0, 1, -.1)
td = [(b_ - a_) / np.linalg.norm(b_ - a_) for a_, b_ in zip(tail_pts, tail_pts[1:])]
def flow_of(b):
    if b in FLOW: return FLOW[b]
    if b.startswith('tail'): return tuple(td[int(b[4])] - (0, .25, 0))
    return {'fu': (0, -1, -.45), 'fl': (0, -1, -.1), 'fm': (0, -1, .1), 'fp': (0, -.3, 1), 'hu': (0, -1, -.35), 'hl': (0, -.8, -.6), 'hm': (0, -1, .2), 'hp': (0, -.3, 1)}.get(b[:2], (0, -1, 0))
FM = np.array([flow_of(b) for b in BONES], float); FM /= np.linalg.norm(FM, axis=1, keepdims=True)
def tangent(F_, N): F_ = F_ - (F_ * N).sum(1, keepdims=True) * N; return F_ / np.maximum(np.linalg.norm(F_, axis=1, keepdims=True), 1e-6)
VF = tangent(CW @ FM, N0)

# ---------------------------------------------------------------- 4. the groom (doodles): real locks lying along the flow
def head_local(P): return (P - NECK) / HEAD_S
def eye_dist(P): q = head_local(P); return np.sqrt((np.abs(q[:, 0]) - EYE[0]) ** 2 + (q[:, 1] - EYE[1]) ** 2 + (q[:, 2] - EYE[2]) ** 2)
def band_dist(P):
    out = np.full(len(P), 9.0)
    for i in range(0, len(P), 4000): out[i:i + 4000] = np.sqrt(((P[i:i + 4000, None] - bands[None]) ** 2).sum(-1)).min(1)
    return out
def feather(P, N, w, pid):       # 0..1: where a long coat hangs in fringes
    if not LONG: return np.zeros(len(P))
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1); trunk = B_('body', 'neck', 'fu')
    f = trunk * sm(N[:, 2], .15, .65) * (1 - sm(P[:, 1], .16, .34)) + trunk * sm(-N[:, 1], .1, .6) * sm(P[:, 2], -.16, -.06) + B_('hu') * sm(-N[:, 2], .1, .6) + B_('fl') * sm(-N[:, 2], .1, .6) + B_('tail') + B_('neck') * .55
    return np.clip(f + (pid >= 2) * (.45 if SPEC['ear'] == 'flop' else 0), 0, 1)
def groom():
    A = V0[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); tri = rng.choice(len(T), 42000, p=ar / ar.sum()); r = rng.random((len(tri), 2)); fl = r.sum(1) > 1; r[fl] = 1 - r[fl]
    B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; P = (A[tri] * B).sum(1); N = (N0[T[tri]] * B).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True); w = (CW[T[tri]] * B).sum(1); fv = tangent(w @ FM, N); pid = part_id[T[tri][:, 0]]
    q = head_local(P); isleg = w[:, [i for i, b in enumerate(BONES) if b[:2] in ('fl', 'fm', 'fp', 'hl', 'hm', 'hp')]].sum(1); ishead = w[:, BONES.index('head')] + (pid == 1)
    fe = feather(P, N, w, pid)
    size = 0.0290 - 0.005 * isleg - 0.004 * ishead * (pid == 0) - 0.003 * (pid >= 2)
    size *= 1 - 0.50 * ishead * sm(q[:, 2], .09, .15) ; size *= np.where(ishead > .5, 0.45 + 0.55 * sm(eye_dist(P), .035, .10), 1)
    if LONG: size = (.0165 + .0095 * fe) * (1 - .35 * ishead)
    ok = ~((ishead > .5) & ((eye_rho(P) < 1.35) | (np.linalg.norm(q - (0, -.004, NZ), axis=1) < .040))); ok &= ~((pid == 1) & (N[:, 1] > .3)); ok &= ~((w[:, [i for i, b in enumerate(BONES) if b[1] == 'p']].sum(1) > .5) & (P[:, 1] < g + .028))
    ok &= ~((ishead > .5) & (q[:, 2] > .045) & (q[:, 1] < -.030)); ok &= ~((ishead > .6) & (pid == 0) & (N[:, 1] < -.75) & (np.abs(q[:, 0]) < .04) & (q[:, 2] > .05))
    if LONG: ok &= ~((ishead > .5) & (pid < 2) & (q[:, 2] > -.045)) & ~((isleg > .5) & (fe < .35)) & ~((pid >= 2) & (SPEC['ear'] != 'flop')) & (pid != 1)
    keep, kp, kr = [], np.zeros((0, 3)), np.zeros(0)
    for i in np.nonzero(ok)[0]:
        if len(keep) and (((kp[:len(keep)] - P[i]) ** 2).sum(1) < (0.41 * (kr[:len(keep)] + size[i])) ** 2).any(): continue
        if len(keep) >= len(kr): kp = np.vstack([kp, np.zeros((2000, 3))]); kr = np.append(kr, np.zeros(2000))
        kp[len(keep)] = P[i]; kr[len(keep)] = size[i]; keep.append(i)
    press = sm(band_dist(P[keep]), .012, .05); nT, nR = 11, 8; Vs, Qs, At = [], [], []; t = np.linspace(0, 1, nT); a = np.linspace(0, 2 * math.pi, nR, endpoint=False)
    base = np.array([(i * nR + b, i * nR + (b + 1) % nR, (i + 1) * nR + (b + 1) % nR, (i + 1) * nR + b) for i in range(nT - 1) for b in range(nR)])
    for n, i in enumerate(keep):   # a comma: lies along the hair, turns in at the tip, humps up in the middle
        s = size[i] * rng.uniform(.85, 1.25); turn = (rng.uniform(.25, 1.1) if LONG else rng.uniform(1.8, 4.2)) * rng.choice([-1, 1]) * (0.55 if pid[i] >= 2 else 1); th = rng.normal(0, .16 if LONG else .38) - turn * .28 + turn * t ** 1.4; L = s * (rng.uniform(5.5, 7.5) if LONG else rng.uniform(4.2, 5.6))
        cx, cz = np.cumsum(np.sin(th)) * L / nT, np.cumsum(np.cos(th)) * L / nT - L * .35; w_ = s * ((.46 + .34 * np.sin(np.pi * t ** .7)) * (1 - t ** 1.8 * .97) if LONG else (.38 + .44 * np.sin(np.pi * t ** .8)) * (1 - t ** 3 * .93)); hgt = s * ((.34 + .30 * fe[i]) if LONG else 1.) * (.10 + .56 * np.sin(np.pi * np.minimum(1, t * 1.05 + .05)) ** .8) * (.25 + .75 * press[n])
        X = np.cross(N[i], fv[i]); ox = cx[:, None] + np.cos(a) * w_[:, None] * np.cos(th)[:, None]; oz = cz[:, None] - np.cos(a) * w_[:, None] * np.sin(th)[:, None]; oy = hgt[:, None] + np.sin(a) * w_[:, None] * .62
        drop = (ox ** 2 + oz ** 2) * (4.5 if isleg[i] > .5 else (1.0 if LONG else 1.8) if pid[i] < 2 else 0.5)      # follow the curve of the body
        Vs.append(P[i] + ox[..., None] * X + (oy - drop)[..., None] * N[i] + oz[..., None] * fv[i]); Qs.append(base + n * nT * nR)
        At.append(np.stack(np.broadcast_arrays(np.cos(a), np.sin(a), t[:, None], rng.random()), -1))
    return np.array(Vs).reshape(-1, 3), np.concatenate(Qs), np.array(At).reshape(-1, 4), len(keep)
if LOCKS:
    LV, LQ, LA, cnt = groom(); LT = np.concatenate([LQ[:, :3], LQ[:, [0, 2, 3]]]); LN = vnormals(LV, LT); log('locks', cnt)
    tree = BVHTree.FromPolygons([tuple(v) for v in LV.tolist()], [tuple(t) for t in LT.tolist()])
    def cast(P, N, up=.055, reach_=.085):
        hit, idx = np.full(len(P), np.nan), np.full(len(P), -1); O = P + N * up
        for i, (o_, d_) in enumerate(zip(O.tolist(), (-N).tolist())):
            h = tree.ray_cast(o_, d_, reach_)
            if h[0] is not None: hit[i] = up - h[3]; idx[i] = h[2]
        return hit, idx
    h, _ = cast(V0, N0); h = np.where(np.isnan(h), 0.0, np.clip(h, -.01, .045)); E_ = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    for _ in range(1):         # settle the outline a little so no triangle spikes
        s_, c_ = np.zeros(len(h)), np.zeros(len(h)); np.add.at(s_, E_[:, 0], h[E_[:, 1]]); np.add.at(s_, E_[:, 1], h[E_[:, 0]]); np.add.at(c_, E_[:, 0], 1); np.add.at(c_, E_[:, 1], 1); h = .55 * h + .45 * s_ / np.maximum(c_, 1)
    if WOOL: h *= .7
    h *= sm(eye_rho(V0), 1.05, 1.7)                                                        # no lock rises over the eye
    V1 = V0 + N0 * h[:, None]
else: V1 = V0
BELTS = gear[:2] if HARNESS and LOCKS else []
if collar + BELTS:           # a collar is drawn down until it lies on the hair all round the neck; a harness strap only moves out, so that no lock covers it
    bt = BVHTree.FromPolygons([tuple(v) for v in V1.tolist()], [tuple(t) for t in T.tolist()])
    for o in collar + BELTS:
        v = verts(o).reshape(-1, 8, 3); n = v[:, 3:5].mean(1) - v[:, [0, 7]].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True); up = np.full((len(v), 2), -.01)
        for i in range(len(v)):
            for k, j_ in enumerate((0, 7)):
                h_ = bt.ray_cast(tuple(v[i, j_] + n[i] * .05), tuple(-n[i]), .09)[3]
                if h_ is not None: up[i, k] = .05 - h_
        up = up[:-1].max(1)
        for _ in range(4): up = np.maximum(up, (np.roll(up, 1) + np.roll(up, -1)) / 2)
        for _ in range(3): up = (np.roll(up, 1) + 2 * up + np.roll(up, -1)) / 4
        if o in BELTS: up = np.maximum(up, 0) + .003
        put(o, (v + n[:, None] * np.append(up, up[0])[:, None, None]).reshape(-1, 3))
put(coat, V1); N1 = N0 * .8 + vnormals(V1, T) * .2; N1 /= np.linalg.norm(N1, axis=1, keepdims=True)   # locks make the outline; the light sees the smooth body under them
for o in [coat] + extras + gear + collar:
    for f_ in o.data.polygons: f_.use_smooth = True
set_weights(coat, CW)
if LOCKS: coat.data.normals_split_custom_set_from_vertices(toB(N1).tolist())
def vcol(o, C):               # red: soft occlusion, green: 1 on the face, where light and line are gentler, blue: how open the place is (0 belly, inner legs, throat, behind the ear)
    at = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([np.asarray(C, np.float32), np.ones((len(C), 1), np.float32)], 1).ravel()); o.data.color_attributes.active_color = at

def blades(space):            # single hairs and hair clumps standing off the coat along its flow, one triangle each: they break the outline into hair tips and melt into the coat inside it
    r_ = np.random.default_rng(11); A = V1[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); n = int(ar.sum() / 2 / space ** 2); tri = r_.choice(len(T), n, p=ar / ar.sum()); r = r_.random((n, 2)); fl = r.sum(1) > 1; r[fl] = 1 - r[fl]
    B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; P, N, w, uv = ((X * B).sum(1) for X in (V1[T[tri]], N1[T[tri]], CW[T[tri]], TU[tri])); N /= np.linalg.norm(N, axis=1, keepdims=True); q = head_local(P); pid = part_id[T[tri][:, 0]]
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1); hd = B_('head', 'jaw'); low = B_('fl', 'fm', 'hl', 'hm'); fe = feather(P, N, w, pid)
    L = (.030 + .040 * fe) if LONG else np.full(n, .044 if WOOL else .014) * (1 - .4 * (pid >= 2)); L *= (1 - (.35 if WOOL else .55) * low * (1 - fe)) * (1 - hd * ((.10 if WOOL else .45) + (.45 if WOOL else .30) * sm(q[:, 2], .02, .09))) * r_.uniform(.6, 1.35, n); wd = L * (.13 if LONG else .24 if WOOL else .17) * r_.uniform(.7, 1.3, n)
    ok = (band_dist(P) > .012) & ~((hd > .4) & ((eye_rho(P) < 1.5) | (q[:, 2] > NZ - .055))) & (P[:, 1] > g + .035) & ~((pid >= 2) & (N[:, 0] * np.sign(P[:, 0]) < .25)); hang = np.array([0, -.45 if LONG else 0, 0]) * np.clip(fe + .3, 0, 1)[:, None]
    d = tangent(w @ FM + hang, N); X = np.cross(N, d); a = r_.normal(0, .55 if WOOL else .22, n)[:, None]; d, X = d * np.cos(a) + X * np.sin(a), X * np.cos(a) - d * np.sin(a); up = r_.uniform(.35, .75, n)[:, None] if not WOOL else r_.uniform(.5, 1., n)[:, None]
    root = P - N * .003; tip = root + (d + N * up) / np.sqrt(1 + up ** 2) * L[:, None] + X * (L * r_.uniform(-.3, .3, n))[:, None]; Vs = np.stack([root - X * wd[:, None], root + X * wd[:, None], tip], 1)[ok]; k = len(Vs); I = np.arange(k * 3).reshape(-1, 3)
    o = new_mesh('blades', Vs.reshape(-1, 3), I); rep = lambda X_: np.repeat(X_[ok], 3, 0); Ns = rep(N); o.data.normals_split_custom_set_from_vertices(toB(Ns).tolist()); uvs(o, rep(uv)); set_weights(o, rep(w)); return o, Ns

# ---------------------------------------------------------------- 5. paint: every texel knows its place in 3D, so strokes run across the seams
def raster(R):
    px, tri, bc = [], [], []; U = TU * [R, R]; U[..., 1] = R - U[..., 1]
    for i, (a, b, c) in enumerate(U):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int)
        X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, R)), np.arange(max(y0, 0), min(y1, R))); X, Y = X.ravel(), Y.ravel(); det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(det) < 1e-9: continue
        dx, dy = X + .5 - c[0], Y + .5 - c[1]; u = ((b[1] - c[1]) * dx + (c[0] - b[0]) * dy) / det; v = ((c[1] - a[1]) * dx + (a[0] - c[0]) * dy) / det; e = .8 / math.sqrt(abs(det)); k = (u > -e) & (v > -e) & (u + v < 1 + e)
        px.append(Y[k] * R + X[k]); tri.append(np.full(k.sum(), i)); B = np.clip(np.stack([u[k], v[k], 1 - u[k] - v[k]], 1), 0, 1); bc.append(B / B.sum(1, keepdims=True))
    px, tri, bc = map(np.concatenate, (px, tri, bc)); px, first = np.unique(px, return_index=True); return px, tri[first], bc[first]
def mixv(A, tri, bc): return (A[T[tri]] * bc[..., None]).sum(1)
def hash3(I): return np.modf(np.abs(np.sin(I[:, 0] * 127.1 + I[:, 1] * 311.7 + I[:, 2] * 74.7) * 43758.5453))[0]
def noise(P):
    I = np.floor(P); f = P - I; f = f * f * (3 - 2 * f); o = 0
    for c in np.ndindex(2, 2, 2): o = o + hash3(I + c) * np.prod(np.where(np.array(c), f, 1 - f), axis=1)
    return o
def hair(P, F_, freq, length, n=9):          # noise smeared along the hair: strands
    return np.clip((sum(noise((P + F_ * (length * (k / (n - 1) - .5))) * freq) for k in range(n)) / n - .5) * 2.6 + .5, 0, 1)
def shade_in(P, N):                           # soft occlusion from the distance field
    o = 0
    for e, k in ((.02, .5), (.05, .3), (.11, .2)): o = o + k * np.clip(1 - skin_f(P + N * e) / e, 0, 1)
    return 1 - np.clip(o * 1.5, 0, 1)
def wide(P, N):                              # the big hollows, for the second step of the shade
    o = 0
    for e, k in ((.07, .3), (.14, .35), (.24, .35)): o = o + k * np.clip(1 - skin_f(P + N * e) / e, 0, 1)
    ear = np.min([((P - (NECK + HEAD_S * (EAR * (s, 1, 1) + (0, -.09, -.05)))) ** 2).sum(1) for s in (-1, 1)], 0) ** .5
    return np.clip(1 - 1.5 * o - .35 * (1 - sm(ear, .05, .11)) * sm(NECK[2] + HEAD_S * (EAR[2] - .015) - P[:, 2], 0, .03) * (SPEC['ear'] == 'flop'), 0, 1)
for o in [coat, nose] + extras + gear + collar:
    Vq = verts(o); q = (Vq - NECK) / HEAD_S; vcol(o, np.stack([shade_in(V0, N0) if o is coat else np.ones(len(Vq)), sm(q[:, 2], -.02, .06) * sm(q[:, 1], -.14, -.08) if o not in gear + collar else np.zeros(len(Vq)), np.where(part_id < 2, wide(V0, N0), 1) if o is coat else np.ones(len(Vq))], 1))
fluff = []
o, TN = blades(.0225 if WOOL else .027 if LONG else .026); vcol(o, np.stack([shade_in(verts(o) + TN * .01, TN), 0 * TN[:, 0], wide(verts(o), TN)], 1)); fluff = [o]; log('blades', len(TN) // 3)
log('coat ready', len(T))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def lerp(a, b, t): return a + (b - a) * np.asarray(t)[:, None]
def fill(img, mask, n=10):                    # bleed the islands outwards so mip levels stay clean
    img, mask = img.copy(), mask.copy()
    for _ in range(n):
        s_, c_ = np.zeros_like(img), np.zeros(mask.shape)
        for ax in (0, 1):
            for d in (-1, 1): m = np.roll(mask, d, ax); s_ += np.roll(img, d, ax) * m[..., None]; c_ += m
        new = ~mask & (c_ > 0); img[new] = s_[new] / c_[new][:, None]; mask |= new
    img[~mask] = img[mask].mean(0); return img
from PIL import Image
def save(img, name, q):
    os.makedirs(OUT + '/bake', exist_ok=True); f = f'{OUT}/bake/{name}.webp'; Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6); log(name, os.path.getsize(f) // 1024, 'KB')

def strokes(P, N, Fl):                        # drawn hair at two sizes; > .5 is a lit strand
    if not WOOL: return .55 * hair(P, Fl, 62, .07) + .45 * hair(P, Fl, 135, .035)
    return hair(P, Fl, 120, .03)
def lock_at(P, N, tri, bc, Fl):               # what the groom shows at a texel: normal, height, across, along, a random number
    N_b = mixv(N0, tri, bc); N_b /= np.linalg.norm(N_b, axis=1, keepdims=True); Pb = mixv(V0, tri, bc); h, ix = cast(Pb, N_b); ok = ix >= 0; q = LT[np.maximum(ix, 0)]; hit = Pb + N_b * np.nan_to_num(h)[:, None]
    a, b, c = LV[q[:, 0]], LV[q[:, 1]], LV[q[:, 2]]; n = np.cross(b - a, c - a); d = np.maximum((n * n).sum(1), 1e-20); u = (np.cross(b - hit, c - hit) * n).sum(1) / d; v = (np.cross(c - hit, a - hit) * n).sum(1) / d; B = np.stack([u, v, 1 - u - v], 1)[..., None]
    ln = (LN[q] * B).sum(1); ln /= np.maximum(np.linalg.norm(ln, axis=1, keepdims=True), 1e-9); A = (LA[q] * B).sum(1); ln[~ok] = N_b[~ok]; A[~ok] = (0, -1, 0, .5); return ln, np.where(ok, h, -.004), A
def surf(R):
    px, tri, bc = raster(R); P, N = mixv(V1, tri, bc), mixv(N1, tri, bc); N /= np.linalg.norm(N, axis=1, keepdims=True); w = mixv(CW, tri, bc)
    return px, tri, bc, P, N, w, tangent(w @ FM, N), part_id[T[tri][:, 0]]
def place(R, px, val, ch=3): img = np.zeros((R * R, ch)); m = np.zeros(R * R, bool); img[px] = val; m[px] = True; return fill(img.reshape(R, R, ch), m.reshape(R, R))

def features(col, P, N, w, pid, dark):        # lip line, mouth, claws, eye rims, toe creases: the same drawing on every dog
    q = head_local(P); hd = (w[:, BONES.index('head')] > .5) & (pid == 0); paw = w[:, [i for i, b in enumerate(BONES) if b[1] == 'p' and b[0] in 'fh']].sum(1) > .5
    col = lerp(col, dark, np.where(hd, .85 * (1 - sm(eye_rho(P), .99, 1.10)), 0))
    lip = hd & (q[:, 2] > .055) & (np.abs(q[:, 0]) < .075); col = lerp(col, dark, np.where(lip, .85 * sm(-N[:, 1], .55, .85), 0)); col = lerp(col, hexc('#7c2f3a'), np.where(lip & (np.abs(q[:, 0]) < .038), sm(-N[:, 1], .8, .95), 0))
    inner = (pid == 1) & (q[:, 2] > .03); col = lerp(col, hexc('#8a3440'), np.where(inner, sm(N[:, 1], .55, .8), 0)); col = lerp(col, dark, np.where(inner, .8 * sm(N[:, 1], .15, .4) * (1 - sm(N[:, 1], .55, .75)), 0))
    zc = np.where(P[:, 2] > 0, .366, -.240); dx = np.abs(P[:, 0]) - (LEG_X - np.where(P[:, 2] > 0, .004, .006)); f = 1 + LF * 1.4
    crease = np.min([np.abs(dx - c * f) for c in (-.0235, 0, .0235)], 0); fwd = P[:, 2] - zc
    col = lerp(col, dark, np.where(paw & (fwd > .022), (.35 if WOOL else .8) * (1 - sm(crease, .001, .0055)), 0))
    claw = np.min([np.hypot(dx - c * f, (P[:, 1] - g - .012) * .8) for c in (-.034, -.0125, .0125, .034)], 0); col = lerp(col, hexc('#14110f'), np.where(paw & (fwd > .058 + LF * .4 - .012 * (np.abs(dx) > .02)), 1 - sm(claw, .005, .008), 0))
    return col

RAMP = {k: v for k, v in dict(black='#1c1b1d #212022 #272526 #2f2c2e #3a3738', white='#d6d2da #e4e0e3 #f0edea #f7f5f1 #fdfcf9').items()}   # shared ramps, shade to light; others are written out in the breed files
ramp_of = lambda k: np.array([hexc(c) for c in RAMP.get(k, k).split()])
sel = lambda w, *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1)
def places(P, N, w, pid, rn):                 # masks for markings, 0..1; their edges break along the locks
    from types import SimpleNamespace; c = SimpleNamespace(P=P, N=N, w=w, pid=pid, rn=rn, q=head_local(P)); q = c.q; soft = c.soft = lambda v, e=.010: sm(v, -e, e)
    c.jig = jig = (rn - .5) * .035 + (noise(P * 38) - .5) * .030; ax = np.abs(q[:, 0]) + jig * .35; c.hd = hd = sel(w, 'head') * (pid == 0) + (pid == 1); c.ear = pid >= 2; c.y, c.z = P[:, 1] + jig, P[:, 2] + jig
    c.tail = sel(w, 'tail'); c.tip = sel(w, f"tail{TAIL['n'] - 1}"); c.body = (1 - hd) * (~c.ear); c.trunk = c.body * (1 - c.tail); c.feather = feather(P, N, w, pid)
    c.blaze = lambda wide, top: hd * soft(wide * (1 + 1.4 * sm(q[:, 2], .10, .16)) - ax, .005) * sm(q[:, 2], -.02, .02) * soft(top - q[:, 1])          # a stripe up the forehead, wider at the nose
    c.muzzle = lambda z0: hd * soft(q[:, 2] + jig * .3 - z0 - .02 * sm(q[:, 1], .02, .06), .008)                                                       # everything in front of z0
    c.chest = c.trunk * soft(P[:, 2] - .36 + jig + .25 * np.minimum(0, .12 - P[:, 1])) * soft(.27 - c.y); c.legs = lambda h: c.trunk * soft(g + h + jig * 1.5 - P[:, 1])   # up to h above the sole
    return c
R = 2048
px, tri, bc, P, N, w, Fl, pid = surf(R); st = strokes(P, N, Fl); q = head_local(P); hdw = w[:, BONES.index('head')]; Nb = mixv(N0, tri, bc); Nb /= np.linalg.norm(Nb, axis=1, keepdims=True); log('texels', len(px))
if LOCKS:
    ln, h, A = lock_at(P, N, tri, bc, Fl); log('locks cast'); ac, al, rn = A[:, 0], A[:, 2], A[:, 3]; miss = h < -.0035
    strand = .5 + .5 * np.sin(ac * 6.5 + al * 5 + rn * 40) * (.75 + .25 * np.sin(ac * 15 + rn * 90)); crest = np.clip(sm(h, -.006, .034 if WOOL else .014) * .75 + .35 * sm(A[:, 1], -.1, .9) - .1, 0, 1)
    v = np.clip(crest * .72 + .30 * (strand - .5) + .22 * (rn - .5) + .16 * sm(al, .2, .9), 0, 1)
    v = .56 + .42 * (v - .45) if WOOL else np.where(miss, .52 + .28 * (st - .5), .54 + .52 * (v - .48))   # flat base color: the light draws the fur, along the edge of the shade
else: rn, v = .5 + 0 * st, .52 + .34 * (st - .5)
PAINT = {}
# a coat is never one color: long soft streaks along the hair, a deeper back, paler flanks and under side, a tone of its own for each drawn lock
trunk_ = 1 - np.clip(hdw + (pid >= 1), 0, 1); streak = hair(P + 7, Fl, 17, .15) - .5; cloud = noise(P * 5.5 + 3) - .5
v = v + .40 * streak + .26 * cloud + trunk_ * (.10 * sm(-Nb[:, 1], -.1, .7) - .16 * sm(Nb[:, 1], .45, .95)) - (1 - trunk_) * .10 * sm(Nb[:, 1], .3, .9) * (q[:, 2] < .10)
for name, pt in PAINTS.items():
    vv = np.clip(v + pt.get('muzzle', 0) * (hdw * sm(q[:, 2], .08, .16) + (pid == 1)), 0, 1); tone = lambda k: np.stack([np.interp(vv, [0, .22, .45, .72, 1], ramp_of(k)[:, i]) for i in range(3)], 1); COLS = tone(pt['coat'])
    if 'ears' in pt: COLS = lerp(COLS, COLS * np.array(pt['ears']), .7 * (pid >= 2))      # ears a little deeper than the coat
    for k, m_ in marks(name, places(P, N, w, pid, rn)): COLS = lerp(COLS, tone(k), np.clip(m_, 0, 1))
    PAINT[name] = place(R, px, features(COLS, P, Nb, w, pid, hexc(pt['dark'])))
def tiles(img, lid, GEAR, eyes):                          # eye, nose, webbing, metal, tongue, lids
    def sheet(name):
        a, b, c, d = TILE[name]; x0, x1, y0, y1 = int(a * R), int(c * R), int((1 - d) * R), int((1 - b) * R); u, v_ = np.meshgrid((np.arange(x1 - x0) + .5) / (x1 - x0), 1 - (np.arange(y1 - y0) + .5) / (y1 - y0)); return (slice(y0, y1), slice(x0, x1)), u, v_
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]; flat = lambda u, c: np.broadcast_to(hexc(c), u.shape + (3,)).copy(); img[:int((1 - FUR_TOP) * R)] = hexc(GEAR)
    s_, u, v_ = sheet('web'); c = flat(u, GEAR); base = hexc(GEAR); e = np.minimum(v_, 1 - v_); weave = .5 + .5 * np.sign(np.sin(u * 700) * np.sin(v_ * 60)); c = mix(c, base * .78, weave * .35); c = mix(c, base * .5, 1 - sm(e, .05, .13)); c = mix(c, np.minimum(base * 1.35 + .10, 1), sm(e, .30, .42) * .55)
    c = mix(c, np.minimum(base * 1.2 + .45, 1), (np.abs(e - .19) < .03) * (np.sin(u * 420) > -.2) * .9); img[s_] = c
    s_, u, v_ = sheet('plate'); c = flat(u, GEAR); e = np.minimum(np.minimum(u, 1 - u), np.minimum(v_, 1 - v_)); c = mix(c, np.minimum(base * 1.3 + .08, 1), sm(v_, .1, .9) * .6); c = mix(c, base * .45, 1 - sm(e, .02, .06)); c = mix(c, np.minimum(base * 1.2 + .45, 1), (np.abs(e - .10) < .012) * (np.sin((u + v_) * 130) > -.2) * .9); c = mix(c, base * .72, (np.abs(np.abs(u - .5) - .22) < .012) * .8); img[s_] = c
    s_, u, v_ = sheet('metal'); img[s_] = mix(flat(u, '#8f97a8'), hexc('#f4f8ff'), .5 + .5 * np.sin(u * 19))
    s_, u, v_ = sheet('tongue'); c = mix(flat(u, '#e8707f'), hexc('#ffa3a6'), sm(u, .4, 1) * .6); c = mix(c, hexc('#b8455c'), 1 - sm(np.abs(v_ - .5), .01, .05)); img[s_] = c
    s_, u, v_ = sheet('lid'); c = flat(u, lid); X, Y = u * 2 - 1, v_ * 2 - 1; c = mix(c, hexc(lid) * .25, (1 - sm(np.abs(Y + .30 - .45 * X * X), .06, .12)) * (1 - sm(np.abs(X), .66, .78))); img[s_] = c   # shut: one soft curved line
    s_, u, v_ = sheet('nose'); X, Y = u * .08 - .04, v_ * .08 - .05; c = flat(u, '#17131a'); c = mix(c, hexc('#6c7690'), 1 - sm(np.hypot(X / .017, (Y - .011) / .0065), .4, 1.1)); c = mix(c, hexc('#020203'), 1 - sm(np.hypot((np.abs(X) - .0185) * .9, Y + .007), .005, .0085)); c = mix(c, hexc('#040305'), (Y < -.010) * (1 - sm(np.abs(X), .001, .003))); img[s_] = c
    for tile, (deep, glow) in zip(('eye', 'eye2'), eyes):
        s_, u, v_ = sheet(tile); X, Y = u * 2 - 1, v_ * 2 - 1; r = np.hypot(X, Y); iris = hexc(deep); c = flat(u, '#120c0c'); I = mix(np.broadcast_to(iris * .30, c.shape), iris, sm(-Y, -.55, .15)); I = mix(I, hexc(glow), sm(-Y, .15, .80) * .8); c = mix(c, I, (1 - sm(r, .84, .90)) * (1 - sm(Y + .10 * X * X, .66, .74))); c = mix(c, hexc('#070405'), 1 - sm(np.hypot(X, Y - .04), .50, .56))
        c = mix(c, hexc('#ffffff'), 1 - sm(np.hypot(X + .24, Y - .30), .18, .22)); img[s_] = c
    for name in ('lid', 'nose', 'tongue', 'eye', 'eye2', 'metal'):   # carry each tile outwards, so small mip levels do not mix in the strap color
        a, b, c, d = TILE[name]; x0, x1, y0, y1 = int(a * R), int(c * R), int((1 - d) * R), int((1 - b) * R); X, Y = np.meshgrid(np.arange(max(0, x0 - 14), min(R, x1 + 14)), np.arange(max(0, y0 - 9), y1 + 9)); img[Y, X] = img[Y.clip(y0, y1 - 1), X.clip(x0, x1 - 1)]
    return img
for name, img in PAINT.items(): save(tiles(img, PAINTS[name]['lid'], PAINTS[name].get('gear', '#2f63c9'), PAINTS[name].get('eyes', (BROWN, BROWN))), f'dog-{name}', 82)

# second map, the drawing: red = tufts, big pointed locks laid like roof tiles, which break the border of the light; green = pen strokes,
# over .5 a lit one, under .5 a dark one; blue = soft occlusion. All are laid out in 3D, so they run across the seams.
def scatter_on(space, seed):  # points about `space` apart all over the coat, with the triangle and corner shares of each
    r_ = np.random.default_rng(seed); A = V1[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); k = int(ar.sum() / 2 / space ** 2 * 1.3); t_ = r_.choice(len(T), k, p=ar / ar.sum())
    q_ = r_.random((k, 2)); f_ = q_.sum(1) > 1; q_[f_] = 1 - q_[f_]; return r_, t_, np.stack([1 - q_.sum(1), q_[:, 0], q_[:, 1]], 1)
def marks_on(P, N, space, length, width, wild, bend, near, seed):   # for each texel and each of its nearest marks: how far inside, how far along, a number of the mark's own
    from mathutils.kdtree import KDTree
    r_, t_, b_ = scatter_on(space, seed); C_, NC, wc = mixv(V1, t_, b_), mixv(N1, t_, b_), mixv(CW, t_, b_); NC /= np.linalg.norm(NC, axis=1, keepdims=True); n = len(C_)
    hang = np.where(sel(wc, 'body', 'neck', 'hu', 'fu') > .5, 1, 0)[:, None] * (0, -.35, 0); D = tangent(wc @ FM + hang, NC); a = r_.normal(0, wild, n)[:, None]; S = np.cross(NC, D); D, S = D * np.cos(a) + S * np.sin(a), S * np.cos(a) - D * np.sin(a)
    qc = head_local(C_); head_ = sel(wc, 'head', 'jaw'); size = 1 - head_ * (.35 + .25 * sm(qc[:, 2], .02, .12)); L, Wd = length * size * r_.uniform(.7, 1.3, n), width * size * r_.uniform(.7, 1.25, n); cv = bend * r_.uniform(-1, 1, n); own = r_.random(n)
    tree = KDTree(n); [tree.insert(c, i) for i, c in enumerate(C_.tolist())]; tree.balance(); I = np.array([[h[1] for h in tree.find_n(c, near)] for c in P.tolist()])
    for k in range(near):
        i = I[:, k]; d = P - C_[i]; t = (d * D[i]).sum(1) / L[i] + .45; x_ = (d * S[i]).sum(1) - cv[i] * L[i] * (t - .3) ** 2
        w_ = Wd[i] * np.clip(np.minimum(t * 5 + .25, 1.12 * (1 - t) ** .75), 0, 1); yield np.where((t > 0) & (t < 1) & ((N * NC[i]).sum(1) > .3), w_ - np.abs(x_), -1), t, own[i]
pen, best = np.full(len(P), .5), np.full(len(P), -1.)          # still the 2048 texels of the paint: hairs two millimetres wide
for inside, t, own in marks_on(P, N, .0066, *((.046, .0028, .38, 1.9) if WOOL else (.040, .0025, .13, .30) if LONG else (.026, .0021, .10, .2)), 8, 3):
    c = sm(inside, 0, .0012) * (1 - .55 * t); top = (c > .02) & (own > best); kind = np.interp(own, [0, .18, .20, .55, .57, 1], [0, 0, -.12, -.5, .12, .5]); pen = np.where(top, .5 + kind * c, pen); best = np.where(top, own, best)
pen = place(R, px, np.repeat(pen[:, None], 3, 1)); log('hairs')
r = R // 2; px, tri, bc, P, N, w, Fl, pid = surf(r); tuft, best = np.full(len(P), .35), np.full(len(P), -1.)
for inside, t, own in marks_on(P, N, .022, *((.105, .0190, .50, 1.6) if WOOL else (.090, .0125, .18, .3) if LONG else (.055, .0085, .12, .2)), 10, 4):
    top = (inside > 0) & (own > best); tuft = np.where(top, .15 + .35 * own + .5 * t, tuft); best = np.where(top, own, best)
img = place(r, px, np.stack([tuft, 0 * tuft, shade_in(P, N)], 1)); img = np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((R, R), Image.BICUBIC)) / 255.; img[..., 1] = pen[..., 1]
img[:int((1 - FUR_TOP) * R)] = (.5, .5, 1); save(img, f'dog-{BREED}-n', 74)

# ---------------------------------------------------------------- 6. far version, bones, export
def joined(name, os_):
    cp = []
    for o in os_: c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); cp.append(c)
    only(*cp)
    if len(cp) > 1: bpy.ops.object.join()
    cp[0].name = name; return cp[0]
SMOOTH = joined('smooth', [coat, nose] + extras); BODY = joined('body', [SMOOTH] + fluff)
def far(o, n, name): c = joined(name, [o]); apply(c, 'DECIMATE', ratio=n / len(tris(o))); return c
final = [BODY, far(SMOOTH, FAR_TRIS, 'bodyFar')]
for nm, os_, n in (('gear', gear, 420), ('collar', collar, 160)):
    if os_: o = joined(nm, os_); final += [o, far(o, n, nm + 'Far')]
arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(ao); only(ao); bpy.ops.object.mode_set(mode='EDIT')
for b in BONES:
    if b[:-1] in ('ear', 'lid'): s = -1 if b[-1] == '0' else 1; p = NECK + HEAD_S * ((EAR if b[0] == 'e' else EYE) * (s, 1, 1))
    elif b in J: p = J[b]
    else: p = J[b[:-1]] * (-1 if int(b[-1]) % 2 == 0 else 1, 1, 1)
    eb = arm.edit_bones.new(b); eb.head = toB(np.array([p], float))[0]; eb.tail = eb.head + Vector((0, 0, .05))
bpy.ops.object.mode_set(mode='OBJECT')
for o in final:
    for b in BONES:
        if b not in o.vertex_groups: o.vertex_groups.new(name=b)
    o.data.materials.clear(); o.parent = ao; md = o.modifiers.new('rig', 'ARMATURE'); md.object = ao
for k, on in (('clip', HARNESS), ('clipCollar', COLLAR)):
    if on: ao[k] = [float(c) for c in (CLIP if k == 'clip' else CLIP2)]
only(ao, *final); os.makedirs(OUT + '/models', exist_ok=True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/models/dog-{BREED}.glb', export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_tangents=False, export_materials='NONE', export_animations=False, export_morph=False, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_all_vertex_colors=False, export_extras=True)
def pack(f):                  # smaller file: normals, weights, colors and coordinates as short integers
    import json, struct
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; out, views = b'', []
    use = {v: k for m in j['meshes'] for pr in m['primitives'] for k, v in pr['attributes'].items()}
    TY = {5120: 'i1', 5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    for i, a in enumerate(j['accessors']):
        v = j['bufferViews'][a['bufferView']]; X = np.frombuffer(B, TY[a['componentType']], a['count'] * NC[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1); k = use.get(i, '')
        if k == 'NORMAL': X = np.hstack([np.round(X * 127), 0 * X[:, :1]]).astype('i1'); a.update(componentType=5120, normalized=True)
        if k == 'WEIGHTS_0': X = np.round(X * 255).astype(int); X[np.arange(len(X)), X.argmax(1)] += 255 - X.sum(1); X = X.astype('u1'); a.update(componentType=5121, normalized=True)
        if k == 'COLOR_0' and a['componentType'] != 5121: X = np.round(np.clip(X / (65535 if a['componentType'] == 5123 else 1), 0, 1) * 255).astype('u1'); a.update(componentType=5121, normalized=True)
        if k == 'TEXCOORD_0': X = np.round(np.clip(X, 0, 1) * 65535).astype('<u2'); a.update(componentType=5123, normalized=True)
        view = dict(buffer=0, byteOffset=len(out), byteLength=X.nbytes)
        if k == 'NORMAL': view['byteStride'] = 4
        if k: view['target'] = 34962
        views.append(view); a['bufferView'] = i; a.pop('byteOffset', 0); out += X.tobytes() + b'\0' * (-X.nbytes % 4)
    j.update(bufferViews=views, buffers=[dict(byteLength=len(out))]); j['extensionsUsed'] = j['extensionsRequired'] = ['KHR_mesh_quantization']
    J_ = json.dumps(j, separators=(',', ':')).encode(); J_ += b' ' * (-len(J_) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J_) + len(out)) + struct.pack('<II', len(J_), 0x4E4F534A) + J_ + struct.pack('<II', len(out), 0x004E4942) + out)
pack(f'{OUT}/models/dog-{BREED}.glb'); log('triangles', {o.name: len(tris(o)) for o in final}, os.path.getsize(f'{OUT}/models/dog-{BREED}.glb') // 1024, 'KB')
