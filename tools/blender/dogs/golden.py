# DRAFT: bakes, not looked at yet
SPEC = dict(coat='long', W=1., g=-.61, sn=.17, fl=.075, tail=(5, .10, -.55, -.12), tr=(.040, .030), ear='flop', ear_size=(.190, .066, .014, .110), gear='both', tris=(14000, 3400))

PALE = dict(golden='#c2985d #dcb87d #ecd09d #f5e0b9 #fcefd5', redGolden='#a5643a #c58650 #dca46c #ebbd89 #f7d6ab', creamGolden='#d3bb9a #e8d6b8 #f4e8d0 #fbf4e4 #fffbf2')
PAINTS = {
    'golden': dict(coat='#98602a #bc7f3b #d59a51 #e6b26a #f5cf94', muzzle=.10, ears=(.90, .80, .70), dark='#2a1610', lid='#8a5a2c', gear='#b7e34a'),
    'redGolden': dict(coat='#7c391d #a05127 #be6b37 #d1854c #e8a870', muzzle=.05, ears=(.90, .80, .70), dark='#2a120c', lid='#7a3a1c', gear='#26272b'),
    'creamGolden': dict(coat='#c0955f #dab47c #ebcc99 #f5dfb6 #fdf1d6', muzzle=.10, ears=(.90, .80, .70), dark='#2e1c16', lid='#a07850', gear='#d8364a'),
}

def marks(name, c):       # paler feathers, belly and muzzle
    return [(PALE[name], np.clip(.75 * c.feather * c.body * (1 - .55 * sel(c.w, 'neck')) + .5 * c.hd * sm(c.q[:, 2], .06, .14) + .35 * c.body * sm(-c.P[:, 1], .05, .2), 0, .85))]
