# Border collie and blue merle aussie, 52 cm: one lean, feathered body with a drawn head (see golden.py), two paints
SPEC = dict(ruff=True, flank=.6, coat='long', fur='tufts', back=40, cards=(200, 140, 80, 50), sn=.130, tail=(5, .10, -.55, -.12), tr=(.034, .034), ear='tipped', blade=.046, ear_size=(.196, .060, .24), ear_at=(.060, .076, -.036), wisps=0, lift=.008, gap=.012, clean=True, gear='', tris=(9000, 2600), stop=False,
    head=1.22, nose=.186, nose_size=.76, corner=.060, eye=(.0385, .0260, .0590), planes=1, lip=.0026, smile=(.85, 1.2), cheek=.066, eye_r=.0168, eye_out=-.03, eye_round=.20, eye_yaw=.40, eye_open=(.68, .55, .02), glint=1.3, whisk=0, fuzz=420, lids=(.0042, .0032), tongue=(.024, .046, .62),
    at=dict(g=-.681, bone=1.20, paw_r=1.22, tuck=(-.090, -.175), loin=.078, hips=.156, chest=.144, neck_r=(.114, .088)))

HEAD = [(-.150, .050, -.058, .060, .000, 2, 2), (-.115, .073, -.084, .092, -.006, 2.3, 2.2), (-.075, .083, -.096, .110, -.016, 2.6, 2.2), (-.035, .085, -.097, .115, -.026, 2.7, 2.3), (.005, .082, -.092, .108, -.031, 2.6, 2.4),
    (.030, .069, -.084, .093, -.031, 2.4, 2.5), (.048, .054, -.076, .077, -.029, 2.2, 2.6), (.064, .034, -.069, .062, -.026, 2.1, 2.8), (.084, .022, -.064, .051, -.025, 2, 3), (.110, .017, -.061, .043, -.025, 2, 2.5),
    (.142, .013, -.058, .039, -.025, 2, 2.4), (.168, .007, -.055, .036, -.025, 2.1, 2.4), (.184, -.001, -.049, .028, -.026, 2.1, 2.6), (.191, -.012, -.040, .016, -.027, 2, 2)]
JAW_ = [(-.030, -.046, -.073, .030, -.059, 2.2, 2), (.040, -.044, -.077, .034, -.057, 2.5, 2.2), (.090, -.044, -.072, .026, -.056, 2.6, 2.3), (.130, -.044, -.067, .021, -.055, 2.6, 2.3), (.151, -.045, -.062, .015, -.054, 2.3, 2.2), (.158, -.050, -.057, .008, -.054, 2, 2)]
HEAD = [(z, t, b, w * float(np.interp(z, (-.12, -.04, .05, .10), (1, .87, .88, 1))), *n) for z, t, b, w, *n in HEAD]      # a narrow skull, hardly wider than its muzzle is long
LIP = ((.185, -.0440), (.172, -.0500), (.146, -.0540), (.120, -.0525), (.100, -.0465), (.085, -.0370), (.075, -.0290))
def head(): return [loft('head', HEAD), E('head', H(.036, .053, .038), (.024, .010, .014), .30, .030), E('head', H(.0245, -.030, .152), (.0145, .0145, .0220), .1, .010), E('head', H(.066, -.038, -.016), (.034, .042, .052), 0, .045), E('head', H(.040, .064, -.036), (.044, .030, .034), 0, .04)]      # brow, lips, cheek, and the skull rising into the ears
def grooves(): return [('c', None, np.array(H(0, .0850, -.020)), np.array(H(0, .048, .062)), (.0030, .0050), .020), *hollows(1.0, .004, .75)]

def extra():
    ex, _, ez = SM['elbow']; hx = SM['hip'][0]; s = [
        C('neck', (0, .150, .300), (0, .290, .480), .144, .118, .11), E('neck', (0, .130, .480), (.132, .195, .116), .52, .08), E('body', (0, -.075, .465), (.104, .160, .090), .20, .08),      # mane and shirt front
        E('head', H(0, -.080, -.050), (.074, .052, .074), 0, .06), E('body', (.060, .030, .290), (.082, .155, .175), 0, .10),
        E('body', (0, -.160, .130), (.074, .078, .200), .10, .08), E('body', (0, -.115, -.050), (.062, .074, .175), -.18, .08),
        E('hu', (hx + .012, -.100, -.400), (.064, .180, .078), -.12, .06), E('fl', (ex - .002, -.300, .240), (.016, .110, .024), .08, .04), E('hl', (hx + .022, -.300, -.345), (.024, .068, .038), .15, .05)]
    for i, r in enumerate((.034, .052, .060, .050, .032)): s.append(E(f'tail{i}', (tail_pts[i] + tail_pts[i + 1]) / 2 - (0, r * .25, 0), (r * .8, r, r * 1.2), 0, .05))
    return s + [C('tail4', tail_pts[5], tail_pts[5] + (tail_pts[5] - tail_pts[4]) * 1.2, .026, .004, .03)]

INK = '#131214 #1a191a #242324 #343234 #555254'
RUST = '#8a4219 #a95722 #c4702f #d98c47 #ecac6c'
AMBER = ('#2e150a', '#74401f', '#b67a40')
PAINTS = {
    'collie': dict(coat=INK, shine=('#2a292b', '#66646a'), dark='#100d12', lid='#3a383b', eyes=(AMBER,) * 2),
    'aussie': dict(coat='#5f6570 #777e8b #9197a4 #abb0bb #c7cad2', dark='#14121a', lid='#3a383b', eyes=(AMBER, ('#17406a', '#3a86ba', '#9fd6ec'))),
}
PATCHES = [(.17, .13, .25, .120), (.17, .00, .12, .075), (.15, .15, -.20, .115), (.15, .00, -.33, .080), (-.17, .06, .20, .115), (-.17, .10, -.02, .090), (-.15, .00, -.30, .125), (0, .24, -.06, .070), (0, .08, -.56, .075)]   # x, y, z, radius: they run together

def marks(name, c):       # white blaze, muzzle, collar, shirt front, forelegs, hind feet and tip of the tail; the aussie also has dark patches on blue grey, copper cheeks, brows and legs
    P, N, soft = c.P, c.N, c.soft; x, y, z = c.q.T; ax = np.abs(x); j = c.jig * .22; aus = name == 'aussie'; on = soft(c.hd - .5 + c.jig * 3, .05) * (~c.ear); trunk = (1 - on) * (~c.ear) * (1 - c.tail)       # a drawn edge between head and mane, not a smear
    blaze = on * np.maximum(soft(np.interp(z, [-.030, .00, .05, .075, .095, .115, .140], [.0005, .005, .010, .016, .028, .048, .080]) - ax + j * .5, .003) * soft(z + .030 + j, .006), soft(z - .100 + .028 * sm(-y, .010, .050) + j * .6, .003) * soft(-.004 - y, .004)); chin = on * soft(-.058 - y + j, .004) * soft(z - .02 + j, .003)
    up = (P[:, 1] - .115) * .811 + (P[:, 2] - .42) * .585 + c.jig * .5       # how far up the neck
    ring = trunk * soft(up - .078 + .09 * sm(-N[:, 2], -.2, .7) * (P[:, 1] > .2), .006) * soft(P[:, 2] - .28, .02); px = np.abs(P[:, 0])
    shirt = trunk * soft(P[:, 2] - .43 + c.jig * .8 - .5 * np.maximum(0, P[:, 1] - .18) + .10 * soft(.06 - P[:, 1], .1), .008) * soft(.40 - P[:, 1])
    t = (y - EAR[1] + .03) / SPEC['ear_size'][0]; inner = c.ear * sm(c.G[:, 2], -.1, .3) * soft(EAR[2] + .012 - z, .005) * soft(.62 - t + c.jig, .05) * sm(t, .08, .26); inner = ('#51404a #6d565e #8b7076 #a88b8e #c4aaa9', .95 * inner)      # skin seen through thin hair
    white = ('white', np.maximum.reduce([blaze, chin, c.pid == 1, ring, shirt, c.legs(.30 if not aus else .22) * (P[:, 2] > .1), c.legs(.13), c.tail * soft(sel(c.w, 'tail4') + .5 * sel(c.w, 'tail3') - .45 + c.jig * 2, .06)]))
    rho = eye_rho(c.P); over = on * sm(rho, 1.12, 1.30) * (1 - sm(rho, 1.45, 2.1)) * (.45 + .55 * sm(eye_xy(c.P)[1], -.4, .5)); lid = ('#2c2a2c #373537 #454345 #5a575a #747075', .65 * over)
    if not aus: return [lid, inner, white]
    Q = P + np.stack([noise(P * 8 + k) - .5 for k in (3, 17, 41)], 1) * .15 + c.jig[:, None] * .4   # bend space, so no patch is round
    near = np.max([r - np.linalg.norm(Q - (x_, y_, z_), axis=1) for x_, y_, z_, r in PATCHES], 0); turn_ = np.array([(.64, .48, -.60), (-.77, .40, -.50), (0, .78, .62)]); drops = .5 * noise(Q @ turn_ * 17 + 9) + .5 * noise(Q @ turn_.T * 23 + 4) - .64 + c.jig * .4
    dark = np.maximum(soft(near, .005), soft(drops, .02) * soft(near + .09, .02)) * c.body; side = on * soft(-x - .012 + j) * soft(y - .022 + j, .006)      # one dark side of the face
    u, v = (ax - .040) * .87 - (y - .060) * .50, (ax - .040) * .50 + (y - .060) * .87; brow = on * soft(1 - np.hypot(u / .0120, (v + 9 * u * u) / .0072) + j * 80, .35) * soft(z)
    cheek = on * soft(.004 - y + j * 2.6 + .10 * np.minimum(0, .035 - ax) * (z > .05), .016) * soft(z + .060 + j * 2, .014)      # it fades into the grey hair by hair
    return [('#4a4e58 #5e636e #757b87 #8d929e #a6aab5', soft(near + .035 + c.jig, .006) * c.body), (INK, np.maximum.reduce([dark, side, 1. * c.ear])), (RUST, np.maximum.reduce([brow, cheek, c.legs(.34)])), inner, white]
