# French bulldog, 29 cm (1 unit = 45 cm here): wide chest on short, bowed forelegs, a back that rises over the loin and falls to a stub tail, a square drawn head with
# round low-set eyes, a short wide muzzle, folds drawn as a few lines, bat ears
SPEC = dict(open=False, whisk=0, fuzz=120, coat='short', fur='tufts', cards=(0, 560, 0, 0), sn=.035, bulk=.006, tail=(1, .05, .30, 0), tr=(.034, .020), ear='bat', ear_size=(.136, .052, .14), ear_at=(.074, .088, -.030), gear='harness', tris=(8380, 2600), head=1.34, muscle=.62, stop=False,
    eye=(.0720, .0120, .0640), eye_r=.0178, eye_out=-.05, eye_round=.8, eye_yaw=.40, eye_open=(.72, .66, .06), lids=(.0044, .0034), smile=(.80, 1), yoke=(.045, .255, -.58), pad=-.125, corner=.055, jaw_at=(0, -.074, -.010), groove=.15, tongue_w=1.35, tongue=(.012, .056, .86), nose=.150, nose_size=.84, planes=.9, lip=.0032,
    at=dict(g=-.467, wither=(.140, .150), back=(.148, -.080), croup=(.138, -.200), rump=(.030, -.335), keel=(-.226, .155), stern=(-.060, .345), tuck=(-.095, -.140), chest=.224, loin=.114, hips=.122,
        shoulder=(.158, -.050, .285), elbow=(.180, -.200, .165), wrist=(.166, -.380, .200), paw=(.172, 0, .228), hip=(.086, .010, -.225), knee=(.128, -.190, -.140), hock=(.112, -.305, -.300), hpaw=(.112, 0, -.252),
        neck=(0, .225, .395), neck_r=(.150, .126), tail=(0, .080, -.305), bone=1.42, paw_r=1.22))

# a square skull, flat between the ears, a deep stop, and a short broad muzzle of its own whose upper lips hang over the jaw as two pads
HEAD = [(-.140, .056, -.070, .070, -.010, 2.2, 2.2), (-.105, .082, -.098, .104, -.014, 2.8, 2.2), (-.060, .094, -.110, .124, -.022, 3.4, 2.3), (-.015, .096, -.114, .130, -.028, 3.6, 2.4), (.024, .091, -.112, .125, -.030, 3.4, 2.5),
    (.046, .078, -.110, .113, -.034, 3.0, 2.6), (.062, .050, -.107, .099, -.040, 2.6, 2.7), (.076, .026, -.104, .086, -.046, 2.4, 2.8), (.096, .018, -.102, .078, -.050, 2.4, 2.9), (.116, .012, -.098, .068, -.050, 2.4, 2.8), (.130, .000, -.088, .050, -.048, 2.3, 2.6), (.138, -.016, -.072, .026, -.046, 2, 2)]
JAW_ = [(-.030, -.086, -.114, .052, -.098, 2.2, 2), (.025, -.090, -.124, .068, -.104, 2.5, 2.2), (.070, -.094, -.127, .064, -.108, 2.6, 2.3), (.100, -.096, -.124, .054, -.108, 2.5, 2.3), (.116, -.099, -.118, .036, -.107, 2.2, 2.2), (.123, -.105, -.112, .016, -.108, 2, 2)]
LIP = ((.134, -.058), (.126, -.074), (.112, -.0850), (.092, -.0860), (.072, -.0740), (.056, -.0540))      # the wide mouth of a bulldog: down from the nose round the pads, then up into the cheek
HEAD, JAW_, LIP = ([(z if z < .062 else .062 + (z - .062) * 1.24, *r) for z, *r in k] for k in (HEAD, JAW_, LIP))      # enough muzzle to see from the side
def head(): return [loft('head', HEAD), E('head', H(.062, .052, .046), (.032, .014, .018), .1, .026), E('head', H(.036, -.056, .114), (.037, .040, .034), 0, .014), E('head', H(.090, -.046, .000), (.038, .046, .054), 0, .040), C('neck', H(0, -.024, -.075), H(0, -.080, -.215), .110, .140, .07)]      # brow, pads of the lip, cheek

FOLDS = [((0, .041), (.020, .038), (.038, .024), (.056, .000), (.076, -.030)), ((0, .088), (.024, .084), (.046, .070))]      # seen from the front: the roll over the nose that runs down beside the muzzle, and one across the forehead
def front(x, y):              # how far forward the face reaches there
    z = np.linspace(-.05, .138, 160); T_ = np.array([h[:7] for h in HEAD]); t, b, w, m, n1, n2 = (np.interp(z, T_[:, 0], T_[:, i]) for i in range(1, 7)); return z[np.nonzero((x / w) ** n1 + (np.abs(y - m) / np.where(y > m, t - m, m - b)).clip(0) ** n2 <= 1)[0].max()]
def grooves():
    out = []
    for line, r in zip(FOLDS, (.0082, .0062)):
        for s in (-1, 1):
            for (x0, y0), (x1, y1) in zip(line, line[1:]): out.append(('c', None, np.array(H(s * x0, y0, front(x0, y0) + .003)), np.array(H(s * x1, y1, front(x1, y1) + .003)), (r, r), .012))
    return out

def extra(): return [C('neck', (0, .060, .200), (0, .190, .340), .156, .130, .08), E('body', (0, -.080, .250), (.198, .152, .128), .1, .07), E('body', (0, -.030, .020), (.146, .152, .180), 0, .08), E('hu', (SM['hip'][0] + .016, -.075, -.232), (.072, .122, .088), 0, .06)]

PAINTS = {'frenchie': dict(coat='#8a6a4e #ab8a69 #c8aa87 #dec7a6 #f0e2ca', ears=(.66, .58, .55), dark='#251713', lid='#5a463c', gear='#2f63c9', eyes=(('#2a140a', '#5e3820', '#8f5e38'),) * 2)}
MASK, PINK, ROLL, FOLD = '#171213 #221b1c #302828 #443a39 #60534f', '#c98f8c #d69f99 #e2aea6 #ebbdb3 #f3cdc2', '#b59370 #cfae8b #e2c8a7 #f0dcc1 #faeedb', '#5f4330 #73543f #886851 #9d7d65 #b1937b'

def marks(name, c):       # a small mask round the nose that stays under the eyes, a light forehead, rosy ears, white chest, and the folds: a few pen lines
    q, ax = c.q, np.abs(c.q[:, 0]); y, z = q[:, 1], q[:, 2]; j = (c.rn - .5) * .016; on = c.hd * (~c.ear)
    def line(*p, w=.0042):    # through points of the face seen from the front, thick in the middle and fading at both ends
        A = np.array(p, float); near = np.full(len(ax), 9.); at = np.zeros(len(ax)); v = np.stack([ax, y], 1)
        for i in range(len(A) - 1): d = A[i + 1] - A[i]; h = np.clip((v - A[i]) @ d / (d @ d), 0, 1); e_ = np.linalg.norm(v - A[i] - h[:, None] * d, axis=1); at = np.where(e_ < near, (i + h) / (len(A) - 1), at); near = np.minimum(near, e_)
        wd_ = w * np.sin(np.pi * (.5 + .5 * at)) ** .7 + .0003; return on * (z > .035) * (1 - sm(near, wd_ * .1, wd_))
    t_ = (y - EAR[1] + .030) / SPEC['ear_size'][0]; in_ = (ax - EAR[0] - SPEC['ear_size'][2] * SPEC['ear_size'][0] * t_) / (SPEC['ear_size'][1] * (1 + .25 * np.sin(np.pi * t_.clip(0, 1))))      # inside the ear: a rim of fur, rosy skin, a deep shade at its root
    mask = on * c.soft(z - .060 - .9 * np.maximum(0, y + .006) + j * .6, .006) * c.soft(.080 - ax + j * .6 - .25 * np.maximum(0, -y - .050), .008) * c.soft(.026 - y + j * .4, .005); brow = on * c.soft(y - .040, .020) * c.soft(.070 - ax, .025) * (z > 0)
    lay = lambda dy, w: np.maximum.reduce([line(*[(x_, y_ + dy) for x_, y_ in f_], w=w) for f_ in FOLDS]); folds, crest = lay(0, .0095), lay(.012, .0105)      # two folds of skin: a soft hollow, and the roll above it in the light
    rho = eye_rho(c.P); ring = on * sm(rho, 1.0, 1.15) * (1 - sm(rho, 1.45, 1.95))      # dark skin round the eyes joins the mask
    lz, ly = np.array(sorted(LIP)).T; d = y - np.interp(z, lz, ly); at_ = on * sm(z, .058, .080) * (c.N[:, 1] > -.8); lip = at_ * np.maximum(sm(-d, .0022, .0040) * (1 - sm(-d, .009, .017)), sm(d, .0018, .0034) * (1 - sm(d, .006, .015))); plane = mask * sm(c.N[:, 1], .15, .65) * sm(z, .070, .090)      # light lips along the line of the mouth, and light on the bridge
    back = (1 - c.hd) * (~c.ear) * sm(c.N[:, 1], .25, .80) * c.soft(.085 - np.abs(c.P[:, 0]) + c.jig, .030); under = (1 - c.hd) * (~c.ear) * np.maximum(sm(-c.N[:, 1], .05, .50) * (c.P[:, 1] > -.25), 1 - sm(c.P[:, 1], -.40, -.26))      # a sooty line down the back, a pale belly and pale feet
    return [('#5b4535 #775d48 #95785f #b3967a #cdb396', .75 * back), ('#b08a68 #cda882 #e3c39e #f3dcbc #fcefd9', .75 * under), (MASK, .75 * ring), (ROLL, .55 * brow), (MASK, .88 * mask), ('#40322e #524039 #675249 #806a5e #9d877a', np.maximum(.80 * lip, .85 * plane)), ('#4a3a36 #5d4a45 #735d57 #8c756d #a68e85', .70 * mask * np.exp(-((ax - .042) / .022) ** 2 - ((y + .038) / .019) ** 2)), (FOLD, .95 * folds), (ROLL, .65 * crest * (1 - folds)), (PINK, c.ear * .85 * c.soft(c.G[:, 2] - .30, .10) * c.soft(.86 - np.abs(in_), .06) * c.soft(.93 - t_, .03)), ('#5e2f28 #713c34 #884d43 #9f6256 #b67a6c', c.ear * .92 * c.soft(c.G[:, 2] - .30, .10) * (1 - sm(np.abs(in_ + .12), .10, .72)) * (1 - sm(t_, .30, .88))), ('#c9bab4 #ded0c8 #efe5da #f9f2e8 #fffcf4', c.chest * c.soft(.105 - np.abs(c.P[:, 0]) + c.jig, .008))]
