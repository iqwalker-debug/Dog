# Labrador, 57 cm: broad skull, strong short neck, barrel ribs, thick otter tail, a coat so short that every muscle shows
SPEC = dict(coat='short', sn=.146, bulk=.005, tail=(4, .11, -.35, -.06), tr=(.056, .020), ear='flop', ear_size=(.158, .054, .0060, .10), ear_at=(.084, .082, -.030), gear='harness', tris=(9000, 2600), head=1.05, nose_size=.90, face_k=(1.20, 1.08, 1.20, 1.14, 1.08, 1.10),
    at=dict(g=-.633, bone=1.56, paw_r=1.34, keel=(-.238, .225), chest=.186, loin=.158, hips=.162, tuck=(-.158, -.175), neck_r=(.150, .122)))

def extra(): return [C('neck', (0, .150, .300), (0, .300, .500), .154, .134, .10), E('body', (0, -.075, .435), (.110, .145, .090), .2, .07), E('body', (0, -.020, .060), (.176, .185, .250), .05, .08), C('body', (0, .120, -.380), tail_pts[1], .070, .058, .06), C('tail1', tail_pts[1], tail_pts[3], .052, .036, .03)]   # filled neck, deep breast, a tail that is thick from the root

PAINTS = {'lab': dict(coat='#201f22 #242326 #29282a #2f2d2f #353335', dark='#08070a', lid='#1d1c1f', gear='#7b3fb0')}
