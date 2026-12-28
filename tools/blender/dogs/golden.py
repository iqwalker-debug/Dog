# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.156, tail=(5, .10, -.55, -.12), tr=(.036, .022), ear='flop', ear_size=(.165, .058, .0075, .10), ear_at=(.092, .078, -.034), lift=.008, wisps=60, gear='both', tris=(8300, 2600), head=1.0, nose_size=.88,
    face_k=(1.12, 1.05, 1.13, 1.10, 1.06, 1.06), eye=(.0610, .0400, .0560), eye_r=.0202, eye_open=(.70, .50, .08), lids=(.0042, .0032), tongue=(.026, .086, .78),
    at=dict(bone=1.40, paw_r=1.24, keel=(-.215, .235), tuck=(-.128, -.175), chest=.166, loin=.136, hips=.150, neck_r=(.138, .100)))

def extra():              # what the long coat adds to the body: ruff and bib, belly fringe, trousers, feathers behind the forelegs, the flag of the tail; each ends in soft hanging locks
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; lock = lambda b, a, d, r=.034, k=.030: C(b, a, tuple(np.add(a, np.multiply(d, .75 + .6 * abs(math.sin(a[1] * 47 + a[2] * 31 + a[0] * 90))))), r, .011, k); s = [
        C('neck', (0, .150, .290), (0, .300, .500), .156, .126, .10), E('neck', (0, .150, .470), (.158, .190, .124), .55, .08), E('body', (0, -.070, .470), (.118, .170, .092), .20, .07), E('body', (0, -.200, .400), (.070, .090, .080), .2, .06),
        E('body', (0, -.185, .140), (.088, .078, .210), .08, .07), E('body', (0, -.150, -.060), (.076, .078, .180), -.12, .07),
        E('hu', (hx + .014, -.085, -.402), (.068, .180, .086), -.12, .05), E('hu', (hx + .026, -.250, -.352), (.040, .090, .058), .45, .04), E('fl', (ex - .002, -.320, .226), (.024, .145, .050), .06, .025), E('hm', (HO[0], g + .185, HO[2] - .014), (.024, .068, .032), .05, .018)]
    for y_, z_, xs in ((.060, .560, (.025, .080)), (-.030, .552, (.000, .055, .100)), (-.115, .535, (.028, .080)), (-.200, .470, (.000, .050))):       # bib, laid like tiles
        s += [lock('body' if y_ < 0 else 'neck', (x_, y_, z_ - 1.6 * x_ * x_ / .1 - .034), (.004, -.070, .006), .040) for x_ in xs]
    s += [lock('body', (x_, -.236 + .10 * max(0, .02 - z_), z_), (.002, -.052, -.074), .040) for x_, z_ in ((.03, .24), (.045, .16), (.02, .09), (.045, .02), (.02, -.05), (.04, -.12))]
    s += [lock('hu', (hx + dx_, y_, z_), (.004, -.095, -.034), .040) for dx_, y_, z_ in ((-.015, .00, -.440), (.030, -.04, -.430), (-.010, -.09, -.450), (.030, -.14, -.430), (.000, -.20, -.415))]
    s += [lock('fl', (ex, y_, z_), (.002, -.066, -.028), .026, .022) for y_, z_ in ((-.225, .195), (-.295, .195), (-.365, .205), (-.430, .225))]
    for i, h in enumerate((.034, .066, .086, .082, .052)):
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s += [C(f'tail{i}', tail_pts[i] + dn * h * .75, tail_pts[i + 1] + dn * h, .025, .025, .03), C(f'tail{i}', tail_pts[i] + dn * h * .3, tail_pts[i + 1] + dn * h * .4, .034, .034, .03)]
        s += [lock(f'tail{i}', tuple(tail_pts[i] * (1 - q_) + tail_pts[i + 1] * q_ + dn * h * .85), tuple(dn * .050 + d * .110), .034, .024) for q_ in (.3, .9)]
    s.append(C('tail4', tail_pts[5] + dn * .024, tail_pts[5] + d * .095 + dn * .012, .034, .005, .03))
    return s

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#a5743c #c49153 #dbad70 #eac38a #f6d9ab', muzzle=.10, ears=(.86, .73, .60), dark='#2a1610', lid='#cf9f60', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.86, .73, .60), dark='#2a120c', lid='#b8744a', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.86, .73, .60), dark='#2e1c16', lid='#dcb478', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
