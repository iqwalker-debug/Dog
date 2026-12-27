# Border collie mix and blue merle aussie: one lean, feathered body, two paints
SPEC = dict(coat='long', W=.92, g=-.64, sn=.165, fl=.07, tail=(5, .10, -.55, -.12), tr=(.042, .036), ear='tipped', ear_size=(.205, .056, .27), fringe=.7, eye_big=1.08, gear='', tris=(14000, 3400))

def extra():
    EAR[:] = (.092, .122, -.035)                                                               # half-tipped ears stand on the skull, not beside it
    plume = [C(f'tail{i}', tail_pts[i] + (0, -.030 * k, 0), tail_pts[i + 1] + (0, -.034 * k, 0), .036 * k, .036 * k, .03) for i, k in ((1, .9), (2, 1.25), (3, 1.3), (4, .95))]
    return plume + [
        E('neck', (0, .13, .545), (.128, .165, .095), .45, .07),                               # bib, full in front so the nape stays slim
        E('body', (0, -.03, .515), (.075, .135, .070), .15, .06),
        E('head', H(.050, .040, .056), (.052, .050, .050), 0, .04),                            # the narrow face carries its eyes
        E('head', H(.082, -.045, -.030), (.048, .078, .052), 0, .04)]                          # cheek tufts

def jaws():
    J['tongue'] += (0, .074, .019)                                                             # lifted, so it rolls over the front lip of this short jaw, not out underneath
    return [C('jaw', H(0, -.080, .02), H(0, -.086, SN * .8 + .045), .054, .046, .03), E('jaw', H(0, -.088, 0), (.066, .040, .062), 0, .04)]

def grooves():
    return [E(None, (0, .545, .42), (.20, .115, .13), 0, .06),                                 # nape: the head lifts clear of the neck
            E(None, (0, -.262, -.12), (.095, .165, .14), 0, .06)]                              # tucked-up flank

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
    up = (P[:, 1] - .115) * .811 + (P[:, 2] - .42) * .585 + jig * .6                           # how far up the neck
    collar = trunk * soft(up - (.095 if aus else .075), .012) * soft(P[:, 2] - .28, .02)
    bib = trunk * soft(P[:, 2] - .42 + jig * 1.4 - .55 * np.maximum(0, P[:, 1] - .18), .02) * soft(.40 - P[:, 1])
    fore = c.legs(.24 if aus else .33) * (P[:, 2] > .1)
    tip = c.tail * soft(c.tip + .45 * sel(c.w, 'tail3') - .3 + jig * 3, .08)
    white = ('white', np.maximum.reduce([c.muzzle(.115), c.pid == 1, c.blaze(.017, .20), collar, bib, fore, c.legs(.17), tip]))
    if not aus: return [white]
    Q = P + np.stack([noise(P * 8 + k) - .5 for k in (3, 17, 41)], 1) * .17 + jig[:, None] * .5   # bend space, so no patch is round
    near = np.max([r - np.linalg.norm(Q - (x_, y_, z_), axis=1) for x_, y_, z_, r in PATCHES], 0)
    blot, mist = soft(near, .008) * (1 - head), soft(near + .040 + .10 * (noise(P * 13 + 9) - .5), .012) * (1 - head)   # dark patches in a wider, paler cloud
    side = head * soft(-q[:, 0] - .012) * soft(q[:, 1] - .035 + jig * .3, .012)                # one dark side of the face
    rust = np.maximum(head * soft(.026 - q[:, 1] + jig * .3, .012), c.legs(.33) * .95)
    return [('#5d6474 #69707f #767d8d #868d9b #979eab', mist), (SLATE, np.maximum.reduce([blot, side, c.ear * .9])), (RUST, rust), white]
