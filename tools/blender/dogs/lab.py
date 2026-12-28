# Labrador, 57 cm: broad skull, strong short neck, barrel ribs, thick otter tail, a coat so short that every muscle shows
SPEC = dict(coat='short', sn=.160, bulk=.005, tail=(4, .11, -.35, -.06), tr=(.044, .014), ear='flop', ear_size=(.158, .054, .0060, .10), ear_at=(.084, .082, -.030), gear='harness', tris=(9000, 2600), head=1.0, nose_size=.90, face_k=(1.12, 1.02, 1.12, 1.07, 1.08, 1.04),
    at=dict(g=-.633, bone=1.34, paw_r=1.20, keel=(-.205, .235), chest=.168, loin=.134, hips=.146, tuck=(-.108, -.175), neck_r=(.130, .098)))

def extra(): return [C('neck', (0, .150, .300), (0, .300, .500), .138, .114, .10), E('body', (0, -.060, .440), (.090, .130, .080), .2, .07), C('body', (0, .120, -.380), tail_pts[1], .056, .044, .06)]   # filled neck, deep breast, a tail that is thick from the root

PAINTS = {'lab': dict(coat='#201f22 #242326 #29282a #2f2d2f #353335', dark='#08070a', lid='#1d1c1f', gear='#7b3fb0')}
