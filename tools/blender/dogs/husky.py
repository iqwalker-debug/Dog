# DRAFT: bakes, not looked at yet
SPEC = dict(coat='long', W=1., g=-.59, sn=.17, fl=.08, tail=(5, .10, .90, .50), tr=(.060, .050), ear='erect', ear_size=(.135, .050, .10), fringe=.6, gear='collar', tris=(14000, 3400))

def extra(): return [E('head', H(0.088, -0.035, -0.020), (0.062, 0.088, 0.060), 0, 0.05)]      # cheek ruff

PAINTS = {'husky': dict(coat='black', dark='#0a090b', lid='#242124', gear='#2aa6a0')}

def marks(name, c):       # white below, on the legs, the mask, the brows and the tip of the tail
    q, P, N, jig, soft = c.q, c.P, c.N, c.jig, c.soft
    low = c.trunk * np.maximum.reduce([soft(-.055 - c.y + .10 * sm(P[:, 2], .1, .4), .018), soft(-.215 - c.z, .02) * soft(.045 - c.y, .02)])
    face = c.hd * np.maximum(soft(-.004 - q[:, 1] + jig * .4 + .030 * sm(q[:, 2], .08, .13)), soft(.021 - np.hypot(np.abs(q[:, 0]) - .052, q[:, 1] - .092) + jig * .15, .004) * (q[:, 2] > .02))
    inner = c.ear * soft((N * [0, .1, 1]).sum(1) - .35, .15) * .8
    return [('white', np.maximum.reduce([low, c.legs(.30), c.chest, face, c.muzzle(.128), c.blaze(.008, .16), c.tail * soft(c.tip - .5 + jig * 3, .12), inner]))]
