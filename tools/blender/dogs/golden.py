SPEC = dict(coat='long', W=1., g=-.61, sn=.17, fl=.075, tail=(5, .10, -.55, -.12), tr=(.044, .032), ear='flop', ear_size=(.185, .074, .021, .100), fringe=1.15, lift=.018, gear='both', tris=(14000, 3400))

def extra():              # broad skull, deep muzzle, ruff, long feathers on chest, legs, breeches and tail
    y = GROUND; s = [
        E('head', H(0, .046, -.030), (.144, .106, .132), .10, .05), C('head', H(0, -.010, .06), H(0, -.018, .03 + SN), .080, .066, .04),
        C('neck', (0, .05, .43), (0, .28, .58), .168, .138, .08), E('neck', (0, .12, .53), (.135, .17, .11), .4, .07), E('body', (0, -.15, .43), (.090, .150, .095), .1, .06),
        E('hu', (x - .018, -.170, -.345), (.052, .150, .078), -.10, .05), E('fl', (x, -.300, .262), (.022, .125, .042), .05, .03),
        C('fl', (x, ELBOW, .305), (x - .004, y + .115, .338), .058, .040, .03), C('fm', (x - .004, y + .110, .338), (x - .004, y + .052, .352), .040, .040, .02),
        C('hl', (x, KNEE - .01, -.165), (x - .006, y + HOCK, -.318), .066, .036, .03), C('hm', (x - .006, y + HOCK, -.320), (x - .006, y + .052, -.258), .037, .038, .02)]
    for i, h in enumerate((.030, .050, .062, .060, .045)):       # the flag: a deep curtain under the bone that ends in a point
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s.append(C(f'tail{i}', tail_pts[i] + dn * h * .8, tail_pts[i + 1] + dn * h, .040, .040, .03))
        root = tail_pts[i] * .45 + tail_pts[i + 1] * .55 + dn * h; s.append(C(f'tail{i}', root, root + dn * .058 + d * .070, .030, .004, .018))   # drawn tufts, each a wedge that ends in a point
    s.append(C('tail4', tail_pts[5] + dn * .040, tail_pts[5] + d * .075 + dn * .020, .036, .008, .03))
    wedge = lambda b, a, to, r=.034: s.append(C(b, a, tuple(np.add(a, to)), r, .004, .022))
    for z in (-.06, .06, .18): wedge('body', (.030, -.245, z), (.010, -.060, -.070))                                                       # belly
    for yy in (-.03, -.12, -.21): wedge('hu', (x - .010, yy, -.395 - .1 * (yy + .03)), (.004, -.085, -.050))                                # breeches
    for yy in (-.235, -.315): wedge('fl', (x, yy, .235), (.002, -.070, -.045), .024)                                                      # behind the foreleg
    for a, to in (((.035, -.02, .565), (.005, -.075, .030)), ((.055, -.13, .515), (0, -.080, .015)), ((.020, -.24, .47), (0, -.075, .005))): wedge('body', a, to, .040)   # chest
    for a, to in ((H(.105, -.050, -.02), (.035, -.055, -.045)), (H(.095, -.095, -.035), (.028, -.060, -.040))): wedge('head', a, to, .032)      # cheek
    return s

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#cdae80 #e4c99c #f2dfb9 #f9ecd0 #fef7e6')
PAINTS = {
    'golden': dict(coat='#98602a #bc7f3b #d59a51 #e6b26a #f5cf94', muzzle=.10, ears=(.90, .80, .70), dark='#2a1610', lid='#8a5a2c', gear='#b7e34a'),
    'redGolden': dict(coat='#7c391d #a05127 #be6b37 #d1854c #e8a870', muzzle=.05, ears=(.90, .80, .70), dark='#2a120c', lid='#7a3a1c', gear='#26272b'),
    'creamGolden': dict(coat='#c0955f #dab47c #ebcc99 #f5dfb6 #fdf1d6', muzzle=.10, ears=(.90, .80, .70), dark='#2e1c16', lid='#a07850', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
