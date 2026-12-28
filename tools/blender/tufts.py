"""Fur made of small tuft cards, for any breed whose SPEC says fur='tufts' (dogs.py calls this; it needs nothing from the mesh but
points, normals, weights and coordinates, so a new shape only needs a new bake).

atlas() draws the picture public/bake/dog-tufts.webp: eight clumps of about forty fine tapering hairs. Red: is there hair; green: its tone.
plant() puts the cards on the coat, close together where the hair is short, and lays each one along the hair flow.
"""
import numpy as np

def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
CELLS = 8                      # 4 x 2; the upper row is dense body coat, the lower row long feather locks

def atlas(size=1024, over=2):
    from PIL import Image, ImageDraw, ImageFilter
    r = np.random.default_rng(4); S = size * over; W, H = S // 4, S // 2; A, G = Image.new('L', (S, S), 0), Image.new('L', (S, S), 128)
    for c in range(CELLS):
        x0, y1 = (c % 4) * W, (c // 4 + 1) * H; long_ = c >= 4; n = 44 if not long_ else 38
        a, g = Image.new('L', (W, H), 0), Image.new('L', (W, H), 128); da, dg = ImageDraw.Draw(a), ImageDraw.Draw(g); lean = r.uniform(-.10, .10); t = np.linspace(0, 1, 18)
        tips = r.uniform(-.10, .10, 2) if long_ else None
        for k in r.permutation(n):
            u = (k + .5) / n * 2 - 1; root = u * (.30 if long_ else .36) + r.normal(0, .02); y0 = .02 + .10 * abs(u) + r.uniform(0, .10); reach = (.96 - .34 * abs(u) ** 1.5 * r.uniform(.6, 1.2) - r.uniform(0, .16)) if not long_ else .97 - .28 * abs(u) * r.uniform(.5, 1.2) - r.uniform(0, .10)
            tip = root * 1.02 + lean + r.normal(0, .035) if not long_ else tips[k % 2] + root * .34 + lean * .8 + r.normal(0, .02); bow = r.normal(0, .035)
            x = root + (tip - root) * t ** 1.5 + bow * np.sin(np.pi * t); y = y0 + (reach - y0) * t; w = (.0185 if long_ else .0175) * r.uniform(.75, 1.25) * np.minimum(1, t * 7 + .35) * (1 - t ** 1.7) + .0022
            P = np.stack([(x + .5) * W, (1 - y) * H], 1); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); X = np.stack([-D[:, 1], D[:, 0]], 1) * (w * W)[:, None]
            poly = [tuple(p) for p in np.vstack([P - X, (P + X)[::-1]])]; tone = int(np.clip(128 + r.normal(0, 44), 20, 240)); da.polygon(poly, fill=255); dg.polygon(poly, fill=tone); dg.line([tuple(p) for p in P + X * .75], fill=max(tone - 14, 10), width=max(1, S // 1000))
        g = Image.composite(g, g.filter(ImageFilter.GaussianBlur(W // 20)), a); A.paste(a, (x0, y1 - H)); G.paste(g, (x0, y1 - H))
    A, G = (np.asarray(i.resize((size, size), Image.LANCZOS), float) / 255 for i in (A, G)); return np.stack([A, G, A * 0], -1)

def plant(P, N, F, L, wide, hang, dense, keep, project, count, seed=5):
    """P, N, F: candidate roots, smooth normals, unit hair direction (many more than needed, in random order). L: length there. wide: width / length.
    hang 0..1: how freely the lock leaves the body. dense: spacing relative to length. keep: may a card pass through this place. project(points) -> nearest point and normal of the skin.
    Returns indices of the roots, five-row vertices, triangles, atlas coordinates and how far along the hair each vertex lies."""
    def thin(k):                 # darts: no two roots nearer than a share of their length
        grid, out, D = {}, [], .5 * k * L * dense; cell = D.max(); key = np.floor(P / cell).astype(int)
        for i in range(len(P)):
            a, b, c = key[i]; near = [j for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in grid.get((a + x, b + y, c + z), ())]
            if near and (((P[near] - P[i]) ** 2).sum(1) < ((D[near] + D[i]) * .5) ** 2).any(): continue
            grid.setdefault((a, b, c), []).append(i); out.append(i)
        return np.array(out)
    lo, hi = .2, 2.
    for _ in range(9):
        k = (lo * hi) ** .5; I = thin(k)
        if len(I) > count: lo = k
        else: hi = k
    r = np.random.default_rng(seed); n = len(I); P, N, F, L, wide, hang = P[I], N[I], F[I], L[I] * r.uniform(.8, 1.25, n), wide[I], hang[I]
    roll = r.normal(0, .22, n); up = r.random(n) < .30; roll[up] += r.choice([-1, 1], up.sum()) * r.uniform(.5, 1.15, up.sum())      # some stand on edge, so the outline shows them too; hardly any on the face
    roll *= dense[I] ** 3
    turn = r.normal(0, .10, n)[:, None]; S = np.cross(N, F); F = F * np.cos(turn) + S * np.sin(turn); S = np.cross(N, F); S = S * np.cos(roll)[:, None] + N * np.sin(roll)[:, None]
    lift = r.uniform(.7, 1.4, n); rows = []; l = L[:, None]; h = hang[:, None]
    for t, b in ((-.06, -.02), (.45, .07), (1., .13)):
        free = P + F * l * t; q, m = project(free); stuck = q + m * 0; p = stuck * (1 - h * max(t, 0)) + free * h * max(t, 0); out = N * (1 - max(t, 0) * .5) + m * max(t, 0) * .5; rows.append(p + out * (b * lift * L)[:, None] * (1 + h * .8))
    ok = np.all([keep(x) for x in rows[1:]], 0); w = (S * (wide * L * .5)[:, None]); V = np.stack([rows[0] - w, rows[0] + w, rows[1] - w, rows[1] + w, rows[2] - w * .9, rows[2] + w * .9], 1)[ok]; I = I[ok]; n = len(I)
    q, m = project(V.reshape(-1, 3)); need = (np.array([-.004, -.004, .05, .05, .07, .07]) * L[ok][:, None]).ravel() + np.tile([0, 0, .0015, .0015, .002, .002], n); under = need - ((V.reshape(-1, 3) - q) * m).sum(1); V = V + (m * np.clip(under, 0, .05)[:, None]).reshape(V.shape)      # no corner sinks into the round body
    cell = np.where(hang[ok] > .35, r.integers(4, 8, n), r.integers(0, 4, n)); flip = r.random(n) < .5; u0 = (cell % 4) / 4 + .004; du = .242; v0 = 1 - (cell // 4 + 1) / 2 + .004; v1 = v0 + .492
    ul, ur = np.where(flip, u0 + du, u0), np.where(flip, u0, u0 + du); vm = v0 + (v1 - v0) * .5; UV = np.stack([np.stack([a, b], 1) for a, b in ((ul, v0), (ur, v0), (ul, vm), (ur, vm), (ul, v1), (ur, v1))], 1)
    k = np.arange(n)[:, None] * 6; T = np.concatenate([k + t for t in ((0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4))]); return I, V.reshape(-1, 3), T, UV.reshape(-1, 2), np.tile([.5, .5, .25, .25, 0, 0], n)
