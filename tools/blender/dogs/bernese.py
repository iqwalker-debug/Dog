# Bernese mountain dog: the golden's long-haired body (golden.py), made heavier, with a broad drawn head and a coat in three colors
GOLD = {}; exec(compile(open(os.path.join(os.path.dirname(FILE), 'golden.py')).read(), 'golden.py', 'exec'), globals(), GOLD)
SPEC = dict(GOLD['SPEC'], blade=.046, back=42, cards=(190, 136, 90, 70), head=1.38, eye_yaw=.38, nose=.148, nose_size=1.0, over=0, bob=9, glint=1.3, whisk=0, fuzz=420, eye_round=.25, cheek=.070, gap=.021, tip=.05, clean=True, fold=1, grey=False, ear_size=(.128, .062, .0150, .04), ear_at=(.108, .048, -.026), eye=(.0430, .0245, .0585), eye_r=.0170, eye_open=(.68, .57, -.09), tongue=(.027, .060, .60), gear='collar',
    at=dict(GOLD['SPEC']['at'], bone=1.32, paw_r=1.58, chest=.162, loin=.101, hips=.188, neck_r=(.128, .108)))

def wider(z): return float(np.interp(z, [-.15, -.05, .05, .08, .19], [1.12, 1.12, 1.10, 1.12, 1.16]))
def nearer(z): return z if z < .07 else .07 + (z - .07) * .73       # the golden's sections, broader and with a shorter, deeper muzzle
globals().update(wider=wider, nearer=nearer, GOLD=GOLD)      # the lists below look these up as globals
HEAD = [(nearer(z), t + .010 * (-.13 < z < .055) - .004 * (.055 < z < .085), b - .001 * (z > .05), w * wider(z), y, n1 * (.82 if z < .055 else 1), n2) for z, t, b, w, y, n1, n2 in GOLD['HEAD']]
JAW_ = [(nearer(z), t - .007, b - .002, w * 1.10, y - .002, *n) for z, t, b, w, y, *n in GOLD['JAW_']]
LIP = tuple((nearer(z), y - .001) for z, y in GOLD['LIP'])
comb = GOLD['comb']
def locks(): return [s for s in GOLD['locks']() if s[1] not in ('tail3', 'tail4')]      # the end of the tail is one shape, not points
def grooves(): return [('c', None, np.array(H(0, .1010, -.030)), np.array(H(0, .052, .064)), (.0045, .0065), .022), ('c', None, np.array(H(0, -.046, .156)), np.array(H(0, -.078, .124)), (.0045, .0075), .014), *hollows(1.28, -.018, .85)]
def head(): return [loft('head', HEAD), E('head', H(.041, .055, .041), (.027, .012, .016), .35, .024), E('head', H(.080, -.022, .012), (.026, .024, .046), .12, .026), E('head', H(.078, -.040, -.006), (.040, .040, .050), 0, .040), *pads(1.16, -.020)]

INK = '#131214 #1a191a #242324 #343234 #555254'
RUST = '#8a4219 #a95722 #c4702f #d98c47 #ecac6c'
PAINTS = {'bernese': dict(coat=INK, dark='#120e14', shine=('#2a292b', '#66646a'), lid='#3a383b', gear='#d8443c', eyes=(('#2e150a', '#74401f', '#b67a40'),) * 2)}

def bare(q): return (q[:, 2] > -.015) & (q[:, 1] > .030)
def extra(): d = tail_pts[5] - tail_pts[4]; return GOLD['extra']() + [C('tail4', tail_pts[4] + d * .5, tail_pts[5] + d * .3, .036, .026, .04), C('tail4', tail_pts[5] + d * .2, tail_pts[5] + d * 1.8, .026, .003, .05)]      # a full, soft end of the tail
def marks(name, c):       # black above; rust on cheeks, over the eyes, on the legs and beside the chest; white blaze, muzzle, shirt front, toes and tip of the tail
    x, y, z = c.q.T; x = np.abs(x); j = c.jig * .22; P = c.P; on = c.soft(c.hd - .5 + c.jig * 3, .05) * (~c.ear); oval = lambda at, r: c.soft(1 - np.sqrt((((np.stack([x, y, z], 1) - at) / r) ** 2).sum(1)) + j * 14, .10)
    blaze = on * c.soft(np.interp(z, [-.014, .02, .05, .070, .081, .090, .108], [.0005, .007, .011, .019, .034, .056, .090]) - x + j * .5, .003) * c.soft(z + .012 + j, .006); lip = on * c.soft(z - .086 + .026 * sm(-y, .010, .055) + j * .6, .003) * c.soft(-.004 - y, .004)
    chin = on * c.soft(-.060 - y + j, .004) * c.soft(z - .02 + j, .003); cheek = on * c.soft(.004 - y + j + .10 * np.minimum(0, .035 - x) * (z > .05), .005) * c.soft(z + .055 + j, .006); u, v = (x - .041) * .87 - (y - .061) * .50, (x - .041) * .50 + (y - .061) * .87; brow = on * c.soft(1 - np.hypot(u / .0125, (v + 9 * u * u) / .0074) + j * 80, .35) * c.soft(z)      # a brush stroke that falls outward
    px = np.abs(P[:, 0]); front = c.trunk * c.soft(c.N[:, 2] - .12 + c.jig, .06) * c.soft(P[:, 2] - .36, .02)
    shirt = front * c.soft(np.interp(P[:, 1], [-.26, -.18, -.02, .12, .24], [.030, .075, .088, .060, .045]) - px + c.jig * .5, .006) * c.soft(.33 - P[:, 1]); side = front * c.soft(np.interp(P[:, 1], [-.20, -.10, .02, .08], [.06, .128, .124, .05]) - px + c.jig * .5, .006) * c.soft(.06 - P[:, 1])
    rho = eye_rho(c.P); over = on * sm(rho, 1.12, 1.30) * (1 - sm(rho, 1.45, 2.1)) * (.45 + .55 * sm(eye_xy(c.P)[1], -.4, .5)); lid = ('#2c2a2c #373537 #454345 #5a575a #747075', .65 * over)
    return [lid, (RUST, np.maximum.reduce([cheek, brow, side, c.legs(.34)])), ('white', np.maximum.reduce([blaze, lip, chin, shirt, c.legs(.105), c.tail * c.soft(sel(c.w, 'tail4') + .5 * sel(c.w, 'tail3') - .52 + c.jig * 3, .06)]))]
