"""Hair cards, for any breed whose SPEC says fur='tufts' (dogs.py calls this; it needs nothing from the mesh but points, normals,
weights and coordinates, so a new shape only needs a new bake). Drawn like the hair of an anime character: a calm skin, large
flowing locks where the coat is long, and only a few fine strokes elsewhere.

atlas() draws public/bake/dog-tufts.webp, 4 x 2 cells. Upper row: strokes, a few fine hairs. Lower row: locks, one smooth mass that ends in
two or three points with loose hairs beside it. Red: is there hair; green: its tone.
plant() lays cards along the hair flow, a given number of them, spaced by their length.
"""
import functools
import numpy as np

def atlas(size=1024, over=2):
    from PIL import Image, ImageDraw, ImageFilter
    r = np.random.default_rng(4); S = size * over; W, H = S // 4, S // 2; A, G = Image.new('L', (S, S), 0), Image.new('L', (S, S), 128); t = np.linspace(0, 1, 28)
    for c in range(8):
        a, g = Image.new('L', (W, H), 0), Image.new('L', (W, H), 128); da, dg = ImageDraw.Draw(a), ImageDraw.Draw(g)
        def strand(x, y, w, tone, body=True):
            P = np.stack([(x + .5) * W, (1 - y) * H], 1); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); X = np.stack([-D[:, 1], D[:, 0]], 1) * (w * W)[:, None]; poly = [tuple(p) for p in np.vstack([P - X, (P + X)[::-1]])]
            if body: da.polygon(poly, fill=255)
            dg.polygon(poly, fill=int(np.clip(tone, 0, 255)))
        if c < 4:                # strokes: six to nine fine hairs with air between them, some light, some dark
            n = 6 + c; lean = r.uniform(-.08, .08)
            for k in range(n):
                u = (k + .5) / n * 2 - 1; x0 = u * .36 + r.normal(0, .03); y0, y1 = r.uniform(.04, .30), r.uniform(.62, .97); strand(x0 + (lean + r.normal(0, .03)) * t ** 1.5 + r.normal(0, .03) * np.sin(np.pi * t), y0 + (y1 - y0) * t, .0190 * np.sin(np.pi * np.clip(t, .04, 1) ** .7) + .002, 128 + r.choice([-70, -45, 60]))
        else:
            loose = c == 7; tips = np.sort(r.uniform(-.20, .20, 3)) if loose else np.array([-.07, .02, .05]) * r.uniform(.6, 1.4) + r.uniform(-.05, .05); s = r.choice([-1, 1]); sway = lambda y: s * .05 * np.sin(2.6 * y); n = 13
            for k in r.permutation(n):      # the mass: broad strands that share three tips
                u = (k + .5) / n * 2 - 1; tip = tips[min(2, int((u + 1) * 1.5))]; y0, y1 = .03 + .10 * abs(u), .96 - (.20 if loose else .30) * abs(u) - r.uniform(0, .05 if loose else .015); x = u * .26 * (1 + .22 * np.sin(np.pi * t)) * (1 - t ** 2.2) + (tip * .75 + u * .03) * t ** 2.2; y = y0 + (y1 - y0) * t
                strand(x + sway(y), y, .050 * np.minimum(1, t * 6 + .3) * (1 - t ** 2.4) + .0016, 128 + 26 * u * s + r.normal(0, 9))
            for k in range(4 if loose else 3):              # a few drawn lines inside
                u = r.uniform(-.75, .75); tip = tips[min(2, int((u + 1) * 1.5))]; q0, q1 = r.uniform(.10, .30), r.uniform(.6, .92); q = q0 + (q1 - q0) * t; x = u * .26 * (1 + .22 * np.sin(np.pi * q)) * (1 - q ** 2.2) + (tip * .75 + u * .03) * q ** 2.2; y = .06 + .86 * q; strand(x + sway(y), y, .0130 * np.sin(np.pi * t) + .001, 128 + r.choice([-62, -46, 50]), False)
            for k in range(4 * loose):      # loose hairs, only in the last picture
                u = r.choice([-1, 1]) * r.uniform(.6, 1); y0, y1 = r.uniform(.30, .5), r.uniform(.80, .99); x = u * (.20 + .12 * t - .16 * t ** 3) + tips[1] * .4 * t; y = y0 + (y1 - y0) * t; strand(x + sway(y), y, .0090 * np.sin(np.pi * np.clip(t, .05, 1) ** .8) + .0014, 128 + r.choice([-40, 30]))
        g = Image.composite(g, g.filter(ImageFilter.GaussianBlur(W // 16)), a); x0, y1 = (c % 4) * W, (c // 4 + 1) * H; A.paste(a, (x0, y1 - H)); G.paste(g, (x0, y1 - H))
    A, G = (np.asarray(i.resize((size, size), Image.LANCZOS), float) / 255 for i in (A, G)); return np.stack([A, G, A * 0], -1)

@functools.cache
def outline(lock, s):
    """How much of a card its hair fills, from 0 to 1 across, per picture and place s along it: left and right. Clear pixels cost as much as hair."""
    M = atlas()[..., 0] > .1; H = len(M) // 2; W = len(M) // 4; M = M[H:] if lock else M[:H]; M = M[::-1]; y = (np.arange(H) / H - .008) / .984; out = np.zeros((4, len(s), 2))
    for c in range(4):
        x = (np.arange(W) / W - .016) / .968; hit = M[:, c * W:(c + 1) * W]; on = hit.any(1); lo, hi = x[hit.argmax(1)][on], x[W - 1 - hit[:, ::-1].argmax(1)][on]
        for j, (v, sign) in enumerate(((lo, -1), (hi, 1))):
            b = sign * np.interp(s, y[on], v); over = np.zeros(len(s)); v = sign * v; e = v - np.interp(y[on], s, b)
            for i in range(len(s) - 1): k = (y[on] >= s[i]) & (y[on] <= s[i + 1]); over[i:i + 2] = np.maximum(over[i:i + 2], max(0, e[k].max(initial=0)))
            out[c, :, j] = np.clip(sign * (b + over + .015), 0, 1)
    return out

def plant(P, N, F, L, wide, hang, keep, project, count, lock, rows, group=1.0, seed=5):
    """P, N, F: candidate roots, smooth normals, unit hair direction (many more than needed, in random order). L: length there. wide: width / length.
    hang 0..1: how freely the hair leaves the body. keep(points): may a card pass there. project(points): nearest point and normal of the skin.
    rows: (place along the hair, height over the skin / length). Returns root indices, vertices, triangles, atlas coordinates, place along the hair, tone of the group per card."""
    def thin(k):                 # darts: no two roots nearer than a share of their length
        grid, out, D = {}, [], k * L; key = np.floor(P / D.max()).astype(int)
        for i in range(len(P)):
            a, b, c = key[i]; near = [j for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in grid.get((a + x, b + y, c + z), ())]
            if near and (((P[near] - P[i]) ** 2).sum(1) < ((D[near] + D[i]) * .5) ** 2).any(): continue
            grid.setdefault((a, b, c), []).append(i); out.append(i)
        return np.array(out)
    lo, hi = .08, 2.
    for _ in range(9):
        k = (lo * hi) ** .5; I = thin(k)
        if len(I) > count: lo = k
        else: hi = k
    r = np.random.default_rng(seed); n = len(I); P, N, F, L, wide, hang = P[I], N[I], F[I], L[I] * r.uniform(.8, 1.2, n), wide[I], hang[I]
    C = []                       # groups: locks near each other bend to one tip and share a tone, so the coat reads as a few large shapes
    for i in r.permutation(n):
        if not C or (((P[C] - P[i]) ** 2).sum(1) > (L[i] * group) ** 2).all(): C.append(i)
    C = np.array(C); d = P[:, None] - P[C][None]; a = (d * F[C][None]).sum(2); near = ((d ** 2).sum(2) - .75 * a * a + 1e3 * ((N[:, None] * N[C][None]).sum(2) < .3)).argmin(1); tip = P[C] + F[C] * L[C][:, None] * 1.3; tone = r.random(len(C))[near]
    aim = tip[near] - P; aim -= N * (aim * N).sum(1, keepdims=True); aim /= np.maximum(np.linalg.norm(aim, axis=1, keepdims=True), 1e-6); ok = (aim * F).sum(1) > .3; F = np.where(ok[:, None], F * .25 + aim * .75, F); F /= np.linalg.norm(F, axis=1, keepdims=True); far = np.linalg.norm(tip[near] - P, axis=1); L = np.where(ok, np.clip(far, .65 * L, 1.35 * L), L)      # they end in one place
    roll = r.normal(0, .07, n); up = r.random(n) < (.13 if lock else .04); roll[up] += r.choice([-1, 1], up.sum()) * r.uniform(.4, 1.0, up.sum())      # some stand on edge, so the outline shows them too
    turn = r.normal(0, .035, n)[:, None]; S = np.cross(N, F); F = F * np.cos(turn) + S * np.sin(turn); S = np.cross(N, F); W = S * np.cos(roll)[:, None] + N * np.sin(roll)[:, None]
    lift = r.uniform(.7, 1.4, n)[:, None]; bend = ((r.normal(0, .07, len(C))[near]) * lock)[:, None]; l = L[:, None]; h = hang[:, None]; w = W * (wide * L * .5)[:, None]; mid = []
    for t, b in rows:            # each lock is one S curve; it leaves the skin more toward its tip
        free = P + F * l * t + S * l * bend * np.sin(max(t, 0) * 5.); q, m = project(free); k = h * max(t, 0); out = N * (1 - k) + m * k; mid.append(q * (1 - k) + free * k + out * b * l * lift * (.45 + h * 1.2))
    ok = np.all([keep(x) for x in mid[1:]], 0); m_ = len(rows); V = np.stack([v for x in mid for v in (x - w, x + w)], 1)[ok]; I = I[ok]; tone = tone[ok]; up = up[ok]; n = len(I)
    m = project(V.reshape(-1, 3))[1].reshape(V.shape); same = ((m * N[ok][:, None]).sum(2) > .15).all(1); ok[ok] = same; V, I, tone, up = V[same], I[same], tone[same], up[same]; n = len(I)      # a card that would come out on the other side of a leg is left out
    q, m = project(V.reshape(-1, 3)); need = np.repeat([b * .45 for t, b in rows], 2) * L[ok][:, None] + .0012 * np.repeat(np.arange(m_) > 0, 2); V = V + (m * np.clip(need.ravel() - ((V.reshape(-1, 3) - q) * m).sum(1), 0, .05)[:, None]).reshape(V.shape)      # no corner sinks into the round body
    cell = np.where(up, 3, r.integers(0, 3, n)); flip = r.random(n) < .5; u0 = cell / 4 + .004; u1 = u0 + .242; v0 = .004 if lock else .504; s = np.array([t for t, b in rows]); s = (s - s[0]) / (s[-1] - s[0])
    f = outline(lock, tuple(s))[cell]; f = np.where(flip[:, None, None], 1 - f[..., ::-1], f)      # n, rows, left and right: the card is cut to its lock
    a, b = V[:, ::2], V[:, 1::2]; V = np.stack([a + (b - a) * f[..., j:j + 1] for j in (0, 1)], 2).reshape(n, 2 * m_, 3); u = u0[:, None, None] + (u1 - u0)[:, None, None] * np.where(flip[:, None, None], 1 - f, f)
    UV = np.stack([u, np.broadcast_to((v0 + .492 * s)[None, :, None], u.shape)], -1).reshape(n, 2 * m_, 2); k = np.arange(n)[:, None] * 2 * m_
    return I, V.reshape(-1, 3), np.concatenate([k + 2 * i + np.array(t) for i in range(m_ - 1) for t in ((0, 1, 3), (0, 3, 2))]), UV.reshape(-1, 2), np.tile(np.repeat(.5 * (1 - s), 2), n), tone
