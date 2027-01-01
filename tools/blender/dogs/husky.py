# Siberian husky, 56 cm: light and leggy, a wedge of a head with almond eyes, thick ears set close and high, a full ruff, the tail a brush over the back
SPEC = dict(hose=.5, flank=.5, blade=.048, fold=1, bob=.55, coat='long', fur='tufts', back=40, cards=(170, 150, 64, 40), sn=.130, tail=(5, .105, .95, .58), tr=(.040, .046), ear='erect', ear_size=(.118, .042, .075), ear_at=(.056, .070, -.030), wisps=0, lift=.010, gap=.012, clean=True, gear='collar', tris=(9000, 2600), stop=False,
    head=1.28, nose=.1655, nose_size=.78, corner=.055, planes=1.1, lip=.0028, smile=(.85, 1.2), cheek=.070, eye=(.0395, .0250, .0580), eye_r=.0174, eye_out=-.03, eye_round=.15, eye_yaw=.40, eye_open=(.66, .50, .10), iris=.88, glint=1.25, whisk=0, fuzz=420, lids=(.0038, .0030), tongue=(.035, .052, .60),
    at=dict(g=-.633, bone=1.20, paw_r=1.20, chest=.152, tuck=(-.100, -.150), loin=.081, hips=.160, neck=(0, .335, .545), neck_r=(.120, .096), croup=(.196, -.260), rump=(.070, -.405), stern=(-.045, .480), tail=(0, .150, -.385), hip=(.080, .055, -.295), knee=(.122, -.170, -.200), hock=(.106, -.386, -.392), hpaw=(.106, 0, -.340)))

HEAD = [(-.150, .050, -.060, .062, .000, 2, 2), (-.115, .074, -.086, .094, -.008, 2.2, 2.2), (-.075, .085, -.098, .111, -.020, 2.3, 2.2), (-.035, .087, -.100, .114, -.030, 2.3, 2.3), (.005, .081, -.095, .106, -.032, 2.3, 2.4),
    (.028, .070, -.087, .091, -.031, 2.3, 2.5), (.046, .055, -.079, .074, -.030, 2.2, 2.6), (.060, .038, -.072, .060, -.030, 2.2, 2.8), (.076, .024, -.067, .051, -.032, 2.2, 2.9), (.100, .016, -.065, .045, -.034, 2.3, 2.7),
    (.135, .012, -.062, .041, -.035, 2.3, 2.6), (.160, .008, -.057, .037, -.033, 2.3, 2.5), (.177, -.001, -.049, .029, -.031, 2.2, 2.4), (.185, -.012, -.040, .016, -.029, 2.1, 2.1)]
JAW_ = [(-.030, -.046, -.074, .032, -.060, 2.2, 2), (.040, -.044, -.079, .036, -.058, 2.5, 2.2), (.090, -.046, -.076, .029, -.059, 2.6, 2.3), (.125, -.047, -.072, .024, -.058, 2.6, 2.3), (.147, -.049, -.067, .017, -.058, 2.3, 2.2), (.155, -.054, -.061, .009, -.058, 2, 2)]
LIP = ((.181, -.0465), (.168, -.0535), (.140, -.0585), (.114, -.0575), (.094, -.0510), (.079, -.0410), (.068, -.0315))
HEAD, JAW_ = ([(z if z < .06 else .06 + (z - .06) * .88, *r) for z, *r in k] for k in (HEAD, JAW_)); LIP = tuple((.06 + (z - .06) * .88, y) for z, y in LIP)      # a shorter muzzle
def head(): return [loft('head', HEAD), E('head', H(.036, .050, .038), (.024, .010, .015), .22, .032), E('head', H(.072, -.018, .010), (.022, .020, .044), .12, .026), E('head', H(.0255, -.034, .140), (.0165, .0155, .0220), .1, .009), E('head', H(.080, -.034, -.022), (.036, .042, .054), 0, .05), E('head', H(.036, .066, -.040), (.052, .034, .034), 0, .04)]      # brow, the arch under the eye, whisker pad, cheek ruff, and the skull rising into the ears
def grooves(): return [('c', None, np.array(H(0, .0880, -.020)), np.array(H(0, .050, .062)), (.0030, .0050), .020), ('c', None, np.array(H(0, -.040, .170)), np.array(H(0, -.066, .136)), (.0040, .0065), .013), *hollows(1.13, -.012, .75)]
def bare(q): return (np.abs(q[:, 0]) < .078) & (q[:, 1] > .050) & (q[:, 2] > -.085) | (q[:, 2] > .036) & (q[:, 1] > -.050)      # no loose hair between the ears, and none from the shaded hollow before the eye: it carried that grey over the pale cheek

def extra():
    hx = SM['hip'][0]; s = [
        C('neck', (0, .130, .270), (0, .270, .440), .150, .134, .12), E('neck', (0, .105, .455), (.136, .195, .124), .50, .08), E('body', (0, -.070, .450), (.110, .160, .094), .20, .08),      # the ruff
        E('head', H(0, -.080, -.050), (.078, .054, .076), 0, .06), E('body', (.060, .030, .290), (.086, .160, .180), 0, .10),
        E('body', (0, -.140, .140), (.086, .078, .210), .08, .08), E('body', (0, -.105, -.040), (.076, .076, .180), -.16, .08), E('hu', (hx + .014, -.070, -.350), (.070, .165, .078), -.10, .06), E('hl', (hx + .022, -.270, -.300), (.026, .070, .038), .15, .05)]
    for i, r in enumerate((.050, .070, .080, .076, .056)): s.append(E(f'tail{i}', (tail_pts[i] + tail_pts[i + 1]) / 2, (r, r, r * 1.1), 0, .05))
    return s + [C('tail4', tail_pts[-1], tail_pts[-1] + (tail_pts[-1] - tail_pts[-2]) * .9, .046, .008, .03)]

SLATE = '#201f21 #2b2a2c #3a393b #504e52 #706e73'
PAINTS = {'husky': dict(coat=SLATE, dark='#12101a', lid='#f0edea', gear='#2aa6a0', eyes=(('#1d4a74', '#4b9bcb', '#b9e6f4'),) * 2)}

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
