# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.130, tail=(5, .10, -.50, .03), tr=(.040, .026), ear='flop', ear_size=(.136, .060, .0150, .04), ear_at=(.112, .040, -.036), ear_shape=(.40, .82, .98, .88, .70, .50, .28), ear_fold=(-.034, -.002, .008, .014), ear_edge=.008, stop=False, ear_tuft=0, lift=.008, wisps=60, gear='both', fur='tufts', cards=(260, 480, 54, 80), tris=(9000, 2600),
    head=1.36, nose=.185, nose_size=1.10, corner=.060, eye=(.0525, .0360, .0600), eye_r=.0262, eye_out=-.03, eye_round=.6, ear_tip=.010, eye_yaw=.46, eye_open=(.82, .66, -.17), lids=(0, 0), tongue=(.027, .060, .64),
    at=dict(bone=1.13, paw_r=1.42, keel=(-.215, .235), tuck=(-.128, -.125), chest=.150, loin=.146, hips=.160, wither=(.218, .225), back=(.200, .000), croup=(.196, -.232), rump=(.070, -.377), stern=(-.045, .478), neck=(0, .306, .538), neck_r=(.120, .100), tail=(0, .135, -.357),
        shoulder=(.112, -.030, .420), elbow=(.102, -.190, .252), wrist=(.108, -.540, .298), paw=(.110, 0, .330), hip=(.080, .055, -.267), knee=(.122, -.175, -.174), hock=(.106, -.405, -.367), hpaw=(.106, 0, -.314)))

# the head, drawn: cross-sections from the neck to the nose (depth, top, bottom, half width, height of the widest place, squareness above and below)
HEAD = [(-.150, .058, -.060, .062, .000, 2, 2), (-.120, .078, -.085, .096, -.004, 2.3, 2.2), (-.080, .087, -.098, .118, -.012, 2.7, 2.3), (-.040, .089, -.100, .128, -.020, 2.9, 2.4), (.000, .087, -.098, .127, -.026, 2.9, 2.5),
    (.028, .082, -.092, .114, -.027, 2.8, 2.6), (.046, .074, -.083, .096, -.026, 2.6, 2.7), (.060, .058, -.075, .078, -.025, 2.3, 2.9), (.074, .037, -.069, .064, -.025, 2.1, 3.1), (.090, .029, -.066, .057, -.024, 2.0, 3.3), (.120, .024, -.064, .052, -.024, 2.0, 3.4),
    (.152, .020, -.064, .053, -.025, 2.1, 3.4), (.172, .012, -.061, .046, -.026, 2.4, 3.0), (.184, .000, -.054, .037, -.027, 2.2, 2.6), (.190, -.012, -.043, .021, -.028, 2, 2)]
JAW_ = [(-.030, -.046, -.074, .034, -.060, 2.2, 2), (.040, -.044, -.080, .041, -.058, 2.5, 2.2), (.090, -.044, -.077, .034, -.058, 2.6, 2.3), (.130, -.045, -.073, .028, -.057, 2.6, 2.3), (.150, -.047, -.068, .020, -.057, 2.3, 2.2), (.157, -.053, -.062, .010, -.058, 2, 2)]
LIP = ((.184, -.048), (.172, -.056), (.140, -.0585), (.105, -.0580), (.086, -.0555), (.072, -.0510))      # depth and height of the line of the mouth, from under the nose to the smile below the eye
def head(): return [loft('head', HEAD), E('head', H(.042, .068, .045), (.026, .013, .014), .35, .028), E('head', H(.088, -.040, .004), (.040, .040, .050), 0, .045)]      # and the brow over the eye, and the cheek
def grooves(): return [('c', None, np.array(H(0, .0965, -.030)), np.array(H(0, .062, .068)), (.0075, .0100), .022)]      # the furrow of the forehead
def comb(P, w):           # up from the nose, over the brow, back over the skull, down the cheek and the back of the head
    q = head_local(P); hd = np.clip(w[:, [i for i, b in enumerate(BONES) if b.startswith(('head', 'jaw'))]].sum(1), 0, 1)[:, None]; x, y, z = q.T
    side = sm(np.abs(x), .045, .095) * (1 - sm(z, .04, .09)) * (1 - sm(y, .02, .07)); up = sm(z, -.01, .05) * sm(y, -.02, .03); down = sm(-z, .03, .12)
    return (w @ FM) * (1 - hd) + hd * np.stack([.35 * np.sign(x) * up, .75 * up - 1.1 * side - .8 * down, -1 + .35 * side], 1)
def jaws(): return [loft('jaw', JAW_, .01)]
def mouth(): return [(0, LIP[0][1], .1895)] + [(float(side_of(HEAD, y, z)), y, z) for z, y in LIP]
def nose_parts():         # a wide leather, flat in front, let into the end of the muzzle
    n = NS; z = NZ; return ([E('head', H(0, .004, z - .004), np.array((.0290, .0130, .0180)) * n, 0, .007), E('head', H(.0150 * n, -.002, z - .002), np.array((.0145, .0150, .0170)) * n, 0, .006), E('head', H(0, -.012 * n, z - .002), np.array((.0125, .0140, .0150)) * n, 0, .007)],
        [('e', None, np.array(H(0, 0, z + .0125 + .2)), np.array((.4, .4, .2)) * HEAD_S, 0, .006), ('c', None, np.array(H(.0110 * n, .0030, z + .0150)), np.array(H(.0225 * n, -.0040 * n, z + .0090)), (.0052 * n, .0028 * n), .003), ('c', None, np.array(H(0, .004, z + .0165)), np.array(H(0, -.032 * n, z + .0130)), (.0016, .0016), .003)])

def locks():              # the coat drawn as a few large locks: they carry the outline and catch the light
    s = []; ex, _, ez = SM['elbow']; hx, _, hz = SM['hip']; lo, up_ = np.array([0, .020, .350]), NECK; ax = (up_ - lo) / np.linalg.norm(up_ - lo); fr = np.array([0, -ax[2], ax[1]]); n = 0
    for u, angs, L, r in ((-.02, (0, 24, 50), .20, .046), (.26, (12, 40, 70), .25, .046), (.50, (0, 27, 56, 88), .27, .044), (.74, (14, 42, 74, 110), .26, .042), (.95, (84, 108), .20, .034)):       # the ruff: one flow from the cheeks down to the breastbone
        for a_ in angs: a = math.radians(a_); n += 1; o_ = fr * math.cos(a) + np.array([math.sin(a), 0, 0]); s += flow('neck' if u > .3 else 'body', lo + (up_ - lo) * u, o_, np.array([-.10 * math.sin(a), -1, -.30 * math.sin(a) - .10]), L * (.78, 1.12, .92, 1.25)[n % 4], r * (1, .82, 1.1)[n % 3], .020 - .008 * (a_ > 80), (0, -.2, -.35), k=.013, sink=.40 + .12 * (a_ > 45))
    for z, L in ((.26, .16), (.15, .19), (.04, .15), (-.07, .13)):       # belly fringe, swept back
        for a_ in (38, 74)[:1 + (z < .2)]: a = math.radians(a_); s += flow('body', (0, -.08, z + (a_ < 50) * .05), (math.cos(a), -math.sin(a), 0), (0, -.35, -1), L, .032, .018, (0, -.3, 0), k=.018, sink=.55)
    for y, L in ((.02, .24), (-.10, .23), (-.21, .17)):       # breeches
        for a_ in (5, 48): a = math.radians(a_); s += flow('hu', (hx, y - (a_ > 20) * .05, hz - .015), (math.sin(a), 0, -math.cos(a)), (0, -1, -.25), L, .042, .034 - .018 * (a_ > 20), (0, 0, .5), .5, k=.020, sink=.55)
    for y in (-.20, -.30): s += flow('fl', (ex, y, ez + .01), (.12, 0, -1), (0, -1, -.45), .18, .018, .016, (0, -.3, 0), .55, k=.020, far=.16)       # feathers of the foreleg
    for i in range(5):       # plume
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]])
        for a_, q_ in ((6, .5), (66, .1), (104, .6)): a = math.radians(a_); s += flow(f'tail{i}', tail_pts[i] * (1 - q_) + tail_pts[i + 1] * q_, dn * math.cos(a) + np.array([math.sin(a), 0, 0]), d + dn * .25, (.20, .25, .17)[(i + a_) % 3], .034, .036 - .024 * (a_ > 90), dn * .2 + d * .6, .4, .010)
    return s

def extra():              # what the long coat adds to the body: a ruff from cheek to chest, belly fringe, breeches, feathers behind the forelegs, the plume of the tail
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; s = [
        C('neck', (0, .120, .260), (0, .250, .435), .132, .110, .12), E('neck', (0, .080, .455), (.108, .180, .114), .45, .08), E('body', (0, -.070, .455), (.108, .165, .092), .20, .08), E('body', (0, -.165, .392), (.062, .080, .072), .2, .09),
        E('head', H(.060, -.060, -.052), (.050, .058, .060), .2, .05), E('head', H(0, -.080, -.050), (.074, .054, .076), 0, .06),                                      # hair of the cheeks and throat, running into the ruff
        E('body', (.062, .030, .295), (.086, .165, .180), 0, .10), C('fu', (ex + .000, -.040, ez + .040), (ex + .002, -.280, ez + .008), .066, .046, .09),                                 # shoulders under the mane, the upper arm against the ribs
        E('body', (0, -.180, .130), (.100, .078, .220), .08, .08), E('body', (0, -.140, -.040), (.092, .086, .180), -.14, .08),
        E('body', (0, .090, hz - .005), (.150, .100, .115), .3, .06), E('hu', (hx + .022, -.050, hz - .060), (.092, .170, .100), -.10, .06), E('hu', (hx + .030, -.190, hz - .070), (.058, .110, .074), .10, .05), E('hl', (hx + .026, -.290, hz - .067), (.028, .070, .040), .15, .05),     # rounded rump and breeches
        C('fl', (ex, -.150, ez + .004), (SM['wrist'][0], -.540, SM['wrist'][2]), .045, .033, .06), E('fl', (ex, -.300, ez - .018), (.018, .125, .030), .10, .04), E('hm', (HO[0], g + .185, HO[2] - .012), (.022, .060, .026), .05, .018)]
    for i, h in enumerate((.030, .056, .074, .076, .054)):      # the plume: full from behind, longest under its middle
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); w0 = (.038, .058, .072, .064, .040)[i]
        s += [C(f'tail{i}', tail_pts[i] + dn * h * .45, tail_pts[i + 1] + dn * h * .5, w0, w0, .04), C(f'tail{i}', tail_pts[i] + dn * h, tail_pts[i + 1] + dn * h * 1.1, w0 * .62, w0 * .62, .04)]
    s.append(C('tail4', tail_pts[5] + dn * .020, tail_pts[5] + d * .095 + dn * .012, .040, .008, .03))
    return s

PALE = dict(golden='#cfa669 #e4c189 #efd6a8 #f7e6c5 #fcf1da', redGolden='#bf9052 #d8ae70 #e6c48c #f1d8ab #f9e8c8', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#9a6730 #bb8542 #d5a25c #e8be82 #f5d7a8', muzzle=.10, ears=(.87, .78, .68), eyes=(('#3a1c0e', '#7c431c', '#d38f42'),) * 2, dark='#2a1610', lid='#bf8f50', gear='#b7e34a'),
    'redGolden': dict(coat='#8a5626 #a97036 #c48d4c #d9aa6b #ebc68f', muzzle=.05, ears=(.87, .78, .68), eyes=(('#3a1c0e', '#7c431c', '#d38f42'),) * 2, dark='#2a120c', lid='#b98145', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.87, .78, .68), eyes=(('#3a1c0e', '#7c431c', '#d38f42'),) * 2, dark='#2e1c16', lid='#dcb478', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly, cheeks and muzzle; the face is told by where it is, not by its bones, so no edge shows
    x, y, z = c.q.T; x = np.abs(x); j = (c.rn - .5) * .020 + (noise(c.P * 38) - .5) * .012; on = c.hd * (~c.ear); oval = lambda at, r: c.soft(1 - np.sqrt((((np.stack([x, y, z], 1) - at) / r) ** 2).sum(1)) + j * 14, .10)
    muzzle = c.soft(z - .084 + j, .004) * c.soft(.040 - y + j, .004); cheek = oval((.082, -.060, .020), (.050, .032, .056)); brow = oval((.041, .073, .055), (.019, .011, .022)); chin = c.soft(-.066 - y + j, .004)      # painted fields; their edges break along the strokes
    face = on * np.max([.85 * muzzle, .62 * cheek, .40 * brow, .7 * chin], 0); hang = c.feather * (1 - .80 * sel(c.w, 'tail')) * c.body * sm(c.P[:, 1], g + .10, g + .30) * (1 - .55 * sel(c.w, 'neck') * (1 - sm(c.N[:, 2], .2, .7)))
    return [(PALE[name], np.clip(np.maximum(.85 * hang + .30 * c.body * sm(-c.P[:, 1], .05, .2), face), 0, .92))]
