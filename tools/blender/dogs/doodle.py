SPEC = dict(coat='wool', W=1., g=-.61, sn=.14, fl=.11, tail=(4, .10, .60, .22), tr=(.052, .062), ear='flop', ear_size=(.215, .068, .019, .092), eye_r=.0295, socket=.039, gear='harness', tris=(15000, 3600))

PAINTS = {
    'doodle': dict(coat='#ac6a42 #be7b4c #cd8a57 #d79764 #e3ab79', muzzle=.15, ears=(.90, .82, .76), dark='#2a1410', lid='#8a4a2a', gear='#2f63c9'),
    'whiteDoodle': dict(coat='white', muzzle=.10, ears=(1.0, .965, .91), dark='#2b2226', lid='#b9aeb0'),
    # 'bernedoodle': dict(coat='black', dark='#0a090b', lid='#1d1a1d', gear='#5d6b4a'),   # draft, not finished: turn on here and in src/breeds.js
}

def marks(name, c):
    if name == 'bernedoodle': return [('white', np.maximum.reduce([c.muzzle(.105), c.blaze(.016, .13), c.chest * c.soft(.115 - np.abs(c.P[:, 0]) + c.jig, .02), c.legs(.115), c.tip * c.soft(c.tip - .35 + c.jig * 3, .1)]))]
    return []
