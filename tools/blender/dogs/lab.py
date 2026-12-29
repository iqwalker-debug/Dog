# Labrador, 57 cm: a broad drawn head with a kind eye, strong short neck, barrel ribs, a thick otter tail, a coat so short that the light runs over it in large shapes
SPEC = dict(blade=.047, whisk=0, fuzz=150, coat='short', fur='tufts', cards=(0, 700, 0, 0), sn=.146, bulk=.005, tail=(4, .11, -.35, -.06), tr=(.058, .030), ear='flop', ear_size=(.158, .062, .0140, .03), ear_at=(.114, .062, -.036), ear_shape=(.55, .96, 1, .84, .58, .32, .12), ear_fold=(-.032, -.002, .008, .012), ear_edge=.018, ear_tip=.010, gear='harness', tris=(9000, 2600), stop=False,
    head=1.32, nose=.182, nose_size=1.08, corner=.060, eye=(.0560, .0330, .0590), eye_r=.0262, eye_out=-.03, eye_round=.9, eye_yaw=.46, eye_open=(.70, .70, -.10), lids=(0, 0), smile=(.70, 1), tongue=(.027, .060, .62),
    at=dict(g=-.633, bone=1.40, paw_r=1.40, keel=(-.232, .230), chest=.172, loin=.089, hips=.180, tuck=(-.145, -.140), wither=(.214, .228), croup=(.194, -.245), rump=(.070, -.390), neck=(0, .308, .536), neck_r=(.138, .114), tail=(0, .130, -.370),
        hip=(.080, .055, -.280), knee=(.122, -.175, -.187), hock=(.106, -.395, -.380), hpaw=(.106, 0, -.327)))

HEAD = [(-.150, .060, -.062, .068, .000, 2, 2), (-.120, .082, -.088, .104, -.006, 2.4, 2.2), (-.080, .091, -.100, .128, -.014, 2.8, 2.3), (-.040, .093, -.102, .138, -.022, 3.0, 2.4), (.000, .091, -.100, .136, -.028, 3.0, 2.5),
    (.026, .086, -.094, .122, -.029, 2.9, 2.6), (.044, .077, -.085, .103, -.028, 2.7, 2.7), (.058, .059, -.078, .084, -.027, 2.3, 2.9), (.072, .040, -.073, .075, -.027, 2.2, 3.1), (.090, .033, -.070, .071, -.026, 2.2, 2.7), (.120, .029, -.068, .068, -.026, 2.3, 2.6),
    (.148, .025, -.068, .067, -.027, 2.5, 2.5), (.168, .016, -.064, .058, -.028, 2.7, 2.5), (.181, .002, -.056, .041, -.028, 2.3, 2.7), (.188, -.012, -.044, .022, -.028, 2, 2)]
JAW_ = [(-.030, -.048, -.078, .038, -.062, 2.2, 2), (.040, -.048, -.085, .046, -.062, 2.5, 2.2), (.090, -.048, -.082, .039, -.062, 2.6, 2.3), (.130, -.049, -.078, .033, -.061, 2.6, 2.3), (.148, -.051, -.072, .024, -.061, 2.3, 2.2), (.156, -.057, -.066, .011, -.062, 2, 2)]
LIP = ((.182, -.0510), (.170, -.0595), (.145, -.0638), (.120, -.0610), (.100, -.0530), (.084, -.0420), (.074, -.0330))
def slim(HEAD, JAW_):         # a quiet muzzle: narrower and less deep than the skull, under a clear stop
    k = lambda z: float(np.interp(z, (.040, .075, .19), (1, .80, .84)))
    return [(z, t - .012 * (.05 < z < .08), b + .006 * (z > .06), w * k(z), *n) for z, t, b, w, *n in HEAD], [(z, t, t - (t - b) * (.85 if z > .05 else 1), w * k(z), *n) for z, t, b, w, *n in JAW_]
HEAD, JAW_ = slim(HEAD, JAW_)
def head(): return [loft('head', HEAD), E('head', H(.045, .070, .042), (.028, .012, .013), .35, .036), E('head', H(.086, -.040, .002), (.038, .040, .052), 0, .045)]      # brow and cheek

def extra(): return [C('neck', (0, .140, .285), (0, .270, .470), .146, .126, .10), E('neck', (0, .070, .450), (.108, .170, .100), .45, .08), E('body', (0, -.075, .430), (.112, .150, .092), .2, .07), E('body', (0, -.020, .080), (.166, .182, .235), .05, .08),      # full neck, deep breast, barrel ribs
    E('hu', (SM['hip'][0] + .020, -.060, -.300), (.074, .150, .090), -.10, .06), C('body', (0, .120, -.340), tail_pts[1], .072, .060, .06), C('tail1', tail_pts[1], tail_pts[3], .056, .042, .03)]      # thighs, and a tail that is thick from the root

PAINTS = {'lab': dict(coat='#15151a #1f1f25 #2d2e36 #4c505f #7c8496', muzzle=.12, dark='#1c1a1e', lid='#3a4152', gear='#7b3fb0', eyes=(('#1c0d08', '#3c2217', '#7a5038'),) * 2)}
def marks(name, c):       # a soft lighter rim round the eyes, light lips under the line of the mouth
    x, y, z = np.abs(c.q[:, 0]), c.q[:, 1], c.q[:, 2]; rho = eye_rho(c.P); on = c.hd * (~c.ear)
    rim_ = on * sm(rho, 1.10, 1.30) * (1 - sm(rho, 1.45, 2.2)) * .25; lz, ly = np.array(sorted(LIP)).T; d = y - np.interp(z, lz, ly); at_ = on * sm(z, .066, .080) * (c.N[:, 1] > -.8)      # d: how far over the line of the mouth
    lip = at_ * np.maximum(sm(-d, .0022, .0040) * (1 - sm(-d, .009, .017)), sm(d, .0018, .0034) * (1 - sm(d, .007, .018)))      # a black line reads only between two lighter lips
    face = on * sm(z, -.05, .05)       # nearly neutral here: the sky then lies on the face in a soft tone, not in a hard shape
    return [('#1c1a1a #2a2827 #3b3837 #5b5757 #85828a', .28 * face), ('#2f2e31 #3a393d #4a4a50 #62636c #83868f', .65 * rim_), ('#4b4c57 #5a5c69 #6b6e7d #7e8292 #979cac', np.maximum(.95 * lip, .7 * (c.pid == 1) * sm(z, .02, .06)))]
