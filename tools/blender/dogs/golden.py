# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.17, tail=(5, .10, -.55, -.12), tr=(.036, .022), ear='flop', ear_size=(.180, .060, .0075, .10), fringe=1., lift=.018, gear='both', tris=(8300, 2600), head=.96,
    at=dict(bone=1.14, paw_r=1.10, tuck=(-.095, -.175), loin=.120, hips=.142, neck_r=(.116, .084)))

def extra():              # what the long coat adds to the body: ruff and apron, belly fringe, breeches, feathers behind the forelegs, the flag of the tail
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; s = [
        C('neck', (0, .150, .300), (0, .300, .505), .138, .106, .10), E('neck', (0, .150, .465), (.140, .185, .118), .55, .08), E('body', (0, -.070, .462), (.104, .165, .088), .20, .07), E('body', (0, -.190, .400), (.058, .085, .070), .2, .06),
        E('body', (0, -.170, .150), (.072, .078, .200), .10, .07), E('body', (0, -.125, -.050), (.058, .075, .180), -.16, .07),
        E('hu', (hx + .012, -.085, -.402), (.060, .175, .078), -.12, .05), E('hu', (hx + .024, -.245, -.350), (.032, .085, .050), .45, .04), E('fl', (ex - .002, -.320, .236), (.019, .140, .046), .06, .025), E('hm', (HO[0], g + .185, HO[2] - .012), (.019, .065, .028), .05, .018)]
    for i, h in enumerate((.026, .054, .070, .066, .040)):
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s += [C(f'tail{i}', tail_pts[i] + dn * h * .75, tail_pts[i + 1] + dn * h, .024, .024, .03), C(f'tail{i}', tail_pts[i] + dn * h * .3, tail_pts[i + 1] + dn * h * .4, .030, .030, .03)]
    s.append(C('tail4', tail_pts[5] + dn * .024, tail_pts[5] + d * .085 + dn * .012, .030, .006, .03))
    return s

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#a5743c #c49153 #dbad70 #eac38a #f6d9ab', muzzle=.10, ears=(.80, .66, .52), dark='#2a1610', lid='#cf9f60', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.80, .66, .52), dark='#2a120c', lid='#b8744a', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.80, .66, .52), dark='#2e1c16', lid='#dcb478', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
