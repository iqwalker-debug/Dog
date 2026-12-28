# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.118, tail=(5, .10, -.50, .03), tr=(.040, .026), ear='flop', ear_size=(.128, .062, .0095, .04), ear_at=(.112, .046, -.040), ear_shape=(.96, 1, 1, .92, .74, .50, .24), ear_fold=(-.022, -.002, .003, .002), ear_edge=.009, ear_tuft=.011, lift=.008, wisps=60, gear='both', fur='tufts', cards=(460, 110, 90), tris=(8300, 2600),
    head=1.36, nose_size=.94, corner=.075, eye=(.0620, .0300, .0600), eye_r=.0264, eye_out=.16, eye_yaw=.42, eye_open=(.76, .48, -.20), lids=(0, 0), tongue=(.030, .060, .42),
    at=dict(bone=1.13, paw_r=1.42, keel=(-.215, .235), tuck=(-.128, -.125), chest=.150, loin=.146, hips=.160, wither=(.218, .225), back=(.200, .000), croup=(.196, -.232), rump=(.070, -.377), stern=(-.045, .478), neck=(0, .306, .538), neck_r=(.120, .100), tail=(0, .135, -.357),
        shoulder=(.112, -.030, .420), elbow=(.102, -.190, .252), wrist=(.108, -.540, .298), paw=(.110, 0, .330), hip=(.080, .055, -.267), knee=(.122, -.175, -.174), hock=(.106, -.405, -.367), hpaw=(.106, 0, -.314)))

def head():               # a broad round skull, full cheeks, a clear stop and a short square muzzle with soft lips
    e = .072 + SN; return [
        E('head', H(0, .040, -.036), (.128, .092, .112), .10, .03), E('head', H(.040, .044, -.014), (.076, .048, .062), .20, .05), E('head', H(0, .058, -.112), (.036, .030, .030), 0, .04),
        E('head', H(.030, .062, .038), (.024, .012, .018), 0, .05), E('head', H(.086, -.024, .000), (.052, .060, .070), .1, .045), E('head', H(0, -.030, -.050), (.100, .072, .084), 0, .05),
        C('head', H(0, -.004, .054), H(0, -.006, e - .040), .047, .047, .035), E('head', H(.028, -.030, .108), (.038, .040, .062), 0, .03), E('head', H(.021, -.026, e - .038), (.030, .034, .031), 0, .024),
        C('head', H(.050, -.030, .080), H(.078, -.026, .030), .027, .032, .035)]

def jaws():               # slim, and tucked behind the lips: the closed mouth is one line
    e = .072 + SN; return [C('jaw', H(.020, -.062, .030), H(.012, -.062, e - .056), .019, .014, .02), C('jaw', H(0, -.066, .008), H(0, -.066, e - .064), .026, .016, .02), E('jaw', H(.030, -.052, .006), (.022, .020, .036), .1, .03)]

def locks():              # the coat drawn as a few large locks: they carry the outline and catch the light
    s = []; ex, _, ez = SM['elbow']; hx, _, hz = SM['hip']; lo, up_ = np.array([0, .020, .350]), NECK; ax = (up_ - lo) / np.linalg.norm(up_ - lo); fr = np.array([0, -ax[2], ax[1]]); n = 0
    for u, angs, L, r in ((-.02, (0, 24, 50), .20, .046), (.26, (12, 40, 70), .25, .046), (.50, (0, 27, 56, 88), .27, .044), (.74, (14, 42, 74, 110), .26, .042), (.97, (30, 60, 92), .20, .034)):       # the ruff: one flow from the cheeks down to the breastbone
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

PALE = dict(golden='#d2b07c #ebd0a0 #f6e4c2 #fcf0da #fffaf0', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#9a6730 #bb8542 #d5a25c #e8be82 #f5d7a8', muzzle=.10, ears=(.93, .86, .78), eyes=(('#22110a', '#43240f', '#9c6028'),) * 2, dark='#2a1610', lid='#cf9f60', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.93, .86, .78), eyes=(('#22110a', '#43240f', '#9c6028'),) * 2, dark='#2a120c', lid='#b8744a', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.93, .86, .78), eyes=(('#22110a', '#43240f', '#9c6028'),) * 2, dark='#2e1c16', lid='#dcb478', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly, cheeks and muzzle; the face is told by where it is, not by its bones, so no edge shows
    near = 1 - sm(np.linalg.norm(c.q - (0, -.02, .02), axis=1), .14, .26); face = near * np.maximum(sm(c.q[:, 2], .06, .14), .8 * sm(-c.q[:, 1], .00, .08)) * (~c.ear)
    return [(PALE[name], np.clip(np.maximum(.95 * c.feather * (1 - .75 * sel(c.w, 'tail') * sm(c.N[:, 1], -.1, .5)) * c.body * sm(c.P[:, 1], g + .10, g + .30) * (1 - .55 * sel(c.w, 'neck') * (1 - sm(c.N[:, 2], .2, .7))) + .35 * c.body * sm(-c.P[:, 1], .05, .2), .5 * face), 0, .95))]
