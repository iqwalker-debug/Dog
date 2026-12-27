SPEC = dict(coat='long', W=1., g=-.59, sn=.17, fl=.08, tail=(5, .10, .90, .50), tr=(.062, .084), ear='erect', ear_size=(.158, .058, .10), fringe=.7, lift=.017, nose=.236, socket=.030, gear='collar', tris=(14500, 3500))

def extra(): return [
    E('head', H(0.088, -0.034, -0.048), (0.072, 0.090, 0.052), 0, 0.05),                      # cheek ruff
    E('head', H(0.084, 0.108, -0.046), (0.062, 0.058, 0.046), 0, 0.04),                       # the ears grow out of the skull
    E('neck', (0, 0.240, 0.500), (0.178, 0.205, 0.145), 0.6, 0.08),                           # the thick collar of fur
    C('tail4', tail_pts[-1], tail_pts[-1] + (tail_pts[-1] - tail_pts[-2]) * 1.4 - (0, .03, 0), 0.074, 0.010, 0.03)]   # the plume ends in a point

def head(): return [                                                                          # broad flat skull, wedge muzzle
    E('head', H(0, 0.045, -0.024), (0.130, 0.111, 0.138), 0, 0.05), E('head', H(0, -0.030, -0.045), (0.106, 0.098, 0.105), 0, 0.06),
    C('head', H(0, -0.004, 0.05), H(0, -0.015, 0.194), 0.086, 0.050, 0.045),
    E('head', H(0.028, -0.038, 0.130), (0.038, 0.040, 0.070), 0, 0.022),
    E('head', H(0.066, -0.018, 0.030), (0.052, 0.062, 0.076), 0, 0.045),
    E('head', H(0.046, 0.042, 0.052), (0.070, 0.062, 0.064), 0, 0.03)]                         # a wide brow for the eyes to lie in

def jaws(): return [C('jaw', H(0, -0.074, 0.02), H(0, -0.076, 0.160), 0.049, 0.032, 0.03), E('jaw', H(0, -0.084, 0.0), (0.066, 0.040, 0.062), 0, 0.04)]

SLATE = '#363943 #3e414c #474b57 #525664 #606574'
PAINTS = {'husky': dict(coat=SLATE, dark='#0c0b0e', lid='#2c2d35', gear='#2aa6a0', eyes=(BLUE, BLUE))}

def marks(name, c):       # white below, on the legs, the mask, under the tail; a dark cap with a peak between the brows
    q, P, N, jig, soft = c.q, c.P, c.N, c.jig, c.soft; ax = np.abs(q[:, 0])
    low = c.trunk * np.maximum(soft(-.045 - c.y + .12 * sm(P[:, 2], .15, .42) - .11 * sm(-P[:, 2], .02, .20) * sm(np.abs(P[:, 0]), .08, .13), .014), soft(-.215 - c.z, .02) * soft(.03 - c.y, .02) * soft(.10 - np.abs(P[:, 0]), .02))
    cap = np.interp(ax, [0, .018, .045, .070, .095, .13], [.030, .050, .088, .092, .050, .000]) - .05 * (1 - sm(q[:, 2], -.03, .05)) * sm(ax, .05, .1)
    face = ~c.ear * soft(q[:, 2] + .10 + jig, .010) * np.maximum(soft(cap - q[:, 1] + jig * .25, .005), soft(1 - np.hypot((ax - .040) / .018, (q[:, 1] - .114) / .013) + jig * 3, .25) * (q[:, 2] > .02))   # with a light spot over each eye
    bridge = c.hd * soft(.013 - ax, .004) * (1 - sm(q[:, 2], .13, .19)) * (N[:, 1] > .3)
    L, wd, lean = SPEC['ear_size']; t = np.clip((q[:, 1] - .12) / L, 0, 1)
    inner = c.ear * sm(N[:, 2], .0, .3) * soft(wd * (1 - t ** 1.7) ** .8 * .62 - np.abs(ax - .078 - lean * L * t) + jig * .2, .006) * sm(t, .10, .25)      # dark rims
    under = c.tail * soft((P[:, 2] + .31) + jig * 2, .03)
    return [('white', np.maximum.reduce([low, c.legs(.33), c.chest, face * (1 - bridge), under])), ('#b89a9c #ccaeae #dcc2bf #e8d3cd #f2e3dc', inner)]
