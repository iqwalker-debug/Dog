"""Paints the five pictures on the walls of the halt (no lettering): python3 tools/posters.py -> public/bake/posters.webp
One 1024 x 768 picture; each poster has its own rectangle in AT (src/levels/trail.js uses the same numbers)."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AT = dict(coast=(0, 0, 364, 512), train=(364, 0, 354, 512), dog=(718, 0, 306, 432), route=(0, 512, 341, 256), line=(364, 512, 660, 256)) # line = the tall sheet, painted lying on its side
Z = 4; r = random.Random(7); sheet = Image.new('RGB', (1024, 768), '#efe6cf')
def canvas(w, h, top, bottom): # a sky that runs from one color to the other
    t = np.linspace(0, 1, h * Z)[:, None, None]; a, b = (np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in (top, bottom)); im = Image.fromarray(np.broadcast_to(a + (b - a) * t, (h * Z, w * Z, 3)).astype('u1')); return im, ImageDraw.Draw(im)
def oval(d, x, y, a, b, c): d.ellipse([(x - a) * Z, (y - b) * Z, (x + a) * Z, (y + b) * Z], fill=c)
def poly(d, p, c): d.polygon([(x * Z, y * Z) for x, y in p], fill=c)
def ridge(d, w, y, amp, k, c, base): poly(d, [(0, base)] + [(x, y - amp * (.5 + .3 * math.sin(x * k) + .2 * math.sin(x * k * 2.7 + 1))) for x in range(0, w + 5, 4)] + [(w, base)], c)
def cloud(d, x, y, s): # shade below, white heads above
    q = [(r.uniform(-1, 1), r.uniform(-.5, .1), r.uniform(.28, .5)) for _ in range(9)]
    for dy, c in ((.16, '#a9c6e6'), (0, '#ffffff')):
        for a, b, k in q: oval(d, x + a * s, y + (b + dy) * s, k * s, k * s * .8, c)
def put(im, name, frame='#fbf5e4', edge=11):
    x, y, w, h = AT[name]; im = im.resize((w, h), Image.LANCZOS); q = Image.new('RGB', (w, h), frame); q.paste(im.crop((edge, edge, w - edge, h - edge)), (edge, edge))
    g = np.random.default_rng(len(name)); n = np.asarray(Image.fromarray((g.random((h // 40 + 2, w // 40 + 2)) * 255).astype('u1')).resize((w, h), Image.BICUBIC), float) / 255; a = np.asarray(q, float) * (.90 + .12 * n[..., None]); a[h // 2 - 1:h // 2 + 1] *= .93 # sun-bleached patches and one fold
    sheet.paste(Image.fromarray(np.clip(a * (1, .985, .95), 0, 255).astype('u1')), (x, y))
def flowers(d, w, y0, y1, n, cols):
    for i in range(n): y = y0 + (y1 - y0) * (i / n) ** 1.4; s = 1.6 + 7 * ((y - y0) / (y1 - y0)) ** 1.5; x = r.uniform(0, w); c = r.choice(cols); [oval(d, x + math.cos(a) * s * .8, y + math.sin(a) * s * .7, s * .6, s * .5, c) for a in (0, 1.26, 2.5, 3.8, 5)]; oval(d, x, y, s * .4, s * .36, '#ffd84a')

w, h = AT['coast'][2:]; im, d = canvas(w, h, '#1f66c8', '#a8dcf4') # the sea, a headland with a lighthouse, a sail
cloud(d, 250, 150, 80); cloud(d, 90, 215, 46); poly(d, [(0, 262), (w, 262), (w, h), (0, h)], '#1d6fb4'); poly(d, [(0, 330), (w, 318), (w, h), (0, h)], '#2f9fc6'); [oval(d, r.uniform(0, w), r.uniform(268, 400), r.uniform(6, 22), 1.5, '#d8f4fb') for _ in range(46)]
poly(d, [(0, 236), (60, 224), (120, 240), (150, 272), (128, 300), (0, 316)], '#7a6a5e'); poly(d, [(0, 224), (62, 212), (124, 236), (140, 256), (80, 250), (0, 262)], '#5aa03c'); poly(d, [(66, 214), (72, 140), (92, 140), (98, 218)], '#fbf7ee'); poly(d, [(69, 176), (95, 176), (96.5, 196), (67.5, 196)], '#d8452e'); poly(d, [(70, 140), (94, 140), (82, 120)], '#d8452e')
poly(d, [(232, 330), (232, 268), (268, 326)], '#fff8ea'); poly(d, [(228, 330), (228, 282), (208, 326)], '#ffd9a0'); poly(d, [(204, 334), (272, 334), (260, 346), (214, 346)], '#8c3b26'); ridge(d, w, 430, 40, .02, '#3f8a34', h); flowers(d, w, 405, 505, 90, ['#ff7eb0', '#ffffff', '#ffb52e', '#6f7cf0']); put(im, 'coast')

w, h = AT['train'][2:]; im, d = canvas(w, h, '#ff9d5c', '#ffe9b0') # evening: hills behind hills, a small red train on a bridge
oval(d, 236, 150, 46, 46, '#fff6d8'); ridge(d, w, 250, 90, .017, '#c77a86', h); ridge(d, w, 300, 80, .025, '#8a5f94', h); ridge(d, w, 356, 60, .02, '#4e4a86', h); poly(d, [(0, 420), (w, 400), (w, h), (0, h)], '#2f5f9a'); [oval(d, 236 + r.uniform(-50, 50), r.uniform(425, 505), r.uniform(8, 30), 1.6, '#ffd9a0') for _ in range(26)]
poly(d, [(0, 352), (w, 338), (w, 350), (0, 364)], '#3a2c40'); [poly(d, [(x, 354 - x * .04), (x + 12, 354 - x * .04), (x + 16, 452), (x - 4, 452)], '#3a2c40') for x in range(24, w, 74)]
for i, x in enumerate((70, 142, 214)): y = 350 - x * .04; poly(d, [(x, y), (x, y - 34), (x + 68, y - 37), (x + (68 if i < 2 else 82), y - 3)], '#d23a2c'); poly(d, [(x, y - 11), (x + 68, y - 14), (x + 68, y - 9), (x, y - 6)], '#ffe6b8'); [poly(d, [(x + 8 + k * 15, y - 28), (x + 19 + k * 15, y - 28.5), (x + 19 + k * 15, y - 17), (x + 8 + k * 15, y - 16.5)], '#fff3c4') for k in range(4)]
poly(d, [(0, h), (0, 440), (30, 420), (62, 452), (90, h)], '#1f2748'); poly(d, [(w, h), (w, 430), (w - 44, 462), (w - 70, h)], '#1f2748'); put(im, 'train', '#f6ead0')

w, h = AT['dog'][2:]; im, d = canvas(w, h, '#3f9ae0', '#d6f2f6') # a golden dog among flowers
cloud(d, 80, 90, 50); cloud(d, 240, 130, 40); ridge(d, w, 250, 36, .024, '#6fb95a', h); ridge(d, w, 290, 26, .03, '#4c9c3c', h)
F, D_, L = '#e8a24a', '#b86f2a', '#ffd694'; oval(d, 196, 262, 58, 78, F); oval(d, 214, 300, 52, 52, D_); oval(d, 172, 250, 34, 66, L); poly(d, [(140, 290), (166, 290), (164, 376), (140, 376)], L); poly(d, [(176, 300), (200, 300), (198, 376), (174, 376)], F); oval(d, 158, 170, 46, 44, F); oval(d, 130, 186, 32, 21, L); oval(d, 196, 180, 17, 38, D_); oval(d, 103, 180, 8, 6.5, '#2a1c1c'); oval(d, 146, 160, 5.5, 6.5, '#2a1c1c'); oval(d, 144.5, 157.5, 1.8, 2, '#ffffff'); poly(d, [(108, 199), (134, 204), (130, 224), (117, 222)], '#f07f8c'); poly(d, [(136, 214), (190, 222), (186, 236), (140, 228)], '#d8342e')
[oval(d, 262 + 6 * math.sin(k), 290 - k * 9, 15 - k * .8, 13, F) for k in range(9)]; flowers(d, w, 330, 425, 120, ['#ff7eb0', '#ffffff', '#8b7cf0', '#ffb52e']); put(im, 'dog')

w, h = AT['route'][2:]; im, d = canvas(w, h, '#7fc4e0', '#5eb0d6') # a map of the line along the shore
poly(d, [(0, 0), (w, 0), (w, 70), (280, 110), (230, 96), (180, 150), (120, 140), (90, 200), (0, 214)], '#f1e6bd'); poly(d, [(0, 0), (w, 0), (w, 34), (240, 60), (150, 84), (70, 130), (0, 150)], '#a9cf83')
P = [(14, 196), (62, 170), (110, 118), (168, 118), (222, 74), (280, 84), (330, 44)]; d.line([(x * Z, y * Z) for x, y in P], fill='#d23a2c', width=5 * Z, joint='curve'); [(oval(d, x, y, 7, 7, '#d23a2c'), oval(d, x, y, 4, 4, '#ffffff')) for x, y in P[1:-1]]; [oval(d, r.uniform(20, 300), r.uniform(12, 50), 9, 7, '#6aa84f') for _ in range(16)]; [oval(d, r.uniform(140, 330), r.uniform(150, 245), 9, 1.3, '#d8f1f8') for _ in range(16)]; poly(d, [(256, 200), (256, 170), (276, 198)], '#ffffff'); poly(d, [(244, 203), (280, 203), (272, 211), (250, 211)], '#8c3b26'); put(im, 'route', edge=8)

w, h = 256, 660; im, d = canvas(w, h, '#f7efd9', '#efe3c4') # the tall sheet: the line as a string of stops, each with its own small picture
d.line([(56 * Z, 60 * Z), (56 * Z, 610 * Z)], fill='#2f6fb0', width=7 * Z)
for i in range(6):
    y = 76 + i * 102; oval(d, 56, y, 14, 14, '#2f6fb0'); oval(d, 56, y, 8, 8, '#ffffff'); x = 160; d.rounded_rectangle([(x - 62) * Z, (y - 38) * Z, (x + 62) * Z, (y + 38) * Z], 10 * Z, fill=['#8fd0f0', '#ffd98a', '#bfe39a', '#f7b7c8', '#9fc6ee', '#ffe2a0'][i])
    if i == 0: poly(d, [(x - 62, y + 8), (x + 62, y + 4), (x + 62, y + 28), (x - 62, y + 28)], '#2b7fc0'); oval(d, x + 30, y - 14, 12, 12, '#fff3b8')
    if i in (1, 5): [oval(d, x + 14 * math.cos(a), y + 14 * math.sin(a), 10, 10, '#ff8a2e' if i == 1 else '#f2588c') for a in np.arange(0, 6.2, 1.05)]; oval(d, x, y, 9, 9, '#7a3f1c' if i == 1 else '#ffd84a')
    if i == 2: poly(d, [(x - 5, y + 32), (x + 5, y + 32), (x + 4, y), (x - 4, y)], '#7a5230'); [oval(d, x + a, y + b, 19, 16, '#3f8a34') for a, b in ((-16, -6), (14, -4), (0, -18))]
    if i == 3: oval(d, x, y + 10, 15, 12, '#8a3f55'); [oval(d, x + a, y + b, 6.5, 8, '#8a3f55') for a, b in ((-20, -4), (-8, -16), (8, -16), (20, -4))]
    if i == 4: poly(d, [(x - 50, y + 28), (x - 14, y - 26), (x + 6, y + 2), (x + 24, y - 14), (x + 54, y + 28)], '#4d5f9c'); poly(d, [(x - 24, y - 11), (x - 14, y - 26), (x - 5, y - 13), (x - 14, y - 7)], '#ffffff')
x, y, tw, th = AT['line']; AT['line'] = (0, 0, w, h); big = sheet; sheet = Image.new('RGB', (w, h)); put(im, 'line', '#d9c9a0', 6); big.paste(sheet.transpose(Image.ROTATE_90), (x, y)); sheet = big
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/bake/posters.webp'); sheet.save(p, quality=86, method=6); print(os.path.getsize(p) // 1024, 'KB')
