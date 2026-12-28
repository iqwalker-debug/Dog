# French bulldog, 29 cm (1 unit = 45 cm here): wide chest on short, bowed forelegs, a back that rises over the loin and falls to a stub tail, a square head with
# round low-set eyes, a pushed-in muzzle under a rope of skin, bat ears
SPEC = dict(coat='short', sn=.035, bulk=.006, tail=(1, .05, .30, 0), tr=(.034, .020), ear='bat', ear_size=(.165, .050, .20), ear_at=(.080, .082, -.025), gear='harness', tris=(8380, 2600), head=1.10, muscle=.62, stop=False,
    eye=(.0760, .0200, .0700), eye_r=.0250, eye_yaw=.50, eye_open=(.86, .72, .0), jaw_at=(0, -.070, -.010), tongue=(.016, .052, .66), nose=.124, nose_size=1.02,
    at=dict(g=-.467, wither=(.140, .150), back=(.148, -.080), croup=(.138, -.200), rump=(.030, -.335), keel=(-.226, .155), stern=(-.060, .345), tuck=(-.095, -.140), chest=.208, loin=.136, hips=.140,
        shoulder=(.158, -.050, .285), elbow=(.180, -.200, .165), wrist=(.166, -.380, .200), paw=(.172, 0, .228), hip=(.086, .010, -.225), knee=(.128, -.190, -.140), hock=(.112, -.305, -.300), hpaw=(.112, 0, -.252),
        neck=(0, .225, .395), neck_r=(.164, .142), tail=(0, .080, -.305), bone=1.36, paw_r=1.12))

def extra(): return [C('neck', (0, .060, .200), (0, .190, .340), .160, .140, .08), E('body', (0, -.080, .250), (.176, .145, .120), .1, .07), E('body', (0, -.030, .020), (.158, .160, .200), 0, .08)]
def head(): return [
    E('head', H(0, .030, -.030), (.136, .080, .104), 0, .04), C('head', H(0, .070, -.020), H(.066, .068, -.022), .040, .038, .04), E('head', H(.086, -.040, .000), (.062, .068, .076), .1, .045),     # flat skull with the ears at its corners, full cheeks
    E('head', H(.060, .052, .058), (.036, .018, .028), -.1, .025), E('head', H(0, -.002, .088), (.044, .040, .044), 0, .02),                                     # brow, bed of the nose
    E('head', H(.034, -.050, .088), (.042, .040, .046), 0, .020), C('head', H(.050, -.062, .080), H(.082, -.092, .038), .032, .026, .02),                    # cushions and hanging chops
    C('head', H(0, .040, .112), H(.040, .022, .110), .0130, .0125, .009), C('head', H(.040, .022, .110), H(.080, -.030, .084), .0125, .0100, .009),             # the rope over the nose
    C('head', H(.010, .082, .066), H(.042, .066, .078), .0095, .0085, .008), E('head', H(0, -.050, -.040), (.100, .080, .080), 0, .05)]
def jaws(): return [C('jaw', H(.034, -.098, .000), H(.028, -.094, .100), .028, .024, .02), C('jaw', H(0, -.100, .010), H(0, -.092, .108), .030, .024, .02)]

PAINTS = {'frenchie': dict(coat='#c98f58 #d99f66 #e6b27a #efc490 #f7d6a8', dark='#1f1719', lid='#c49a74', gear='#2f63c9')}
MASK, PINK = '#352b2e #3d3235 #463a3c #504345 #5b4d4e', '#c98582 #d6948f #e2a49c #ebb4aa #f3c6ba'

def marks(name, c):       # dark mask up to the bridge of the nose, rosy ears, white chest
    q, ax = c.q, np.abs(c.q[:, 0]); mask = c.hd * c.soft(q[:, 2] - .085 - 1.5 * np.maximum(0, q[:, 1] + .012) - .55 * np.maximum(0, ax - .085) + c.jig * .3, .012)
    def crease(*p):       # a drawn fold: a thin line through points of the face seen from the front, fading at its end
        a, b = np.array(p[0]), np.array(p[1]); v = np.stack([np.sqrt(ax ** 2 + .0004) - .012, q[:, 1]], 1) - a; h = np.clip(v @ (b - a) / ((b - a) @ (b - a)), 0, 1); return c.hd * (q[:, 2] > .04) * c.soft(.0045 * (1.1 - h) - np.linalg.norm(v - h[:, None] * (b - a), axis=1), .003)
    t = np.clip((.140 - q[:, 2]) / .076, 0, 1); grin = c.hd * (ax > .08) * c.soft(.006 * (1.3 - t) - np.abs(q[:, 1] + .098 - .042 * t ** 1.5), .003) * (q[:, 2] > .062) * (q[:, 2] < .15)   # the wide mouth runs back to the corner that features() draws
    return [('#8a5a34 #925f37 #99643a #a0693d #a76e40', .8 * np.maximum(crease((0, .070), (.040, .056)), crease((0, .134), (.050, .120)))), (MASK, np.maximum(mask, grin) * .97), (PINK, c.ear * .85 * c.soft(c.N[:, 2] - .45, .15)), ('white', c.chest * c.soft(.075 - np.abs(c.P[:, 0]) + c.jig, .012) * .9)]
