# Border collie mix and blue merle aussie: one lean, feathered body, two paints
# Border collie mix and blue merle aussie, 52 cm: one lean, feathered body, two paints
SPEC = dict(coat='long', sn=.161, tail=(5, .10, -.55, -.12), tr=(.034, .022), ear='tipped', ear_size=(.176, .060, .06), ear_at=(.064, .080, -.036), fringe=.8, wisps=0, gear='', tris=(8600, 2600), head=.98,
    face_k=(.96, 1, .90, .97, .94, .86), at=dict(g=-.681, bone=1.16, paw_r=1.10, tuck=(-.080, -.175), loin=.112, hips=.130, chest=.142, neck_r=(.112, .080)))

def extra():
    ex, _, ez = SM['elbow']; hx = SM['hip'][0]; s = [
        C('neck', (0, .150, .300), (0, .300, .500), .138, .106, .10), E('neck', (0, .140, .480), (.132, .195, .112), .55, .08), E('body', (0, -.080, .470), (.092, .165, .080), .20, .07),   # mane and bib
        E('body', (0, -.170, .130), (.060, .075, .200), .10, .07), E('body', (0, -.115, -.050), (.050, .070, .170), -.18, .07),
        E('hu', (hx + .010, -.100, -.408), (.056, .180, .072), -.12, .05), E('fl', (ex - .002, -.300, .244), (.017, .115, .032), .06, .025), E('head', H(.074, -.040, -.040), (.034, .062, .040), 0, .04)] + fringe_locks(.9, .4, 1, .9)
    for i, h in enumerate((.026, .050, .062, .056, .034)):
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); dn = np.array([0, d[2], -d[1]]); s += [C(f'tail{i}', tail_pts[i] + dn * h * .75, tail_pts[i + 1] + dn * h, .026, .026, .03), C(f'tail{i}', tail_pts[i] + dn * h * .3, tail_pts[i + 1] + dn * h * .4, .032, .032, .03)]
    return s + [C('tail4', tail_pts[5] + dn * .022, tail_pts[5] + d * .085 + dn * .012, .032, .006, .03)]

PAINTS = {
    'collie': dict(coat='black', dark='#0a090b', lid='#1d1a1d'),
    'aussie': dict(coat='#747c8c #868e9e #979fae #a8afbc #bcc2cd', dark='#121013', lid='#4d515d', eyes=(BROWN, BLUE)),
}
RUST = '#7a3f20 #97542c #b0683a #c37c4b #d69465'
SLATE = '#3b3e4a #434653 #4b4e5c #555967 #626675'     # not darker: the light turns near-black coats into sheen
PATCHES = [(.17, .13, .25, .125), (.17, .00, .15, .085), (.15, .15, -.22, .120), (.15, .00, -.33, .080), (-.17, .06, .20, .120), (-.17, .10, .04, .095), (-.15, .00, -.30, .130), (0, .24, -.10, .080), (0, .08, -.56, .075)]   # x, y, z, radius: they run together

def marks(name, c):
    P, q, jig, soft = c.P, c.q, c.jig, c.soft; aus = name == 'aussie'
    head = soft(c.hd - .5 + jig * 5, .10); trunk = (1 - head) * (~c.ear) * (1 - c.tail)       # a drawn edge where head meets collar, not a smear
    up = (P[:, 1] - .115) * .811 + (P[:, 2] - .42) * .585 + jig * .6 + (noise(P * 7 + 5) - .5) * .30 + (noise(P * 19 + 2) - .5) * .07      # how far up the neck, with a ragged edge
    collar = trunk * soft(up - (.095 if aus else .075), .012) * soft(P[:, 2] - .28, .02)
    bib = trunk * soft(P[:, 2] - .42 + jig * 1.4 - .55 * np.maximum(0, P[:, 1] - .18), .02) * soft(.40 - P[:, 1])
    fore = c.legs(.24 if aus else .33) * (P[:, 2] > .1)
    tip = c.tail * soft(c.tip + .45 * sel(c.w, 'tail3') - .3 + jig * 3, .08)
    white = ('white', np.maximum.reduce([c.muzzle(.115), c.pid == 1, c.blaze(.017, .20), c.hd * soft(.014 + .040 * sm(q[:, 2], .055, .125) + jig * .4 - np.abs(q[:, 0]), .005) * sm(q[:, 2], .04, .07), collar, bib, fore, c.legs(.17), tip]))
    if not aus: return [white]
    Q = P + np.stack([noise(P * 8 + k) - .5 for k in (3, 17, 41)], 1) * .17 + jig[:, None] * .5   # bend space, so no patch is round
    near = np.max([r - np.linalg.norm(Q - (x_, y_, z_), axis=1) for x_, y_, z_, r in PATCHES], 0)
    blot, mist = soft(near, .008) * (1 - head), soft(near + .040 + .10 * (noise(P * 13 + 9) - .5), .012) * (1 - head)   # dark patches in a wider, paler cloud
    side = head * soft(-q[:, 0] - .012) * soft(q[:, 1] - .035 + jig * .3, .012)                # one dark side of the face
    rust = np.maximum(head * soft(.026 - q[:, 1] + jig * .3, .012), c.legs(.33) * .95)
    return [('#5d6474 #69707f #767d8d #868d9b #979eab', mist), (SLATE, np.maximum.reduce([blot, side, c.ear * .9])), (RUST, rust), white]
