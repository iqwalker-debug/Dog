SPEC = dict(coat='long', W=1., g=-.61, sn=.17, fl=.075, tail=(5, .10, -.55, -.12), tr=(.044, .032), ear='flop', ear_size=(.185, .074, .021, .100), fringe=1.15, lift=.018, gear='both', tris=(11000, 2800))

def extra():              # broad skull, deep muzzle, ruff, long feathers on chest, legs, breeches and tail
    y = GROUND; s = [
        E('head', H(0, .046, -.030), (.144, .108, .132), 0, .05), C('head', H(0, -.010, .06), H(0, -.018, .03 + SN), .080, .066, .04),
        C('neck', (0, .05, .43), (0, .28, .58), .168, .138, .08), E('neck', (0, .12, .53), (.135, .17, .11), .4, .07), E('body', (0, -.15, .43), (.090, .150, .095), .1, .06),
        E('hu', (x - .018, -.170, -.345), (.052, .150, .078), -.10, .05), E('fl', (x, -.300, .262), (.022, .125, .042), .05, .03),
        C('fl', (x, ELBOW, .305), (x - .004, y + .115, .338), .053, .035, .03), C('fm', (x - .004, y + .110, .338), (x - .004, y + .052, .352), .035, .037, .02),
        C('hl', (x, KNEE - .01, -.165), (x - .006, y + HOCK, -.318), .062, .032, .03), C('hm', (x - .006, y + HOCK, -.320), (x - .006, y + .052, -.258), .033, .035, .02)]
    for i, h in enumerate((.030, .050, .062, .060, .045)):       # the flag: a deep curtain under the bone that ends in a point
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s.append(C(f'tail{i}', tail_pts[i] + dn * h * .8, tail_pts[i + 1] + dn * h, .040, .040, .03))
        root = tail_pts[i] * .45 + tail_pts[i + 1] * .55 + dn * h; s.append(C(f'tail{i}', root, root + dn * .070 + d * .090, .034, .004, .018))   # drawn tufts, each a wedge that ends in a point
    s.append(C('tail4', tail_pts[5] + dn * .040, tail_pts[5] + d * .075 + dn * .020, .036, .008, .03))
    wedge = lambda b, a, to, r=.042: s.append(C(b, a, tuple(np.add(a, np.multiply(to, 1.35))), r, .004, .020))
    for z in (-.06, .06, .18): wedge('body', (.030, -.245, z), (.010, -.060, -.070))                                                       # belly
    for yy in (-.03, -.12, -.21): wedge('hu', (x - .010, yy, -.395 - .1 * (yy + .03)), (.004, -.085, -.050))                                # breeches
    for yy in (-.235, -.315): wedge('fl', (x, yy, .235), (.002, -.070, -.045), .024)                                                      # behind the foreleg
    for a, to in (((.040, .00, .560), (.004, -.060, .022)), ((.045, -.25, .455), (0, -.060, 0))): wedge('body', a, to, .044)   # chest, above and below the strap
    wedge('head', H(.096, -.055, .015), (.016, -.034, -.030), .036)   # cheek
    return s

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#a5743c #c49153 #dbad70 #eac38a #f6d9ab', muzzle=.10, ears=(.90, .80, .70), dark='#2a1610', lid='#8a5a2c', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.90, .80, .70), dark='#2a120c', lid='#7a3a1c', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.90, .80, .70), dark='#2e1c16', lid='#a07850', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
