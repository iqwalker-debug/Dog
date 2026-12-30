# French bulldog, 29 cm (1 unit = 45 cm here): wide chest on short, bowed forelegs, a back that rises over the loin and falls to a stub tail, a square drawn head with
# round low-set eyes, a short wide muzzle, folds drawn as a few lines, bat ears
SPEC = dict(open=False, whisk=0, fuzz=120, coat='short', fur='tufts', cards=(0, 560, 0, 0), sn=.035, bulk=.006, tail=(1, .05, .30, 0), tr=(.034, .020), ear='bat', ear_size=(.138, .047, .22), ear_at=(.080, .080, -.034), gear='harness', tris=(8380, 2600), head=1.22, muscle=.62, stop=False,
    eye=(.0875, .0120, .0620), eye_r=.0228, eye_out=-.07, eye_round=1, eye_yaw=.56, eye_open=(.72, .74, .04), lids=(0, 0), smile=(.80, 1), yoke=(.045, .255, -.58), pad=-.125, corner=.055, jaw_at=(0, -.070, -.010), tongue=(.012, .050, .62), nose=.118, nose_size=.95,
    at=dict(g=-.467, wither=(.140, .150), back=(.148, -.080), croup=(.138, -.200), rump=(.030, -.335), keel=(-.226, .155), stern=(-.060, .345), tuck=(-.095, -.140), chest=.224, loin=.114, hips=.134,
        shoulder=(.158, -.050, .285), elbow=(.180, -.200, .165), wrist=(.166, -.380, .200), paw=(.172, 0, .228), hip=(.086, .010, -.225), knee=(.128, -.190, -.140), hock=(.112, -.305, -.300), hpaw=(.112, 0, -.252),
        neck=(0, .225, .395), neck_r=(.164, .142), tail=(0, .080, -.305), bone=1.42, paw_r=1.22))

HEAD = [(-.140, .060, -.074, .082, -.010, 2.2, 2.2), (-.105, .086, -.102, .124, -.018, 2.6, 2.3), (-.060, .097, -.116, .147, -.028, 3.0, 2.4), (-.015, .098, -.120, .154, -.036, 3.1, 2.5), (.024, .093, -.118, .149, -.040, 3.0, 2.6),
    (.050, .082, -.114, .136, -.044, 2.8, 2.7), (.070, .062, -.110, .120, -.050, 2.5, 2.8), (.084, .036, -.106, .105, -.056, 2.3, 2.9), (.098, .018, -.102, .092, -.058, 2.2, 2.9), (.110, .006, -.095, .076, -.056, 2.2, 2.8), (.119, -.006, -.084, .054, -.052, 2.2, 2.6), (.124, -.020, -.070, .028, -.048, 2, 2)]
JAW_ = [(-.030, -.086, -.114, .056, -.098, 2.2, 2), (.025, -.090, -.124, .076, -.104, 2.5, 2.2), (.060, -.092, -.126, .073, -.106, 2.6, 2.3), (.086, -.094, -.121, .058, -.106, 2.5, 2.3), (.100, -.097, -.115, .038, -.105, 2.2, 2.2), (.106, -.103, -.109, .016, -.106, 2, 2)]
slim = lambda K: [(z, t, b, w * float(np.interp(z, (.045, .075, .125), (1, .88, .86))), *n) for z, t, b, w, *n in K]; HEAD, JAW_ = slim(HEAD), slim(JAW_)      # the muzzle is a box of its own, narrower than the cheeks
LIP = ((.121, -.058), (.114, -.068), (.102, -.0735), (.086, -.0715), (.068, -.0590), (.054, -.0420))      # the wide mouth of a bulldog: a little down from the nose, then up into a smile
def head(): return [loft('head', HEAD), E('head', H(.066, .054, .050), (.032, .014, .018), .1, .030), E('head', H(.040, -.052, .088), (.040, .032, .030), 0, .020), E('head', H(.112, -.050, .010), (.040, .048, .056), 0, .045)]      # brow, cushions of the lip, cheek

FOLDS = [((0, .041), (.020, .038), (.040, .024), (.058, -.004), (.074, -.036)), ((0, .088), (.024, .084), (.046, .070))]      # seen from the front: the roll over the nose that runs down beside the muzzle, and one across the forehead
def front(x, y):              # how far forward the face reaches there
    z = np.linspace(-.05, .123, 160); T_ = np.array([h[:7] for h in HEAD]); t, b, w, m, n1, n2 = (np.interp(z, T_[:, 0], T_[:, i]) for i in range(1, 7)); return z[np.nonzero((x / w) ** n1 + (np.abs(y - m) / np.where(y > m, t - m, m - b)).clip(0) ** n2 <= 1)[0].max()]
def grooves():
    out = []
    for line, r in zip(FOLDS, (.0082, .0062)):
        for s in (-1, 1):
            for (x0, y0), (x1, y1) in zip(line, line[1:]): out.append(('c', None, np.array(H(s * x0, y0, front(x0, y0) + .003)), np.array(H(s * x1, y1, front(x1, y1) + .003)), (r, r), .012))
    return out

def extra(): return [C('neck', (0, .060, .200), (0, .190, .340), .162, .146, .08), E('body', (0, -.080, .250), (.198, .152, .128), .1, .07), E('body', (0, -.030, .020), (.146, .152, .180), 0, .08), E('hu', (SM['hip'][0] + .010, -.080, -.220), (.060, .118, .080), 0, .06)]

PAINTS = {'frenchie': dict(coat='#8d5a33 #b37c49 #d09c67 #e6bb8a #f5d9b2', ears=(.66, .58, .55), dark='#251713', lid='#d6a062', gear='#2f63c9', eyes=(('#1c0d08', '#3c2217', '#7a5038'),) * 2)}
MASK, PINK, ROLL, FOLD = '#221817 #30221f #41302b #574239 #6f574b', '#c98582 #d6948f #e2a49c #ebb4aa #f3c6ba', '#c08a57 #d8a570 #eabd88 #f6d5a9 #fdeacb', '#6e4226 #805032 #95623f #a9754f #bc8960'

def marks(name, c):       # a small mask round the nose that stays under the eyes, a light forehead, rosy ears, white chest, and the folds: a few pen lines
    q, ax = c.q, np.abs(c.q[:, 0]); y, z = q[:, 1], q[:, 2]; j = (c.rn - .5) * .016; on = c.hd * (~c.ear)
    def line(*p, w=.0042):    # through points of the face seen from the front, thick in the middle and fading at both ends
        A = np.array(p, float); near = np.full(len(ax), 9.); at = np.zeros(len(ax)); v = np.stack([ax, y], 1)
        for i in range(len(A) - 1): d = A[i + 1] - A[i]; h = np.clip((v - A[i]) @ d / (d @ d), 0, 1); e_ = np.linalg.norm(v - A[i] - h[:, None] * d, axis=1); at = np.where(e_ < near, (i + h) / (len(A) - 1), at); near = np.minimum(near, e_)
        wd_ = w * np.sin(np.pi * (.5 + .5 * at)) ** .7 + .0003; return on * (z > .035) * (1 - sm(near, wd_ * .1, wd_))
    t_ = (y - EAR[1] + .030) / SPEC['ear_size'][0]; in_ = (ax - EAR[0] - SPEC['ear_size'][2] * SPEC['ear_size'][0] * t_) / (SPEC['ear_size'][1] * (1 + .25 * np.sin(np.pi * t_.clip(0, 1))))      # inside the ear: a rim of fur, rosy skin, a deep shade at its root
    mask = on * c.soft(z - .076 - .9 * np.maximum(0, y + .012) + j * .4, .003) * c.soft(.090 - ax + j * .4, .003) * c.soft(.022 - y + j * .4, .003); brow = on * c.soft(y - .040, .020) * c.soft(.070 - ax, .025) * (z > 0)
    lay = lambda dy, w: np.maximum.reduce([line(*[(x_, y_ + dy) for x_, y_ in f_], w=w) for f_ in FOLDS]); folds, crest = lay(0, .0095), lay(.012, .0105)      # two folds of skin: a soft hollow, and the roll above it in the light
    rho = eye_rho(c.P); ring = on * sm(rho, 1.0, 1.15) * (1 - sm(rho, 1.45, 1.95))      # dark skin round the eyes joins the mask
    back = (1 - c.hd) * (~c.ear) * sm(c.N[:, 1], .25, .80) * c.soft(.085 - np.abs(c.P[:, 0]) + c.jig, .030); under = (1 - c.hd) * (~c.ear) * np.maximum(sm(-c.N[:, 1], .05, .50) * (c.P[:, 1] > -.25), 1 - sm(c.P[:, 1], -.40, -.26))      # a sooty line down the back, a pale belly and pale feet
    return [('#5d3a26 #7a4f33 #996845 #b8865d #d3a67c', .75 * back), ('#b08a68 #cda882 #e3c39e #f3dcbc #fcefd9', .75 * under), (MASK, .75 * ring), (ROLL, .55 * brow), (MASK, .88 * mask), (FOLD, .95 * folds), (ROLL, .65 * crest * (1 - folds)), (PINK, c.ear * .85 * c.soft(c.G[:, 2] - .30, .10) * c.soft(.86 - np.abs(in_), .06) * c.soft(.93 - t_, .03)), ('#5e2f28 #713c34 #884d43 #9f6256 #b67a6c', c.ear * .92 * c.soft(c.G[:, 2] - .30, .10) * (1 - sm(np.abs(in_ + .12), .10, .72)) * (1 - sm(t_, .30, .88))), ('#c9bab4 #ded0c8 #efe5da #f9f2e8 #fffcf4', c.chest * c.soft(.105 - np.abs(c.P[:, 0]) + c.jig, .008))]
