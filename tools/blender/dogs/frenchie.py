# DRAFT: never baked
SPEC = dict(coat='short', W=1.25, g=-.43, sn=.035, fl=.0144, tail=(1, .05, .30, 0), tr=(.040, .030), ear='bat', ear_size=(.165, .062, .22), gear='harness', tris=(12500, 3200),
    back=-.17, head=1.35, elbow=-.175, knee=-.165, hock=.145, muscle=.62, bulk=.012, eye=(.076, .035, .100), eye_r=.034, socket=.050, nose=.158, nose_size=1.45)

def head(): return [      # wide skull, short square muzzle under a nose roll, heavy lips
    E('head', H(0, 0.040, -0.020), (0.223, 0.203, 0.196), 0, 0.05), C('head', H(0, -0.020, 0.05), H(0, -0.030, 0.06 + SN), 0.128, 0.119, 0.05),
    E('head', H(0.050, -0.058, 0.090), (0.075, 0.075, 0.072), 0, 0.03), E('head', H(0.095, -0.035, 0.020), (0.095, 0.100, 0.100), 0, 0.05),
    C('head', H(0, 0.022, 0.158), H(0.060, 0.000, 0.140), 0.022, 0.020, 0.014), C('head', H(0, 0.098, 0.128), H(0.045, 0.104, 0.110), 0.013, 0.010, 0.016), C('head', H(0, 0.130, 0.108), H(0.040, 0.134, 0.092), 0.012, 0.009, 0.016),
    E('head', H(0.080, 0.078, 0.082), (0.050, 0.020, 0.040), -0.1, 0.04), E('neck', (0, 0.20, 0.50), (0.185, 0.175, 0.150), 0.4, 0.09)]
def jaws(): return [C('jaw', H(0, -0.090, 0.02), H(0, -0.092, SN * 0.85 + 0.085), 0.075, 0.066, 0.03), E('jaw', H(0, -0.095, 0.0), (0.088, 0.055, 0.080), 0, 0.04)]

PAINTS = {'frenchie': dict(coat='#a87245 #c28c5a #d6a571 #e5bb88 #f1d0a4', dark='#0e0b0c', lid='#4a3426', gear='#2f63c9')}

def marks(name, c):       # black mask, white chest
    q = c.q; return [('black', np.clip(c.hd * c.soft(q[:, 2] - .075 - 1.0 * np.maximum(0, q[:, 1] - .01) + c.jig * .3, .016) + c.ear * .55 * c.soft(c.N[:, 2] - .4, .2), 0, .96)), ('white', c.chest * c.soft(.05 - np.abs(c.P[:, 0]) + c.jig, .012) * .9)]
