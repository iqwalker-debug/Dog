# Raccoon and skunk, the bandits (1 unit = 45 cm here): a low hunched back, short legs, a wide-cheeked head with a short pointed muzzle, small round ears, a thick tail.
# One body, two paints: the raccoon wears the mask and the ringed tail, the skunk the white stripes.
SPEC = dict(hose=.4, flank=.4, blade=.040, fold=1, bob=.6, coat='long', fur='tufts', back=40, cards=(190, 150, 80, 40), sn=.108, tail=(5, .100, .62, .13), tr=(.044, .036), ear='bat', ear_size=(.092, .044, .05), ear_at=(.074, .066, -.036), wisps=0, lift=.010, gap=.012, clean=True, gear='', tris=(7600, 2200), stop=False,
    head=1.42, nose=.1500, nose_size=.80, corner=.060, eye=(.0430, .0260, .0600), eye_r=.0205, eye_out=-.03, eye_round=.75, eye_yaw=.42, eye_open=(.76, .60, .10), iris=.94, glint=1.35, whisk=0, fuzz=420, lids=(.0042, .0032), tongue=(.022, .046, .56),
    at=dict(g=-.470, bone=1.12, paw_r=1.22, wither=(.165, .190), back=(.215, -.050), croup=(.205, -.200), rump=(.030, -.345), keel=(-.185, .170), stern=(-.060, .380), tuck=(-.135, -.120), chest=.160, loin=.140, hips=.165,
        shoulder=(.120, -.050, .310), elbow=(.128, -.200, .200), wrist=(.122, -.375, .236), paw=(.122, 0, .268), hip=(.090, .020, -.225), knee=(.134, -.185, -.140), hock=(.114, -.310, -.300), hpaw=(.114, 0, -.250),
        neck=(0, .200, .420), neck_r=(.128, .112), tail=(0, .080, -.315)))

HEAD = [(-.150, .050, -.060, .066, .000, 2, 2), (-.115, .074, -.088, .108, -.010, 2.2, 2.2), (-.075, .084, -.102, .136, -.026, 2.2, 2.1), (-.035, .086, -.104, .146, -.040, 2.2, 2.1), (.005, .082, -.100, .136, -.042, 2.2, 2.2),
    (.030, .072, -.092, .112, -.040, 2.2, 2.4), (.048, .058, -.083, .086, -.036, 2.1, 2.5), (.064, .042, -.075, .066, -.032, 2.1, 2.6), (.082, .029, -.068, .053, -.029, 2, 2.6), (.105, .020, -.063, .044, -.027, 2, 2.4),
    (.135, .012, -.058, .037, -.026, 2, 2.3), (.160, .003, -.053, .031, -.026, 2, 2.3), (.177, -.007, -.047, .023, -.027, 2, 2.4), (.185, -.016, -.040, .013, -.028, 2, 2)]
JAW_ = [(-.030, -.046, -.074, .032, -.060, 2.2, 2), (.040, -.044, -.077, .034, -.058, 2.5, 2.2), (.090, -.044, -.071, .026, -.056, 2.6, 2.3), (.125, -.045, -.067, .020, -.055, 2.6, 2.3), (.145, -.046, -.062, .014, -.054, 2.3, 2.2), (.152, -.050, -.058, .007, -.054, 2, 2)]
LIP = ((.179, -.0430), (.166, -.0490), (.140, -.0530), (.116, -.0525), (.097, -.0480), (.082, -.0390), (.072, -.0310))
HEAD, JAW_ = ([(z if z < .06 else .06 + (z - .06) * .74, *r) for z, *r in k] for k in (HEAD, JAW_)); LIP = tuple((.06 + (z - .06) * .74, y) for z, y in LIP)      # a short muzzle that runs to a point
def head(): return [loft('head', HEAD), E('head', H(.036, .058, .040), (.026, .010, .014), .22, .036), E('head', H(.096, -.036, -.020), (.050, .050, .056), 0, .05), E('head', H(.036, .062, -.040), (.054, .034, .036), 0, .04)]      # brow, the wide cheeks, the skull

def extra():
    hx = SM['hip'][0]; s = [
        C('neck', (0, .070, .180), (0, .170, .330), .166, .148, .12), E('neck', (0, .040, .345), (.140, .165, .110), .40, .08), E('body', (0, -.070, .330), (.120, .140, .094), .20, .08),      # no neck to speak of
        E('body', (0, .060, -.090), (.165, .160, .200), 0, .10), E('body', (0, -.110, .030), (.135, .110, .230), 0, .10),                                                                        # the round back and a full belly
        E('hu', (hx + .018, -.070, -.250), (.082, .140, .100), -.10, .06)]
    for i, r in enumerate((.058, .078, .088, .086, .072)): s.append(E(f'tail{i}', (tail_pts[i] + tail_pts[i + 1]) / 2, (r, r, r * 1.05), 0, .05))
    return s + [C('tail4', tail_pts[-1], tail_pts[-1] + (tail_pts[-1] - tail_pts[-2]) * .6, .050, .012, .03)]

GREY, INK, PALE = '#4a4650 #635e67 #7f7980 #9d969a #bdb5b4', '#17141a #211d24 #2c272f #3b353e #4e4752', '#cfc6c4 #dfd7d3 #ece5e0 #f6f1ec #fdfbf7'
PAINTS = {
    'raccoon': dict(coat=GREY, dark='#120f16', lid='#2c272f', gear='#c23b32', eyes=(('#2a140a', '#6b3a18', '#b5742c'),) * 2),
    'skunk': dict(coat=INK, dark='#120f16', lid='#2c272f', gear='#c23b32', eyes=(('#1c0f0a', '#4a2a1a', '#8a5a34'),) * 2)}

def marks(name, c):
    q, P, N, jig, soft = c.q, c.P, c.N, c.jig, c.soft; ax = np.abs(q[:, 0]); y, z = q[:, 1], q[:, 2]; face = ~c.ear * soft(z + .055 + jig * .4, .008)
    T0_, ax_t = tail_pts[0], tail_pts[-1] - tail_pts[0]; along = ((P - T0_) @ ax_t) / (ax_t @ ax_t)      # 0 at the root of the tail, 1 at its tip
    legs = c.legs(.20)
    if name == 'skunk':
        blaze = face * soft(.0085 + .004 * sm(-z, -.10, .02) - ax, .003) * (N[:, 1] > .1) * soft(z - .000, .02) * soft(.125 - z, .01)
        cap = (c.hd > .5) * soft(-z - .010 + jig * .6, .008) * soft(y - .020 + jig * .4, .010)
        yoke = soft(P[:, 1] - .105 + jig * 1.2, .012) * (1 - c.tail); split = .030 + .070 * sm(-P[:, 2], -.20, .16); side = np.abs(P[:, 0])
        stripe = yoke * (c.hd < .5) * soft(side - split * sm(-P[:, 2], -.24, -.06) + jig * .5, .008) * soft(split + .062 - side + jig * .5, .008) * (1 - sm(-P[:, 2], .26, .36))
        plume = c.tail * np.maximum(soft(N[:, 1] - .15 + jig * 3, .15), soft(along - .80 + jig, .04))
        return [(PALE, np.maximum.reduce([blaze, cap, stripe, plume]))]
    # the mask: a black band through the eyes that drops down the cheeks, white brows over it, white muzzle under it
    line = np.interp(ax, [0, .020, .040, .070, .100, .140], [.012, .022, .026, .010, -.022, -.050]); wide = np.interp(ax, [0, .020, .045, .075, .110, .145], [.016, .024, .030, .034, .032, .020])
    mask = face * soft(wide - np.abs(y - line) + jig * .15, .004) * soft(.105 - z, .012)
    brow = face * soft(np.abs(y - line - wide - .014) * -1 + .013 + jig * .2, .004) * soft(ax - .010, .006) * soft(.135 - ax, .01)
    cheek = face * soft(line - wide - y + jig * .2, .005)
    muzz = c.hd * soft(z - .078, .010) * soft(.034 - y + .0 * z, .01); bridge = face * soft(.0100 - ax, .003) * soft(z - .030, .02) * (N[:, 1] > .15)
    rings = c.tail * np.clip(sum(soft(.075 - np.abs(along - k) + jig * .3, .010) for k in (.22, .52, .80)) + soft(along - .985 + jig * .3, .02), 0, 1)
    pale = c.tail * (1 - rings) * .8
    saddle = (c.tail < .5) * (c.hd < .5) * soft(P[:, 1] - .150 + jig * 1.6, .05) * .55; belly = c.trunk * soft(-.135 - P[:, 1] - jig, .02) * .6
    L, wd, lean = SPEC['ear_size']; t = np.clip((y - EAR[1] + .03) / L, 0, 1); rim = c.ear * sm(t, .62, .80); inner = c.ear * sm(N[:, 2], .1, .4) * (1 - rim)
    return [(INK, saddle), (PALE, np.maximum(belly, pale)), (PALE, np.maximum.reduce([brow, cheek, muzz * (1 - bridge), rim])), (INK, np.maximum.reduce([mask, bridge * .9, rings, legs, inner * .8]))]
