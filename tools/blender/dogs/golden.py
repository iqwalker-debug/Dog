# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(ear_gap=True, whisk=0, fuzz=420, coat='long', sn=.130, tail=(5, .10, -.50, .03), tr=(.040, .026), ear='flop', ear_size=(.140, .060, .0140, .01), ear_at=(.100, .034, -.026), ear_shape=(.40, .82, .98, .88, .70, .50, .28), ear_fold=(-.034, -.004, .003, .006), ear_edge=.008, stop=False, ear_tuft=0, lift=.008, wisps=60, gear='both', fur='tufts', over=.12, back=46, cards=(200, 150, 90, 60), hair=.55, hose=.62, tris=(9000, 2600),
    head=1.36, nose=.1765, nose_size=.80, corner=.055, eye=(.0385, .0225, .0580), eye_r=.0168, eye_out=-.03, eye_round=.25, iris=.95, lip=.0034, smile=(.85, 1.2), cheek=.066, planes=1.2, ear_tip=.010, eye_yaw=.36, eye_open=(.68, .56, -.07), lids=(.0040, .0030), tongue=(.027, .060, .64),
    at=dict(bone=1.13, paw_r=1.42, keel=(-.215, .235), tuck=(-.128, -.125), chest=.150, loin=.108, hips=.164, wither=(.218, .225), back=(.200, .000), croup=(.196, -.232), rump=(.070, -.377), stern=(-.045, .478), neck=(0, .306, .538), neck_r=(.104, .100), tail=(0, .135, -.357),
        shoulder=(.112, -.030, .420), elbow=(.102, -.190, .252), wrist=(.108, -.540, .298), paw=(.110, 0, .330), hip=(.080, .055, -.267), knee=(.122, -.175, -.174), hock=(.106, -.405, -.367), hpaw=(.106, 0, -.314)))

# the head, drawn: cross-sections from the neck to the nose (depth, top, bottom, half width, height of the widest place, squareness above and below); LIP: depth and height of the line of the mouth, from under the nose to the smile below the eye
# from the front: a broad skull with a soft arch, eyes at the foot of the forehead, a clear stop, and a muzzle that tapers: flat bridge, sloping sides, lips that hang
HEAD = [(-.150, .042, -.058, .054, .000, 2, 2), (-.120, .066, -.080, .080, -.004, 2.2, 2.2), (-.080, .082, -.092, .096, -.010, 2.4, 2.4), (-.040, .088, -.094, .102, -.014, 2.5, 2.5), (.000, .085, -.092, .100, -.018, 2.5, 2.5),
    (.026, .074, -.086, .090, -.022, 2.5, 2.5), (.044, .058, -.078, .076, -.026, 2.4, 2.6), (.057, .038, -.073, .063, -.030, 2.2, 2.8), (.069, .022, -.070, .055, -.036, 2.2, 3.0), (.084, .013, -.069, .049, -.040, 2.3, 3.0), (.112, .010, -.071, .045, -.044, 2.4, 3.0),
    (.140, .008, -.070, .044, -.044, 2.4, 3.0), (.161, .005, -.063, .040, -.040, 2.3, 2.8), (.175, -.003, -.054, .031, -.034, 2.2, 2.4), (.182, -.013, -.044, .017, -.030, 2.2, 2.2)]
JAW_ = [(-.030, -.046, -.076, .034, -.060, 2.2, 2), (.040, -.046, -.083, .037, -.060, 2.5, 2.2), (.085, -.050, -.082, .033, -.063, 2.6, 2.3), (.122, -.052, -.080, .028, -.063, 2.6, 2.4), (.143, -.054, -.076, .021, -.063, 2.3, 2.2), (.151, -.059, -.069, .011, -.064, 2, 2)]
LIP = ((.178, -.0510), (.166, -.0595), (.143, -.0660), (.116, -.0650), (.095, -.0575), (.079, -.0465), (.069, -.0365))
def head(): return [loft('head', HEAD, .012), E('head', H(.036, .049, .041), (.026, .012, .016), .35, .022), E('head', H(.070, -.022, .012), (.026, .024, .046), .12, .026), E('head', H(.060, -.052, -.008), (.036, .036, .050), 0, .036), *pads(), C('neck', H(0, -.026, -.075), H(0, -.080, -.215), .090, .112, .07)]      # brow bone, the arch under the eye, cheek, lips, throat
def grooves(): return [('c', None, np.array(H(0, .0905, .004)), np.array(H(0, .050, .062)), (.0024, .0044), .020), ('c', None, np.array(H(0, -.046, .176)), np.array(H(0, -.076, .140)), (.0075, .0115), .012), *hollows(.97)]      # the furrow of the forehead, the notch between the lips, the hollow in front of the eye, and the plane between bridge and whisker pad
def comb(P, w):           # up from the nose, over the brow, back over the skull, down the cheek and the back of the head
    q = head_local(P); hd = np.clip(w[:, [i for i, b in enumerate(BONES) if b.startswith(('head', 'jaw'))]].sum(1), 0, 1)[:, None]; x, y, z = q.T
    side = sm(np.abs(x), .045, .095) * (1 - sm(z, .04, .09)) * (1 - sm(y, .02, .07)); up = sm(z, -.01, .05) * sm(y, -.02, .03); down = sm(-z, .03, .12)
    return (w @ FM) * (1 - hd) + hd * np.stack([.35 * np.sign(x) * up, .75 * up - 1.1 * side - .8 * down, -1 + .35 * side], 1)
def jaws(): return [loft('jaw', JAW_, .01)]
def mouth(): return [(0, LIP[0][1], HEAD[-1][0] - .0005)] + [(float(side_of(HEAD, y, z)), y, z) for z, y in LIP]

def locks():              # the coat drawn as a few large locks: they carry the outline and catch the light
    s = []; ex, _, ez = SM['elbow']; hx, _, hz = SM['hip']; lo, up_ = np.array([0, .020, .350]), NECK; ax = (up_ - lo) / np.linalg.norm(up_ - lo); fr = np.array([0, -ax[2], ax[1]]); n = 0
    for u, angs, L, r in ((-.02, (0, 24, 50), .20, .046), (.26, (12, 40, 70), .25, .046), (.50, (0, 27, 56, 88), .26, .040), (.74, (14, 42, 74, 110), .22, .034), (.95, (108,), .18, .030)):       # the ruff: one flow from the cheeks down to the breastbone
        for a_ in angs: a = math.radians(a_); n += 1; o_ = fr * math.cos(a) + np.array([math.sin(a), 0, 0]); s += flow('neck' if u > .3 else 'body', lo + (up_ - lo) * u, o_, np.array([-.10 * math.sin(a), -1, -.30 * math.sin(a) - .10]), L * (.78, 1.12, .92, 1.25)[n % 4], r * (1, .82, 1.1)[n % 3], .020 - .008 * (a_ > 80), (0, -.2, -.35), k=.013, sink=.40 + .12 * (a_ > 45))
    for z, L in ((.26, .16), (.15, .19), (.04, .15), (-.07, .13)):       # belly fringe, swept back
        for a_ in (38, 74)[:1 + (z < .2)]: a = math.radians(a_); s += flow('body', (0, -.08, z + (a_ < 50) * .05), (math.cos(a), -math.sin(a), 0), (0, -.35, -1), L, .032, .018, (0, -.3, 0), k=.018, sink=.55)
    for y, L in ((.02, .24), (-.10, .23), (-.21, .17)):       # breeches
        for a_ in (5, 48): a = math.radians(a_); s += flow('hu', (hx, y - (a_ > 20) * .05, hz - .015), (math.sin(a), 0, -math.cos(a)), (0, -1, -.25), L * .62, .042, .030 - .016 * (a_ > 20), (0, 0, .5), .5, k=.024, sink=.60)
    for y in (-.20, -.30): s += flow('fl', (ex, y, ez + .01), (.12, 0, -1), (0, -1, -.45), .18, .018, .016, (0, -.3, 0), .55, k=.020, far=.16)       # feathers of the foreleg
    for i in range(5):       # plume
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]])
        for a_, q_ in ((6, .5), (66, .1), (104, .6)): a = math.radians(a_); s += flow(f'tail{i}', tail_pts[i] * (1 - q_) + tail_pts[i + 1] * q_, dn * math.cos(a) + np.array([math.sin(a), 0, 0]), d + dn * .25, (.20, .25, .17)[(i + a_) % 3], .034, .036 - .024 * (a_ > 90), dn * .2 + d * .6, .4, .010)
    return s

def extra():              # what the long coat adds to the body: a ruff from cheek to chest, belly fringe, breeches, feathers behind the forelegs, the plume of the tail
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; s = [
        C('neck', (0, .120, .260), (0, .250, .435), .114, .096, .12), E('neck', (0, .080, .455), (.098, .180, .114), .45, .08), E('body', (0, -.070, .455), (.108, .165, .092), .20, .08), E('body', (0, -.165, .392), (.062, .080, .072), .2, .09),
        E('head', H(.050, -.056, -.052), (.046, .050, .058), .2, .05), E('head', H(0, -.074, -.050), (.066, .046, .072), 0, .06),                                      # hair of the cheeks and throat, running into the ruff
        E('body', (.062, .030, .295), (.086, .165, .180), 0, .10), C('fu', (ex + .000, -.040, ez + .040), (ex + .002, -.280, ez + .008), .066, .046, .09),                                 # shoulders under the mane, the upper arm against the ribs
        E('body', (0, -.180, .130), (.100, .078, .220), .08, .08), E('body', (0, -.140, -.040), (.092, .086, .180), -.14, .08),
        E('body', (0, .090, hz - .005), (.150, .100, .115), .3, .06), E('hu', (hx + .022, -.050, hz - .060), (.092, .170, .100), -.10, .06), E('hu', (hx + .030, -.190, hz - .070), (.058, .110, .074), .10, .05), E('hl', (hx + .026, -.290, hz - .067), (.028, .070, .040), .15, .05),     # rounded rump and breeches
        C('fl', (ex, -.150, ez + .004), (SM['wrist'][0], -.540, SM['wrist'][2]), .045, .033, .06), E('fl', (ex, -.300, ez - .018), (.018, .125, .030), .10, .04), E('hm', (HO[0], g + .185, HO[2] - .012), (.022, .060, .026), .05, .018)]
    for i, h in enumerate((.032, .060, .078, .068, .036)):      # the plume: full from behind, longest under its middle
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); w0 = (.038, .058, .068, .052, .028)[i]
        s += [C(f'tail{i}', tail_pts[i] + dn * h * .45, tail_pts[i + 1] + dn * h * .5, w0, w0, .04), C(f'tail{i}', tail_pts[i] + dn * h, tail_pts[i + 1] + dn * h * 1.1, w0 * .62, w0 * .62, .04)]
    s.append(C('tail4', tail_pts[5] + dn * .020, tail_pts[5] + d * .120 + dn * .006, .026, .004, .03))
    return s

DEEP = dict(golden='#6d3d15 #8a511d #a5672a #c0823f #dba664', redGolden='#603212 #7a4419 #935a24 #ae7436 #cc985a', creamGolden='#937551 #b09368 #c9ae84 #dfc9a2 #f0e2c4')
PALE = dict(golden='#cfa669 #e4c189 #efd6a8 #f7e6c5 #fcf1da', redGolden='#bf9052 #d8ae70 #e6c48c #f1d8ab #f9e8c8', creamGolden='#c9b69c #e2d5c0 #f3eadb #fcf7ec #fffdf7')
PAINTS = {
    'golden': dict(coat='#9a6730 #bb8542 #d5a25c #e8be82 #f5d7a8', muzzle=.10, ears=(.84, .74, .62), eyes=(('#34180b', '#8a4e24', '#d08f4b'),) * 2, dark='#2a1610', lid='#dcaa6c', gear='#b7e34a'),
    'redGolden': dict(coat='#8a5626 #a97036 #c48d4c #d9aa6b #ebc68f', muzzle=.05, ears=(.84, .74, .62), eyes=(('#34180b', '#8a4e24', '#d08f4b'),) * 2, dark='#2a120c', lid='#c98f50', gear='#26272b'),
    'creamGolden': dict(coat='#b39c7e #d0bc9f #e8dac3 #f6eddd #fefaf0', muzzle=.10, ears=(.87, .77, .65), eyes=(('#34180b', '#8a4e24', '#d08f4b'),) * 2, dark='#2e1c16', lid='#e6d8be', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly, cheeks and muzzle; the face is told by where it is, not by its bones, so no edge shows
    x, y, z = c.q.T; x = np.abs(x); j = (c.rn - .5) * .020 + (noise(c.P * 38) - .5) * .012; on = c.hd * (~c.ear); oval = lambda at, r: c.soft(1 - np.sqrt((((np.stack([x, y, z], 1) - at) / r) ** 2).sum(1)) + j * 14, .10)
    muzzle = c.soft(z - .084 + 1.6 * j, .014) * c.soft(.034 - y + 1.6 * j, .012); cheek = oval((.082, -.060, .020), (.050, .032, .056)); brow = oval((.036, .064, .055), (.026, .016, .026)); chin = c.soft(-.066 - y + j, .004)      # painted fields; their edges break along the strokes
    face = on * np.max([.85 * muzzle, .62 * cheek, .85 * brow, .7 * chin], 0); hang = c.feather * (1 - .80 * sel(c.w, 'tail')) * c.body * sm(c.P[:, 1], g + .10, g + .30) * (1 - .55 * sel(c.w, 'neck') * (1 - sm(c.N[:, 2], .2, .7)))
    P = c.P; run = hair(P + 3, Fl, 9, .24) + .14 * (c.rn - .5); body = c.trunk * (1 - .6 * sel(c.w, 'neck')); spine = body * sm(c.N[:, 1], .1, .7) * c.soft(.080 + .05 * (run - .5) - np.abs(P[:, 0]), .045)      # honey along the spine, one soft shape, and in the feathers
    fringe = (sel(c.w, 'hu', 'hl') * sm(-c.N[:, 2], .1, .6)) * sm(run, .44, .74)
    jowl = on * sm(-y, .035, .070) * (1 - sm(z, .035, .070)) * sm(z, -.10, -.03); temple = oval((.074, .020, .020), (.026, .030, .040)); mid = c.hd * (~c.ear) * c.soft(.013 + .010 * sm(-z, -.05, .02) - x + j, .008) * sm(z, -.06, .02) * (1 - sm(z, .11, .15)) * sm(c.N[:, 1], .1, .5)      # honey under the cheek, between eye and ear, and down the middle of brow and nose
    return [(DEEP[name], np.clip(np.maximum.reduce([.95 * spine, .30 * fringe, .55 * jowl, .20 * on * temple, 0 * mid]), 0, 1) * (~c.ear)), (PALE[name], np.clip(np.maximum(.85 * hang + .30 * c.body * sm(-c.P[:, 1], .05, .2), face), 0, .92))]
