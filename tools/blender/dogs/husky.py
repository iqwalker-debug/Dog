# Siberian husky, 56 cm: light and leggy, a wedge of a head with almond eyes, thick ears set close and high, a full ruff, the tail a brush over the back
SPEC = dict(hose=.5, flank=.5, blade=.048, fold=1, bob=.55, coat='long', fur='tufts', back=40, cards=(170, 150, 64, 40), sn=.130, tail=(5, .105, .95, .58), tr=(.040, .046), ear='erect', ear_size=(.118, .042, .075), ear_at=(.056, .070, -.030), wisps=0, lift=.010, gap=.012, clean=True, gear='collar', tris=(9000, 2600), stop=False,
    head=1.28, nose=.1675, nose_size=.90, corner=.060, eye=(.0440, .0330, .0590), eye_r=.0205, eye_out=-.03, eye_round=.45, eye_yaw=.40, eye_open=(.66, .50, .10), iris=.88, glint=1.25, whisk=0, fuzz=420, lids=(.0042, .0032), tongue=(.027, .054, .62),
    at=dict(g=-.633, bone=1.20, paw_r=1.20, chest=.152, tuck=(-.100, -.150), loin=.081, hips=.160, neck=(0, .335, .545), neck_r=(.120, .096), croup=(.196, -.260), rump=(.070, -.405), stern=(-.045, .480), tail=(0, .150, -.385), hip=(.080, .055, -.295), knee=(.122, -.170, -.200), hock=(.106, -.386, -.392), hpaw=(.106, 0, -.340)))

HEAD = [(-.150, .054, -.060, .062, .000, 2, 2), (-.115, .076, -.086, .096, -.008, 2.2, 2.2), (-.075, .086, -.098, .118, -.022, 2.3, 2.2), (-.035, .088, -.100, .124, -.034, 2.3, 2.3), (.005, .085, -.096, .117, -.036, 2.3, 2.4),
    (.030, .078, -.088, .102, -.035, 2.3, 2.5), (.048, .066, -.080, .085, -.032, 2.2, 2.6), (.064, .049, -.073, .069, -.029, 2.1, 2.8), (.082, .035, -.068, .058, -.027, 2, 3), (.105, .028, -.065, .050, -.026, 2, 2.5),
    (.135, .021, -.062, .046, -.026, 2, 2.4), (.160, .013, -.059, .042, -.026, 2.1, 2.4), (.177, .002, -.052, .033, -.027, 2.1, 2.6), (.185, -.011, -.042, .019, -.028, 2, 2)]
JAW_ = [(-.030, -.046, -.074, .032, -.060, 2.2, 2), (.040, -.044, -.079, .037, -.058, 2.5, 2.2), (.090, -.044, -.075, .030, -.057, 2.6, 2.3), (.125, -.045, -.071, .025, -.056, 2.6, 2.3), (.145, -.047, -.066, .018, -.056, 2.3, 2.2), (.152, -.052, -.060, .009, -.056, 2, 2)]
LIP = ((.179, -.0465), (.166, -.0535), (.140, -.0578), (.116, -.0560), (.097, -.0500), (.082, -.0400), (.072, -.0310))
HEAD = [(z, t, b, w * float(np.interp(z, (-.12, -.04, .05, .10, .18), (1, .94, .90, .94, .92))), *n) for z, t, b, w, *n in HEAD]      # a wedge: the lines run from the cheeks to the nose
HEAD, JAW_ = ([(z if z < .06 else .06 + (z - .06) * .88, *r) for z, *r in k] for k in (HEAD, JAW_)); LIP = tuple((.06 + (z - .06) * .88, y) for z, y in LIP)      # a shorter muzzle
def head(): return [loft('head', HEAD), E('head', H(.036, .064, .040), (.026, .010, .014), .22, .036), E('head', H(.080, -.034, -.022), (.040, .044, .054), 0, .05), E('head', H(.036, .066, -.040), (.052, .034, .034), 0, .04)]      # brow, cheek ruff, and the skull rising into the ears

def extra():
    hx = SM['hip'][0]; s = [
        C('neck', (0, .130, .270), (0, .270, .440), .150, .134, .12), E('neck', (0, .105, .455), (.136, .195, .124), .50, .08), E('body', (0, -.070, .450), (.110, .160, .094), .20, .08),      # the ruff
        E('head', H(0, -.080, -.050), (.078, .054, .076), 0, .06), E('body', (.060, .030, .290), (.086, .160, .180), 0, .10),
        E('body', (0, -.140, .140), (.086, .078, .210), .08, .08), E('body', (0, -.105, -.040), (.076, .076, .180), -.16, .08), E('hu', (hx + .014, -.070, -.350), (.070, .165, .078), -.10, .06), E('hl', (hx + .022, -.270, -.300), (.026, .070, .038), .15, .05)]
    for i, r in enumerate((.050, .070, .080, .076, .056)): s.append(E(f'tail{i}', (tail_pts[i] + tail_pts[i + 1]) / 2, (r, r, r * 1.1), 0, .05))
    return s + [C('tail4', tail_pts[-1], tail_pts[-1] + (tail_pts[-1] - tail_pts[-2]) * .9, .046, .008, .03)]

SLATE = '#201f21 #2b2a2c #3a393b #504e52 #706e73'
PAINTS = {'husky': dict(coat=SLATE, dark='#12101a', lid='#f0edea', gear='#2aa6a0', eyes=(('#17406a', '#3a86ba', '#9fd6ec'),) * 2)}

def marks(name, c):       # white below, on the legs, the mask, under the tail; a dark cap with a peak between the brows
    q, P, N, jig, soft = c.q, c.P, c.N, c.jig, c.soft; ax = np.abs(q[:, 0]); z = q[:, 2]
    low = c.trunk * np.maximum(soft(-.045 - P[:, 1] - jig * .5 + .12 * sm(P[:, 2], .15, .42) - .11 * sm(-P[:, 2], .02, .20) * sm(np.abs(P[:, 0]), .08, .13), .010), soft(-.215 - c.z, .02) * soft(.03 - c.y, .02) * soft(.10 - np.abs(P[:, 0]), .02))
    cap = np.interp(ax, [0, .010, .020, .036, .056, .076, .100, .130], [.030, .034, .052, .074, .070, .046, .012, -.016])
    face = ~c.ear * soft(z + .100 + jig * .4, .008) * soft(cap - q[:, 1] + jig * .20, .004)
    chest = c.trunk * soft(P[:, 2] - .36 + jig * .4 + .25 * np.minimum(0, .12 - P[:, 1])) * soft(.27 - P[:, 1] - jig * .4)
    bridge = c.hd * soft(.0085 * (1 - sm(z, .06, .12)) + .0015 - ax, .0025) * (1 - sm(z, .10, .13)) * (N[:, 1] > .2)
    L, wd, lean = SPEC['ear_size']; t = np.clip((q[:, 1] - EAR[1] + .03) / L, 0, 1)
    inner = c.ear * sm(N[:, 2], .0, .3) * soft(wd * (1 - t ** 1.7) ** .8 * .62 - np.abs(ax - EAR[0] - lean * L * t) + jig * .2, .005) * sm(t, .16, .30)      # dark rims
    under = c.tail * soft((P[:, 2] + .285) + jig * 2, .02)
    out_ = sm(N[:, 0] * np.sign(P[:, 0]), -.1, .5) * (P[:, 2] < 0); fore = sm(P[:, 2], -.27, -.17); up_ = .37 - out_ * (.20 - .15 * fore); hip_ = c.trunk * (P[:, 2] < 0)      # behind, the dark of the thigh runs down the outside of the shin to the hock; white climbs the inside and the front of the knee
    legs = np.where(P[:, 2] < 0, hip_ * soft(g + up_ + jig * 2.2 - P[:, 1], .022), c.legs(.33)); veil = hip_ * out_ * soft(P[:, 1] - g - up_ + .02, .03) * soft(g + up_ + .13 + jig * 2 - P[:, 1], .05)
    return [('#4c4a4e #656367 #838186 #a3a1a6 #c0bec3', .65 * veil), ('white', np.maximum.reduce([low * (1 - out_ * sm(-P[:, 2] + jig * 2.5 + .5 * (P[:, 1] + .20), .08, .20)), legs, chest, face * (1 - bridge), under])), ('#a98790 #c3a0a4 #d9bcbb #e8d3cd #f2e3dc', inner)]
