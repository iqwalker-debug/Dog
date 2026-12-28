# Goldendoodle, 57 cm: the frame of a golden under loose curls; a round topknot, long hanging ears, a beard
SPEC = dict(coat='wool', wisps=0, sn=.150, nose=.216, tail=(4, .10, .60, .22), tr=(.036, .050), ear='flop', ear_size=(.200, .062, .0120, .10), ear_at=(.092, .078, -.030), gear='harness', tris=(8200, 2600), head=.95, face_k=(1.06, 1.02, .98, 1.02, 1.05, .95), stop=False,
    at=dict(g=-.655, bone=1.12, paw_r=1.12, tuck=(-.100, -.175), loin=.126, hips=.138, chest=.150, neck_r=(.110, .082)))

def extra(): return [
    E('head', H(0, .092, -.030), (.108, .070, .108), 0, .05), E('head', H(.082, .010, -.030), (.040, .080, .070), 0, .05),                  # topknot and the hair over the cheeks
    E('head', H(.030, -.034, .120), (.028, .032, .050), 0, .03),                       # moustache
    C('neck', (0, .150, .300), (0, .300, .490), .132, .108, .10), E('body', (0, -.060, .440), (.096, .140, .080), .20, .07), E('hu', (SM['hip'][0] + .010, -.090, -.380), (.060, .150, .066), -.12, .05),
    E(f"tail{TAIL['n'] - 1}", tail_pts[-1], (.056, .056, .066), 0, .04)]
def jaws(): return jaw_shapes() + [E('jaw', H(0, -.080, .100), (.034, .026, .062), 0, .03)]

PAINTS = {
    'doodle': dict(coat='#b07a58 #c58e68 #d5a27a #e2b58f #eecaa8', muzzle=.15, ears=(.90, .82, .76), dark='#2a1410', lid='#b8703f', gear='#2f63c9'),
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
