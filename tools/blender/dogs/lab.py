SPEC = dict(coat='short', W=.95, g=-.59, sn=.18, fl=.0204, tail=(4, .11, -.35, -.06), tr=(.050, .017), eye_r=.0285, socket=.0365, ear='flop', ear_size=(.190, .066, .0130, .092), gear='harness', tris=(12500, 3200))

def grooves():
    return [('c', None, np.array([0, 0.262, 0.28]), np.array([0, 0.246, -0.22]), (0.022, 0.022), 0.035),   # along the spine
            ('c', None, np.array(H(0, 0.165, 0.08)), np.array(H(0, 0.09, 0.115)), (0.010, 0.010), 0.03)]   # between the brows

PAINTS = {'lab': dict(coat='#201f22 #242326 #29282a #2f2d2f #353335', dark='#08070a', lid='#1d1c1f', gear='#7b3fb0')}
