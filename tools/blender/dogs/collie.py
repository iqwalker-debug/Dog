# DRAFT: never baked
SPEC = dict(coat='long', W=.92, g=-.64, sn=.165, fl=.07, tail=(5, .10, -.55, -.12), tr=(.040, .034), ear='tipped', ear_size=(.150, .056, .55), gear='', tris=(14000, 3400))

def extra(): return [E('neck', (0, 0.16, 0.53), (0.150, 0.170, 0.115), 0.4, 0.07)]             # mane

PAINTS = {
    'collie': dict(coat='black', dark='#0a090b', lid='#1d1a1d'),
    'aussie': dict(coat='#575c69 #737a88 #8f96a3 #a9afba #c6cad2', dark='#121013', lid='#7a4526', eyes=(BROWN, BLUE)),
}

def marks(name, c):
    P, q, jig, soft = c.P, c.q, c.jig, c.soft
    ring = c.trunk * soft(P[:, 2] - .42 + jig * 1.4 - .55 * np.maximum(0, P[:, 1] - .18), .02) * soft(.40 - P[:, 1])
    white = ('white', np.maximum.reduce([c.muzzle(.115), c.blaze(.014, .20), ring if name == 'collie' else c.chest, c.legs(.20), c.tail * soft(c.tip - .4 + jig * 3, .1)]))
    if name == 'collie': return [white]
    blot = soft(noise(P * 11) * .6 + noise(P * 23 + 7) * .4 - .56, .02) * ((c.hd < .5) | (q[:, 1] > .05))
    return [('black', blot), ('#7a3f20 #97542c #b0683a #c37c4b #d69465', c.hd * soft(.030 - q[:, 1] + jig * .3, .012) + c.legs(.30) * .8), white]
