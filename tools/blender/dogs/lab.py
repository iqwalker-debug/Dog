# Labrador, 57 cm: broad skull, strong short neck, barrel ribs, thick otter tail, a coat so short that every muscle shows
SPEC = dict(coat='short', sn=.172, bulk=.005, tail=(4, .11, -.35, -.06), tr=(.044, .014), ear='flop', ear_size=(.158, .054, .0060, .10), ear_at=(.084, .082, -.030), gear='harness', tris=(9600, 2600), head=.95, face_k=(1.08, 1, 1.12, 1.05, 1.08, 1.08),
    at=dict(g=-.633, bone=1.14, paw_r=1.08, chest=.160, loin=.126, hips=.140, tuck=(-.090, -.175), neck_r=(.118, .088)))

def extra(): return [C('neck', (0, .150, .300), (0, .300, .500), .120, .100, .10), E('body', (0, -.060, .440), (.090, .130, .080), .2, .07), C('body', (0, .120, -.380), tail_pts[1], .056, .044, .06)]   # filled neck, deep breast, a tail that is thick from the root

PAINTS = {'lab': dict(coat='#201f22 #242326 #29282a #2f2d2f #353335', dark='#08070a', lid='#1d1c1f', gear='#7b3fb0')}
