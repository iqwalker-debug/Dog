SPEC = dict(coat='short', W=1.25, g=-.43, sn=.035, fl=.0144, tail=(1, .05, .30, 0), tr=(.046, .034), ear='bat', ear_size=(.185, .066, .20), gear='harness', tris=(12500, 3200), face=.7,
    back=-.17, head=1.35, elbow=-.175, knee=-.165, hock=.145, muscle=.62, bulk=.024, eye=(.076, .035, .100), eye_r=.036, socket=.052, nose=.158, nose_size=1.45)

def extra(): return [     # a barrel on short legs: wide deep chest, a round back that falls to the stub tail, almost no neck
    E('body', (0, 0.025, 0.28), (0.265, 0.262, 0.26), 0.05, 0.08), C('body', (0, 0.180, 0.32), (0, 0.165, -0.24), 0.150, 0.130, 0.10),
    E('body', (0, 0.065, -0.10), (0.210, 0.190, 0.30), -0.10, 0.10), E('body', (0, 0.075, -0.42), (0.190, 0.165, 0.180), 0, 0.09),
    E('body', (0.175, -0.02, 0.36), (0.100, 0.185, 0.125), 0.2, 0.07), E('neck', (0, 0.23, 0.47), (0.205, 0.205, 0.190), 0.4, 0.10),
    C('fu', (0.175, -0.08, 0.37), (0.165, -0.19, 0.315), 0.076, 0.062, 0.05), C('hu', (0.145, -0.02, -0.40), (0.165, -0.17, -0.34), 0.115, 0.074, 0.06)]
def head(): return [      # square skull with the ears at its corners; short wide muzzle, hanging lips, one fold over the nose and one on the brow
    E('head', H(0, 0.020, -0.030), (0.245, 0.200, 0.215), 0, 0.05), C('head', H(0, 0.092, -0.020), H(0.090, 0.088, -0.020), 0.092, 0.088, 0.05), E('head', H(0.098, -0.030, 0.010), (0.115, 0.135, 0.130), 0, 0.06),
    C('head', H(0, -0.030, 0.060), H(0.046, -0.038, 0.084), 0.100, 0.092, 0.05), E('head', H(0.064, -0.068, 0.086), (0.080, 0.086, 0.086), 0, 0.03),
    C('head', H(0, 0.034, 0.132), H(0.056, 0.004, 0.130), 0.023, 0.022, 0.018), C('head', H(0.056, 0.004, 0.130), H(0.118, -0.052, 0.078), 0.022, 0.020, 0.022),
    C('head', H(0, 0.092, 0.108), H(0.046, 0.104, 0.092), 0.018, 0.012, 0.030)]
def jaws():
    J['tongue'] = J['tongue'] + HEAD_S * np.array([0, .022, .062])      # the muzzle is so short that the tongue must start at the lip to be seen
    return [C('jaw', H(0, -0.128, 0.010), H(0, -0.131, 0.098), 0.064, 0.060, 0.03), E('jaw', H(0.045, -0.128, 0.060), (0.072, 0.052, 0.088), 0, 0.04)]

PAINTS = {'frenchie': dict(coat='#c98f58 #d99f66 #e6b27a #efc490 #f7d6a8', dark='#1f1719', lid='#c49a74', gear='#2f63c9')}
MASK, PINK = '#352b2e #3d3235 #463a3c #504345 #5b4d4e', '#c98582 #d6948f #e2a49c #ebb4aa #f3c6ba'

def marks(name, c):       # dark mask up to the bridge of the nose, rosy ears, white chest
    q, ax = c.q, np.abs(c.q[:, 0]); mask = c.hd * c.soft(q[:, 2] - .085 - 1.5 * np.maximum(0, q[:, 1] + .012) - .55 * np.maximum(0, ax - .085) + c.jig * .3, .012)
    def crease(*p):       # a drawn fold: a thin line through points of the face seen from the front, fading at its end
        a, b = np.array(p[0]), np.array(p[1]); v = np.stack([np.sqrt(ax ** 2 + .0004) - .012, q[:, 1]], 1) - a; h = np.clip(v @ (b - a) / ((b - a) @ (b - a)), 0, 1); return c.hd * (q[:, 2] > .04) * c.soft(.0045 * (1.1 - h) - np.linalg.norm(v - h[:, None] * (b - a), axis=1), .003)
    t = np.clip((.140 - q[:, 2]) / .076, 0, 1); grin = c.hd * (ax > .08) * c.soft(.006 * (1.3 - t) - np.abs(q[:, 1] + .098 - .042 * t ** 1.5), .003) * (q[:, 2] > .062) * (q[:, 2] < .15)   # the wide mouth runs back to the corner that features() draws
    return [('#8a5a34 #925f37 #99643a #a0693d #a76e40', .8 * np.maximum(crease((0, .070), (.040, .056)), crease((0, .134), (.050, .120)))), (MASK, np.maximum(mask, grin) * .97), (PINK, c.ear * .85 * c.soft(c.N[:, 2] - .45, .15)), ('white', c.chest * c.soft(.075 - np.abs(c.P[:, 0]) + c.jig, .012) * .9)]
