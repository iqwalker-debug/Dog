# Goldendoodle, 57 cm: the frame of a golden under large soft curls; a round topknot that falls over the brow, a short square muzzle with a beard,
# long hanging ears, legs like columns, a plume
SPEC = dict(coat='wool', fur='tufts', cards=(78, 60, 70, 22), wisps=0, sn=.150, nose=.1665, nose_size=.80, planes=1.1, lip=.0030, tail=(4, .10, .60, .22), tr=(.034, .040), ear='flop', ear_size=(.205, .070, .0170, .08), ear_at=(.104, .038, -.028), ear_shape=(.46, .78, .92, 1, 1.02, .92, .66), ear_fold=(-.030, .000, .010, .014), ear_tip=.012, ear_edge=.008, gear='harness', tris=(10400, 2600),
    head=1.24, corner=.055, stop=False, eye=(.0415, .0265, .0590), eye_r=.0180, eye_out=-.03, eye_round=.30, iris=.95, glint=1.3, whisk=0, clean=True, fuzz=120, eye_yaw=.38, eye_open=(.70, .60, -.05), smile=(.75, 1), lids=(.0040, .0030), tongue=(.027, .060, .58),
    at=dict(g=-.655, bone=1.16, paw_r=1.24, tuck=(-.110, -.170), loin=.092, hips=.148, chest=.150, neck=(0, .335, .560), neck_r=(.102, .092)))

# the head, drawn as in golden.py: a rounder skull and a shorter, deeper muzzle
HEAD = [(-.150, .056, -.060, .062, .000, 2, 2), (-.120, .080, -.084, .092, -.004, 2.2, 2.2), (-.080, .094, -.096, .108, -.010, 2.4, 2.3), (-.040, .099, -.098, .113, -.016, 2.5, 2.4), (.000, .095, -.095, .109, -.020, 2.5, 2.5),
    (.026, .083, -.088, .097, -.022, 2.5, 2.5), (.044, .065, -.080, .082, -.026, 2.4, 2.6), (.057, .043, -.074, .068, -.030, 2.2, 2.8), (.069, .027, -.071, .059, -.034, 2.2, 3.0), (.084, .019, -.070, .053, -.038, 2.3, 3.0), (.108, .017, -.071, .050, -.042, 2.4, 3.0),
    (.132, .015, -.069, .048, -.042, 2.4, 3.0), (.152, .010, -.063, .043, -.038, 2.3, 2.8), (.165, .000, -.054, .032, -.034, 2.2, 2.4), (.172, -.012, -.044, .018, -.030, 2.2, 2.2)]
JAW_ = [(-.030, -.050, -.080, .034, -.064, 2.2, 2), (.040, -.052, -.092, .042, -.068, 2.4, 2.1), (.080, -.053, -.096, .040, -.070, 2.4, 2.1), (.110, -.054, -.094, .034, -.070, 2.3, 2.1), (.130, -.056, -.086, .024, -.069, 2.2, 2.1), (.140, -.062, -.074, .011, -.068, 2, 2)]
LIP = ((.168, -.0510), (.157, -.0595), (.134, -.0655), (.110, -.0640), (.092, -.0570), (.078, -.0465), (.068, -.0365))
def head(): return [loft('head', HEAD), E('head', H(0, .090, -.030), (.092, .056, .090), .06, .045), E('head', H(.036, .056, .042), (.028, .015, .018), .30, .030), E('head', H(.074, -.022, .012), (.026, .024, .046), .12, .026), *pads(1.12, -.012),      # the topknot, the brow, the arch under the eye, lips
    E('head', H(.084, -.040, -.008), (.034, .050, .050), 0, .045)]                                                                                                      # hair of the cheek
def fringe():             # curls of the brow, one by one; the outer two hang over the corner of the eye
    s = []
    for k in (((.004, .092, .030), (.012, .084, .054), (.017, .064, .064), .0135), ((.022, .090, .030), (.040, .070, .060), (.036, .051, .074), .0125), ((.044, .086, .026), (.060, .062, .056), (.060, .035, .069), .0135), ((.058, .080, .010), (.082, .056, .036), (.084, .010, .044), .0130)):
        *q, r = k; q = np.array(q); t = np.linspace(0, 1, 7)[:, None]; q = (1 - t) ** 2 * q[0] + 2 * t * (1 - t) * (2 * q[1] - .5 * q[0] - .5 * q[2]) + t * t * q[2]; w = HEAD_S * r * np.interp(np.linspace(0, 1, 7), [0, .4, .75, 1], [.8, 1, .75, .15]); s += [C('head', H(*q[i]), H(*q[i + 1]), w[i], w[i + 1], .006) for i in range(6)]
    return s
def bare(q): return (np.abs(q[:, 0]) < .030) & (q[:, 1] > .055) & (q[:, 2] > .0)      # no lock grows on the blaze: a white one would fall over the brow
def grooves(): return [('c', None, np.array(H(0, -.046, .172)), np.array(H(0, -.078, .136)), (.0045, .0075), .014), *hollows(1.24, -.012, .85)]
def comb(P, w):           # off the bridge of the nose to both sides and down into the beard; from the crown forward over the brow and out to the ears
    q = head_local(P); hd = np.clip(w[:, [i for i, b in enumerate(BONES) if b.startswith(('head', 'jaw'))]].sum(1), 0, 1)[:, None]; x, y, z = q.T
    face = sm(z, .055, .085) * (1 - sm(y, .055, .075)); crown = sm(y, .050, .080); s = np.sign(x) * sm(np.abs(x), 0, .02)
    F_ = np.stack([s * (.75 * crown + .55 * face), -.25 - .75 * face - .35 * crown * sm(np.abs(x), .04, .1), crown * (.9 * sm(z, -.07, .0) - .8 * (1 - sm(z, -.07, .0))) - .75 * face - .30 * (1 - crown) * (1 - face)], 1)
    B_ = lambda *k: w[:, [i for i, b in enumerate(BONES) if b.startswith(k)]].sum(1)[:, None]
    return (w @ FM + B_('body', 'neck', 'fu', 'hu') * (0, -.45, 0)) * (1 - hd) + hd * F_
def jaws(): return [loft('jaw', JAW_, .01), E('jaw', H(0, -.100, .096), (.036, .032, .040), 0, .026)]      # and the beard

def extra():
    ex, _, ez = SM['elbow']; hx, _, hz = SM['hip']; s = [
        C('neck', (0, .130, .280), (0, .275, .470), .114, .094, .10), E('body', (0, -.050, .430), (.112, .160, .096), .20, .08), E('body', (0, -.160, .180), (.098, .070, .200), .06, .08),       # mane and chest
        E('body', (0, .080, hz + .010), (.140, .100, .120), .3, .06), E('hu', (hx + .014, -.080, hz - .045), (.076, .160, .086), -.10, .06), C('hl', (.118, -.230, hz + .050), (HO[0], -.420, HO[2] + .006), .050, .029, .04),      # round rump, breeches
        C('fl', (ex, -.170, ez + .004), (SM['wrist'][0], -.540, SM['wrist'][2]), .050, .035, .04), C('hm', (HO[0], HO[1], HO[2]), (HO[0], g + .080, HO[2] + .020), .028, .031, .03)]       # full legs, but knee, hock and wrist show, or a run has no joints
    for i in range(4):        # the plume
        d = tail_pts[i + 1] - tail_pts[i]; d = d / np.linalg.norm(d); w0 = (.040, .056, .064, .056)[i]; s.append(C(f'tail{i}', tail_pts[i], tail_pts[i + 1], w0, w0, .04))
    return s + [E('tail3', tail_pts[4] + d * .015, (.030, .034, .046), 0, .04)]

EYES = (('#34180b', '#84492a', '#c68748'),) * 2
PAINTS = {
    'doodle': dict(coat='#955a2c #bc7a40 #dc9d60 #efbf88 #fadeb2', muzzle=.12, ears=(.92, .83, .72), eyes=EYES, dark='#2a1410', lid='#dca868', gear='#2f63c9'),
    'whiteDoodle': dict(coat='#bdb1a8 #d6cbc0 #ece3d9 #f9f3ea #fffdf8', muzzle=.06, ears=(.985, .965, .93), eyes=EYES, dark='#2b2226', lid='#ece2da'),
    'bernedoodle': dict(coat='#141214 #1f1d1e #2d2a2b #3f3b3c #5e5856', shine=('#302e31', '#68666b'), eyes=(('#2a130a', '#5c341b', '#925f38'),) * 2, dark='#0a090b', lid='#2a2629', gear='#5d6b4a'),
}

PALE = '#c99a62 #e2bc86 #f2d6aa #fae8c8 #fef5e0'
RUST = '#7a4220 #9a5a2c #b8753e #d0935a #e4b484'
def marks(name, c):       # a pale face; the bernedoodle black, white and rust: brows, cheeks and legs rust; muzzle, blaze, chest, paws and tail tip white
    ax, y, z = np.abs(c.q[:, 0]), c.q[:, 1], c.q[:, 2]; soft = c.soft; j = (c.rn - .5) * .010 + (noise(c.P * 38) - .5) * .010; on = c.hd * (~c.ear)
    curl_ = field(c.P, FRINGE) < .0035; muzzle = on * soft(z - .078 + j, .005) * soft(.050 - y + j, .005) * (~curl_ | (ax < .020)) * ((ax < .045) | (y < 0)); cheek = on * soft(.046 - np.hypot(np.hypot(ax - .088, y + .040), (z - .030) * .8) + j, .008); u, v_ = (ax - .047) * .98 + (y - .094) * .17, (y - .094) * .98 - (ax - .047) * .17; brow = on * soft(1 - np.hypot(u / .0160, (v_ + 14 * u * u) / .0100) + j * 16, .30) * sm(z, .01, .04)      # a short level arch: one that falls outward looks sad
    under = on * soft(y - .030, .008) * soft(.058 - y + j, .010) * soft(z - .020, .015) * soft(ax - .028, .008) * soft(.078 - ax, .010)      # the shade under the curls of the brow
    if name == 'doodle': return [(PALE, .70 * np.maximum(muzzle, .55 * cheek)), ('#7a4420 #95582c #b5743f #cf9458 #e6b988', .25 * under)]
    if name == 'whiteDoodle': return [('#948a90 #ada3a8 #c6bcbf #ddd4d3 #efe8e4', .40 * under)]
    if name != 'bernedoodle': return []
    rho = eye_rho(c.P); over = on * sm(rho, 1.12, 1.30) * (1 - sm(rho, 1.45, 2.1)) * (.45 + .55 * sm(eye_xy(c.P)[1], -.4, .5)); lid = ('#302e30 #3b393b #484648 #5b585b #747175', .65 * over)      # soft light on the lid: a dark one frowns
    side = c.trunk * soft(.050 - np.hypot(np.hypot(ax * 1.08 - .135, c.P[:, 1] + .03), (c.P[:, 2] - .50) * .5) + j, .012)      # a rust patch each side of the white chest
    white = [muzzle, on * soft(.017 * (1 - .7 * sm(y, .10, .16)) + .012 * sm(z, .07, .11) - ax - j * .3, .004) * sm(z, -.03, .02), c.chest * soft(.090 - np.abs(c.P[:, 0]) + j, .012), c.legs(.12), c.tip * soft(c.tip - .35 + j * 3, .1)]
    crisp = lambda m: sm(np.maximum.reduce(m), .35, .65); return [lid, (RUST, crisp([brow, cheek, side, c.legs(.28)])), ('#b6aea8 #d2c9c2 #e8dfd7 #f7ede4 #fff6ec', crisp(white))]
