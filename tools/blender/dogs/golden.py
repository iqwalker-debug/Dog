# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.140, tail=(5, .10, -.50, .03), tr=(.040, .026), ear='flop', ear_size=(.146, .068, .0100, .10), ear_at=(.100, .066, -.030), ear_shape=(.80, .98, 1, .92, .74, .48, .20), ear_fold=(-.012, .008, .004, .002), ear_edge=.009, lift=.008, wisps=60, gear='both', fur='tufts', cards=(900, 260), tris=(8300, 2600),
    head=1.30, nose_size=.86, face_k=(1.16, .98, 1.20, 1.18, 1.06, 1.08), eye=(.0560, .0400, .0580), brow=(.066, .015, .024, .040), ear_tuft=.016, eye_r=.0208, eye_yaw=.38, eye_open=(.98, .74, -.05), lids=(0, 0), tongue=(.026, .080, .62),
    at=dict(bone=1.20, paw_r=1.42, keel=(-.215, .235), tuck=(-.128, -.175), chest=.168, loin=.146, hips=.160, wither=(.218, .225), neck=(0, .306, .550), neck_r=(.152, .124), shoulder=(.126, -.030, .420)))

def locks():              # the coat drawn as a few large locks: they carry the outline and catch the light
    s = []; ex, _, ez = SM['elbow']; hx = SM['hip'][0]; lo, up_ = np.array([0, .020, .360]), NECK; ax = (up_ - lo) / np.linalg.norm(up_ - lo); fr = np.array([0, -ax[2], ax[1]])
    for u, angs, L, r in ((-.02, (0, 34), .20, .050), (.34, (16, 52, 88), .27, .054), (.70, (0, 34, 70, 108, 146), .27, .050), (.96, (40, 78), .19, .038)):       # the ruff, from the chest up, laid like tiles
        for a_ in angs: a = math.radians(a_); o_ = fr * math.cos(a) + np.array([math.sin(a), 0, 0]); s += flow('neck' if u > .3 else 'body', lo + (up_ - lo) * u, o_, -ax * .8 + np.array([.10 * math.sin(a), -.5, -.35 * math.sin(a)]), L * (1 - .25 * (a_ > 90)) * (1 + .16 * math.sin(a_ * 2.3 + u * 9)), r * (1 - .2 * (a_ > 90)), .026 - .016 * (a_ > 80), (0, 0, -.7), k=.013)
    for z, L in ((.26, .16), (.13, .17), (.00, .16), (-.12, .13)):       # belly fringe, swept back
        for a_, y in ((38, .0), (78, 0)): a = math.radians(a_); s += flow('body', (0, -.08, z + (a_ < 50) * .05), (math.cos(a), -math.sin(a), 0), (0, -.35, -1), L, .032, .020, (0, -.3, 0))
    for y, L in ((.03, .25), (-.10, .23), (-.21, .17)):       # breeches
        for a_ in (5, 48): a = math.radians(a_); s += flow('hu', (hx, y - (a_ > 20) * .05, -.34), (math.sin(a), 0, -math.cos(a)), (0, -1, -.25), L, .044, .040, (0, 0, .5), .5)
    for y in (-.20, -.28, -.36): s += flow('fl', (ex, y, ez), (.12, 0, -1), (0, -1, -.45), .14, .022, .022, (0, -.2, 0), .3)       # feathers of the foreleg
    for i in range(5):       # plume
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]])
        for a_, q_ in ((6, .5), (66, .1), (104, .6)): a = math.radians(a_); s += flow(f'tail{i}', tail_pts[i] * (1 - q_) + tail_pts[i + 1] * q_, dn * math.cos(a) + np.array([math.sin(a), 0, 0]), d + dn * .25, .22, .034, .036 - .024 * (a_ > 90), dn * .2 + d * .6, .4, .008)
    for y, z in ((-.030, -.030), (-.070, .000)): s += flow('head', H(0, y, z), (1, -.35, 0), (.05, -1, -.75), .12, .018, .010)       # cheeks
    return s

def extra():              # what the long coat adds to the body: a ruff from cheek to chest, belly fringe, breeches, feathers behind the forelegs, the plume of the tail
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; s = [
        C('neck', (0, .120, .270), (0, .262, .450), .156, .138, .12), E('neck', (0, .085, .470), (.140, .190, .122), .45, .08), E('body', (0, -.070, .470), (.112, .165, .092), .20, .08), E('body', (0, -.165, .405), (.062, .080, .072), .2, .09),
        E('head', H(0, .017, .085), (.032, .036, .085), .10, .035),                                      # a rounded bridge
        E('head', H(.066, -.056, -.052), (.050, .066, .060), .2, .05), E('head', H(0, -.080, -.050), (.080, .060, .080), 0, .06),                                      # hair of the cheeks and throat, running into the ruff
        E('body', (.062, .040, .300), (.112, .165, .185), 0, .10),                                                                                                       # wide shoulders under the mane
        E('body', (0, -.180, .130), (.100, .078, .230), .08, .08), E('body', (0, -.140, -.060), (.092, .086, .200), -.14, .08),
        E('body', (0, .090, -.330), (.150, .100, .120), .3, .06), E('hu', (hx + .022, -.050, -.385), (.092, .170, .100), -.10, .06), E('hu', (hx + .030, -.190, -.395), (.058, .110, .074), .10, .05), E('hl', (hx + .026, -.290, -.392), (.028, .070, .040), .15, .05),     # rounded rump and breeches
        E('fl', (ex - .002, -.300, .250), (.018, .125, .030), .10, .04), E('fl', (ex + .010, -.268, .280), (.044, .090, .052), .1, .03), E('hm', (HO[0], g + .185, HO[2] - .012), (.022, .060, .026), .05, .018)]
    for i, h in enumerate((.030, .056, .074, .076, .054)):      # the plume: full from behind, longest under its middle
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); w0 = (.038, .058, .072, .064, .040)[i]
        s += [C(f'tail{i}', tail_pts[i] + dn * h * .45, tail_pts[i + 1] + dn * h * .5, w0, w0, .04), C(f'tail{i}', tail_pts[i] + dn * h, tail_pts[i + 1] + dn * h * 1.1, w0 * .62, w0 * .62, .04)]
    s.append(C('tail4', tail_pts[5] + dn * .020, tail_pts[5] + d * .095 + dn * .012, .040, .008, .03))
    return s

PALE = dict(golden='#c79f66 #e2c08a #f0d8ac #f8e8c8 #fdf4e0', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#8f5a24 #b0732f #c98f45 #dda85f #efca92', muzzle=.10, ears=(.90, .80, .68), eyes=(('#4f260f', '#cf8233'),) * 2, dark='#2a1610', lid='#cf9f60', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.93, .86, .78), eyes=(('#4f260f', '#cf8233'),) * 2, dark='#2a120c', lid='#b8744a', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.93, .86, .78), eyes=(('#4f260f', '#cf8233'),) * 2, dark='#2e1c16', lid='#dcb478', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.95 * c.feather * (1 - .75 * sel(c.w, 'tail') * sm(c.N[:, 1], -.1, .5)) * c.body * (1 - .45 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .55 * c.body * sm(-c.N[:, 1], -.1, .8) + .45 * c.trunk * sm(c.N[:, 2], .25, .85) * sm(-c.P[:, 1], -.20, -.02), 0, .92))]
