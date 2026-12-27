SPEC = dict(coat='wool', W=1., g=-.61, sn=.14, fl=.11, tail=(4, .10, .60, .22), tr=(.052, .062), ear='flop', ear_size=(.215, .068, .019, .092), eye_r=.0295, socket=.039, gear='harness', tris=(15000, 3600))

PAINTS = {
    'doodle': dict(coat='#ac6a42 #be7b4c #cd8a57 #d79764 #e3ab79', muzzle=.15, ears=(.90, .82, .76), dark='#2a1410', lid='#b8703f', gear='#2f63c9'),
    'whiteDoodle': dict(coat='white', muzzle=.10, ears=(1.0, .965, .91), dark='#2b2226', lid='#e6dfe0'),
    'bernedoodle': dict(coat='black', dark='#0a090b', lid='#1d1a1d', gear='#5d6b4a'),
}

RUST = '#7c4526 #935531 #a7683f #b97b4e #d09a6a'
def marks(name, c):       # black, white and rust: brows, cheeks and legs rust; muzzle, blaze, chest, paws and tail tip white
    if name != 'bernedoodle': return []
    ax, y, z, j, soft = np.abs(c.q[:, 0]), c.q[:, 1], c.q[:, 2], c.jig, c.soft
    brow = c.hd * soft(.021 - np.hypot((ax - .058) * .85, y - .112) + j * .15, .004) * sm(z, .02, .05)
    cheek = c.hd * soft(.052 - np.hypot(np.hypot((ax - .105) * .6, y + .050), (z - .045) * .8) + j * .5, .008)
    side = c.trunk * soft(.050 - np.hypot(np.hypot(ax * 1.08 - .135, c.P[:, 1] + .03), (c.P[:, 2] - .50) * .5) + j, .012)      # a rust patch each side of the white chest
    white = [c.muzzle(.112), c.hd * soft(.019 * (1 - .8 * sm(y, .10, .19)) + .012 * sm(z, .10, .16) - ax - j * .2, .004) * sm(z, -.03, .02), c.chest * soft(.105 - np.abs(c.P[:, 0]) + j, .012), c.legs(.13), c.tip * soft(c.tip - .35 + j * 3, .1)]
    return [(RUST, np.maximum.reduce([brow, cheek, side, c.legs(.30)])), ('white', np.maximum.reduce(white))]
