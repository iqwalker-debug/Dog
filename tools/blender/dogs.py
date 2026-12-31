"""Models, paints and exports the baked summer dogs (src/dogmesh.js draws them).

  python tools/blender/dogs.py all public        (needs the bpy module; two to four minutes a build; or name one BUILD)

BUILD is a file in tools/blender/dogs/: one file per build, one entry in its PAINTS per breed that wears it.
Writes public/models/dog-BUILD.glb, public/bake/dog-BREED.webp (one paint per breed) and public/bake/dog-BUILD-n.webp (hair: tufts, pen strokes, soft shade).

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
if BREED == 'all':       # each build in its own process, one after another
    import subprocess
    sys.exit(max(subprocess.run([sys.executable, __file__, f[:-3], OUT]).returncode for f in sorted(os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dogs'))) if f.endswith('.py')))
SPEC = dict(open=True, grey=True, fold=2, gap=.007, tip=.07, bob=9, clean=False, glint=1, brow=(.062, .019, .026, .020), ear_tuft=0, whisk=0, fuzz=0, corner=.03, eye_out=0, eye_round=0, iris=1, lip=.0021, cheek=.042, planes=0, smile=(.42, .92), yoke=(.05, .425, -.62), pad=0, ear_tip=.030, head=.92, muscle=1, bulk=None, eye=(.0590, .0400, .0560), eye_r=.0202, eye_yaw=.46, eye_open=(.70, .50, .08), lids=(.0042, .0032), ear_at=(.080, .078, -.030), ear_shape=(.58, .84, 1, .99, .84, .60, .30), ear_fold=(-.008, .000, .005, .004), ear_edge=.007, jaw_at=(0, -.050, -.020), tongue=(.026, .086, .78), face_k=(1, 1, 1, 1, 1, 1), stop=True, nose=None, hair=1, nose_size=.88, fringe=1, wisps=110, lift=None, tr=(.04, .03))
BROWN, BLUE = ('#2b130a', '#74421f'), ('#3f7fae', '#a9dcf5')      # eyes: deep, glow
def pads(w=1, z=0, hang=1): return [E('head', H(.0285 * w, -.036, .152 + z), (.0185 * w, .0180, .0240), .1, .009), E('head', H(.0320 * w, -.060 * hang, .122 + z), (.0140 * w, .0180, .0350), .10, .012)]      # planes of a drawn head: the whisker pads, and the lips that hang beside the lower jaw
def hollows(w=1, z=0, deep=1): return [('e', None, np.array(H(.047 * w, .004, .068)), np.array((.016, .016, .025)) * HEAD_S * deep, 0, .020), ('c', None, np.array(H(.050 * w, -.014, .080)), np.array(H(.047 * w, -.012, .124 + z)), (.0090 * deep, .0060 * deep), .020)]      # and the hollow in front of the eye, that runs on between bridge and pad
def extra(): return []        # a breed file may add shapes, replace head() or jaws(), cut grooves, and paint markings
def grooves(): return []
def marks(name, c): return []
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dogs', BREED + '.py'); OWN = {}; exec(compile(open(FILE).read(), FILE, 'exec'), globals(), OWN)
SPEC.update(OWN.pop('SPEC')); globals().update(OWN)
COAT = SPEC['coat']; WOOL, LONG, SHORT = COAT == 'wool', COAT == 'long', COAT == 'short'; TUFTS = SPEC.get('fur') == 'tufts'; LOCKS = (WOOL or LONG) and not TUFTS; CURLS = WOOL and TUFTS      # tufts: the coat is made of cards (tufts.py) on a calm skin; with wool the skin itself is drawn as large curls
rng = np.random.default_rng(5)
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)

# ---------------------------------------------------------------- the rig: landmarks of the real skeleton. 1 unit = 65 cm for a golden retriever.
# y is up from the middle of the trunk, z forward, x half the width. src/dogmesh.js takes every joint from the model, so nothing is repeated there.
SM = dict(g=-.652,                                                  # the ground when the dog stands
    wither=(.222, .235), back=(.200, -.02), croup=(.196, -.29), rump=(.070, -.435),            # skin along the top line, front to back
    keel=(-.190, .235), stern=(-.045, .490), tuck=(-.070, -.175),                              # skin under the chest, at the prosternum, under the loin
    chest=.150, loin=.112, hips=.128,                                                           # half widths
    shoulder=(.114, -.030, .420), elbow=(.120, -.190, .268), wrist=(.112, -.540, .312), paw=(.112, 0, .345),
    hip=(.080, .055, -.325), knee=(.122, -.175, -.232), hock=(.106, -.405, -.425), hpaw=(.106, 0, -.372),
    neck=(0, .385, .595), neck_r=(.112, .080), tail=(0, .135, -.415), bone=1., paw_r=1.)
dg = SPEC.get('at', {}).get('g', SM['g']) - SM['g']      # a breed that stands lower or higher: feet move with the ground, elbow and knee half as far
for k_, part_ in (('wrist', 1), ('hock', 1), ('elbow', .5), ('knee', .5)): SM[k_] = (SM[k_][0], SM[k_][1] + dg * part_, SM[k_][2])
SM.update(SPEC.get('at', {})); W, GROUND = 1., SM['g']; g = GROUND; P3 = lambda k: np.array(SM[k], float)
NECK, HEAD_S = P3('neck'), SPEC['head']
SN = SPEC['sn'] * 0.92
TAIL = dict(zip(('n', 'len', 'root', 'bend'), SPEC['tail'])); TAIL_AT = P3('tail')
EYE, EAR, JAW = np.array(SPEC['eye']), np.array(SPEC['ear_at'], float), np.array(SPEC['jaw_at'], float)
WR, HO = P3('wrist'), P3('hock'); FP, HP = SM['paw'], SM['hpaw']
JOINT = {                                     # bone heads; the legs are mirrored
    'body': (0, 0, 0), 'neck': (0, 0.12, 0.40), 'head': tuple(NECK), 'jaw': tuple(NECK + HEAD_S * JAW), 'tongue': tuple(NECK + HEAD_S * (JAW + (0, SPEC['tongue'][0], SPEC['tongue'][1]))),
    'fu': SM['shoulder'], 'fl': SM['elbow'], 'fm': SM['wrist'], 'fp': (FP[0], g + .045, FP[2] - .012),
    'hu': SM['hip'], 'hl': SM['knee'], 'hm': SM['hock'], 'hp': (HP[0], g + .045, HP[2] - .012),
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
F = 0.026 if WOOL else 0.012 if LONG else 0.0                      # wool adds bulk under the locks
LF = 0.015 if WOOL else 0.003 if LONG else SPEC['bulk'] or 0.0                    # and turns the legs into columns
def E(b, c, r, pitch=0, k=0.05): return ('e', b, np.array(c, float), np.array(r, float), pitch, k)
def C(b, a, d, ra, rb, k=0.05): return ('c', b, np.array(a, float), np.array(d, float), (ra, rb), k)
def rows_at(rows, z):         # the drawn cross-sections, read at any depth: a smooth curve through every number that never overshoots
    R_ = np.array(sorted(rows), float); x, Y = R_[:, 0], R_[:, 1:]; h = np.diff(x)[:, None]; d = np.diff(Y, axis=0) / h; m = np.zeros_like(Y); ok = d[1:] * d[:-1] > 0; m[1:-1] = np.where(ok, 2 * d[1:] * d[:-1] / np.where(ok, d[1:] + d[:-1], 1), 0); m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(x, z) - 1, 0, len(x) - 2); u = ((np.asarray(z, float) - x[i]) / (x[i + 1] - x[i])).clip(0, 1)[..., None]; H_ = h[i]
    return (1 + 2 * u) * (1 - u) ** 2 * Y[i] + u * (1 - u) ** 2 * H_ * m[i] + u * u * (3 - 2 * u) * Y[i + 1] + u * u * (u - 1) * H_ * m[i + 1]
def side_of(rows, y, z):      # how far out the skin lies at a height and depth, in head space
    top, bot, w, ym, nt, nb = rows_at(rows, np.asarray(z, float)).T; up_ = y > ym; q = np.clip(np.where(up_, (y - ym) / (top - ym), (ym - y) / (ym - bot)), 0, 1); n = np.where(up_, nt, nb); return w * (1 - q ** n) ** (1 / n)
def loft(b, rows, k=.02, cell=.0045):   # a skin stretched over cross-sections drawn in head space (depth, top, bottom, half width, height of the widest place, squareness above and below), kept as a grid of distances so it melts with the other shapes
    z = np.concatenate([np.linspace(rows[0][0], rows[-1][0], 90)]); a = np.linspace(0, 2 * math.pi, 72, endpoint=False); top, bot, w, ym, nt, nb = rows_at(rows, z).T[..., None]; c, s_ = np.cos(a), np.sin(a); n = np.where(s_ > 0, nt, nb)
    X = w * np.sign(c) * np.abs(c) ** (2 / n); Y = ym + np.where(s_ > 0, top - ym, ym - bot) * np.sign(s_) * np.abs(s_) ** (2 / n); V = NECK + HEAD_S * np.stack([X, Y, np.repeat(z[:, None], 72, 1)], -1); I = np.arange(V.shape[0] * 72).reshape(-1, 72); J_ = np.roll(I, -1, 1)
    F_ = np.concatenate([np.stack([I[:-1], J_[:-1], J_[1:], I[1:]], -1).reshape(-1, 4)]).tolist(); n0 = I.size; V = np.vstack([V.reshape(-1, 3), V[0].mean(0), V[-1].mean(0)]); F_ += [(int(J_[0, i]), int(I[0, i]), n0) for i in range(72)] + [(int(I[-1, i]), int(J_[-1, i]), n0 + 1) for i in range(72)]
    tree = BVHTree.FromPolygons([tuple(v) for v in V.tolist()], F_); lo = V.min(0) - .05; lo[0] = -cell; n = np.ceil((V.max(0) + .05 - lo) / cell).astype(int) + 1; G_ = np.empty(int(n.prod()), np.float32)
    P = np.stack(np.meshgrid(*[np.arange(m) for m in n], indexing='ij'), -1).reshape(-1, 3) * cell + lo; mid = V.mean(0); q, nn, *_ = tree.find_nearest(tuple(V[36 * 72 + 5].tolist())); out_ = 1 if (np.array(q) - mid) @ np.array(nn) > 0 else -1
    for i, p in enumerate(P.tolist()): q, nn, _, d = tree.find_nearest(p); G_[i] = d if out_ * ((p[0] - q[0]) * nn[0] + (p[1] - q[1]) * nn[1] + (p[2] - q[2]) * nn[2]) > 0 else -d
    return ('l', b, lo, G_.reshape(n), cell, k)
def between(a, d, t): return np.asarray(a, float) * (1 - t) + np.asarray(d, float) * t
def trunk():
    wi, ba, cr, ru, ke, st, tu = (SM[k] for k in ('wither', 'back', 'croup', 'rump', 'keel', 'stern', 'tuck')); cw, lw, hw = SM['chest'], SM['loin'], SM['hips']
    mid, hi = (wi[0] + ke[0]) / 2, (wi[0] - ke[0]) / 2; sh, el = P3('shoulder'), P3('elbow'); r = .066
    return [
        E('body', (0, mid + hi * .22, ke[1] - .115), (cw + F, hi * .80 + F, .285), .06, .05),                        # ribs, widest high up and well back
        E('body', (0, mid - hi * .28, ke[1] - .015), (cw * .74 + F, hi * .72 + F, .255), .06, .06),                  # the keel under them, narrow as a boat
        C('body', (0, wi[0] - r, wi[1]), (0, ba[0] - r, ba[1]), r + F, r + F, .05), C('body', (0, ba[0] - r, ba[1]), (0, cr[0] - r, cr[1]), r + F, r + .012 + F, .05),   # the back
        E('body', (0, (ba[0] + tu[0]) / 2 + .012, tu[1] + .02), (lw + F, (ba[0] - tu[0]) / 2 - .012 + F, .19), -.16, .06),    # loin, tucked up
        E('body', (0, cr[0] - .105, cr[1] - .005), (hw + F, .105 + F, .125), .22, .05), C('body', (0, cr[0] - .080, cr[1]), (0, ru[0] + .045, ru[1] + .070), .078 + F, .062 + F, .05),   # croup, falling to the tail
        E('body', (0, st[0] - .010, st[1] - .082), (.078 + F, .110 + F, .080 + F), .15, .06),                       # breastbone
        C('body', (.050, wi[0] - .055, wi[1] + .005), (sh[0] - .022, sh[1] + .015, sh[2] - .012), .046 + F, .054 + F, .035),   # shoulder blade, from the withers to the point of the shoulder
        E('body', between((.062, wi[0] - .07, wi[1] - .06), el, .38), (.050 + F, .105, .075 + F), .55, .045)]        # the muscle behind it
def throat():
    n, (r0_, r1_) = NECK, SM['neck_r']; wi = SM['wither']
    return [
        C('neck', (0, wi[0] - .115, wi[1] + .110), n + (0, -.030, -.060), r0_ + F, r1_ + F, .07),                   # the crest runs from the withers to the back of the skull
        C('neck', (0, SM['stern'][0] + .070, SM['stern'][1] - .085), n + (0, -.070, -.015), r0_ * .72 + F, r1_ * .74 + F, .06),   # windpipe side
        C('neck', (.060, SM['shoulder'][1] + .06, SM['shoulder'][2] - .005), n + (.045, -.050, -.035), .055 + F, .040 + F, .05)]   # the long muscle from the breast to behind the ear
def limbs():
    b, up = SM['bone'], lambda h: g + h; sh, el, wr, hi, kn, ho = (P3(k) for k in ('shoulder', 'elbow', 'wrist', 'hip', 'knee', 'hock')); MUS = SPEC['muscle']; fx, hx = FP[0], HP[0]; f = LF * .35; pr = SM['paw_r']
    s = [
        C('fu', sh, el + (0, .012, .004), .050 + F, .044 * b + LF, .05),                                             # upper arm
        E('fu', between(sh, el, .60) + (0, .035, -.050), (.040 + F, .095, .058 + F), .35, .04),                      # triceps
        E('fu', el + (.002, .008, -.022), (.026 + LF, .032, .026 + LF), 0, .022),                                    # point of the elbow
        C('fl', el, wr + (0, .020, 0), .043 * b + LF, .0255 * b + LF, .03), E('fl', between(el, wr, .20) + (.004, 0, .006), (.038 * b + LF, .088 * MUS, .046 * b + LF), .10, .03),   # forearm: muscle above, bone and tendon below
        E('fl', wr + (0, .006, .002), (.0285 * b + LF, .034, .0305 * b + LF), 0, .018),                              # wrist
        C('fm', wr, (fx, up(.062), FP[2] - .012), .0255 * b + LF, .0275 * b + LF, .018),                             # sloping pastern
        E('fm', wr + (0, -.030, -.024), (.011 + LF, .014, .012 + LF), 0, .012),                                      # stopper pad
        # hind leg: a broad thigh, a clear knee, the string of the heel, an upright shank
        E('hu', (hi[0] - .010, hi[1] + .015, hi[2] - .008), (.066 + F, .100, .100 + F), .2, .06),
        C('hu', hi + (.006, -.02, .020), kn + (-.006, .020, -.026), .100 + F, .066 + LF * .6, .06),
        C('hu', (hi[0] + .004, hi[1] - .020, hi[2] - .072), between(kn, ho, .30) + (-.004, .015, -.055), .054 + F, .026 + LF, .05),   # hamstrings, down the back of the thigh
        E('hu', kn + (0, .004, .006), (.036 + LF, .046, .036 + LF), 0, .026),                                        # kneecap
        C('hl', kn + (0, -.010, -.014), ho + (0, .012, .018), .046 * b + LF * .7, .0225 * b + LF, .03),              # shin
        E('hl', between(kn, ho, .30) + (0, .006, -.026), (.034 * b + LF, .085 * MUS, .038 * b + LF), .85, .03),       # calf
        C('hl', between(kn, ho, .45) + (0, .012, -.040), ho + (0, .016, -.012), .017 + LF, .0125 + LF, .022),         # heel string
        E('hm', ho + (0, .008, -.010), (.0215 * b + LF, .030, .0245 * b + LF), .3, .016),                            # point of the hock
        C('hm', ho + (0, -.006, 0), (hx, up(.062), HP[2] - .016), .0255 * b + LF, .0265 * b + LF, .02)]
    for b_, x_, z, k in (('fp', fx, FP[2], 1.), ('hp', hx, HP[2], .92)):   # paws: four arched toes round a pad, the middle two in front
        k *= pr; s.append(E(b_, (x_, up(.040), z), (.034 * k + f, .034 + f, .040 * k + f), 0, .016))
        for dx, dz, r_ in ((-.0315, .016, .0150), (-.0118, .034, .0160), (.0118, .034, .0160), (.0315, .016, .0150)):
            dx, dz, r_ = dx * k * (1 + f * 6), dz * k, r_ * k + f * .7
            s += [C(b_, (x_ + dx * .75, up(.052), z + dz - .024), (x_ + dx, up(.040), z + dz + .008), r_ * .95, r_, .006), C(b_, (x_ + dx, up(.040), z + dz + .008), (x_ + dx * 1.04, up(.016), z + dz + .026), r_, r_ * .78, .004)]   # back of the toe, knuckle, tip
    return s
def lock(b, a, d, r=.034, k=.030): return C(b, a, tuple(np.add(a, np.multiply(d, .75 + .6 * abs(math.sin(a[1] * 47 + a[2] * 31 + a[0] * 90))))), r, .011, k)      # a hanging tuft, thick at its root; no two are as long
def fringe_locks(bib=1, belly=1, trousers=1, fore=1):     # rows of tufts, for a long coat; the numbers scale their length
    if TUFTS: return []       # the cards do this
    hx = SM['hip'][0]; ex = SM['elbow'][0]; s = []
    for y_, z_, xs in () if not bib else ((.060, .560, (.025, .080)), (-.030, .552, (.000, .055, .100)), (-.115, .535, (.028, .080)), (-.200, .470, (.000, .050))):       # bib, laid like tiles
        s += [lock('body' if y_ < 0 else 'neck', (x_, y_, z_ - 1.6 * x_ * x_ / .1 - .034), (.004, -.070 * bib, .006), .040) for x_ in xs]
    if belly: s += [lock('body', (x_, -.236 + .10 * max(0, .02 - z_), z_), (.002, -.052 * belly, -.074 * belly), .040) for x_, z_ in ((.03, .24), (.045, .16), (.02, .09), (.045, .02), (.02, -.05), (.04, -.12))]
    if trousers: s += [lock('hu', (hx + dx_, y_, z_), (.004, -.095 * trousers, -.034 * trousers), .040) for dx_, y_, z_ in ((-.015, .00, -.440), (.030, -.04, -.430), (-.010, -.09, -.450), (.030, -.14, -.430), (.000, -.20, -.415))]
    if fore: s += [lock('fl', (ex, y_, z_), (.002, -.050 * fore, -.012 * fore), .021, .020) for y_, z_ in ((-.225, .212), (-.285, .218), (-.345, .230))]
    return s
def tail_bones():
    r0, r1 = SPEC['tr']; n = TAIL['n']; return [C(f'tail{i}', tail_pts[i], tail_pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, .05 if i == 0 else .006) for i in range(n)]
# the head, in head space: h = (skull half width, skull height, muzzle half width, muzzle depth, cheek, flews), 1 = golden retriever; SN is the length of the muzzle
def skull():
    w_, t_, mw, md, ch, fl_ = SPEC['face_k']; e = .072 + SN; f = F * .6; bx = .0205 * mw
    return [
        E('head', H(0, .040, -.040), (.104 * w_ + f, .070 * t_ + f, .102 + f), .10, .03), E('head', H(.034 * w_, .056 * t_, -.002), (.052 * w_ + f, .046 * t_ + f, .070 + f), .12, .03),    # the vault, with a shallow furrow between its halves
        E('head', H(0, .066 * t_, -.112), (.034, .032, .030), 0, .04),                                              # occiput
        E('head', H(.050 * w_, SPEC['brow'][0], .048), (.028 * w_ + f, *SPEC['brow'][1:3]), -.25, SPEC['brow'][3]),                               # brow bone
        E('head', H(.066 * w_, -.006, .006), (.036 * ch + f, .046 * ch + f, .066 + f), .1, .035),                    # cheek muscle and the arch under the eye
        E('head', H(0, -.030, -.055), (.074 * w_ + f, .066 + f, .080), 0, .05),
        C('head', H(bx, .004 - .030 * (md - 1), .050), H(bx * .92, -.006, e - .044), .0375 * mw + f, .0285 * mw + f, .022), C('head', H(0, .012 - .036 * (md - 1), .050), H(0, .000 - .020 * (md - 1), e - .040), .036 * md + f, .0265 * md + f, .016),     # square muzzle, flat on top
        E('head', H(.0270 * mw, -.030 * md, .050 + SN * .55), (.0215 * mw + f, .031 * fl_ + f, .062), -.10, .018),   # upper lip
        E('head', H(.0145 * mw, -.022, e - .034), (.0185 * mw + f, .0215 + f, .022), 0, .014),                      # whisker pads
        C('head', H(.044 * mw, -.030, .085), H(.056 * w_, -.044, .030), .022 * ch, .024 * ch, .025)]                 # the lip runs back to the corner of the mouth under the cheek
def jaw_shapes():
    w_, t_, mw, md, ch, fl_ = SPEC['face_k']; e = .072 + SN; f = F * .4
    return [C('jaw', H(.026 * mw, -.064, .040), H(.0110 * mw, -.054, e - .046), .0180 + f, .0125 + f, .018), C('jaw', H(0, -.074, .010), H(0, -.060, e - .056), .025 + f, .0130 + f, .02), E('jaw', H(.030 * w_, -.058, .004), (.026 * ch, .028, .046), .1, .03)]
if 'HEAD' in OWN:             # a drawn head (see dogs/golden.py): HEAD and JAW_ are cross-sections, LIP the line of the mouth; a breed file may replace any of these
    def head(): return [loft('head', HEAD)]
    def jaws(): return [loft('jaw', JAW_, .01)]
    def mouth(): return [(0, LIP[0][1], HEAD[-1][0] - .0005)] + [(float(side_of(HEAD, y, z)), y, z) for z, y in LIP]
    def nose_parts():         # a wide leather, flat in front, let into the end of the muzzle
        n = NS; z = NZ; k_ = .011 if SPEC['planes'] else 0; return ([E('head', H(0, .004, z - .004), np.array((.0290, .0130, .0180)) * n, 0, k_ or .007), E('head', H(.0150 * n, -.002, z - .002), np.array((.0145, .0150, .0170)) * n, 0, k_ or .006), E('head', H(0, -.012 * n, z - .002), np.array((.0125, .0140, .0150)) * n, 0, k_ or .007)],
            [('e', None, np.array(H(0, 0, z + .0125 + .2)), np.array((.4, .4, .2)) * HEAD_S, 0, .006), ('c', None, np.array(H(.0110 * n, .0030, z + .0150)), np.array(H(.0225 * n, -.0040 * n, z + .0090)), (.0052 * n, .0028 * n), .003), ('c', None, np.array(H(0, .004, z + .0165)), np.array(H(0, -.032 * n, z + .0130)), (.0016, .0016), .003)])
    def comb_(P, w):          # up from the nose, over the brow, back over the skull, down the cheek and the back of the head
        q = head_local(P); hd = np.clip(w[:, [i for i, b in enumerate(BONES) if b.startswith(('head', 'jaw'))]].sum(1), 0, 1)[:, None]; x, y, z = q.T
        side = sm(np.abs(x), .045, .095) * (1 - sm(z, .04, .09)) * (1 - sm(y, .02, .07)); up = sm(z, -.01, .05) * sm(y, -.02, .03); down = sm(-z, .03, .12)
        return (w @ FM) * (1 - hd) + hd * np.stack([.35 * np.sign(x) * up, .75 * up - 1.1 * side - .8 * down, -1 + .35 * side], 1)
    for k_, f_ in dict(head=head, jaws=jaws, mouth=mouth, nose_parts=nose_parts, comb=comb_).items(): OWN.setdefault(k_, f_)
def built():                  # what shows from behind and above: the shoulder blades, which ride on the legs, the mass of the thighs, and a tail that grows out of the spine
    if not TUFTS: return []
    wi, cr = SM['wither'], SM['croup']; sh, hi = P3('shoulder'), P3('hip'); hw = SM['hips']
    return [C('fu', (.052, wi[0] - .046, wi[1] - .020), (sh[0] - .002, sh[1] + .050, sh[2] - .030), SPEC.get('blade', .036) + F, .052 + F, .030), E('hu', (hw - .040, hi[1] - .055, hi[2] - .012), (.062 + F, .130, .098), -.12, .045),
        C('body', (0, cr[0] - .062, cr[1] - .010), TAIL_AT, .060 + F, SPEC['tr'][0] * 1.15 + F * .5, .045)]
SHAPES = (OWN['trunk'] if 'trunk' in OWN else trunk)() + built() + throat() + limbs() + tail_bones() + extra() + (OWN['head'] if 'head' in OWN else skull)()
CUT = grooves() + ([('c', None, np.array(H(0, .118 * SPEC['face_k'][1], .040)), np.array(H(0, .058, .100)), (.006, .010), .022)] if SPEC['stop'] else [])   # furrow of the forehead
JAWS = (OWN['jaws'] if 'jaws' in OWN else jaw_shapes)()

def prim(P, s):
    kind, _, a, b, q, _k = s
    if kind == 'e':
        d = P - a
        if q: d = d @ rx(q).astype(P.dtype)       # into the shape's own frame
        k0 = np.sqrt(((d / b) ** 2).sum(1)); k1 = np.sqrt(((d / (b * b)) ** 2).sum(1))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    if kind == 'l':          # read the grid between its eight nearest points; outside it, add the way there
        u = (P - a) / q; v = np.clip(u, 0, np.array(b.shape) - 1.001); i = v.astype(int); f = v - i; o = 0
        for c in np.ndindex(2, 2, 2): o = o + b[i[:, 0] + c[0], i[:, 1] + c[1], i[:, 2] + c[2]] * np.prod(np.where(np.array(c), f, 1 - f), axis=1)
        return o + np.sqrt(((u - v) ** 2).sum(1)) * q
    ba = b - a; h = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1)
    return np.sqrt(((P - a - h[:, None] * ba) ** 2).sum(1)) - (q[0] + (q[1] - q[0]) * h)
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def field(P, shapes, cuts=()):
    P = np.array(P, np.float32); P[:, 0] = np.abs(P[:, 0])
    if len(P) < 20000: return blend(P, shapes, cuts)
    cell, inv_ = np.unique(np.floor(P / .05).astype(np.int64) @ np.array([1, 1 << 12, 1 << 24]), return_inverse=True); order = np.argsort(inv_.ravel(), kind='stable'); ends = np.cumsum(np.bincount(inv_.ravel()))   # small boxes of space: each asks only the shapes that can reach it
    lo_ = np.concatenate([[0], ends[:-1]]); mid_ = (np.floor(P[order[lo_]] / .05) + .5).astype(np.float32) * np.float32(.05); far_ = np.stack([prim(mid_, s) for s in shapes], 1); ok = far_ < np.maximum(far_.min(1, keepdims=True), 0) + .20; okc = np.stack([prim(mid_, s) for s in cuts], 1) < .12 if cuts else None; out = np.empty(len(P), np.float32)
    for n_, (a, b) in enumerate(zip(lo_, ends)): q = order[a:b]; out[q] = blend(P[q], [s for s, k in zip(shapes, ok[n_]) if k], [s for s, k in zip(cuts, okc[n_]) if k] if cuts else ())
    return out
def blend(P, shapes, cuts):
    d = None
    for s in shapes: e = prim(P, s); d = e if d is None else smin(d, e, s[5])
    for s in cuts: d = -smin(-d, prim(P, s), s[5])
    return d
# big flowing locks, drawn into the shape itself: a lock starts on the skin where the ray from `a` along `out` leaves it, follows the skin along `d` and lifts off it towards its tip
def flow(b, a, out, d, L, r, lift=.02, bend=(0, 0, 0), stick=.6, k=.010, n=6, sink=.45, far=.5):
    unit = lambda v: np.asarray(v, float) / np.linalg.norm(v); f = lambda p: float(field(np.array([p]), BASE)[0]); out, d = unit(out), unit(d); p = np.asarray(a, float) + out * far; c = []
    for _ in range(60): p = p - out * f(p) * .8
    N = out
    for i in range(n + 1):
        t = i / n
        if t <= stick: N = unit([f(p + e_) - f(p - e_) for e_ in np.eye(3) * .008]); p = p - N * f(p); d = unit(d - N * (d @ N) * .8)
        w = r * np.interp(t, [0, .3, .6, .85, 1], [.55, 1, .85, .45, .10]); c.append((p + N * (lift * t * t - sink * w), w)); p = p + d * L / n; d = unit(d + np.array(bend, float) / n)
    return [C(b, p0, p1, r0, r1, k) for (p0, r0), (p1, r1) in zip(c, c[1:])]
if 'locks' in OWN: BASE = list(SHAPES); SHAPES += OWN['locks']()
LIDS = []; FRINGE = []
def skin_f(P, fringe=True): d = field(P, SHAPES, CUT); d = smin(d, field(P, LIDS), .0036) if LIDS else d; return smin(d, field(P, FRINGE), .0090) if FRINGE and fringe else d
# an eye: an almond opening in the skin, a ball behind it, an upper lid that casts over it and a thinner lower one
EYE_R, YAW = HEAD_S * SPEC['eye_r'], SPEC['eye_yaw']; EYE_DIR = np.array([math.sin(YAW), 0, math.cos(YAW)]); EYE_X = np.array([math.cos(YAW), 0, -math.sin(YAW)]); UP_H, LOW_H, TILT = SPEC['eye_open']   # heights of the opening over and under its axis, in half widths; the outer corner stands higher
SKULL = lambda P: field(P, SHAPES, BARE)
BARE, FACE = list(CUT), None
def on_skull(xy, height, f=None):     # points of the eye's own plane (across, up; right eye), pushed along its gaze until they are `height` above the skin
    P = NECK + HEAD_S * EYE + xy[:, :1] * EYE_X + xy[:, 1:] * np.array([0, 1., 0]) + .03 * EYE_DIR
    for _ in range(40): P = P + np.clip(height - (f or SKULL)(P), -.01, .01)[:, None] * .8 * EYE_DIR
    return P
def rim(b):                   # the edge of the opening in direction b, in half widths: two arcs that meet in pointed corners
    c, s_ = np.cos(b), np.sin(b); h_ = np.abs(s_) / np.where(s_ > 0, UP_H, LOW_H); r = 2 / (h_ + np.sqrt(h_ * h_ + 4 * c * c)); r = r + (1 / np.sqrt(c * c + h_ * h_) - r) * SPEC['eye_round']; return np.stack([r * c, r * s_ + TILT * r * c], -1)
def eye_xy(P): d = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1) - (NECK + HEAD_S * EYE); X, Y = d @ EYE_X / EYE_R, d[:, 1] / EYE_R; return X, Y - TILT * X, d @ EYE_DIR
def eye_rho(P): X, Y, z = eye_xy(P); return np.sqrt(X * X + np.abs(Y) / np.where(Y > 0, UP_H, LOW_H)) + 9 * (z < -.05)   # 1 at the edge of the opening; far behind the face it counts as far
# the skin where the middle of the eye lies, and its normal
eye_mid = on_skull(np.zeros((1, 2)), np.zeros(1))[0]; e = .002
eye_n = np.array([float((SKULL((eye_mid + d)[None]) - SKULL((eye_mid - d)[None]))[0]) for d in np.eye(3) * e]); eye_n /= np.linalg.norm(eye_n)
CUT = CUT + [('e', None, eye_mid + EYE_DIR * EYE_R * .55, np.array([EYE_R * 1.02, EYE_R * .80 * min(1, UP_H / .70), EYE_R * 1.0]), 0, EYE_R * .40) if SPEC['lids'][0] else ('e', None, eye_mid + EYE_DIR * EYE_R * .55, np.array([1.10, .98, 1.25]) * EYE_R, 0, EYE_R * .30)]  # its bed
for a_, b_, r_, hgt, out in ((math.radians(4), math.radians(176), SPEC['lids'][0], .0012, 1.13), (math.radians(188), math.radians(352), SPEC['lids'][1], -.0004, 1.12)):   # the lids, as strings of short capsules
    q_ = on_skull(rim(np.linspace(a_, b_, 7)) * out * EYE_R, np.full(7, hgt)); LIDS += [C('head', q_[i], q_[i + 1], r_, r_, .002) for i in range(6) if r_]
if 'fringe' in OWN: FRINGE = OWN['fringe']()      # locks that fall over the brow, laid on after the eye has found its place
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
def part(f, lo, hi, vox, count, density=None, fine=None):
    V, Q = surface(f, lo, hi, vox); settle = lambda V, v_: V - np.clip(f(V), -v_ * .4, v_ * .4)[:, None] * grad(f, V)
    o = new_mesh('p', settle(V, vox), Q); apply(o, 'SMOOTH', factor=.5, iterations=2)
    for near in fine or ():          # lids, lips and toes are smaller than the first mesh: split it there and lay it on the shape again
        v = verts(o); hot = near(v); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        bmesh.ops.subdivide_edges(bm, edges=[e_ for e_ in bm.edges if hot[e_.verts[0].index] and hot[e_.verts[1].index]], cuts=1, use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
        vox /= 2; v = verts(o); hot = near(v); v[hot] = settle(settle(v[hot], vox), vox); put(o, v)
    for where, n in density or ():   # every region has its own budget: a vertex of weight 0 is left alone, so face and paws cannot eat the trunk
        hot = where(verts(o)); t = hot[tris(o)].all(1).sum(); vg = o.vertex_groups.new(name='d'); vg.add(np.nonzero(hot)[0].tolist(), 1., 'REPLACE')
        if t > n: apply(o, 'DECIMATE', ratio=1 - (t - n) / len(tris(o)), vertex_group='d', vertex_group_factor=.001)
        o.vertex_groups.clear()
    if not density: apply(o, 'DECIMATE', ratio=count / len(tris(o)))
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
TILE = dict(whisk=(.50, .915, .56, .945), web=(0, .957, .62, .997), plate=(.64, .905, .80, .997), eye=(.82, .91, .90, .99), eye2=(.915, .91, .995, .99), metal=(.42, .908, .45, .948), nose=(0, .905, .12, .950), tongue=(.14, .905, .30, .950), lid=(.32, .905, .40, .950))
FUR_TOP = 0.9                 # coat islands stay below this line; the tiles above it are painted by hand

hl = lambda V: (V - NECK) / HEAD_S; E_X = lambda V: np.linalg.norm(np.stack([np.abs(hl(V)[:, 0]), hl(V)[:, 1], hl(V)[:, 2]], 1) - (eye_mid - NECK) / HEAD_S, axis=1)
in_face = lambda V: (hl(V)[:, 2] > -.03) & (hl(V)[:, 1] < .12) & (hl(V)[:, 1] > -.10); in_paw = lambda V: V[:, 1] < g + .075
skin = part(skin_f, (-.42, GROUND - .03, -1.12), (.42, .92, 1.10), .0065, COAT_TRIS,
    [(lambda V: ~in_face(V) & ~in_paw(V), COAT_TRIS * .50), (in_paw, COAT_TRIS * .15), (lambda V: in_face(V) & (E_X(V) > .040), COAT_TRIS * .27), (lambda V: E_X(V) < .042, COAT_TRIS * .13)],
    fine=(lambda V: in_face(V) | in_paw(V), lambda V: E_X(V) < .042))
jaw_f = lambda P: field(P, JAWS); jaw = part(jaw_f, (-.16, NECK[1] - .22, NECK[2] - .10), (.16, NECK[1] + .06, NECK[2] + .32), .005, 720)
log('skin', len(tris(skin)), 'jaw', len(tris(jaw)))

NZ, NS = SPEC['nose'] or .072 + SN - .006, SPEC['nose_size']
NOSE = [E('head', H(0, .010, NZ), np.array((.0255, .0165, .0190)) * NS, 0, .008), E('head', H(.0135 * NS, .002, NZ + .002 * NS), np.array((.0145, .0165, .0185)) * NS, 0, .007), E('head', H(0, -.010 * NS, NZ + .001), np.array((.0100, .0150, .0165)) * NS, 0, .008)]   # flat top, two wings, the strip down to the lip
NCUT = [('c', None, np.array(H(.0105 * NS, .0035, NZ + .0205 * NS)), np.array(H(.0215 * NS, -.0035 * NS, NZ + .0120 * NS)), (.0050 * NS, .0026 * NS), .003), ('c', None, np.array(H(0, .004, NZ + .0235 * NS)), np.array(H(0, -.030 * NS, NZ + .0185 * NS)), (.0016, .0016), .003)]   # comma nostrils with a slit to the side
if 'nose_parts' in OWN: NOSE, NCUT = OWN['nose_parts']()
nose_f = lambda P: field(P, NOSE, NCUT); nose = rigid(part(nose_f, H(-.06, -.06, NZ - .05), H(.06, .05, NZ + .06), .0019, 460), 'head')
v = verts(nose); uvs(nose, box(np.stack([(v[:, 0] / HEAD_S / NS + .04) / .08, ((v[:, 1] - NECK[1]) / HEAD_S / NS + .045) / .08], 1).clip(0, 1), TILE['nose']))

ears = []
for s in (-1, 1):   # a folded flap: out from the skull, over, and down along the cheek
    rows = []
    L, wd, th, out_ = (*SPEC['ear_size'], 0)[:4]   # flop: length, half width, thickness, how far it stands out; standing: length, half width, lean outwards
    if SPEC['ear'] in ('erect', 'bat', 'tipped'):   # a standing shell, open to the front; 'tipped' folds its upper half over
        lean = th
        for t in np.linspace(0, 1, 15):
            tip_ = SPEC['ear'] == 'tipped'; w = wd * ((1 - t) ** .86 * (.68 + .36 * float(sm(np.array(t), 0, .24))) if tip_ else (1 - t ** (4.5 if SPEC['ear'] == 'bat' else 1.7)) ** (.55 if SPEC['ear'] == 'bat' else .8) * (1.0 + .25 * math.sin(math.pi * t))) + .003; fold = float(sm(np.array(t), .55, .95)) * .5 * tip_; u_ = np.linspace(0, t, 24); bow = 2.75 * sm(u_, .46, .66) * tip_      # half-tipped: the upper part bows forward and hangs
            cx, cy, cz = lean * L * t * (1 - .3 * fold), L * t * np.cos(bow).mean() - .030, L * t * np.sin(bow).mean() - .012 * t; ring = []
            for a in np.linspace(0, 2 * math.pi, 14, endpoint=False):
                X, Z_ = math.cos(a) * w, math.sin(a) * (.014 if SPEC['ear'] == 'bat' else .008) - .55 * w * (1 - (math.cos(a)) ** 2) * (1 - .8 * fold); Z_ += .25 * w
                X, Z_ = X * math.cos(.45) + Z_ * math.sin(.45), -X * math.sin(.45) + Z_ * math.cos(.45)
                ring.append((s * (cx + X), cy - tip_ * .55 * w * math.cos(a) ** 2 * float(sm(np.array(t), .15, .5)), cz + Z_))      # the edges of a half-tipped ear hang lower than its middle
            rows.append(ring[::s])
    if SPEC['ear'] == 'flop':   # leather: rises a little from its root, folds, and is laid over cheek and neck like cloth
        nR, nC = 16, 13 if SPEC['ear_tuft'] else 9; tt = np.linspace(0, 1, nR); v_ = np.linspace(-1, 1, nC); f_ = np.stack([np.zeros(nR), tt], 1)
        wide_ = wd * np.convolve(np.pad(np.interp(tt, [0, .14, .34, .55, .78, .93, 1], SPEC['ear_shape']), 1, mode='edge'), [.25, .5, .25], 'valid'); midz = EAR[2] + np.interp(tt, [0, .3, 1], [0, .008, .016 if not WOOL else .004])
        yy = EAR[1] + np.interp(tt, [0, .07, 1], [-.006, .007, .007 - L]); Y_ = np.repeat(yy[:, None], nC, 1) - .016 * tt[:, None] * (v_ < 0) * np.abs(v_) - .026 * v_ ** 2 * (1 - np.clip(tt * 3.5, 0, 1))[:, None] + SPEC['ear_tip'] * v_ ** 2 * (np.clip(tt - .75, 0, 1) * 4)[:, None] ** 2; Z_ = midz[:, None] + wide_[:, None] * v_
        q_ = np.stack([np.full(nR * nC, .34), Y_.ravel(), Z_.ravel()], 1); u_ = q_[:, 0].copy()
        for _ in range(60): u_ = u_ - np.clip(skin_f(NECK + HEAD_S * np.stack([u_, q_[:, 1], q_[:, 2]], 1)) / HEAD_S, -.02, .02) * .9; u_ = np.clip(u_, 0, .34)
        X_ = u_.reshape(nR, nC); X_[0] = np.minimum(X_[1], X_[2]) - .050
        for i in range(1, nR): X_[i] = np.maximum(X_[i], X_[i - 1] - (.10 + .9 * out_) * (yy[i - 1] - yy[i])) if i > 1 else X_[i]
        for _ in range(4): X_[2:-1] = (X_[1:-2] + 2 * X_[2:-1] + X_[3:]) / 4; X_[1:, 1:-1] = (X_[1:, :-2] + 2 * X_[1:, 1:-1] + X_[1:, 2:]) / 4
        tuft_ = SPEC['ear_tuft'] * np.cos(math.pi * 4 * (v_ + .12)) * tt[:, None]; Y_ = Y_ + (1.5 * tuft_ - 1.2 * SPEC['ear_tuft']) * tt[:, None] ** 5; Z_ = Z_ - .5 * tuft_ ** 0 * SPEC['ear_tuft'] * tt[:, None] ** 3 * 2      # the hair of the ear: three soft locks
        X_ += -.22 * tuft_ * sm(tt, .15, .6)[:, None] + th * .7 + np.interp(tt, [0, .10, .25, 1], SPEC['ear_fold'])[:, None] - (SPEC['ear_edge'] * v_ ** 2 * np.interp(tt, [0, .3, .8, 1], [2.2, 1, .2, 0])[:, None])     # full in the middle, both edges lie against the head
        for i in range(nR):
            ring = []
            for a in np.linspace(0, 2 * math.pi, 18 if SPEC['ear_tuft'] else 10, endpoint=False):
                c_ = math.cos(a); ring.append((s * (np.interp(c_, v_, X_[i]) + math.sin(a) * th * (.35 if i in (0, nR - 1) else 1) - EAR[0]), np.interp(c_, v_, Y_[i]) - EAR[1], np.interp(c_, v_, Z_[i]) - EAR[2]))
            rows.append(ring)
    P, Q = grid(np.array(rows), True); n, m_ = len(P), len(rows[0]); P = np.vstack([P, P[:m_].mean(0), P[-m_:].mean(0)]); Q += [(b, (b + 1) % m_, n) for b in range(m_)] + [(n - m_ + b, n - m_ + (b + 1) % m_, n + 1) for b in range(m_)]
    o = new_mesh('ear', NECK + HEAD_S * (EAR * (s, 1, 1) + P), Q); face_out(o); V_, t_ = verts(o), tris(o)
    if (V_[t_[:, 0]] * np.cross(V_[t_[:, 1]], V_[t_[:, 2]])).sum() < 0: o.data.flip_normals()      # the folded tip misleads Blender: a closed skin holds a positive volume
    rigid(o, 'ear0' if s < 0 else 'ear1'); ears.append(o)
extras = []
for s in (-1, 1):   # eye: the front of the ball, wider than its opening so the lids lie over it; lid: a skin over the opening. It is modelled shut; dog.js keeps it shrunk inside the head until a blink
    for nm, big, high, bone, tile in (('eye', 1.12, .0004, 'head', 'eye' if s < 0 else 'eye2'), ('lid', 1.14, .0030, 'lid0' if s < 0 else 'lid1', 'lid')):
        a, b = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 2 * math.pi, 18, endpoint=False), indexing='ij'); XY = rim(b.ravel()) * a.ravel()[:, None] * big; X, Y = XY.T
        P, Q = grid(np.stack([X, Y, 0 * X], -1).reshape(5, 18, 3), True)
        V = eye_mid + SPEC['eye_out'] * EYE_R * EYE_DIR + EYE_R * (X[:, None] * EYE_X + Y[:, None] * np.array([0, 1., 0])) + (high + EYE_R * ((.16 - .30 * X * X - .42 * Y * Y) if LIDS else (.10 - .34 * X * X - .36 * Y * Y)))[:, None] * EYE_DIR
        if nm == 'lid' and not LIDS: V = on_skull(XY * 1.06 * EYE_R, .0060 - .0032 * np.minimum(1, np.hypot(X, Y) / 1.14) ** 2); V = V + np.maximum(0, SPEC['eye_out'] * EYE_R + .0024 + EYE_R * (.10 - .38 * X * X - .40 * Y * Y) - (V - eye_mid) @ EYE_DIR)[:, None] * EYE_DIR      # a shut lid follows the skull, stays in front of the ball and hides the dark edge of the open eye
        o = rigid(new_mesh(nm, V * (s, 1, 1), Q), bone); uvs(o, box(np.stack([X * s, Y], 1) / 1.15 * .5 + .5, TILE[tile])); t = tris(o); V = verts(o)
        if (np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]).sum(0) * EYE_DIR * (s, 1, 1)).sum() < 0: o.data.flip_normals()
        extras.append(o)
    b = np.linspace(0, 2 * math.pi, 24, endpoint=False); up_ = np.clip(np.sin(b), 0, 1); r_ = rim(b)     # the dark edge of the lids, drawn like a pen line: broad above, fine below
    P, Q = grid(np.stack([on_skull(r_ * k_[:, None] * EYE_R, np.full(24, h_), lambda P: skin_f(P, False)) for k_, h_ in (((.94 - .08 * up_, .0012), (.97 + .02 * up_, .0034), (1.00 + .18 * up_ + .16 * np.exp(-((b - .40) / .35) ** 2), .0026)) if LIDS else ((.93 + 0 * b, .0002), (1.00 + .03 * up_, .0009), (1.02 + .05 * up_, .0002)))]), True)
    o = rigid(new_mesh('rim', P * (s, 1, 1), Q), 'head'); uvs(o, box(np.full((len(P), 2), .04) if LIDS else np.tile([.5, .95], (len(P), 1)), TILE['eye'])); t = tris(o); V = verts(o)
    if (np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]).sum(0) * EYE_DIR * (s, 1, 1)).sum() < 0: o.data.flip_normals()
    extras.append(o)
rows = []
for t in (0, .16, .32, .48, .62, .74, .84, .91, .965, 1):
    w = 0.0285 * SPEC.get('tongue_w', 1) * SPEC['nose_size'] * (1.17 if SPEC['planes'] else 1) * (0.85 + 0.30 * math.sin(t * 2.6)) * math.sqrt(max(1 - max(0, (t - 0.80) / 0.20) ** 2, 0.03)); z = (-0.035 + 0.165 * t) * (*SPEC['tongue'], 1)[2]
    rows.append([(math.cos(a) * w, 0.0075 * math.sin(a) * (0.4 if t == 1 else 1) - (0.004 * (1 - abs(math.cos(a))) if math.sin(a) > 0 else 0) + .003 - 0.62 * max(0, t - .72) ** 2, z) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)])
P, Q = grid(np.array(rows), True); o = rigid(new_mesh('tongue', J['tongue'] + HEAD_S * P, Q), 'tongue'); face_out(o)
uvs(o, box(np.stack([(P[:, 2] + .035) / .155, P[:, 0] / .07 + .5], 1), TILE['tongue'])); extras.append(o)

# harness: a girth strap, a strap round the shoulders to the breastbone, a padded back plate with a handle and a ring
LIFT, bands, gear, collar = SPEC['lift'] or (0.019 if WOOL else 0.012 if LONG else 0.003), [], [], []
HARNESS, COLLAR = SPEC['gear'] in ('harness', 'both'), SPEC['gear'] in ('collar', 'both')
def reach(c, D, off, f=None):         # walk out from c along each direction until `off` above the coat
    r = np.full(len(D), 0.05)
    for _ in range(26): r += (off - (f or skin_f)(c + D * r[:, None])) * 0.8
    return r
def ribbon(o_pts, side, up, w, h, closed, u0=0., u1=1.):
    prof = [(-1, -.6), (-1, .35), (-.86, .9), (-.45, 1), (.45, 1), (.86, .9), (1, .35), (1, -.6)]
    P = np.stack([o_pts + side * (a * w) + up * (b * h) for a, b in prof], 1); n = len(P)
    if closed: P = np.concatenate([P, P[:1]])
    V, Q = grid(P); u = np.repeat(np.linspace(u0, u1, len(P)), 8); vv = np.tile([0, .08, .16, .3, .7, .84, .92, 1], len(P)); o = new_mesh('strap', V, Q); face_out(o); uvs(o, box(np.stack([u, vv], 1), TILE['web'])); return o
BODY_ONLY = lambda P: field(P, [s for s in SHAPES if s[1] not in ('head', 'jaw')])      # the yoke lies on neck and chest, behind the head
def strap(c, tilt, w, h, to=gear, body=None):
    a = np.linspace(0, 2 * math.pi, 44, endpoint=False) - math.pi / 2; D = np.stack([np.cos(a), np.sin(a), 0 * a], 1) @ rx(tilt).T; c = np.array(c)
    P = c + D * reach(c, D, LIFT, body)[:, None]
    for _ in range(16 if 'locks' in OWN else 3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4          # webbing pulls straight over hollows
    N = grad(skin_f, P)
    if 'locks' in OWN:
        N = grad(lambda q: field(q, BASE), P)
        for _ in range(12): N = np.roll(N, 1, 0) + 2 * N + np.roll(N, -1, 0); N /= np.linalg.norm(N, axis=1, keepdims=True)      # flat on the dog, not on each lock
    t = np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True); S_ = np.cross(t, N); S_ /= np.linalg.norm(S_, axis=1, keepdims=True)
    up_ = np.maximum(0, LIFT - skin_f(P))
    if 'locks' in OWN: up_ = np.max([np.roll(up_, i) for i in range(-4, 5)], 0); up_ = np.mean([np.roll(up_, i) for i in range(-4, 5)], 0)      # over the locks in one even curve
    P += N * up_[:, None]; bands.append(P); to.append(ribbon(P, S_, N, w, h, True)); return P
if COLLAR: P = strap(NECK + (0, -.098, -.110), -0.83, 0.017, 0.0050, collar); CLIP2 = P[np.argmax(P[:, 1])] + (0, .02, 0)
if HARNESS: strap((0, 0.0, 0.135), 0.06, 0.021, 0.0055); strap((0, *SPEC['yoke'][:2]), SPEC['yoke'][2], 0.021, 0.0055, body=BODY_ONLY)
if HARNESS:
    back = SPEC['pad']; zz, ph = back + np.linspace(0.105, 0.345, 13), np.linspace(-0.62, 0.62, 13); PL = []
    for z in zz:
        k = 1 - 0.28 * abs(z - back - .225) / .12; D = np.stack([np.sin(ph * k), np.cos(ph * k), 0 * ph], 1); c = np.array([0, 0.02, z]); P = c + D * reach(c, D, LIFT)[:, None]; PL.append(P)
    PL = np.array(PL); u, w_ = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(-1, 1, 13), indexing='ij'); pad = 0.012 * (1 - u ** 8) * (1 - w_ ** 8) - 0.003
    bands.append(PL.reshape(-1, 3)); NP = grad(skin_f, PL.reshape(-1, 3)); V, Q = grid(PL + NP.reshape(PL.shape) * pad[..., None]); o = new_mesh('plate', V, Q)
    if grad(skin_f, V[:1])[0] @ vnormals(V, tris(o))[84] < 0: o.data.flip_normals()
    uvs(o, box(np.stack([(u.ravel() + 1) / 2, (w_.ravel() + 1) / 2], 1), TILE['plate'])); gear.append(o)
    top = lambda z: float(reach(np.array([0, 0.02, z]), np.array([[0, 1., 0]]), LIFT)[0]) + 0.02
    t = np.linspace(0, 1, 13); hz = back + 0.165 + 0.13 * t; hy = np.array([top(z) for z in hz]) + 0.006 + 0.026 * np.sin(np.pi * t) ** 0.6
    P = np.stack([0 * t, hy, hz], 1); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); up = np.stack([0 * t, d[:, 2], -d[:, 1]], 1)
    gear.append(ribbon(P, np.tile([1., 0, 0], (13, 1)), up, 0.012, 0.004, False, 0, .25))
    a, b = np.meshgrid(np.linspace(0, 2 * math.pi, 15), np.linspace(0, 2 * math.pi, 6, endpoint=False), indexing='ij'); R = 0.017 + 0.0032 * np.cos(b); c = np.array([0, top(back + 0.13) + 0.012, back + 0.128])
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
    soft_ = .018 + .016 * sm(V[:, 1], -.30, -.12)[:, None] * sm(-V[:, 2], .02, .12)[:, None]      # thigh and flank share their skin
    w = np.exp(-(D - D.min(1, keepdims=True)) / (soft_ + (.004 if WOOL else 0))); w[w < 0.02] = 0; cut = np.sort(w, 1)[:, -4][:, None]; w[w < cut] = 0; w = np.where(np.cumsum(w > 0, 1) > 4, 0, w)
    return w / w.sum(1, keepdims=True)
def set_weights(o, Wt):
    o.vertex_groups.clear()
    for j_, b in enumerate(BONES):
        vg = o.vertex_groups.new(name=b); n = np.nonzero(Wt[:, j_] > 0)[0]
        for i in n: vg.add([int(i)], float(Wt[i, j_]), 'REPLACE')
one = lambda n, b: np.eye(len(BONES))[np.full(n, BONES.index(b))]
SV = verts(skin); SW = weights(SV); JV = verts(jaw)
if 'dock' in SPEC: k_ = [i for i, b in enumerate(BONES) if b[:4] == 'tail']; SW[:, k_] *= (1 - sm(np.abs(SV[:, :1]), SPEC['dock'], SPEC['dock'] + .04)) * (1 - (SV[:, 2:] > -.43) * sm(-SV[:, 1:2], .08, .16)); SW[:, BONES.index('body')] += 1e-3; SW /= SW.sum(1, keepdims=True)      # the rump beside the tail and the skin under it do not follow it: they would be drawn out to a point
def web_weights(o):            # straps give with the shoulders under them, but evenly: webbing bends in long curves and cannot kink
    Wt = weights(verts(o))
    if o.name[:5] == 'strap':
        R_ = Wt.reshape(-1, 8, len(BONES)).mean(1)[:-1]; R_[:, 0] += R_[:, [i for i, b in enumerate(BONES) if b[:2] in ('fu', 'fl')]].sum(1); R_[:, [i for i, b in enumerate(BONES) if b[:2] in ('fu', 'fl')]] = 0     # a strap lies on the chest and does not swing with the legs
        for _ in range(5): R_ = (np.roll(R_, 1, 0) + 2 * R_ + np.roll(R_, -1, 0)) / 4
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
def hash3(I): return np.modf(np.abs(np.sin(I[:, 0] * 127.1 + I[:, 1] * 311.7 + I[:, 2] * 74.7) * 43758.5453))[0]
def noise(P):
    I = np.floor(P); f = P - I; f = f * f * (3 - 2 * f); o = 0
    for c in np.ndindex(2, 2, 2): o = o + hash3(I + c) * np.prod(np.where(np.array(c), f, 1 - f), axis=1)
    return o
def tangent(F_, N): F_ = F_ - (F_ * N).sum(1, keepdims=True) * N; return F_ / np.maximum(np.linalg.norm(F_, axis=1, keepdims=True), 1e-6)
def head_local(P): return (P - NECK) / HEAD_S
def comb(P, w): return OWN['comb'](P, w) if 'comb' in OWN else w @ FM      # which way the hair runs
VF = tangent(comb(V0, CW), N0)

# ---------------------------------------------------------------- 4. the groom (doodles): real locks lying along the flow
def eye_dist(P): q = head_local(P); return np.sqrt((np.abs(q[:, 0]) - EYE[0]) ** 2 + (q[:, 1] - EYE[1]) ** 2 + (q[:, 2] - EYE[2]) ** 2)
def band_dist(P):
    out = np.full(len(P), 9.0)
    for i in range(0, len(P), 4000): out[i:i + 4000] = np.sqrt(((P[i:i + 4000, None] - bands[None]) ** 2).sum(-1)).min(1)
    return out
def feather(P, N, w, pid):       # 0..1: where a long coat hangs in fringes
    if not LONG: return np.zeros(len(P))
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1); trunk = B_('body', 'neck', 'fu')
    f = trunk * sm(N[:, 2], .15, .65) * (1 - sm(P[:, 1], .16, .34)) + trunk * sm(-N[:, 1], .1, .6) * sm(P[:, 2], -.16, -.06) + B_('hu') * sm(-N[:, 2], .1, .6) * (1 - sm(-N[:, 0] * np.sign(P[:, 0]), .05, .45)) + B_('fl') * sm(-N[:, 2], .1, .6) + B_('tail') + B_('neck') * .55
    return np.clip(f + (pid >= 2) * (.45 if SPEC['ear'] == 'flop' else 0), 0, 1)
def groom():
    A = V0[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); tri = rng.choice(len(T), 42000, p=ar / ar.sum()); r = rng.random((len(tri), 2)); fl = r.sum(1) > 1; r[fl] = 1 - r[fl]
    B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; P = (A[tri] * B).sum(1); N = (N0[T[tri]] * B).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True); w = (CW[T[tri]] * B).sum(1); fv = tangent(w @ FM, N); pid = part_id[T[tri][:, 0]]
    q = head_local(P); isleg = w[:, [i for i, b in enumerate(BONES) if b[:2] in ('fl', 'fm', 'fp', 'hl', 'hm', 'hp')]].sum(1); ishead = w[:, BONES.index('head')] + (pid == 1)
    fe = feather(P, N, w, pid)
    size = 0.0290 - 0.005 * isleg - 0.004 * ishead * (pid == 0) - 0.003 * (pid >= 2)
    size *= 1 - 0.50 * ishead * sm(q[:, 2], .09, .15) ; size *= np.where(ishead > .5, 0.45 + 0.55 * sm(eye_dist(P), .035, .10), 1)
    if LONG: size = (.0165 + .0095 * fe) * (1 - .35 * ishead)
    ok = ~((ishead > .5) & ((eye_rho(P) < 2.) | (np.linalg.norm(q - (0, -.004, NZ), axis=1) < .040))); ok &= ~((pid == 1) & (N[:, 1] > .3)); ok &= ~((w[:, [i for i, b in enumerate(BONES) if b[1] == 'p']].sum(1) > .5) & (P[:, 1] < g + .028))
    ok &= ~((ishead > .5) & (q[:, 2] > .045) & (q[:, 1] < -.030)); ok &= ~((ishead > .6) & (pid == 0) & (N[:, 1] < -.75) & (np.abs(q[:, 0]) < .04) & (q[:, 2] > .05))
    if LONG: ok &= ~((ishead > .5) & (pid < 2) & (q[:, 2] > -.045)) & ~((isleg > .5) & (fe < .35)) & (pid == 0)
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
    h, _ = cast(V0, N0); h = np.where(np.isnan(h), 0.0, np.clip(h, -.01, .045)) * (.7 if WOOL else 1); E_ = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    for _ in range(1):         # settle the outline a little so no triangle spikes
        s_, c_ = np.zeros(len(h)), np.zeros(len(h)); np.add.at(s_, E_[:, 0], h[E_[:, 1]]); np.add.at(s_, E_[:, 1], h[E_[:, 0]]); np.add.at(c_, E_[:, 0], 1); np.add.at(c_, E_[:, 1], 1); h = .55 * h + .45 * s_ / np.maximum(c_, 1)
    h *= sm(eye_rho(V0), 1.4, 2.6) * (.25 + .75 * sm(band_dist(V0), .014, .050)); EP = V0[part_id >= 2]; h *= np.where(part_id == 0, sm(np.array([((EP - p_) ** 2).sum(1).min() for p_ in V0]) ** .5, .030, .065), 1) if SPEC['ear'] == 'flop' else 1                                                        # no lock rises over the eye
    if WOOL:                    # soft clumps of all sizes make the outline of a curly dog wavy; the face keeps its shape
        r_ = np.random.default_rng(3); C_ = V0[r_.choice(len(V0), 300)]; R_ = r_.uniform(.034, .066, 300); puff = np.max([.48 * k_ * np.exp(-((V0 - c_) ** 2).sum(1) / k_ ** 2) for c_, k_ in zip(C_, R_)], 0)
        h += (puff - .010) * sm(band_dist(V0), .014, .060) * np.where(part_id == 1, 0, np.where(part_id >= 2, .35, 1 - sm(head_local(V0)[:, 2], .02, .07) * (V0[:, 2] > NECK[2]))) * sm(V0[:, 1], g + .02, g + .12)
        h = h * np.where(part_id == 0, 1.6 - .9 * sm(head_local(V0)[:, 2], .02, .08) * (V0[:, 2] > NECK[2]), 1)      # soft clumps make the outline of a curly dog
    if SPEC.get('flat'): q_ = head_local(V0); h = h * (part_id < 2) * (1 - sm(q_[:, 2], -.12, -.05) * sm(q_[:, 1], -.14, -.08))      # a drawn head and ear keep their clean shape
    V1 = V0 + N0 * h[:, None]
elif CURLS:                  # a curly coat as a painter draws it: a few large flowing groups, each with one shade shape, and small curls at the outline and along the edge of that shape
    from mathutils.kdtree import KDTree
    def clumps(sizes, seed, legs, mouth, gap, long_):      # round places on the skin, the large ones first; long_: how far they stretch along the hair
        r_ = np.random.default_rng(seed); A_ = V0[T]; ar = np.linalg.norm(np.cross(A_[:, 1] - A_[:, 0], A_[:, 2] - A_[:, 0]), axis=1); k_ = 60000; t_ = r_.choice(len(T), k_, p=ar / ar.sum()); q_ = r_.random((k_, 2)); f_ = q_.sum(1) > 1; q_[f_] = 1 - q_[f_]; b_ = np.stack([1 - q_.sum(1), q_[:, 0], q_[:, 1]], 1)[..., None]
        C, M, w = ((X[T[t_]] * b_).sum(1) for X in (V0, N0, CW)); M /= np.linalg.norm(M, axis=1, keepdims=True); q = head_local(C); on = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1)
        R = np.repeat(sizes, (6000, 9000, 15000, 30000)) * (1 - legs * on('fl', 'fm', 'hl', 'hm') - .45 * on('fp', 'hp') - mouth * on('head', 'jaw') * (.5 + .5 * sm(q[:, 2], .02, .08))); R = np.where(part_id[T[t_][:, 0]] >= 2, .8 * R, R); keep_, cells_, c_ = [], {}, 2 * gap * R.max()
        for i, c in enumerate(np.floor(C / c_).astype(int).tolist()):
            near = [j for a in (-1, 0, 1) for b in (-1, 0, 1) for e in (-1, 0, 1) for j in cells_.get((c[0] + a, c[1] + b, c[2] + e), ())]
            if near and ((((C[near] - C[i]) ** 2).sum(1) < (gap * (R[near] + R[i])) ** 2) & (M[near] @ M[i] > .2)).any(): continue
            cells_.setdefault(tuple(c), []).append(i); keep_.append(i)
        C, M, R, w = (X[keep_] for X in (C, M, R, w)); a = r_.normal(0, .35, len(C))[:, None]; U = tangent(np.tile((0, 1., .30), (len(C), 1)), M); U = U * np.cos(a) + np.cross(M, U) * np.sin(a); tree = KDTree(len(C)); [tree.insert(c, i) for i, c in enumerate(C.tolist())]; tree.balance(); log('clumps', len(C)); return C, M, R, U, tangent(comb(C, w), M), r_.random(len(C)), tree, long_
    def clump_at(which, P, N, wild, scale):       # height 0..1, how far toward its lit side -1..1, a number of its own; between two clumps all three run into each other
        C, M, R, U, D, O, tree, long_ = which; P = P + wild * np.stack([noise(P * scale + k) - .5 for k in (0, 31, 67)], 1); I = np.array([[h[1] for h in tree.find_n(c, 10)] for c in P.tolist()]); out, sum_ = np.zeros((3, len(P))), 1e-9
        for k in range(10):
            i = I[:, k]; d = P - C[i]; l_ = (d * D[i]).sum(1); h_ = np.clip(1 - ((d ** 2).sum(1) - l_ ** 2 * (1 - long_ ** -2.)) / (1.38 * R[i]) ** 2, 0, 1) * sm((N * M[i]).sum(1), .1, .5); w_ = np.exp((26 if long_ == 1 else 40) * h_) - 1; sum_ = sum_ + w_; out += w_ * np.stack([h_, (d * U[i]).sum(1) / R[i], O[i]])
        return out / sum_
    SMALL, LARGE = clumps([.062, .050, .040, .031], 7, .22, .50, .74, 1), clumps([.145, .118, .096, .080], 9, .35, .45, .80, 1.5); curl_at = lambda P, N: clump_at(SMALL, P, N, .022, 17)
    h = curl_at(V0, N0)[0]; q = head_local(V0); hd = CW[:, [BONES.index('head'), BONES.index('jaw')]].sum(1); amp = .092 - .048 * sm(-V0[:, 1], .20, .36) - .056 * hd - (.004 if SPEC['planes'] else .020) * hd * sm(q[:, 2], .0, .06); amp = np.where(part_id >= 2, .016, amp)
    calm_ = sm(eye_rho(V0), 1.3, 2.4) * (.15 + .85 * sm(band_dist(V0), .014, .045)) * sm(V0[:, 1], g + .02, g + .07) * np.where((part_id == 1) & (N0[:, 1] > .2), 0, 1) * (1 - hd * (1 - sm(np.linalg.norm(q - (0, -.004, NZ), axis=1), .035, .060)))
    if 'LIP' in OWN: lz, ly = np.array(sorted(OWN['LIP'])).T; calm_ = calm_ * np.where((part_id == 0) & (hd > .5) & (q[:, 2] > .06), sm(np.abs(q[:, 1] - np.interp(q[:, 2], lz, ly)), .004, .020), 1)      # the line of the mouth stays on the drawn head
    V1 = V0 + N0 * (amp * (h - .50) * calm_)[:, None]
else: V1 = V0
BELTS = gear[:2] if HARNESS and (LOCKS or CURLS) else []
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
        up = np.maximum(up, 0) + .003 if o in BELTS else up + .0005
        put(o, (v + n[:, None] * np.append(up, up[0])[:, None, None]).reshape(-1, 3))
put(coat, V1); N1 = N0 * .8 + vnormals(V1, T) * .2 + (0, 1e-6, 0); N1 /= np.linalg.norm(N1, axis=1, keepdims=True)   # locks make the outline; the light sees the smooth body under them
if TUFTS:                    # the light sees one soft body: normals smoothed over the skin, less on the face
    E_ = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); k_ = (1 - .75 * CW[:, [BONES.index(b) for b in ('head', 'jaw')]].sum(1))[:, None] * (part_id < 2)[:, None]
    for _ in range(5 if SHORT else 14): s_ = N1.copy(); np.add.at(s_, E_[:, 0], N1[E_[:, 1]]); np.add.at(s_, E_[:, 1], N1[E_[:, 0]]); s_ /= np.linalg.norm(s_, axis=1, keepdims=True); N1 = N1 + (s_ - N1) * k_
    N1 /= np.linalg.norm(N1, axis=1, keepdims=True)
    q = head_local(V1) - (0, .0, -.045); ax_ = np.array([0, -.035, .145]); t_ = np.clip(q @ ax_ / (ax_ @ ax_), 0, 1); R_ = q - t_[:, None] * ax_; R_ /= np.maximum(np.linalg.norm(R_, axis=1, keepdims=True), 1e-9)      # the head is lit as one round form, like a drawn face: no islands of shade on brow and muzzle
    if CURLS: N1 = N1 + (vnormals(V1, T) - N1) * .36; N1 /= np.linalg.norm(N1, axis=1, keepdims=True)      # the small curls hardly turn the light: inside a group the coat is one calm tone
    HEADW = np.clip(CW[:, [i for i, b in enumerate(BONES) if b.startswith(('head', 'jaw', 'ear'))]].sum(1), 0, 1); N1 = N1 + (R_ - N1) * (.42 if CURLS else .9) * HEADW[:, None]; N1 /= np.linalg.norm(N1, axis=1, keepdims=True)
for o in [coat] + extras + gear + collar:
    for f_ in o.data.polygons: f_.use_smooth = True
set_weights(coat, CW)
if LOCKS or TUFTS: coat.data.normals_split_custom_set_from_vertices(toB(N1).tolist())
def vcol(o, C):               # red: soft occlusion, green: 1 on the face, where light and line are gentler, blue: how open the place is (0 belly, inner legs, throat, behind the ear), alpha: under 1 on the hair that stands off the coat, .5 at its root, 0 at its tip
    C = np.asarray(C, np.float32); C = C if C.shape[1] == 4 else np.hstack([C, np.ones((len(C), 1), np.float32)]); at = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', C.ravel()); o.data.color_attributes.active_color = at

def blades(space):            # hair standing off the coat along its flow: short fine tips that soften the outline, and in the feathers locks, leaf shapes whose tips lean together into points
    r_ = np.random.default_rng(11); A = V1[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); n = int(ar.sum() / 2 / space ** 2); tri = r_.choice(len(T), n, p=ar / ar.sum()); r = r_.random((n, 2)); fl = r.sum(1) > 1; r[fl] = 1 - r[fl]
    B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; P, N, w, uv = ((X * B).sum(1) for X in (V1[T[tri]], N1[T[tri]], CW[T[tri]], TU[tri])); N /= np.linalg.norm(N, axis=1, keepdims=True); q = head_local(P); pid = part_id[T[tri][:, 0]]
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1); hd = B_('head', 'jaw'); low = B_('fl', 'fm', 'hl', 'hm'); fe = feather(P, N, w, pid); lock = (fe > .30) if LONG else np.full(n, WOOL)
    L = np.where(lock, .050 + .045 * fe, .022) if LONG else np.full(n, .046 if WOOL else .012); L = L * (1 - (.35 if WOOL else .4) * low * ~(lock & LONG)) * (1 - hd * ((.10 if WOOL else .40) + (.45 if WOOL else .30) * sm(q[:, 2], .02, .09))) * (1 - .4 * (pid >= 2)) * r_.uniform(.75, 1.25, n); wd = L * np.where(lock, .24 if WOOL else .105, .11) * r_.uniform(.8, 1.2, n)
    ok = (r_.random(n) < (.62 if LONG else 1)) & ~((pid >= 2) & bool(SPEC.get('flat'))) & (band_dist(P) > .012) & ~((hd > .4) & ((eye_rho(P) < 2) | (q[:, 2] > NZ - .055))) & (P[:, 1] > g + .035) & ~((pid >= 2) & (N[:, 0] * np.sign(P[:, 0]) < .25)); P, N, w, uv, fe, lock, L, wd = (X[ok] for X in (P, N, w, uv, fe, lock, L, wd)); n = len(P)
    d = tangent(w @ FM + np.array([0, -.45 if LONG else 0, 0]) * np.clip(fe + .3, 0, 1)[:, None], N); X = np.cross(N, d); a = ((noise(P * 11) - .5) * (1.6 if WOOL else .7) + r_.normal(0, .25 if WOOL else .08, n))[:, None]; d, X = d * np.cos(a) + X * np.sin(a), X * np.cos(a) - d * np.sin(a)   # neighbours turn the same way
    up = np.where(lock, r_.uniform(.45, .8, n) if WOOL else r_.uniform(.22, .42, n), r_.uniform(.22, .40, n))[:, None]; root = P - N * .003; tip = root + (d + N * up) / np.sqrt(1 + up ** 2) * L[:, None]
    _, cell = np.unique(np.floor(P / (.034 if WOOL else .038)).astype(int) @ (1, 1009, 1000003), return_inverse=True); mid = np.stack([np.bincount(cell, tip[:, i]) for i in range(3)], 1) / np.bincount(cell)[:, None]; tip = tip + (mid[cell] - tip) * (.55 * lock)[:, None]
    belly = root * .5 + tip * .5 + N * (.10 * L)[:, None]; wx = X * wd[:, None]; leaf, thin = np.nonzero(lock)[0], np.nonzero(~lock)[0]; Vs = [np.stack([root - wx * .45, root + wx * .45, belly + wx, belly - wx, tip], 1)[leaf].reshape(-1, 3), np.stack([root - wx, root + wx, tip], 1)[thin].reshape(-1, 3)]
    k = np.arange(len(leaf))[:, None] * 5; F_ = np.concatenate([k + (0, 1, 2), k + (0, 2, 3), k + (3, 2, 4), len(leaf) * 5 + np.arange(len(thin) * 3).reshape(-1, 3)]); rep = lambda X_: np.concatenate([np.repeat(X_[leaf], 5, 0), np.repeat(X_[thin], 3, 0)]); along = np.concatenate([np.tile([.5, .5, .25, .25, 0], len(leaf)), np.tile([.5, .5, 0], len(thin))])
    o = new_mesh('blades', np.concatenate(Vs), F_); Ns = rep(N); o.data.normals_split_custom_set_from_vertices(toB(Ns).tolist()); uvs(o, rep(uv)); set_weights(o, rep(w)); log('blades', len(leaf), 'locks', len(thin), 'hairs'); return o, Ns, along

def cards(n_locks, n_strokes, n_tail, n_face):  # hair length and freedom per place, then tufts.plant: locks where the coat is long, a few strokes elsewhere
    import tufts
    r_ = np.random.default_rng(11); A = V1[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); n = 60000; tri = r_.choice(len(T), n, p=ar / ar.sum()); r = r_.random((n, 2)); fl = r.sum(1) > 1; r[fl] = 1 - r[fl]
    B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; P, N, w, uv = ((X * B).sum(1) for X in (V1[T[tri]], N1[T[tri]], CW[T[tri]], TU[tri])); N /= np.linalg.norm(N, axis=1, keepdims=True); q = head_local(P); pid = part_id[T[tri][:, 0]]
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1); hd = B_('head', 'jaw'); fe = feather(P, N, w, pid) * (1 - hd) * (pid < 2); low = B_('fl', 'fm', 'hl', 'hm'); paw = B_('fp', 'hp'); tail_ = B_('tail'); rim = (pid >= 2) * sm(-q[:, 1], -.01, .05)
    ok = (P[:, 1] > g + .020) & (band_dist(P) > .010) & ~((pid >= 2) & (N[:, 0] * np.sign(P[:, 0]) < .05)) & ~((pid == 1) & (N[:, 1] > .2)) & ~((hd > .4) & (pid < 2) & ((eye_rho(P) < 1.6) | (np.linalg.norm((q - (0, 0, NZ)) * (1, 1, .9), axis=1) < .040 * NS) | ((q[:, 2] > .045) & (N[:, 1] < -.55))))
    if 'bare' in OWN: ok &= ~(OWN['bare'](q) & (hd > .5) & (pid < 2))       # painted markings that no lock may cross
    F_ = tangent(comb(P, w) + np.array([0, -.55, 0]) * np.clip(fe + .2, 0, 1)[:, None] * (1 - hd)[:, None], N); a = ((noise(P * 7) - .5) * .22 * (1 - .5 * hd))[:, None]; F_ = F_ * np.cos(a) + np.cross(N, F_) * np.sin(a)
    bt = BVHTree.FromPolygons([tuple(v) for v in V1.tolist()], [tuple(t) for t in T.tolist()])
    skinT = T[CW[:, [i for i, b in enumerate(BONES) if b[:4] == 'tail']].sum(1)[T].max(1) < .3] if LONG else T; skinB = BVHTree.FromPolygons([tuple(v) for v in V1.tolist()], [tuple(t) for t in skinT.tolist()])      # at rest a long tail hangs on the breeches: their locks must not lie round it, or a bent strip stays behind when it swings
    def project(X): h = [skinB.find_nearest(tuple(x)) for x in X.tolist()]; i = skinT[[k[2] for k in h]]; m = N1[i].mean(1); return np.array([tuple(k[0]) for k in h]), m / np.linalg.norm(m, axis=1, keepdims=True)
    keep = lambda X: ~((eye_rho(X) < 1.45) & (head_local(X)[:, 2] > -.05)) & (band_dist(X) > SPEC['gap'])       # gap: how clear of a collar the hair stays
    tailT = T[CW[:, [i for i, b in enumerate(BONES) if b[:4] == 'tail']].sum(1)[T].min(1) > .5]; tailB = BVHTree.FromPolygons([tuple(v) for v in V1.tolist()], [tuple(t) for t in tailT.tolist()]) if len(tailT) else bt      # a lock of the tail knows only the tail: at rest that hangs against the breeches, and a lock caught there would be drawn out over the hip when the tail goes up
    def on_tail(X): h = [tailB.find_nearest(tuple(x)) for x in X.tolist()]; i = tailT[[k[2] for k in h]]; m = N1[i].mean(1); return np.array([tuple(k[0]) for k in h]), m / np.linalg.norm(m, axis=1, keepdims=True)
    def lay(where, L, wide, hang, count, lock, rows, pull=-.35, wave=0, ok=ok, keep=keep, project=project):
        i = np.nonzero(ok & where)[0]; L = np.broadcast_to(L, len(P))[i]; hang = hang[i]; f = F_[i] + np.array([0, pull, 0]) * hang[:, None]; f /= np.linalg.norm(f, axis=1, keepdims=True)
        for t in (1.2, .9, .6, .3): L = np.where(band_dist(P[i] + f * (L * t)[:, None]) < SPEC['gap'] + .010, np.maximum(L * (t - .25), .014), L)      # hair stops at a collar instead of lying over it
        I, *rest = tufts.plant(P[i], N[i], f, L, np.full(len(i), wide), hang, keep, project, count, lock, rows, wave=wave, even=LONG); return i[I], *rest, 2 * len(rows)
    long_ = .140 + .050 * fe + .055 * tail_ + .040 * B_('hu') - .030 * low * (1 - tail_); long_ = np.where(pid >= 2, .070, long_); short = (.140 - .060 * low - .090 * paw) * (1 - hd) + (.064 - .032 * sm(q[:, 2], .0, .1)) * hd
    dir_ = tangent(w @ FM + (0, -.12, 0), N); F_ = np.where(tail_[:, None] > .5, dir_, F_)       # the tail is one plume: every lock runs to its tip
    S7 = ((-.04, -.03), (.18, .05), (.36, .11), (.54, .15), (.72, .15), (.88, .11), (1., .05))
    S5 = ((-.04, -.02), (.22, .035), (.48, .07), (.75, .10), (1., .12)); hangs = np.clip(fe * 1.1 - .10, .15, .85) * np.where(B_('hu', 'hl') > .5, .55, 1)
    breast = B_('body', 'neck', 'fu') * (1 - hd) * sm(N[:, 2], .15, .5) * sm(P[:, 2], .26, .34)      # shorter locks here lie in more layers
    side_ = 1 - SPEC.get('flank', 0) * sm(np.abs(N[:, 0]), .50, .80) * (B_('hu', 'hl', 'fl') < .5)      # flank: how much the ruff lies down on the shoulder, or its locks stand off the outline from behind
    nook_ = bool(SPEC.get('ear_gap')) & (np.abs(q[:, 0]) > .07) & (q[:, 1] > -.10) & (q[:, 1] < .05) & (q[:, 2] > -.075) & (q[:, 2] < .06)      # no long lock starts in the shade under an ear: it would carry that brown out over the pale shoulder
    if SHORT: sets = [lay((hd < .5) & (pid < 2) & (paw < .5), .050 - .015 * low, .55, 0 * hd, n_strokes, False, ((-.03, -.01), (.5, .06), (1., .12)))]      # no locks: only short hairs that soften the outline
    elif CURLS:                # wavy locks that leave the coat and turn back to it: they carry the outline; long ones at the ears, beard and tail
        drawn_ = int(SPEC['planes'] > 0); face = (hd > .5) & (pid < 2); beard = (hd > .5) & (pid < 2) & (q[:, 1] < -.050) & np.where(pid == 1, (N[:, 1] < -.35) & (q[:, 1] < -.078) & (q[:, 2] < NZ - .025), (N[:, 1] < -.05) & (q[:, 2] < .045)) & (q[:, 2] > .02); top = face & (q[:, 1] > .040) & ((q[:, 2] < .010) | (q[:, 1] > .098)); ear = (pid >= 2) & (q[:, 1] < .020)
        sets = [lay((tail_ > .5), .085, .85, .10 + 0 * tail_, n_tail, True, S7, -.2, .10, project=on_tail), lay((hd < .5) & (pid < 2) & (tail_ <= .5) & (low <= .6) & (paw < .5) & ~((q[:, 1] > -.19) & (q[:, 1] < .06) & (q[:, 2] > -.13) & (q[:, 2] < .05)), .060 - .012 * low, .85, .05 + 0 * hd, n_locks, True, S7, -.1, .10), lay((low > .6) & (paw < .4) & (pid < 2), .050, .85, .05 + 0 * hd, n_locks // 2, True, S7, -.1, .10), lay(ear, .095, .52, .45 + 0 * hd, n_strokes, True, S7, -.35, .065), lay(beard, .105, .40, .75 + 0 * hd, n_face + 8, True, S7, -.8, .05), lay(top, .068, .60, .05 + 0 * hd, n_face * 2, True, S7, 0, .09),
            lay(face & (pid == 0) & (q[:, 1] > .056 - .012 * drawn_) & (q[:, 1] < .098 - .006 * drawn_) & (q[:, 2] > .022 - .010 * drawn_) & (np.abs(q[:, 0]) > .012 - .006 * drawn_), .076 + .010 * drawn_, .40 - .08 * drawn_, .70 + 0 * hd, n_face * (1 + drawn_), True, S7, -1.3, .06 + .03 * drawn_, keep=lambda X: (eye_rho(X) > 1.2) | (bool(drawn_) & (eye_xy(X)[1] > np.where(np.abs(eye_xy(X)[0]) > .4, -.2, .25)))),      # the fringe: it falls over the brow, to the edge of the lid, or a little over it
            lay(face & (pid == 0) & (q[:, 1] > -.050) & (q[:, 1] < .008) & (q[:, 2] > .050) & (q[:, 2] < NZ - .026) & (np.abs(q[:, 0]) > .026) & (q[:, 1] > -.050 + .022 * drawn_), .104 - .046 * drawn_, .30 + .12 * drawn_, .80 - .35 * drawn_ + 0 * hd, n_face + 10, True, ((-.04, -.02), (.20, .10), (.42, .16), (.64, .18), (.84, .14), (1., .08)), -1.8, .06)]
        if drawn_: sets.append(lay(face & (pid == 0) & (q[:, 2] > .050) & (q[:, 2] < NZ - .030) & (q[:, 1] > -.030) & (eye_rho(P) > 2.5), .036, .60, .25 + 0 * hd, 34, True, S7, -.6, .10))      # small curls over the bridge and the sides of the muzzle      # the moustache: over the lip on both sides
    else: sets = [lay((tail_ > .5) & (np.abs(P[:, 0]) < .12) & ((B_('tail4') < SPEC['bob']) | (B_('tail4') > .92)) & ((N * (w @ FM)).sum(1) < .35), .27 - SPEC['tip'] * B_('tail4'), .15, .12 + 0 * tail_, n_tail, True, ((-.04, -.02), (.22, .025), (.48, .04), (.75, .055), (1., .065)), 0, project=on_tail),
        lay((fe > .30) & (tail_ <= .15) & ~nook_ & ~((B_('hu', 'hl') > .5) & (N[:, 0] * np.sign(P[:, 0]) < .10)) & ((B_('neck', 'hu', 'hl', 'fl') > .5) | (breast > .3)) & ~((N[:, 1] > .25) & (B_('hu') < .5)), long_ * 1.3 * (1 - (.30 if SPEC.get('ruff') else .40) * breast) * (1 - .50 * np.clip(B_('neck') + breast, 0, 1) * (1 - sm(np.linalg.norm(P - NECK, axis=1), .12, .36))) * np.where(B_('hu', 'hl') > .5, SPEC.get('hose', 1), 1) * side_, .19, hangs * side_, int(n_locks * 1.25), True, S5, keep=lambda X: keep(X) & ~((X[:, 1] < -.22) & (X[:, 2] < -.15) & (np.abs(X[:, 0]) < .078))),      # none in the gap between the hind legs
        lay((fe < .45) & (pid == 0) & (tail_ < .3) & (paw < .5) & (q[:, 2] < .060) & (breast < .5), np.where(hd > .5, .040 * SPEC['hair'], .062 - .018 * low), .62, 0 * fe, int(n_strokes * .7), False, ((-.03, -.01), (.5, .10), (1., .27))),      # fine short hairs: they break the outline of skull, back and legs
        lay(((pid >= 2) & (q[:, 1] < .012)) | ((hd > .5) & (pid == 0) & (q[:, 2] > -.045) & (q[:, 2] < .034) & (q[:, 1] < -.030) & (q[:, 1] > (-.078 if SPEC['planes'] else -.098))), np.where(pid >= 2, .105 * SPEC['hair'] ** .7, SPEC['cheek'] * (.68 if SPEC['planes'] else 1) if SPEC['fuzz'] else .080), .32, np.where(pid >= 2, .65, .35), n_face, True, S5)]      # hair behind the mouth and along the lower edge of the ears
    if SPEC.get('back'): sets.append(lay((P[:, 2] > -.24) & (fe < .45) & (pid == 0) & (tail_ < .3) & (hd < .1) & (low < .3) & (N[:, 1] > -.2) & (breast < .3) & ~((B_('hu', 'hl') > .5) & (N[:, 0] * np.sign(P[:, 0]) < .10)), .165, .30, .10 + 0 * hd, SPEC['back'], True, ((-.04, -.03), (.22, .03), (.48, .05), (.75, .06), (1., .05)), 0))      # a few large locks on back and rump: they break the smooth line of the body and catch the light
    if SPEC['fuzz']:         # fine hair along cheeks, chin, skull and ears: it breaks the pen line round the head. Standing ears get long hair at their base
        head_ok = (hd > .5) & (pid < 2) & (eye_rho(P) > 1.9) & (band_dist(P) > .010) & (q[:, 2] < NZ - .050) & ~((pid == 1) & (N[:, 1] > .1)) & ~((pid == 0) & (q[:, 2] > .045) & (N[:, 1] < -.55)) & ~((np.abs(q[:, 0]) < .032) & (q[:, 2] > .030) & (q[:, 1] > .0)) & ((not SHORT) | ((q[:, 1] < -.035) & (q[:, 2] < .050)))
        if SPEC['planes'] and 'bare' in OWN: head_ok &= ~(OWN['bare'](q) & (pid < 2))
        if SPEC['planes']: A = np.array(OWN['mouth']()); head_ok &= np.min([np.linalg.norm(np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1) - a, axis=1) for i in range(len(A) - 1) for a in (A[i], (A[i] + A[i + 1]) / 2, A[i + 1])], 0) > .014      # no hair grows across the line of the lips
        S3 = ((-.03, -.01), (.5, .13), (1., .34)); far_ = sm(q[:, 2], -.02, .10)
        sets.append(lay(head_ok, .026 - .010 * far_ if SHORT else .042 * SPEC['hair'] ** .5 - .020 * far_, .60, .15 + 0 * hd, SPEC['fuzz'], False, S3, ok=head_ok))
        if not SHORT or SPEC['ear'] == 'flop': sets.append(lay((pid >= 2) & ((not SHORT) | (q[:, 1] < -.045)), .022 if SHORT else .034, .60, .15 + 0 * hd, SPEC['fuzz'] // 3, False, S3))
        if SPEC['ear'] == 'erect': in_ = (pid >= 2) & (np.abs(q[:, 0]) > (EAR[0] if SPEC['planes'] else 0)) & (N[:, 2] > .0) & (q[:, 1] < EAR[1] + .022); sets.append(lay(in_, .080, .26, .25 + 0 * hd, 26, True, S5, .9, ok=in_))
        if SPEC['ear'] == 'tipped': sets.append(lay((pid >= 2) & (q[:, 1] > EAR[1] + .030), .052, .42, .30 + 0 * hd, 44, True, S5))      # feathered edge of the folded tip
    at = 0; V, F, UV_, along, idx, grp = [], [], [], [], [], []
    for I, v, f, u, al, gr, k in sets: grp.append(np.repeat(gr, k)); V.append(v); F.append(f + at); UV_.append(u); along.append(al); idx.append(np.repeat(I, k)); at += len(v)
    V, UV_, along, idx = map(np.concatenate, (V, UV_, along, idx)); F = np.concatenate(F); o = new_mesh('cards', V, F); Ns = N[idx]; o.data.normals_split_custom_set_from_vertices(toB(Ns).tolist()); uvs(o, uv[idx]); second(o, UV_); W_ = w[idx].copy(); n_ = len(sets[0][1]); t_, b_ = (T, bt) if SHORT else (tailT, tailB); W_[:n_] = CW[t_[[b_.find_nearest(tuple(x))[2] for x in V[:n_].tolist()]]].mean(1)
    if not SHORT: k_ = [i for i, b in enumerate(BONES) if b[:4] == 'tail']; W_[n_:, k_] = 0; W_[n_:] /= W_[n_:].sum(1, keepdims=True).clip(1e-6)      # and the hair of the breeches does not follow the tail
    set_weights(o, W_);       # the tail bends along its locks
    globals().update(CARD_EAR=pid >= 2, CARDS=(idx, uv, P, [len(x[1]) for x in sets]), CARD_N=[x[-1] for x in sets])
    log('locks', len(sets[0][0]), 'and', *(len(x[0]) for x in sets[1:]), 'triangles', len(F)); return o, Ns, along, np.concatenate(grp)
def whiskers():              # thin ribbons that stand out from the upper lip, two over each eye, two on the chin; they show only close to the camera. Their color holds the way to their own side, so the shader can keep them a pixel wide
    r_ = np.random.default_rng(3); bt = BVHTree.FromPolygons([tuple(v) for v in V1.tolist()], [tuple(t) for t in T.tolist()]); V, F, A_, W_, S_, root = [], [], [], [], [], []; k = NZ / .172
    rows_ = [(.10, y, z * k, (.90, .02 - 3 * (-.020 - y), -.55 + 9 * (z - .11)), l) for y, z, l in ((-.018, .128, .105), (-.018, .112, .120), (-.027, .136, .095), (-.027, .121, .120), (-.027, .106, .125), (-.036, .141, .080), (-.036, .127, .105), (-.036, .113, .110))]
    rows_ += [(EYE[0] + .004, .095, EYE[2] - .010, (.55, .80, .30), .055), (EYE[0] + .016, .090, EYE[2] - .014, (.80, .62, .15), .050), (.030, -.120, .110 * k, (.45, -.85, .20), .040), (.022, -.120, .122 * k, (.25, -.80, .50), .034)]
    for s in (-1, 1):
        for x, y, z, d, l in rows_:
            p, n, i, _ = bt.find_nearest(tuple(H(s * x, y, z))); p = np.array(p); d = np.array(d) * (s, 1, 1) + r_.normal(0, .06, 3); d /= np.linalg.norm(d); l = l * SPEC['whisk'] * r_.uniform(.88, 1.12); side = np.cross(d, (s * .45, .1, .9)); side /= np.linalg.norm(side); b_ = .0008 if y > .05 else .00125; at = len(V); root.append(p)
            for t in (0, .3, .55, .78, 1): c = p - d * .004 + d * l * t + np.array([0, -.16 if y > -.1 else .02, -.10]) * l * t * t; V += [c - side * b_ * (1 - .65 * t), c + side * b_ * (1 - .65 * t)]; A_ += [.5 * (1 - t)] * 2; S_ += [-side, side]; W_ += [CW[T[i]].mean(0)] * 2
            F += [(at + 2 * j + a, at + 2 * j + b, at + 2 * j + c) for j in range(4) for a, b, c in ((0, 1, 3), (0, 3, 2))]
    import tufts; I = tufts.atlas()[:500, :, 0]; I = sum(np.roll(I, (a, b), (0, 1)) for a in (-3, 0, 3) for b in (-3, 0, 3)); y_, x_ = np.unravel_index(I.argmax(), I.shape)      # one full spot inside a drawn hair
    V = np.array(V); o = new_mesh('whiskers', V, F); n_ = np.tile([0, .7, .7], (len(V), 1)) + np.sign(V[:, :1]) * (.3, 0, 0); n_ /= np.linalg.norm(n_, axis=1, keepdims=True); o.data.normals_split_custom_set_from_vertices(toB(n_).tolist()); a, b, c, d = TILE['whisk']; uvs(o, np.tile([(a + c) / 2, (b + d) / 2], (len(V), 1))); second(o, np.tile([(x_ + .5) / 1024, 1 - (y_ + .5) / 1024], (len(V), 1))); set_weights(o, np.array(W_))
    vcol(o, np.hstack([.5 + .5 * np.array(S_), np.array(A_)[:, None]])); log('whiskers', len(root)); return o, np.array(root)
def second(o, UV=None):       # the second coordinates: where on the tuft picture; nought on everything that is not a card
    l = o.data.uv_layers.get('Tuft') or o.data.uv_layers.new(name='Tuft'); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', (np.zeros((len(vi), 2)) if UV is None else np.asarray(UV, float)[vi]).ravel())

# ---------------------------------------------------------------- 5. paint: every texel knows its place in 3D, so strokes run across the seams
def raster(R):
    px, tri, bc = [], [], []; U = TU * [R, R]; U[..., 1] = R - U[..., 1]
    for i, (a, b, c) in enumerate(U):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int)
        X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, R)), np.arange(max(y0, 0), min(y1, R))); X, Y = X.ravel(), Y.ravel(); det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(det) < 1e-9: continue
        dx, dy = X + .5 - c[0], Y + .5 - c[1]; u = ((b[1] - c[1]) * dx + (c[0] - b[0]) * dy) / det; v = ((c[1] - a[1]) * dx + (a[0] - c[0]) * dy) / det; e = .8 / math.sqrt(abs(det)); k = (u > -e) & (v > -e) & (u + v < 1 + e)
        px.append(Y[k] * R + X[k]); tri.append(np.full(k.sum(), i)); B = np.clip(np.stack([u[k], v[k], 1 - u[k] - v[k]], 1), 0, 1); bc.append(B / B.sum(1, keepdims=True))
    px, tri, bc = map(np.concatenate, (px, tri, bc)); o_ = np.argsort(CW[T[:, 0]][:, [i for i, b in enumerate(BONES) if b[:2] in ('fp', 'hp')]].sum(1)[tri] > .5, kind='stable'); px, tri, bc = px[o_], tri[o_], bc[o_]       # where two islands touch, a paw never paints on a face
    px, first = np.unique(px, return_index=True); return px, tri[first], bc[first]
def mixv(A, tri, bc): return (A[T[tri]] * bc[..., None]).sum(1)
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
    Vq = verts(o); q = (Vq - NECK) / HEAD_S; vcol(o, np.stack([np.maximum(shade_in(V0, N0), .6 * CURLS * (part_id == 1)) if o is coat else np.ones(len(Vq)), (np.maximum(sm(q[:, 2], -.06, .03) * sm(q[:, 1], -.14, -.08), part_id >= 2 if o is coat else 0) if SPEC.get('flat') else sm(q[:, 2], -.02, .06) * sm(q[:, 1], -.14, -.08)) if o not in gear + collar else np.zeros(len(Vq)), np.where(part_id < 2, wide(V0, N0), 1) if o is coat else np.ones(len(Vq))], 1))
if 'locks' in OWN:        # sway: alpha runs from 1 on the skin to .91 at the tip of a lock that hangs free (ruff, breeches, belly, tail, ear), for the wind in the shader; under .9 is loose hair
    free = sm(field(V0, BASE), .003, .024) * np.clip(1 - CW[:, [i for i, b in enumerate(BONES) if b[1] in 'lmp' and b[0] in 'fh']].sum(1), 0, 1); free = np.where(part_id >= 2, sm(-head_local(V0)[:, 1], -.02, .07), np.where(part_id == 1, 0, free))
    c_ = coat.data.color_attributes['Col'].data; a_ = np.empty(len(V0) * 4, np.float32); c_.foreach_get('color', a_); a_[3::4] = 1 - .09 * free; c_.foreach_set('color', a_); log('sway', round(float(free.mean()), 3), 'mean,', int((free > .5).sum()), 'vertices over half')
fluff = []
if TUFTS:
    for o in [coat, nose] + extras + gear + collar: second(o)
    c_ = np.empty(len(V1) * 4, np.float32); a_ = coat.data.color_attributes['Col'].data; a_.foreach_get('color', c_); c_[1::4] = HEADW; a_.foreach_set('color', c_)       # green: the whole head
    second(coat, np.stack([sm(feather(V1, N1, CW, part_id) * (1 - HEADW), .1, .5), 0 * HEADW], 1))       # on the skin the second coordinate says how long the hair over it is: the dark layer between the locks
    o, TN, along, face_ = cards(*SPEC['cards']); vcol(o, np.stack([shade_in(verts(o) + TN * .01, TN), face_, wide(verts(o), TN), along], 1)); fluff = [o]
    if SPEC['whisk']: o, WROOT = whiskers(); fluff.append(o)
else: o, TN, along = blades(.0275 if WOOL else .0225 if LONG else .024); vcol(o, np.stack([shade_in(verts(o) + TN * .01, TN), 0 * TN[:, 0], wide(verts(o), TN), along], 1)); fluff = [o]
log('coat ready', len(T))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def lerp(a, b, t): return a + (b - a) * np.asarray(t)[:, None]
def fill(img, mask, n=26):                    # bleed the islands outwards so mip levels stay clean
    img, mask = img.copy(), mask.copy()
    for _ in range(n):
        s_, c_ = np.zeros_like(img), np.zeros(mask.shape)
        for ax in (0, 1):
            for d in (-1, 1): m = np.roll(mask, d, ax); s_ += np.roll(img, d, ax) * m[..., None]; c_ += m
        new = ~mask & (c_ > 0); img[new] = s_[new] / c_[new][:, None]; mask |= new
    img[~mask] = img[mask].mean(0); return img
from PIL import Image
def save(img, name, q, size=1536):       # painted at 2048, stored smaller: a phone holds seven of these at once
    os.makedirs(OUT + '/bake', exist_ok=True); f = f'{OUT}/bake/{name}.webp'; Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(f, quality=q, method=6); log(name, os.path.getsize(f) // 1024, 'KB')
    if size == 1536 and os.path.getsize(f) > 195e3: save(img, name, q - 5)       # a color map stays under 200 KB

def strokes(P, N, Fl):                        # drawn hair at two sizes; > .5 is a lit strand
    if not WOOL: return .55 * hair(P, Fl, 62, .07) + .45 * hair(P, Fl, 135, .035)
    return hair(P, Fl, 120, .03)
def lock_at(P, N, tri, bc, Fl):               # what the groom shows at a texel: normal, height, across, along, a random number
    N_b = mixv(N0, tri, bc); N_b /= np.linalg.norm(N_b, axis=1, keepdims=True); Pb = mixv(V0, tri, bc); h, ix = cast(Pb, N_b); ok = ix >= 0; q = LT[np.maximum(ix, 0)]; hit = Pb + N_b * np.nan_to_num(h)[:, None]
    a, b, c = LV[q[:, 0]], LV[q[:, 1]], LV[q[:, 2]]; n = np.cross(b - a, c - a); d = np.maximum((n * n).sum(1), 1e-20); u = (np.cross(b - hit, c - hit) * n).sum(1) / d; v = (np.cross(c - hit, a - hit) * n).sum(1) / d; B = np.stack([u, v, 1 - u - v], 1)[..., None]
    ln = (LN[q] * B).sum(1); ln /= np.maximum(np.linalg.norm(ln, axis=1, keepdims=True), 1e-9); A = (LA[q] * B).sum(1); ln[~ok] = N_b[~ok]; A[~ok] = (0, -1, 0, .5); return ln, np.where(ok, h, -.004), A
def surf(R):
    px, tri, bc = raster(R); P, N = mixv(V1, tri, bc), mixv(N1, tri, bc); N /= np.linalg.norm(N, axis=1, keepdims=True); w = mixv(CW, tri, bc)
    return px, tri, bc, P, N, w, tangent(comb(P, w), N), part_id[T[tri][:, 0]]
def place(R, px, val, ch=3):
    ok = np.isfinite(val).all(1); px, val = px[ok], val[ok]       # a triangle without area has no normal: its texels take their neighbours' color
    img = np.zeros((R * R, ch)); m = np.zeros(R * R, bool); img[px] = val; m[px] = True; return fill(img.reshape(R, R, ch), m.reshape(R, R))

def features(col, P, N, w, pid, dark):        # lip line, mouth, claws, eye rims, toe creases: the same drawing on every dog
    q = head_local(P); hd = (w[:, BONES.index('head')] > .5) & (pid == 0); paw = w[:, [i for i, b in enumerate(BONES) if b[1] == 'p' and b[0] in 'fh']].sum(1) > .5
    eye_ = (field(P, FRINGE) > .0035) if FRINGE else True      # hair in front of an eye is hair
    drawn = 'mouth' in OWN; pen = np.minimum(col, hexc('#4a2a20'))      # lips are dark brown, and never lighter than the coat
    col = lerp(col, dark, np.where(hd & eye_, .45 * (.35 + .65 * (eye_xy(P)[1] > 0)) * (1 - sm(eye_rho(P), 1.0, 1.10)) if LIDS else .80 * (1 - sm(eye_rho(P), 1.0, 1.10)), 0))
    lip = hd & (q[:, 2] > max(.055, SPEC['corner'] + .010)) & (np.abs(q[:, 0]) < .075); col = lerp(col, pen if drawn else dark, np.where(lip, (.75 * sm(-N[:, 1], .74, .90) if drawn else .72 * sm(-N[:, 1], .66, .90)) + (0 if WOOL or drawn else .5) * sm(-N[:, 1], .25, .5) * (1 - sm(np.abs(q[:, 1] + .060 - .010 * sm(q[:, 2], .12, .22)), .002, .006)), 0)); col = lerp(col, hexc('#4a2c2a' if SPEC['planes'] else '#8c444a' if drawn else '#7c2f3a'), np.where(lip & (np.abs(q[:, 0]) < .038), sm(-N[:, 1], .8, .95), 0))
    if drawn and LIDS:                        # the fold over the upper lid, and a little shade in its inner corner. The fold stays open toward the nose: closed, it is a frown
        X, Y, z_ = eye_xy(P); hd = hd & eye_; up = np.hypot(X * .92, Y / (UP_H * 1.25)); col = lerp(col, col * (.50, .42, .38), np.where(hd & (z_ > -.03), (.36 if SPEC['planes'] else .72) * sm(up, 1.14, 1.26) * (1 - sm(up, 1.32, 1.75)) * sm(Y, .05, .40) * sm(X, -1.0, .1) + .30 * np.exp(-((X + 1.30) / .42) ** 2 - ((Y + .12) / .38) ** 2), 0))
    if drawn and LIDS: col = lerp(col, col * 1.14 + .03, np.where(hd & (z_ > -.03) & (Y < 0), sm(up, 1.10, 1.25) * (1 - sm(up, 1.40, 1.80)), 0))      # the lower lid, a thin light edge
    if drawn and LIDS: col = lerp(col, col * 1.16 + .035, np.where(hd & (z_ > -.03), np.exp(-((X - .15) / 1.15) ** 2 - ((Y - 2.15) / .50) ** 2), 0))      # the brow stands out over the fold and takes the light
    if drawn:                                 # the line of the lips and the furrow under the nose, drawn with a pen
        A = np.array(OWN['mouth']()); Q_ = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1); near = np.full(len(q), 9.); wide_ = np.zeros(len(q)); far_ = np.zeros(len(q))
        for i in range(len(A) - 1): ba = A[i + 1] - A[i]; h = np.clip((Q_ - A[i]) @ ba / (ba @ ba), 0, 1); e_ = np.linalg.norm(Q_ - A[i] - h[:, None] * ba, axis=1); wide_ = np.where(e_ < near, SPEC['lip'] * (1 - .75 * (i + h) / (len(A) - 1)), wide_); far_ = np.where(e_ < near, (i + h) / (len(A) - 1), far_); near = np.minimum(near, e_)
        front = (1 - sm(np.abs(q[:, 0]), .0006, .0016)) * (q[:, 2] > .15) * (q[:, 1] < -.015) * (q[:, 1] > A[0][1] - (.016 if SPEC['open'] else .003)); col = lerp(col, pen, np.where(hd, np.maximum(.9 * (sm(far_, .30, .50) if SPEC['open'] else 1) * (1 - sm(far_, *SPEC['smile'])) * (1 - sm(near, wide_ * .7, wide_ * 1.5)), .7 * front), 0))
    if SPEC['planes']:                        # the corner of the mouth, a dark soft pocket, and the rows of dots on the whisker pads
        col = lerp(col, pen, np.where(hd, .70 * np.exp(-((np.linalg.norm((Q_ - A[-1]) * (.6, 1, 1), axis=1) / .0045) ** 2)), 0)); dots = np.min([np.hypot(q[:, 1] - y_, q[:, 2] - z_ * NZ) for y_, z_ in ((-.021, .85), (-.024, .75), (-.031, .88), (-.032, .79), (-.037, .70), (-.043, .82))], 0)
        col = lerp(col, pen, np.where(hd & (np.abs(q[:, 0]) > .018), .26 * (1 - sm(dots, .0008, .0030)), 0))
    inner = (pid == 1) & (q[:, 2] > SPEC['corner']); up = N[:, 1] - (.25 if drawn else 0); col = lerp(col, lerp(np.tile(hexc('#7a3438'), (len(q), 1)), hexc('#8d474c' if SPEC['planes'] else '#b8646a'), sm(q[:, 2] / NZ, .45, .80)) if drawn else hexc('#8a3440'), np.where(inner, sm(up, .50, .85), 0)); col = lerp(col, pen if drawn else dark, np.where(inner, (.85 if SPEC['planes'] else .30 if drawn else .4 if WOOL else .8) * sm(up, .15, .4) * (1 - sm(up, .55, .75)), 0))
    zc = np.where(P[:, 2] > 0, FP[2], HP[2]); f = np.where(P[:, 2] > 0, 1, .92) * SM['paw_r'] * (1 + LF * 2.1); dx = np.abs(P[:, 0]) - np.where(P[:, 2] > 0, FP[0], HP[0])
    crease = np.min([np.abs(dx - c * f) for c in (-.0235, 0, .0235)], 0); fwd = P[:, 2] - zc
    col = lerp(col, dark, np.where(paw & (fwd > .020) & (P[:, 1] < g + .056), (.35 if WOOL else .7) * (1 - sm(crease, .001, .0055)), 0))
    claw = np.min([np.hypot(dx - c * f, (P[:, 1] - g - .012) * .8) for c in (-.033, -.0122, .0122, .033)], 0); col = lerp(col, hexc('#14110f'), np.where(paw & (fwd > .058 + LF * .4 - .012 * (np.abs(dx) > .02)), 1 - sm(claw, .005, .008), 0))
    return col

def modelled(col, P, N, w, pid, Fl):         # a pale muzzle is no balloon: soft shade on its sides, under the nose and under the cheeks, short hairs along the form, and skin that shines through beside the nose
    q = head_local(P); hd = ((w[:, BONES.index('head')] > .5) & (pid < 2)) | (pid == 1); ax, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2] / NZ; pale = hd * sm(col @ (.3, .6, .1), .42, .70); cool = 1 - sm((col[:, 0] - col[:, 2]) / col[:, 0].clip(1e-3), .06, .13); tint = lerp(np.tile([.84, .73, .64], (len(q), 1)), np.array([.74, .76, .87]), cool)
    front = sm(z, .36, .52); side = front * sm(np.abs(N[:, 0]), .30, .85) * (1 - sm(y, -.01, .03)); cheek = (1 - front) * sm(-y, .015, .060) * (1 - sm(-y, .062, .085)); under = front * np.exp(-(ax / .017) ** 2 - ((y + .034) / .020) ** 2); bridge = front * sm(y, -.02, .01) * sm(ax, .010, .030) * .5
    hairs = sm(hair(P, Fl, 105, .050), .60, .85); near = np.exp(-(np.maximum(0, np.linalg.norm(q - (0, -.004, NZ), axis=1) - .030 * NS) / .016) ** 2)
    col = lerp(col, col * tint, pale * np.clip((.55 if SPEC['planes'] else .95) * side + (.15 if SPEC['planes'] else .85) * cheek + .85 * under + bridge + .50 * hairs, 0, 1.15)); return lerp(col, col * (.98, .87, .84), .45 * near * pale)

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
def scatter_on(space, seed):  # points about `space` apart all over the coat, with the triangle and corner shares of each
    r_ = np.random.default_rng(seed); A = V1[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); k = int(ar.sum() / 2 / space ** 2 * 1.3); t_ = r_.choice(len(T), k, p=ar / ar.sum())
    q_ = r_.random((k, 2)); f_ = q_.sum(1) > 1; q_[f_] = 1 - q_[f_]; return r_, t_, np.stack([1 - q_.sum(1), q_[:, 0], q_[:, 1]], 1)
def marks_on(P, N, space, length, width, wild, bend, near, seed, swirl=0):   # for each texel and each of its nearest marks: how far inside, how far along, a number of the mark's own
    from mathutils.kdtree import KDTree
    r_, t_, b_ = scatter_on(space, seed); C_, NC, wc = mixv(V1, t_, b_), mixv(N1, t_, b_), mixv(CW, t_, b_); NC /= np.linalg.norm(NC, axis=1, keepdims=True); n = len(C_)
    hang = np.where(sel(wc, 'body', 'neck', 'hu', 'fu') > .5, 1, 0)[:, None] * (0, -.35, 0); D = tangent(comb(C_, wc) + hang * (0 if TUFTS else 1), NC); a = (r_.normal(0, wild, n) + swirl * 3 * (noise(C_ * 9 + 13) - .5))[:, None]; S = np.cross(NC, D); D, S = D * np.cos(a) + S * np.sin(a), S * np.cos(a) - D * np.sin(a)
    qc = head_local(C_); head_ = sel(wc, 'head', 'jaw'); size = 1 - head_ * (.35 + .25 * sm(qc[:, 2], .02, .12)); L, Wd = length * size * r_.uniform(.7, 1.3, n), width * size * r_.uniform(.7, 1.25, n); cv = bend * r_.uniform(-1, 1, n); own = r_.random(n)
    tree = KDTree(n); [tree.insert(c, i) for i, c in enumerate(C_.tolist())]; tree.balance(); I = np.array([[h[1] for h in tree.find_n(c, near)] for c in P.tolist()])
    marks_on.at = C_, NC, head_
    for k in range(near):
        i = marks_on.i = I[:, k]; d = P - C_[i]; t = (d * D[i]).sum(1) / L[i] + .45; x_ = (d * S[i]).sum(1) - cv[i] * L[i] * (t - .3) ** 2
        w_ = Wd[i] * np.clip(np.minimum(t * 5 + .25, 1.12 * (1 - t) ** .75), 0, 1); yield np.where((t > 0) & (t < 1) & ((N * NC[i]).sum(1) > .3), w_ - np.abs(x_), -1), t, own[i]
R = int(os.environ.get('DOG_R', 2048)); N0 = np.where(np.linalg.norm(N0, axis=1, keepdims=True) > .5, N0, [[0, 1., 0]])      # a folded point has no normal
px, tri, bc, P, N, w, Fl, pid = surf(R); st = strokes(P, N, Fl); q = head_local(P); hdw = w[:, BONES.index('head')]; Nb = mixv(N0, tri, bc); Nb /= np.linalg.norm(Nb, axis=1, keepdims=True); log('texels', len(px))
if LOCKS:
    ln, h, A = lock_at(P, N, tri, bc, Fl); log('locks cast'); ac, al, rn = A[:, 0], A[:, 2], A[:, 3]; miss = h < -.0035
    strand = .5 + .5 * np.sin(ac * 6.5 + al * 5 + rn * 40) * (.75 + .25 * np.sin(ac * 15 + rn * 90)); crest = np.clip(sm(h, -.006, .034 if WOOL else .014) * .75 + .35 * sm(A[:, 1], -.1, .9) - .1, 0, 1)
    v = np.clip(crest * .72 + .30 * (strand - .5) + .22 * (rn - .5) + .16 * sm(al, .2, .9), 0, 1)
    v = .56 + .42 * (v - .45) if WOOL else np.where(miss, .52 + .28 * (st - .5), .54 + .52 * (v - .48))   # flat base color: the light draws the fur, along the edge of the shade
else: rn, v = .5 + 0 * st, .52 + (0 if TUFTS else .34) * (st - .5)
PAINT = {}; DRAWN = 0 * v; group_ = 0 * v; tress = 0 * v
if TUFTS:                    # how far each place stands out over what lies round it, by rank over the trunk; the locks break its edges
    a_ = np.cross(N0, np.where(np.abs(N0[:, :1]) > .7, [[0, 1., 0]], [[1., 0, 0]])); a_ /= np.linalg.norm(a_, axis=1, keepdims=True); b_ = np.cross(N0, a_); out_ = sum(skin_f(V0 + s * e * d) / e for e in (.055, .10) for d in (a_, b_) for s in (-1, 1)).clip(-.5, 3)
    on_ = (part_id == 0) & (sel(CW, 'body', 'neck', 'fu', 'hu') > .5) & (sel(CW, 'head') < .3); rk = np.full(len(V0), .5); rk[on_] = out_[on_].argsort().argsort() / on_.sum(); E2 = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    for _ in range(3): s_ = np.zeros(len(rk)); n_ = np.zeros(len(rk)); [(np.add.at(s_, E2[:, i], rk[E2[:, 1 - i]]), np.add.at(n_, E2[:, i], 1)) for i in (0, 1)]; rk = .4 * rk + .6 * s_ / np.maximum(n_, 1)
    hq = head_local(V0); hz_ = np.nonzero((part_id == 0) & (sel(CW, 'head') > .5) & (hq[:, 2] > -.09))[0]; fr_ = np.zeros(len(V0)); fr_[hz_] = (sum(skin_f(V0[hz_] + s * e * HEAD_S * d[hz_]) / (e * HEAD_S) for e in (.018, .034) for d in (a_, b_) for s in (-1, 1))).clip(-1, 3)      # the same for the planes of the face: stop, side of the muzzle, brow, cheekbone
    fr_[hz_] = 2 * fr_[hz_].argsort().argsort() / max(1, len(hz_)) - 1
    for _ in range(4): s_ = np.zeros(len(fr_)); n_ = np.zeros(len(fr_)); [(np.add.at(s_, E2[:, i], fr_[E2[:, 1 - i]]), np.add.at(n_, E2[:, i], 1)) for i in (0, 1)]; fr_ = .4 * fr_ + .6 * s_ / np.maximum(n_, 1)
    plane = (fr_[T[tri]] * bc).sum(1) * sm(eye_rho(P), 1.05, 1.5) + .16 * (st - .5); shy = 1 - (.62 * hdw * sm(q[:, 2], -.02, .03) if SPEC['planes'] else 0)      # shy: on brow and cheek the planes stay light, a deep one reads as dirt
    rk = (rk[T[tri]] * bc).sum(1) + .10 * (st - .5); hollow, bulge = 1 - sm(rk, .16, .36), sm(rk, .60, .80)
if CURLS:                    # painted curls, by group
    pull = 0 * bc[:, 0]; fine = 0 * pull; edge_ = tangent(np.tile((0, 1., .35), (len(P), 1)), Nb)
    for inside, t, own in marks_on(P, N, .0085, .046, .0042, .20, .60, 7, 62, .8): on = sm(inside, 0, .0012) * sm(t, 0, .25) * (1 - sm(t, .7, 1)); pull = pull + (on - 0) * ((own - .5) * .060 - pull); fine = np.maximum(fine, on * (own > .6))      # short soft hairs: each takes its tone from a point a little up or down the coat, so no clump has a drawn edge
    Pc = mixv(V0, tri, bc) + edge_ * pull[:, None]; ch, up_, rn = curl_at(Pc, Nb); gh, gu, gn = clump_at(LARGE, Pc + edge_ * (.110 * (ch - .62))[:, None], Nb, .070, 5); face = np.maximum(hdw * sm(q[:, 2], .03, .09), 1.9 * hdw * sm(q[:, 2], .0, .02) * sm(q[:, 1], .06, .075) * (1 - sm(np.abs(q[:, 0]), .075, .090))).clip(0, 1) * (1 - (.60 if SPEC['planes'] else 0) * (1 - sm(q[:, 2], NZ - .050, NZ - .020)))      # a drawn head has curls on bridge and cheek too, down to the bare skin at the nose
    dark = 1 - sm(gu + .20 * (gn - .5), -.95, .10); rim_ = 1 - sm(gh, .32, .82)      # each group darkens softly toward its low side and ends there on the lit top of the next; the small curls cut that edge into scallops and show only near it
    turn_ = up_ + .30 * (rn - .5); rest = .40 + .60 * sm(noise(P * 6 + 40), .36, .60)
    broad = (1 - .70 * face) * (1 - .35 * hdw) * (.30 - .70 * dark + .60 * rim_ * (sm(up_, -.4, .7) - .5) + .12 * (gn - .5)) + (1 + .40 * hdw - .60 * face) * rest * (.80 * sm(turn_, .10, .50) - 1.10 * (1 - sm(turn_, -.70, -.02)));      # and each middle-sized clump is light on top and darkens to its lower edge, where the lit top of the next begins; quieter on the muzzle, and in some places they rest
    fine = fine * np.where(dark < .5, .4, -.4) * (1 - .5 * face); mid, thin = 0 * v, 0 * v
    for size, amp_, seed in (((.0125, .060, .0052), .55, 63), ((.0082, .044, .0028), 1, 64)):      # and inside a group lie short hairs, combed one way and turned a little from place to place: two quiet tones, never an even pattern
        best = np.full(len(P), -1.); lay_ = 0 * v
        for inside, t, own in marks_on(P, N, *size, .16, .55, 8, seed, .8): c = sm(inside, 0, .0010) * sm(t, 0, .25) * (1 - .7 * sm(t, .6, 1)); top = (c > .05) & (own > best); lay_ = np.where(top, c * np.interp(own, [0, .26, .32, .62, .70, 1], [-1, -1, 0, 0, 1, 1]), lay_); best = np.where(top, own, best)
        if amp_ < 1: mid = lay_
        else: thin = lay_
    quiet = (1 - .15 * face) * (.45 + .85 * sm(noise(P * 7 + 21), .35, .65)); mid, thin = mid * quiet, thin * quiet; broad = broad + .42 * mid; fine = 1.6 * thin; st = np.clip(.5 + .20 * broad + .10 * mid + .20 * thin, 0, 1); log('curls painted')
elif SHORT and TUFTS:        # short hair: three tones laid over the muscles. Each small hair takes the tone of the place it grows from, so a tone ends in hairs, not in a line; on the light places lie long thin strands
    def form(C, M, head_):   # how light a place is, 0..1 by rank: what bulges is light, what is hollow is dark
        a = np.cross(M, np.where(np.abs(M[:, :1]) > .7, [[0, 1., 0]], [[1., 0, 0]])); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(M, a); h = np.where(head_ > .5, .030, .050)[:, None]
        r_ = np.clip(sum(skin_f(C + s * h * d) for d in (a, b) for s in (-1, 1)) / 4 / h[:, 0], np.where(head_ > .5, -.01, -.08), .16) * 5 + 1.1 * noise(C * (6, 9, 4) + 3) + .20 * M[:, 1]; out = np.empty(len(C))
        for on in (head_ > .5, head_ <= .5): out[on] = r_[on].argsort().argsort() / on.sum()
        return out
    def hairs(seed, *size):  # for each layer of hairs: how far inside, how far along, a number of its own, the light of its root
        F = None
        for inside, t, own in marks_on(P, N, *size, .12, .30, 8, seed):
            if F is None: F = form(*marks_on.at)
            yield inside, t, own, F[marks_on.i]
    broad, best, rn = 0 * v, np.full(len(P), -1.), .5 + 0 * v
    for inside, t, own, F in hairs(21, .0115, .062, .0066):
        c = sm(inside, 0, .0012) * sm(t, 0, .25); top = (c > .05) & (own > best); broad = np.where(top, broad * (1 - c) + c * np.interp(F + .16 * (own - .5), [.30, .36, .66, .72], [-1, 0, 0, 1]), broad); best = np.where(top, own, best); rn = np.where(top, own, rn)
    fine = 0 * v
    for inside, t, own, F in hairs(22, .0110, .085, .0020): fine = np.maximum(fine, sm(inside, 0, .0009) * sm(t, 0, .2) * (1 - sm(t, .75, 1)) * sm(F, .55, .85) * (own > .35) * (.5 + .5 * own))
    mid, best = 0 * v, np.full(len(P), -1.)
    for inside, t, own, F in hairs(23, .0088, .054, .0038): c = sm(inside, 0, .0009) * sm(t, 0, .2) * (1 - .6 * sm(t, .6, 1)); top = (c > .05) & (own > best); mid = np.where(top, c * np.interp(own + .5 * (F - .5), [.20, .36, .64, .80], [-1, 0, 0, 1]), mid); best = np.where(top, own, best)
    st = np.clip(.5 + (.13 - .06 * hdw) * broad + (.16 - .04 * hdw) * mid + (.27 - .06 * hdw) * fine, 0, 1); broad = .62 * broad + .55 * mid; log('short hair painted')
elif TUFTS:                  # painted fur: strokes that follow the form. Broad ones share a tone with their neighbours, so they gather into patches; fine hairs lie on top
    broad, best, rn = 0 * v, np.full(len(P), -1.), .5 + 0 * v; patch = noise(P * 9 + 5)
    for inside, t, own in marks_on(P, N, .0165, .078, .0098, .10, .30, 8, 21):
        c = sm(inside, 0, .0016) * sm(t, .0, .30); top = (c > .05) & (own > best); broad = np.where(top, broad * (1 - c) + c * np.interp(own * .55 + patch * .45, [.30, .40, .46, .56, .62, .72], [-1, -1, 0, 0, 1, 1]), broad); best = np.where(top, own, best); rn = np.where(top, own, rn)
    mid = 0 * v; best = np.full(len(P), -1.)
    for inside, t, own in marks_on(P, N, .0120, .056, .0056, .11, .28, 8, 23):
        c = sm(inside, 0, .0012) * sm(t, 0, .25) * (1 - .6 * sm(t, .6, 1)); top = (c > .05) & (own > best); mid = np.where(top, c * np.interp(own, [0, .30, .34, .60, .66, 1], [-1, -1, 0, 0, 1, 1]), mid); best = np.where(top, own, best)
    fine, best = 0 * v, np.full(len(P), -1.)
    for inside, t, own in marks_on(P, N, .0078, .040, .0030, .12, .30, 8, 22):
        c = sm(inside, 0, .0010) * sm(t, 0, .2); top = (c > .05) & (own > best); fine = np.where(top, c * np.interp(own, [0, .22, .24, .60, .62, 1], [-1, -1, 0, 0, 1, 1]), fine); best = np.where(top, own, best)
    group_, best = 0 * v, np.full(len(P), -1.)      # and under them the large groups a painter sees first: each a long leaf along the body, light toward its tip, with a deep edge where it lies on the next
    for inside, t, own in marks_on(P, N, .040, .230, .030, .10, .35, 8, 24):
        c = sm(inside + .004 * broad, 0, .004) * sm(t, 0, .12); top = (c > .05) & (own > best); group_ = np.where(top, c * (1.1 * sm(t, .15, .75) - .55 + .9 * (own - .5) - .9 * (1 - sm(inside, .002, .010))), group_); best = np.where(top, own, best)
    lock_, best = 0 * v, np.full(len(P), -1.)      # the head has its own, smaller: they run from the nose over the cheek into the ruff
    if SPEC['planes']:
        for inside, t, own in marks_on(P, N, .020, .135, .0165, .10, .35, 8, 25):
            c = sm(inside + .003 * broad, 0, .0030) * sm(t, 0, .12); top = (c > .05) & (own > best); lock_ = np.where(top, c * (1.1 * sm(t, .15, .80) - .55 + .8 * (own - .5) - .8 * (1 - sm(inside, .0012, .006))), lock_); best = np.where(top, own, best)
        lock_ = SPEC['planes'] * lock_ * np.clip(hdw + (pid >= 1), 0, 1) * (1 - .55 * sm(q[:, 2], .060, .100)) * sm(eye_rho(P), 1.3, 2.4)
    tress, best = 0 * v, np.full(len(P), -1.)      # the locks of the ruff, short under the ears and longer down the chest, in three tones: deep at the root, the coat, a lit tip, as hair is drawn
    near_ = sm(np.linalg.norm(P - NECK, axis=1), .13, .34)
    for size, there in (((.0150, .078, .0088), 1 - near_), ((.0230, .135, .0135), near_)):
        best = np.full(len(P), -1.); one = 0 * v
        for inside, t, own in marks_on(P, N, *size, .10, .38, 8, 26):
            c = sm(inside, 0, .0014) * sm(t, 0, .10); top = (c > .05) & (own > best); one = np.where(top, c * (np.interp(t, [0, .26, .34, .64, .74, 1], [-1, -1, 0, 0, 1, 1]) * .75 + .5 * (own - .5) - .7 * (1 - sm(inside, .0008, .0036))), one); best = np.where(top, own, best)
        tress = tress + one * there
    ruff_ = np.clip(sel(w, 'neck') + .75 * sm(N[:, 2], .1, .6) + .55 * sel(w, 'body', 'fu', 'hu', 'tail'), 0, 1); hollow = hollow * (1 - .75 * sel(w, 'neck').clip(0, 1)); tress = np.where(tress < 0, .3, 1) * tress * ruff_ * (1 - np.clip(hdw + (pid >= 1), 0, 1)); group_ = .60 * group_ + .60 * tress; broad = broad * (1 - .45 * ruff_)
    group_ = group_ * (1 - np.clip(hdw + (pid >= 1), 0, 1)) * (1 - sel(w, 'fl', 'fm', 'fp', 'hl', 'hm', 'hp')).clip(0, 1)
    st = np.clip(.5 + .13 * broad + .17 * mid + .24 * fine + .10 * group_, 0, 1); broad = .6 * broad + .8 * mid; group_ = group_ + lock_; log('fur strokes')
if TUFTS:
    k_ = np.nonzero((pid == 0) & (np.abs(q - (0, -.03, -.04)).max(1) < .16))[0]; et = T[(part_id[T] >= 2).all(1)]; bt = BVHTree.FromPolygons([tuple(p) for p in V1.tolist()], [tuple(t) for t in et.tolist()]); under = 0 * v
    if SPEC.get('ear_gap'):      # a deep shade in front of a light ear and on its near edge, or the sun side of the head runs into it; none above it, where it would be a ring
        under[k_] = [1 - sm(h[3], .006, .032) if h[3] is not None else 0 for h in (bt.find_nearest(tuple(p), .035) for p in P[k_].tolist())]; under *= 1 - .75 * sm(q[:, 1], .0, .045)
        ht = BVHTree.FromPolygons([tuple(p) for p in V1.tolist()], [tuple(t) for t in T[(part_id[T] == 0).all(1)].tolist()]); e_ = np.nonzero(pid >= 2)[0]; under[e_] = [.7 * (1 - sm(h[3], .004, .016)) if h[3] is not None else 0 for h in (ht.find_nearest(tuple(p), .02) for p in P[e_].tolist())]
    else: under[k_] = [1 - sm(h[3], .003, .020 if WOOL or SPEC['ear'] != 'flop' else .030) if h[3] is not None else 0 for h in (bt.find_nearest(tuple(p), .03) for p in P[k_].tolist())]
# a coat is never one color: long soft streaks along the hair, a deeper back, paler flanks and under side, a tone of its own for each drawn lock
trunk_ = 1 - np.clip(hdw + (pid >= 1), 0, 1); streak = hair(P + 7, Fl, 17, .15) - .5; still = 1 - .62 * trunk_ if LONG else 1; cloud = noise(P * 5.5 + 3) - .5
v = v + .30 * group_ + (.05 * streak + .185 * broad + .04 * fine if CURLS else .06 * streak + (.20 - .06 * hdw) * broad + (.26 - .02 * hdw) * fine if SHORT and TUFTS else still * (.22 * streak + (.105 + .085 * hdw) * broad + (.085 + .060 * hdw) * fine) if TUFTS else .26 * streak) + .08 * cloud + trunk_ * (.15 * sm(-Nb[:, 1] + (.05 if LONG else .16) * broad, -.1, .7) - (.17 if TUFTS else .16) * sm(Nb[:, 1] - (.06 if LONG else .20) * broad + .5 * cloud, .40, .90)) - (1 - trunk_) * .10 * sm(Nb[:, 1], .3, .9) * (q[:, 2] < .10)
for name, pt in PAINTS.items():
    vv = np.clip(v + pt.get('muzzle', 0) * (hdw * sm(q[:, 2], .08, .16) + (pid == 1)), 0, 1); vv = np.where(LONG and TUFTS and 'shine' not in pt, vv + .6 * trunk_ * np.clip(.42 - vv, 0, 1), vv); tone = lambda k: np.stack([np.interp(vv, [0, .22, .45, .72, 1], ramp_of(k)[:, i]) for i in range(3)], 1); COLS = tone(pt['coat'])
    if 'shine' in pt:        # black hair is never one black: broad blue-grey shapes, and long soft strands of sky that gather in groups, in the shade too
        mid, high = (hexc(h) for h in pt['shine']); group = sm(noise(P * (5, 7, 4) + 11), .42, .62) * (1 - .55 * hdw); shape = sm(noise(P * (6, 9, 4) + 3) + .10 * broad + .05 * fine, .50, .58); COLS = lerp(COLS, mid, .28 * shape); long_ = 0 * v
        for inside, t, own in () if CURLS else marks_on(P, N, .021, .230, .0042, .05, .22, 8, 31): long_ = np.maximum(long_, sm(inside, 0, .0022) * sm(t, 0, .25) * (1 - sm(t, .70, 1)) * (own > .35) * (.55 + .45 * own))
        COLS = lerp(COLS, high, .62 * sm(broad, .05, .60) * (.45 + .55 * group) * (1 - .6 * hdw) if CURLS else .36 * long_ * (.25 + .75 * group))      # on curls the sky lies on the top of each clump
    if 'ears' in pt: COLS = lerp(COLS, COLS * np.array(pt['ears']), (1 if TUFTS else .7) * (pid >= 2))      # ears a little deeper than the coat
    if TUFTS: COLS = COLS * (1 - under[:, None] * lerp(np.tile([.50, .63, .70] if SPEC.get('ear_gap') else [.38, .50, .58], (len(COLS), 1)), np.array([.36, .34, .24]), 1 - sm((COLS[:, 0] - COLS[:, 2]) / COLS[:, 0].clip(1e-3), .06, .13)))      # the shade line under the ears
    c_ = places(P, N, w, pid, rn); c_.G = Nb       # G: the true normal; N is smoothed for the light
    for k, m_ in marks(name, c_): COLS = lerp(COLS, tone(k), np.clip(m_, 0, 1))
    if TUFTS:                # the body's own form, painted: light on blade, ribs and hip, shade in the waist and between the muscles
        lum = COLS @ (.3, .6, .1); cl = 1 - sm((COLS[:, 0] - COLS[:, 2]) / COLS[:, 0].clip(1e-3), .06, .13); COLS = COLS * (1 - .75 * np.clip(-tress, 0, 1)[:, None] * (1 - lerp(np.tile([.80, .66, .53], (len(P), 1)), np.array([.77, .78, .88]), cl))) * (1 + .10 * np.clip(tress, 0, 1))[:, None]; bold = np.clip(group_, -1, 1) * trunk_; COLS = COLS * (1 - (.55 if 'shine' in pt else .90) * np.clip(-bold, 0, 1)[:, None] * (1 - lerp(np.tile([.80, .68, .56], (len(P), 1)), np.array([.78, .79, .88]), cl))) * (1 + .09 * np.clip(bold, 0, 1))[:, None];      # large leaves of hair, the shapes that are left at play distance
        COLS = COLS * (1 - ((.14 if LONG else .74) * hollow)[:, None] * (1 - lerp(np.tile([.76, .62, .52], (len(P), 1)), np.array([.68, .69, .84]), cl)))
        lit_ = hexc(pt['shine'][0]) * .62 + hexc(pt['shine'][1]) * .42 if 'shine' in pt else COLS * 1.28; COLS = lerp(COLS, lit_, np.maximum(bulge * (.55 if LONG else 1), .75 * np.clip(group_, 0, 1)) * (1 - sm(lum, .22, .34)) * (.72 + .28 * np.clip(fine + broad, -1, 1)))      # its light is laid on in hairs
    if TUFTS: lum = (COLS @ (.3, .6, .1))[:, None]; COLS = COLS * (1 - ((sm(-plane, .15, .50) if SHORT else sm(-plane, .10, .80)) * shy)[:, None] * (1 - lerp(np.tile([.80, .68, .60], (len(P), 1)), np.array([.76, .76, .84]), cl))) * (1 + (.03 if CURLS else .09) * sm(plane, .25, .85) * (hdw > .5))[:, None] * (1 - SPEC['planes'] * .16 * shy * sm(-plane, .20, .70) * (hdw > .5) * (q[:, 2] > .02))[:, None] + ((.050 if SHORT else .030) * (sm(plane, .30, .62) if SHORT else sm(plane, .25, .85)))[:, None] * (.75, .85, 1.1) * (lum < .3)
    if 'mouth' in OWN: COLS = modelled(COLS, P, Nb, w, pid, Fl)
    plain = COLS; COLS = features(COLS, P, Nb, w, pid, hexc(pt['dark'])); DRAWN = np.maximum(DRAWN, np.abs(COLS - plain).max(1))
    if SPEC['whisk']: COLS = lerp(COLS, COLS * (.50, .46, .48), .8 * np.max([1 - sm(np.linalg.norm(P - p, axis=1), .0012, .0026) for p in WROOT if head_local(p[None])[0, 1] < .04], 0))      # the dots they grow from
    PAINT[name] = place(R, px, COLS)
if TUFTS:                    # a lock is painted with one blurred texel at its root. Where that blur catches another color (a seam, a small island, a marking), it takes the texel of the nearest lock that is clean
    idx, uv_, P_, many = CARDS; img = np.concatenate(list(PAINT.values()) if SPEC['clean'] else [next(iter(PAINT.values()))], -1); at_ = lambda I, u: I[((1 - u[:, 1]) * len(I)).astype(int).clip(0, len(I) - 1), (u[:, 0] * len(I)).astype(int).clip(0, len(I) - 1)]
    roots, first, inv = np.unique(idx, return_index=True, return_inverse=True); sharp = at_(img, uv_[roots]); k = 16; soft_ = np.stack([at_(np.pad(img, ((d[0], 0), (d[1], 0), (0, 0)), mode='edge')[:R, :R].reshape(R // k, k, R // k, k, -1).mean((1, 3)), uv_[roots] + (d[1] / R, -d[0] / R)) for d in ((0, 0), (8, 0), (0, 8), (8, 8))], 1)
    drawn_ = at_(np.pad(place(R, px, DRAWN[:, None], 1), ((8, 8), (8, 8), (0, 0))).reshape(R // 16 + 1, 16, R // 16 + 1, 16).max((1, 3)), uv_[roots] + (8 / R, -8 / R)); clean = (np.abs(soft_ - sharp[:, None]).max((1, 2)) < .10) & (drawn_ < .08) & ~((not SPEC['grey']) & (np.abs(sharp.mean(1) - .5) < .27) & (np.ptp(sharp, 1) < .15));      # nor may it take the brown of the lips
    if SPEC.get('ear_gap'): clean &= at_(place(R, px, under[:, None], 1), uv_[roots])[:, 0] < .12      # nor the shade under an ear
    if SPEC.get('over'):      # nor a tone darker than the coat round it, in any of the paints: that would hang there as a brown stripe
        l_ = np.stack([at_(p_, uv_[roots])[:, :3] @ (.3, .6, .1) for p_ in PAINT.values()], 1); e_ = CARD_EAR[roots]
        for i in range(len(roots)): near_ = (((P_[roots] - P_[roots[i]]) ** 2).sum(1) + 99 * (e_ != e_[i])).argsort()[:60]; clean[i] &= bool((l_[i] > np.quantile(l_[near_], .7, axis=0) - .07).all())
    good = np.nonzero(clean)[0]; move = np.nonzero(~clean)[0]
    to = [good[((10 if SPEC['clean'] else 1) * ((P_[roots[good]] - P_[roots[i]]) ** 2).sum(1) + 4 * ((sharp[good] - sharp[i]) ** 2).sum(1) + 99 * (CARD_EAR[roots[good]] != CARD_EAR[roots[i]])).argmin()] for i in move]; U_ = uv_[roots].copy(); U_[move] = U_[to]
    uvs(fluff[0], U_[inv]);      # never from an ear to the neck beside it, or a brown stripe hangs on a pale shoulder
    log('locks repainted', len(move), 'of', len(roots))
    if SPEC.get('ruff') or SPEC.get('over'):      # a dark lock that hangs over white hair looks pasted on: it takes the white under its tip. Not on the nape: a raised head shows its root
        U_ = U_[inv]; V_ = verts(fluff[0]); q_ = head_local(P_); HEADW_ = ((q_[:, 2] > -.06) | (q_[:, 1] > .0)) & (np.abs(q_).max(1) < .19); lum_ = lambda u: at_(img, u)[:, :3] @ (.3, .6, .1); gl = lum_(uv_[roots[good]]); n_ = 0
        for j, k_ in [(sum(many[:i]) + o, k) for i, k in enumerate(CARD_N) for o in range(0, many[i], k)]:
            tips = V_[[j + k_ - 1, j + k_ // 2]]; under_ = [0, 0] if HEADW_[idx[j]] > .4 else [lum_(uv_[[(((P_ - t_) ** 2).sum(1) + 99 * (CARD_EAR != CARD_EAR[idx[j]])).argmin()]])[0] for t_ in tips]
            if max(under_) - lum_(U_[[j]])[0] > SPEC.get('over', .28) and tips[0][2] > .15: d_ = ((P_[roots[good]] - tips[int(np.argmax(under_))]) ** 2).sum(1) + 9 * (gl < max(under_) - .12) + 99 * (CARD_EAR[roots[good]] != CARD_EAR[idx[j]]); U_[j:j + k_] = uv_[roots[good[d_.argmin()]]]; n_ += 1
        uvs(fluff[0], U_); log('dark locks over white', n_)
    if SPEC['clean']:        # and a short one that crosses the edge of a marking is folded away
        from mathutils.kdtree import KDTree
        tree = KDTree(len(P_)); [tree.insert(p, i) for i, p in enumerate(P_.tolist())]; tree.balance(); V_ = verts(fluff[0]); a_ = sum(many[:SPEC['fold']]); n_ = 0      # fold: the first set of locks that this is done for
        for size_, k_ in list(zip(many, CARD_N))[SPEC['fold']:]:
            for j in range(a_, a_ + size_, k_):
                c_ = at_(img, uv_[[tree.find(tuple(V_[j + d:j + d + 2].mean(0)))[1] for d in range(0, k_, 2)]])
                if np.abs(c_ - c_[0]).max() > .22: V_[j:j + k_] = V_[j]; n_ += 1
            a_ += size_
        fluff[0].data.vertices.foreach_set('co', toB(V_).astype(np.float32).ravel()); log('crossing hairs folded', n_)
def tiles(img, lid, GEAR, eyes):                          # eye, nose, webbing, metal, tongue, lids
    def sheet(name):
        a, b, c, d = TILE[name]; x0, x1, y0, y1 = int(a * R), int(c * R), int((1 - d) * R), int((1 - b) * R); u, v_ = np.meshgrid((np.arange(x1 - x0) + .5) / (x1 - x0), 1 - (np.arange(y1 - y0) + .5) / (y1 - y0)); return (slice(y0, y1), slice(x0, x1)), u, v_
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]; flat = lambda u, c: np.broadcast_to(hexc(c), u.shape + (3,)).copy(); img[:int((1 - FUR_TOP) * R)] = hexc(GEAR)
    s_, u, v_ = sheet('web'); c = flat(u, GEAR); base = hexc(GEAR); e = np.minimum(v_, 1 - v_); weave = .5 + .5 * np.sign(np.sin(u * 700) * np.sin(v_ * 60)); c = mix(c, base * .78, weave * .35); c = mix(c, base * .5, 1 - sm(e, .05, .13)); c = mix(c, np.minimum(base * 1.35 + .10, 1), sm(e, .30, .42) * .55)
    c = mix(c, np.minimum(base * 1.2 + .45, 1), (np.abs(e - .19) < .03) * (np.sin(u * 420) > -.2) * .9); img[s_] = c
    s_, u, v_ = sheet('plate'); c = flat(u, GEAR); e = np.minimum(np.minimum(u, 1 - u), np.minimum(v_, 1 - v_)); c = mix(c, np.minimum(base * 1.3 + .08, 1), sm(v_, .1, .9) * .6); c = mix(c, base * .45, 1 - sm(e, .02, .06)); c = mix(c, np.minimum(base * 1.2 + .45, 1), (np.abs(e - .10) < .012) * (np.sin((u + v_) * 130) > -.2) * .9); c = mix(c, base * .72, (np.abs(np.abs(u - .5) - .22) < .012) * .8); img[s_] = c
    if SPEC['whisk']: s_, u, v_ = sheet('whisk'); img[s_] = hexc(SPEC.get('whisker', '#f6efe6'))
    s_, u, v_ = sheet('metal'); img[s_] = mix(flat(u, '#8f97a8'), hexc('#f4f8ff'), .5 + .5 * np.sin(u * 19))
    s_, u, v_ = sheet('tongue'); c = mix(flat(u, '#e8707f'), hexc('#ffa3a6'), sm(u, .4, 1) * .6); c = mix(c, hexc('#b8455c'), SPEC.get('groove', .7) * (1 - sm(np.abs(v_ - .5), .01, .05))); img[s_] = c
    s_, u, v_ = sheet('lid'); c = flat(u, lid); X, Y = u * 2 - 1, v_ * 2 - 1; c = mix(c, hexc(lid) * .25, (1 - sm(np.abs(Y + .30 - .45 * X * X), .06, .12)) * (1 - sm(np.abs(X), .66, .78))); img[s_] = c   # shut: one soft curved line
    s_, u, v_ = sheet('nose'); X, Y = u * .08 - .04, v_ * .08 - .045; ax = np.abs(X); c = flat(u, '#40342f'); c = mix(c, hexc('#867a76'), .72 * (1 - sm(np.hypot(X / .026, (Y - .015) / .0115), .15, 1.15)))      # leather: a warm dark grey-brown, a soft broad light on its flat top
    grain = noise(np.stack([X, Y, 0 * X], -1).reshape(-1, 3) * 620).reshape(u.shape); c = c * (.86 + .28 * sm(grain, .30, .70))[..., None]; c = mix(c, hexc('#241a18'), .75 * (1 - sm(Y, -.034, -.008)))      # pebbles, and shade below
    t = np.clip((ax - .0085) / .0145, 0, 1); hole = np.hypot((ax - .0120) / .0050, (Y - .0015) / .0044); tail_ = np.abs(Y + .0008 + .0050 * t * t) / (.0026 * (1 - t) + .0004); c = mix(c, hexc('#0d0808'), np.maximum(1 - sm(hole, .75, 1.10), (ax > .0105) * (ax < .0232) * (1 - sm(tail_, .7, 1.25)))); c = mix(c, hexc('#8d807a'), .40 * (1 - sm(np.abs(hole - 1.38), .10, .26)) * sm(Y, .001, .005))      # two commas: a round hole and a slit that runs out and down, with a lit rim above
    c = mix(c, hexc('#120c0b'), (1 - sm(ax, .0005, .0018)) * (1 - sm(Y, .008, .014))); img[s_] = c
    for tile, (deep, glow, *ring) in zip(('eye', 'eye2'), eyes):
        s_, u, v_ = sheet(tile); X, Y = (u * 2 - 1) * 1.15, (v_ * 2 - 1) * 1.15; r = np.hypot(X, Y - .02) * (.88 if ring else 1); iris = hexc(deep)      # in half widths of the opening: iris .76, pupil .33, and the shade of the upper lid across the top
        if ring:             # drawn like the eyes of the characters: a large iris, dark above under the lid, glowing below, one clear light
            r = np.hypot(X, Y + .02) / SPEC['iris']; I = mix(np.broadcast_to(iris, u.shape + (3,)), hexc(glow), sm(-Y, -.50, .10)); I = mix(I, np.minimum(hexc(ring[0]) * 1.12, 1), .85 * sm(-Y, -.12, .42) * sm(r, .34, .56)); fib = np.arctan2(Y + .02, X); I = I * (1 + .10 * np.sin(fib * 23 + 2 * np.sin(fib * 5)) * sm(r, .40, .60))[..., None]; I = mix(I, iris * .40, sm(r, .80, .96)); c = mix(I, hexc('#0b0605'), 1 - sm(r, .33, .41))
            c = mix(c, c * .34, sm(Y - .10 * X * X, .20, .52)) if LIDS else mix(c, c * .22, sm(Y - .12 * X * X, .02, .50)); c = mix(c, hexc('#1a0e0a'), sm(r, .95, 1.02)); c = mix(c, hexc('#ffe6cc'), .70 * (1 - sm(np.hypot((X - .27) / 1.25, Y + .24), .040, .100)));      # the lid throws a shade; one clear light, and a small one across from it
            c = mix(c, hexc('#fffdf8'), 1 - sm(np.hypot(X + .25, Y - .22) / SPEC['glint'] ** .5, .125, .160)); img[s_] = c; continue
        c = flat(u, '#3a2a26'); I = mix(np.broadcast_to(iris, c.shape), hexc(glow), sm(-Y, -.38, .40) * sm(r, .30, .55)); I = mix(I, iris * .30, sm(r, .68, .78))
        if ring: I = mix(I, hexc(ring[0]), sm(r, .48, .56) * (1 - sm(r, .62, .72)) * sm(-Y, -.25, .30) * .9)
        c = c; c = mix(c, I, 1 - sm(r, .74, .80)); c = mix(c, hexc('#070405'), 1 - sm(r, *((.42, .48) if ring else (.35, .41))))
        c = mix(c, c * (.50 if ring else .30), sm(Y - .10 * X, .42, .74)); c = mix(c, hexc('#d8ecff'), 1 - sm(np.hypot(X + .22, Y - .22), .125, .165)); c = mix(c, hexc('#ffe9c4'), .9 * (1 - sm(np.hypot(X - .24, Y - (.20 if ring else -.24)), .055, .090))); img[s_] = c      # the sky in the eye, and a little of it below
    for name in ('lid', 'nose', 'tongue', 'eye', 'eye2', 'metal'):   # carry each tile outwards, so small mip levels do not mix in the strap color
        a, b, c, d = TILE[name]; x0, x1, y0, y1 = int(a * R), int(c * R), int((1 - d) * R), int((1 - b) * R); X, Y = np.meshgrid(np.arange(max(0, x0 - 14), min(R, x1 + 14)), np.arange(max(0, y0 - 9), y1 + 9)); img[Y, X] = img[Y.clip(y0, y1 - 1), X.clip(x0, x1 - 1)]
    return img
for name, img in PAINT.items(): save(tiles(img, PAINTS[name]['lid'], PAINTS[name].get('gear', '#2f63c9'), PAINTS[name].get('eyes', (BROWN, BROWN))), f'dog-{name}', 82)

# second map, the drawing: red = tufts, big pointed locks laid like roof tiles, which break the border of the light; green = pen strokes,
# over .5 a lit one, under .5 a dark one; blue = soft occlusion. All are laid out in 3D, so they run across the seams.
if TUFTS:                    # cards need only the soft shade, and the picture of the hair
    import tufts; img = place(R, px, np.stack([0 * N[:, 0] + .5, st, shade_in(P, N)], 1)); img[:int((1 - FUR_TOP) * R)] = (.5, .5, 1); save(img, f'dog-{BREED}-n', 78, 1024); save(tufts.atlas(), 'dog-tufts', 90, 1024)
else:
    pen, best = np.full(len(P), .5), np.full(len(P), -1.)          # still the 2048 texels of the paint: hairs two millimetres wide
    for inside, t, own in marks_on(P, N, .0066, *((.046, .0028, .38, 1.9) if WOOL else (.040, .0025, .13, .30) if LONG else (.026, .0021, .10, .2)), 8, 3):
        c = sm(inside, 0, .0012) * (1 - .55 * t); top = (c > .02) & (own > best); kind = np.interp(own, [0, .18, .20, .55, .57, 1], [0, 0, -.12, -.5, .12, .5]); pen = np.where(top, .5 + kind * c, pen); best = np.where(top, own, best)
    pen = place(R, px, np.repeat(pen[:, None], 3, 1)); log('hairs')
    r = R // 2; px, tri, bc, P, N, w, Fl, pid = surf(r); tuft, best = np.full(len(P), .35), np.full(len(P), -1.)
    for inside, t, own in marks_on(P, N, .022, *((.105, .0190, .50, 1.6) if WOOL else (.090, .0125, .18, .3) if LONG else (.055, .0085, .12, .2)), 10, 4):
        top = (inside > 0) & (own > best); tuft = np.where(top, .15 + .35 * own + .5 * t, tuft); best = np.where(top, own, best)
    img = place(r, px, np.stack([tuft, 0 * tuft, shade_in(P, N)], 1)); img = np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((R, R), Image.BICUBIC)) / 255.; img[..., 1] = pen[..., 1]
    img[:int((1 - FUR_TOP) * R)] = (.5, .5, 1); save(img, f'dog-{BREED}-n', 78, 1024)

# ---------------------------------------------------------------- 6. far version, bones, export
def joined(name, os_):
    cp = []
    for o in os_: c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); cp.append(c)
    only(*cp)
    if len(cp) > 1: bpy.ops.object.join()
    cp[0].name = name; return cp[0]
SMOOTH = joined('smooth', [coat, nose] + extras); BODY = joined('body', fluff + [SMOOTH] if TUFTS else [SMOOTH] + fluff)      # cards first: the skin they hide is then never lit
def far(o, n, name): c = joined(name, [o]); apply(c, 'DECIMATE', ratio=n / len(tris(o))); return c
final = [BODY, far(SMOOTH, FAR_TRIS, 'bodyFar')]
if TUFTS: l_ = final[1].data.uv_layers['Tuft'].data; l_.foreach_set('uv', np.zeros(len(l_) * 2))       # no locks far away, so no dark layer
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
        if k.startswith('TEXCOORD'): X = np.round(np.clip(X, 0, 1) * 65535).astype('<u2'); a.update(componentType=5123, normalized=True)
        view = dict(buffer=0, byteOffset=len(out), byteLength=X.nbytes)
        if k == 'NORMAL': view['byteStride'] = 4
        if k: view['target'] = 34962
        views.append(view); a['bufferView'] = i; a.pop('byteOffset', 0); out += X.tobytes() + b'\0' * (-X.nbytes % 4)
    j.update(bufferViews=views, buffers=[dict(byteLength=len(out))]); j['extensionsUsed'] = j['extensionsRequired'] = ['KHR_mesh_quantization']
    J_ = json.dumps(j, separators=(',', ':')).encode(); J_ += b' ' * (-len(J_) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J_) + len(out)) + struct.pack('<II', len(J_), 0x4E4F534A) + J_ + struct.pack('<II', len(out), 0x004E4942) + out)
pack(f'{OUT}/models/dog-{BREED}.glb'); log('triangles', {o.name: len(tris(o)) for o in final}, os.path.getsize(f'{OUT}/models/dog-{BREED}.glb') // 1024, 'KB')
