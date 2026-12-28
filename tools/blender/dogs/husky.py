# Siberian husky, 56 cm: light and leggy, a wedge of a head with slanted eyes, thick ears set close and high, a full ruff, the tail a brush over the back
SPEC = dict(coat='long', sn=.156, tail=(5, .10, .90, .50), tr=(.040, .046), ear='erect', ear_size=(.150, .050, .10), ear_at=(.056, .088, -.042), fringe=.7, wisps=0, lift=.012, gear='collar', tris=(8600, 2600), head=.95,
    face_k=(1.02, 1, .98, 1.02, 1.12, .88), eye_open=(.62, .46, .20), eye=(.0560, .0400, .0560), at=dict(g=-.633, bone=1.20, paw_r=1.14, chest=.156, tuck=(-.090, -.175), loin=.116, hips=.134, neck_r=(.120, .088)))

def extra():
    s = [C('neck', (0, .150, .300), (0, .310, .500), .140, .116, .10), E('neck', (0, .150, .455), (.140, .190, .115), .55, .08), E('body', (0, -.070, .450), (.096, .140, .084), .20, .07),   # the ruff
        E('body', (0, -.135, .140), (.080, .075, .200), .08, .07), E('body', (0, -.095, -.050), (.060, .070, .180), -.18, .07), E('hu', (SM['hip'][0] + .010, -.080, -.400), (.056, .160, .066), -.12, .05),
        E('head', H(.078, -.030, -.040), (.044, .070, .046), 0, .04), E('head', H(.054, .092, -.044), (.036, .040, .030), 0, .03)] + fringe_locks(.7, 0, .7, 0)     # cheek ruff; the ears grow out of the skull
    for i, r in enumerate((.044, .062, .070, .064, .046)): s.append(E(f'tail{i}', (tail_pts[i] + tail_pts[i + 1]) / 2, (r, r, .072), 0, .035))
    return s + [C('tail4', tail_pts[-1], tail_pts[-1] + (tail_pts[-1] - tail_pts[-2]) * .9, .044, .008, .03)]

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
