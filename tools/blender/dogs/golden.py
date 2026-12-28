# Golden retriever. Breed standard, dog of 58 cm (0.89 units) at the withers: length to height 12:11, chest to the elbow (45 % of the height), skull as long
# as the muzzle, head 23 cm, eyes 2.5 cm wide and 7 cm apart, ears set at eye level and just long enough to cover the eye, tail to the hock.
SPEC = dict(coat='long', sn=.17, tail=(5, .10, -.55, -.12), tr=(.036, .022), ear='flop', ear_size=(.176, .058, .0060, .10), fringe=1., lift=.018, gear='both', tris=(10500, 2800))

def extra():              # what the long coat adds to the body: ruff and apron, belly fringe, breeches, feathers behind the forelegs, the flag of the tail
    ex, _, ez = SM['elbow']; hx, hy, hz = SM['hip']; s = [
        E('neck', (0, .165, .455), (.118, .170, .110), .55, .08), E('body', (0, -.060, .455), (.088, .150, .075), .20, .07),
        E('body', (0, -.165, .130), (.060, .072, .190), .12, .07), E('body', (0, -.105, -.060), (.045, .060, .170), -.22, .07), E('body', (.060, -.165, .330), (.045, .080, .060), 0, .05),
        E('hu', (hx + .008, -.090, -.405), (.050, .155, .062), -.12, .05), E('fl', (ex - .002, -.320, .236), (.016, .125, .036), .06, .025), E('hm', (HO[0], g + .185, HO[2] - .012), (.017, .060, .024), .05, .018)]
    for i, h in enumerate((.022, .042, .052, .048, .030)):
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s.append(C(f'tail{i}', tail_pts[i] + dn * h * .7, tail_pts[i + 1] + dn * h, .026, .026, .03))
    s.append(C('tail4', tail_pts[5] + dn * .020, tail_pts[5] + d * .070 + dn * .010, .026, .006, .03))
    return s

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#c6a473 #dfbe8e #eed7ac #f6e6c6 #fcf1da')
PAINTS = {
    'golden': dict(coat='#a5743c #c49153 #dbad70 #eac38a #f6d9ab', muzzle=.10, ears=(.90, .80, .70), dark='#2a1610', lid='#8a5a2c', gear='#b7e34a'),
    'redGolden': dict(coat='#8a4c31 #aa6642 #c37f56 #d69a70 #eabb96', muzzle=.05, ears=(.90, .80, .70), dark='#2a120c', lid='#7a3a1c', gear='#26272b'),
    'creamGolden': dict(coat='#b98a52 #d3a967 #e6c38a #f1d7a8 #fae9c8', muzzle=.10, ears=(.90, .80, .70), dark='#2e1c16', lid='#a07850', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
