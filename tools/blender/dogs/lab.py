# Labrador, 57 cm: a broad drawn head with a kind eye, strong short neck, barrel ribs, a thick otter tail, a coat so short that the light runs over it in large shapes
SPEC = dict(blade=.047, whisk=0, fuzz=150, coat='short', fur='tufts', cards=(0, 700, 0, 0), sn=.146, bulk=.005, tail=(4, .11, -.35, -.06), tr=(.058, .030), ear='flop', ear_size=(.128, .054, .0120, .02), ear_at=(.094, .050, -.036), ear_shape=(.55, .96, 1, .84, .58, .32, .12), ear_fold=(-.032, -.002, .008, .012), ear_edge=.018, ear_tip=.010, gear='harness', tris=(9000, 2600), stop=False,
    head=1.40, nose=.1780, nose_size=1.0, corner=.055, planes=1.2, lip=.0030, eye=(.0405, .0235, .0580), eye_r=.0166, eye_out=-.03, eye_round=.25, iris=.95, eye_yaw=.36, eye_open=(.66, .54, -.05), lids=(.0040, .0030), smile=(.85, 1.2), tongue=(.027, .060, .62),
    at=dict(g=-.633, bone=1.40, paw_r=1.40, keel=(-.232, .230), chest=.172, loin=.089, hips=.180, tuck=(-.145, -.140), wither=(.214, .228), croup=(.194, -.245), rump=(.070, -.390), neck=(0, .308, .536), neck_r=(.124, .098), tail=(0, .130, -.370),
        hip=(.080, .055, -.280), knee=(.122, -.175, -.187), hock=(.106, -.395, -.380), hpaw=(.106, 0, -.327)))

# drawn from the breed's profile: a flat skull as long as the muzzle and little more than half as wide as the head is long, a clear stop, a muzzle that tapers a little
HEAD = [(-.150, .046, -.050, .054, .000, 2, 2), (-.120, .068, -.074, .080, -.002, 2.1, 2), (-.080, .080, -.088, .096, -.006, 2.5, 2.1), (-.040, .084, -.092, .101, -.012, 2.6, 2.2), (.000, .081, -.090, .099, -.016, 2.6, 2.3),
    (.026, .071, -.086, .089, -.020, 2.6, 2.4), (.044, .057, -.080, .075, -.024, 2.5, 2.6), (.057, .040, -.076, .063, -.028, 2.3, 2.8), (.069, .026, -.073, .056, -.034, 2.3, 3.0), (.084, .018, -.071, .052, -.038, 2.4, 3.0), (.112, .015, -.072, .049, -.042, 2.5, 3.0),
    (.140, .013, -.071, .048, -.042, 2.5, 3.0), (.162, .009, -.065, .044, -.038, 2.4, 2.8), (.176, .000, -.055, .034, -.034, 2.3, 2.4), (.184, -.012, -.044, .018, -.030, 2.2, 2.2)]
JAW_ = [(-.030, -.048, -.076, .034, -.062, 2.2, 2), (.040, -.048, -.084, .039, -.062, 2.5, 2.2), (.085, -.051, -.084, .035, -.064, 2.6, 2.3), (.122, -.053, -.082, .031, -.064, 2.6, 2.4), (.145, -.055, -.077, .023, -.064, 2.3, 2.2), (.153, -.060, -.070, .012, -.065, 2, 2)]
LIP = ((.179, -.0520), (.167, -.0610), (.143, -.0670), (.116, -.0660), (.095, -.0585), (.079, -.0475), (.069, -.0375))
HEAD = [(z, t, b, w * (1.09 if z < .05 else 1.05), *r) for z, t, b, w, *r in HEAD]      # the broad skull and square muzzle of the breed
def head(): return [loft('head', HEAD), E('head', H(.037, .050, .040), (.026, .012, .016), .32, .022), E('head', H(.076, -.022, .012), (.026, .024, .046), .12, .026), E('head', H(.066, -.046, -.008), (.036, .036, .050), 0, .036), *pads(1.12), C('neck', H(0, -.026, -.075), H(0, -.080, -.215), .100, .128, .07)]      # brow, the arch under the eye, cheek, lips
def grooves(): return [('c', None, np.array(H(0, .0865, -.030)), np.array(H(0, .046, .064)), (.0036, .0060), .020), ('c', None, np.array(H(0, -.046, .184)), np.array(H(0, -.078, .148)), (.0045, .0075), .014), *hollows(1.27, 0, .85)]

def extra(): return [C('neck', (0, .140, .285), (0, .270, .470), .128, .104, .10), E('neck', (0, .070, .450), (.100, .160, .096), .45, .08), E('body', (0, -.075, .430), (.112, .150, .092), .2, .07), E('body', (0, -.020, .080), (.166, .182, .235), .05, .08),      # full neck, deep breast, barrel ribs
    E('hu', (SM['hip'][0] + .020, -.060, -.300), (.074, .150, .090), -.10, .06), C('body', (0, .120, -.340), tail_pts[1], .072, .060, .06), C('tail1', tail_pts[1], tail_pts[3], .056, .042, .03)]      # thighs, and a tail that is thick from the root

PAINTS = {'lab': dict(coat='#131213 #1b1a1b #272526 #3f3c3c #6a6664', muzzle=.04, dark='#141112', lid='#2a2627', gear='#7b3fb0', eyes=(('#2a130a', '#69391d', '#a06836'),) * 2)}
def marks(name, c):       # a soft lighter rim round the eyes, light lips under the line of the mouth
    x, y, z = np.abs(c.q[:, 0]), c.q[:, 1], c.q[:, 2]; rho = eye_rho(c.P); on = c.hd * (~c.ear)
    rim_ = on * sm(rho, 1.10, 1.30) * (1 - sm(rho, 1.45, 2.2)) * .55; lz, ly = np.array(sorted(LIP)).T; d = y - np.interp(z, lz, ly); at_ = on * sm(z, .066, .080) * (c.N[:, 1] > -.8)      # d: how far over the line of the mouth
    lip = at_ * np.maximum(sm(-d, .0022, .0040) * (1 - sm(-d, .009, .017)), sm(d, .0018, .0034) * (1 - sm(d, .007, .018)))      # a black line reads only between two lighter lips
    face = on * sm(z, -.05, .05)       # nearly neutral here: the sky then lies on the face in a soft tone, not in a hard shape
    return [('#1c1a1a #2a2827 #3b3837 #5b5757 #85828a', .28 * face), ('#2b2a2c #39383a #4b4a4d #66656a #87868d', .62 * face * sm(z, .050, .075) * sm(c.N[:, 1], .20, .75)), ('#2f2e31 #3a393d #4a4a50 #62636c #83868f', .95 * rim_), ('#282627 #323030 #403d3d #524e4d #686361', np.maximum(.95 * lip, .5 * (c.pid == 1) * sm(z, .02, .06)))]
