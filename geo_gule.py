# -*- coding: utf-8 -*-
"""Stone sphere of the Diquis delta (Costa Rica), our own model, one time, about two minutes -> /web-gule/geo/gule.bin + gule.json
The finished ball with a flat worn patch, a skin that peels in layers, a crack and pits; the same ball broken in solid pieces;
the raw boulder around it as solid flakes; small copies; a scale figure of 1.70 m; a banana plant.
1 unit = 1.25 m (the largest spheres are about 2.5 m wide). Vertex: position 3, normal 3, aK 2, aL 2.
python -X utf8 geo_gule.py"""
import os
os.environ.setdefault("NUMBA_NUM_THREADS", "3")
import numpy as np, json, math, time
from numba import njit, prange
from skimage.measure import marching_cubes
H = os.path.dirname(os.path.abspath(__file__)); OUT = H + "/web-gule/geo"


@njit(cache=True)
def h3(x, y, z):
    n = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791); n = (n ^ (n >> 13)) * 1274126177; n = n ^ (n >> 16); return (n & 0xffff) / 65535.


@njit(cache=True)
def vn(x, y, z):
    # rotated value noise, so that no grid is visible in close-ups
    x, y, z = .36 * x + .48 * y - .80 * z, -.80 * x + .60 * y, .48 * x + .64 * y + .60 * z
    i = math.floor(x); j = math.floor(y); k = math.floor(z); a = x - i; b = y - j; c = z - k
    a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); c = c * c * c * (c * (c * 6 - 15) + 10); i = int(i); j = int(j); k = int(k); r = 0.
    for u in range(2):
        for v in range(2):
            for w in range(2): r += h3(i + u, j + v, k + w) * (a if u else 1 - a) * (b if v else 1 - b) * (c if w else 1 - c)
    return r


@njit(cache=True)
def smax(a, b, k):
    h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25


@njit(cache=True)
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25


@njit(cache=True)
def sst(a, b, x):
    t = min(1., max(0., (x - a) / (b - a))); return t * t * (3 - 2 * t)


def unit(a): a = np.asarray(a, float); return a / np.linalg.norm(a)


FLAT = unit([.60, .10, .79]); CRN = unit([.80, .18, -.42]); CRM = unit([.10, .50, .86])
# places where the skin has peeled off: direction, size (rad), depth
SP = np.array([[*unit([-.52, .52, .68]), .33, .024], [*unit([.30, -.62, .72]), .24, .018], [*unit([.86, .42, -.20]), .34, .026], [*unit([-.62, -.12, -.77]), .40, .024], [*unit([.10, .93, -.36]), .26, .020]])


@njit(cache=True)
def rad(x, y, z, det):
    """surface radius in the direction (x,y,z); returns radius and how much skin is missing there"""
    r = 1. + .013 * (vn(x * 1.7 + 11, y * 1.7, z * 1.7) - .5) + .008 * (vn(x * 4.3, y * 4.3 + 5, z * 4.3) - .5)
    d = x * FLAT[0] + y * FLAT[1] + z * FLAT[2]
    if d > .85: r = smin(r, (.972 + .006 * vn(x * 9, y * 9, z * 9)) / d, .012)
    if not det: return r, 0.
    r += .0042 * (vn(x * 11, y * 11, z * 11 + 3) - .5) + .0022 * (vn(x * 27 + 2, y * 27, z * 27) - .5)
    sp = 0.; nz = .20 * (vn(x * 3.3, y * 3.3 + 7, z * 3.3) - .5) + .09 * (vn(x * 9.5 + 4, y * 9.5, z * 9.5) - .5) + .035 * (vn(x * 27, y * 27, z * 27 + 6) - .5)
    for q in range(len(SP)):
        d = x * SP[q, 0] + y * SP[q, 1] + z * SP[q, 2]
        if d < .55: continue
        a = math.acos(min(1., d)) + nz; A = SP[q, 3]; e = sst(A + .008, A - .008, a); e2 = sst(A * .56 + .008, A * .56 - .008, a + .10 * (vn(x * 5 + 9, y * 5, z * 5) - .5))
        r -= SP[q, 4] * e * (1 + .25 * (vn(x * 7, y * 7, z * 7 + 1) - .5)) + SP[q, 4] * .7 * e2; sp = max(sp, .6 * e + .4 * e2)
    # one long crack
    c = x * CRN[0] + y * CRN[1] + z * CRN[2] + .17 * (vn(x * 2.7 + 5, y * 2.7, z * 2.7) - .5) + .055 * (vn(x * 9, y * 9 + 5, z * 9) - .5) + .02 * (vn(x * 26, y * 26, z * 26) - .5)
    l = sst(.45, .80, x * CRM[0] + y * CRM[1] + z * CRM[2]); r -= .030 * math.exp(-(c / (.0055 + .004 * l)) ** 2) * l
    p = vn(x * 17 + 40, y * 17, z * 17)
    if p > .78: r -= (p - .78) * .07                                    # pits
    return r, sp


rg = np.random.default_rng(12)


def lichen():
    """round patches; the field is 1 in the middle, 0 at the edge, so the page can draw a crisp edge at any size"""
    P = []; k = 0
    while len(P) < 74 and k < 9000:
        k += 1; u = unit(rg.normal(size=3))
        if u[1] < -.55 or (u[1] < -.1 and rg.random() < .6): continue
        r = .022 + .115 * rg.random() ** 2.6; P.append([*u, r, 0. if rg.random() < .80 else 1.])
    return np.array(P)


LI = lichen()


@njit(cache=True)
def lich(x, y, z):
    a = -1.; b = -1.
    for q in range(len(LI)):
        d = x * LI[q, 0] + y * LI[q, 1] + z * LI[q, 2]
        if d < .9: continue
        v = 1 - math.sqrt(max(0., 2 - 2 * d)) / (LI[q, 3] * (.45 if LI[q, 4] > .5 else 1.))
        if LI[q, 4] > .5: b = max(b, v)
        else: a = max(a, v)
    return a, b


@njit(cache=True)
def ballf(x, y, z, det):
    r = math.sqrt(x * x + y * y + z * z) + 1e-9; return r - rad(x / r, y / r, z / r, det)[0]


@njit(parallel=True, cache=True)
def shade_ball(U, e, det):
    n = len(U); P = np.empty((n, 10), np.float32)
    for i in prange(n):
        x, y, z = U[i]; r, sp = rad(x, y, z, det); x *= r; y *= r; z *= r
        gx = ballf(x + e, y, z, det) - ballf(x - e, y, z, det); gy = ballf(x, y + e, z, det) - ballf(x, y - e, z, det); gz = ballf(x, y, z + e, det) - ballf(x, y, z - e, det); l = math.sqrt(gx * gx + gy * gy + gz * gz)
        d = max(.016, 2 * e); q = (ballf(x + d, y, z, det) + ballf(x - d, y, z, det) + ballf(x, y + d, z, det) + ballf(x, y - d, z, det) + ballf(x, y, z + d, det) + ballf(x, y, z - d, det)) / 6 / .004; q = max(-1., min(1., q))
        a, b = lich(U[i, 0], U[i, 1], U[i, 2]); P[i, 0] = x; P[i, 1] = y; P[i, 2] = z; P[i, 3] = gx / l; P[i, 4] = gy / l; P[i, 5] = gz / l
        P[i, 6] = 1 + .75 * min(0., q); P[i, 7] = q; P[i, 8] = -1 - sp if sp > .02 else a; P[i, 9] = b if sp <= .02 else -1.
    return P


def cube(N):
    s = np.tan(np.linspace(-1, 1, N + 1) * math.pi / 4); a, b = np.meshgrid(s, s, indexing="ij"); o = np.ones_like(a); U = []; T = []
    for k, f in enumerate(((o, a, b), (-o, b, a), (b, o, a), (a, -o, b), (a, b, o), (b, a, -o))):
        U.append(np.stack(f, -1).reshape(-1, 3)); i = np.arange(N)[:, None] * (N + 1) + np.arange(N)[None]; i = i.ravel() + k * (N + 1) ** 2; T += [np.stack([i, i + N + 1, i + 1], 1), np.stack([i + 1, i + N + 1, i + N + 2], 1)]
    U = np.concatenate(U); U /= np.linalg.norm(U, axis=1, keepdims=True); T = np.concatenate(T)
    if (np.cross(U[T[0, 1]] - U[T[0, 0]], U[T[0, 2]] - U[T[0, 0]]) @ U[T[0, 0]]) < 0: T = T[:, ::-1]
    return U, T


# --- solid pieces -----------------------------------------------------------------------------------------------------------
@njit(cache=True)
def near(x, y, z, S, W, c, k):
    """signed distance to the border of cell c (weighted, crooked cells); k = how rough the broken faces are"""
    wx = x + k * ((vn(x * 2.3 + 3, y * 2.3, z * 2.3) - .5) * .34 + (vn(x * 7, y * 7 + 2, z * 7) - .5) * .085 + (vn(x * 19, y * 19, z * 19 + 4) - .5) * .030 + (vn(x * 47, y * 47, z * 47 + 4) - .5) * .010)
    wy = y + k * ((vn(x * 2.3, y * 2.3 + 13, z * 2.3) - .5) * .34 + (vn(x * 7 + 6, y * 7, z * 7) - .5) * .085 + (vn(x * 19 + 8, y * 19, z * 19) - .5) * .030 + (vn(x * 47 + 8, y * 47, z * 47) - .5) * .010)
    wz = z + k * ((vn(x * 2.3, y * 2.3, z * 2.3 + 23) - .5) * .34 + (vn(x * 7, y * 7, z * 7 + 9) - .5) * .085 + (vn(x * 19, y * 19 + 8, z * 19) - .5) * .030 + (vn(x * 47, y * 47 + 8, z * 47) - .5) * .010)
    me = math.sqrt((wx - S[c, 0]) ** 2 + (wy - S[c, 1]) ** 2 + (wz - S[c, 2]) ** 2) - W[c]; d2 = 9.
    for q in range(len(S)):
        if q != c: d2 = min(d2, math.sqrt((wx - S[q, 0]) ** 2 + (wy - S[q, 1]) ** 2 + (wz - S[q, 2]) ** 2) - W[q])
    return (me - d2) * .5


PL = []                                                                 # the raw boulder: crooked planes
_g = np.random.default_rng(21)
for _i in range(19):
    _a = math.acos(1 - 2 * (_i + .5) / 19); _b = _i * 2.39996; _n = unit(np.array([math.sin(_a) * math.cos(_b), math.cos(_a), math.sin(_a) * math.sin(_b)]) + _g.normal(size=3) * .16); PL.append([*_n, 1.085 + .15 * _g.random()])
PL = np.array(PL)


@njit(cache=True)
def boulder(x, y, z):
    d = -9.
    for q in range(len(PL)): d = smax(d, x * PL[q, 0] + y * PL[q, 1] + z * PL[q, 2] - PL[q, 3], .10)
    d += (vn(x * 2.2 + 31, y * 2.2, z * 2.2) - .5) * .10 + (vn(x * 6, y * 6 + 31, z * 6) - .5) * .045 + (vn(x * 15, y * 15, z * 15 + 31) - .5) * .020 + (vn(x * 36, y * 36, z * 36) - .5) * .008
    return max(d, -1.004 - y)


@njit(cache=True)
def solid(kind, x, y, z, S, W, c):
    r = math.sqrt(x * x + y * y + z * z) + 1e-9; b = near(x, y, z, S, W, c, 1. if kind == 0 else .55)
    if kind == 0:
        a = r - rad(x / r, y / r, z / r, True)[0]; return smax(a, b + .0012, .009), a, b
    a = boulder(x, y, z); return smax(smax(a, rad(x / r, y / r, z / r, False)[0] + .004 - r, .010), b + .0016, .010), a, max(b, 1.0 - r)


@njit(parallel=True, cache=True)
def grid(kind, o, h, n, S, W, c):
    f = np.empty((n[0], n[1], n[2]), np.float32)
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]): f[i, j, k] = solid(kind, o[0] + i * h, o[1] + j * h, o[2] + k * h, S, W, c)[0]
    return f


@njit(parallel=True, cache=True)
def shade_solid(kind, V, S, W, c, e):
    n = len(V); P = np.empty((n, 10), np.float32)
    for i in prange(n):
        x, y, z = V[i]; g = np.empty(3)
        for it in range(3):                                             # two steps onto the exact surface, then the normal
            g[0] = solid(kind, x + e, y, z, S, W, c)[0] - solid(kind, x - e, y, z, S, W, c)[0]; g[1] = solid(kind, x, y + e, z, S, W, c)[0] - solid(kind, x, y - e, z, S, W, c)[0]; g[2] = solid(kind, x, y, z + e, S, W, c)[0] - solid(kind, x, y, z - e, S, W, c)[0]
            l = math.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) + 1e-9
            if it < 2:
                f = max(-.006, min(.006, solid(kind, x, y, z, S, W, c)[0] * 2 * e / l)); x -= g[0] / l * f; y -= g[1] / l * f; z -= g[2] / l * f
        d = .020; q = 0.
        for a in range(3):
            for s in (-d, d): q += solid(kind, x + (s if a == 0 else 0.), y + (s if a == 1 else 0.), z + (s if a == 2 else 0.), S, W, c)[0]
        f, a, b = solid(kind, x, y, z, S, W, c); r = math.sqrt(x * x + y * y + z * z) + 1e-9
        P[i, 0] = x; P[i, 1] = y; P[i, 2] = z; P[i, 3] = g[0] / l; P[i, 4] = g[1] / l; P[i, 5] = g[2] / l; P[i, 6] = 1. if a > b else 0.; P[i, 7] = max(-1., min(1., q / 6 / .006)); P[i, 8] = -1.; P[i, 9] = -1.
        if kind == 0 and a > b:
            sp = rad(x / r, y / r, z / r, True)[1]
            if sp > .02: P[i, 8] = -1 - sp
            else: P[i, 8], P[i, 9] = lich(x / r, y / r, z / r)
    return P


def pieces(kind, S, W, h, box):
    for c in range(len(S)):
        co = .06; lo = np.array([-box] * 3); n = np.array([int(2 * box / co) + 1] * 3); f = grid(kind, lo, co, n, S, W, c); q = np.argwhere(f < co)
        if not len(q): continue
        a = lo + q.min(0) * co - co; b = lo + q.max(0) * co + co; n = np.ceil((b - a) / h).astype(int) + 1; f = grid(kind, a, h, n, S, W, c)
        f[[0, -1]] = 1; f[:, [0, -1]] = 1; f[:, :, [0, -1]] = 1
        if f.min() > -.012: continue
        v, t, _, _ = marching_cubes(f, 0.); P = shade_solid(kind, (v * h + a).astype(float), S, W, c, .0035 if kind == 0 else .006)
        yield P, wind(P, t)


def wind(P, t):
    a, b, c = P[t[:, 0], :3], P[t[:, 1], :3], P[t[:, 2], :3]
    return t[:, ::-1] if (np.cross(b - a, c - a) * P[t[:, 0], 3:6]).sum() < 0 else t


# --- scale figure, metres, the ball stands on the -x side ---------------------------------------------------------------------
@njit(cache=True)
def caps(x, y, z, ax, ay, az, bx, by, bz, ra, rb):
    px = x - ax; py = y - ay; pz = z - az; dx = bx - ax; dy = by - ay; dz = bz - az; t = min(1., max(0., (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)))
    return math.sqrt((px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2) - (ra + (rb - ra) * t)


@njit(cache=True)
def elli(x, y, z, cx, cy, cz, rx, ry, rz):
    a = (x - cx) / rx; b = (y - cy) / ry; c = (z - cz) / rz; k = math.sqrt(a * a + b * b + c * c); g = math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2) + 1e-9; return k * (k - 1) / g


@njit(cache=True)
def manf(x, y, z):
    f = .010 * (vn(x * 7, y * 4, z * 7) - .5) + .006 * (vn(x * 17, y * 9, z * 17) - .5)              # folds of the clothes
    # trousers, one leg slightly forward
    d = smin(caps(x, y, z, .085, .92, 0., .105, .50, .035, .092, .070), caps(x, y, z, .105, .50, .035, .115, .11, -.02, .070, .064), .03)
    q = smin(caps(x, y, z, -.080, .92, 0., -.115, .50, .060, .092, .070), caps(x, y, z, -.115, .50, .060, -.135, .11, .045, .070, .064), .03); d = smin(d, q, .03)
    d = smin(d, elli(x, y, z, 0., .96, 0., .160, .125, .115), .05) + f
    # shirt
    s = smin(elli(x, y, z, -.004, 1.13, 0., .148, .20, .105), elli(x, y, z, -.012, 1.31, -.004, .185, .165, .118), .06)
    s = smin(s, caps(x, y, z, -.175, 1.395, 0., -.375, 1.265, .075, .062, .050), .05); s = smin(s, caps(x, y, z, -.375, 1.265, .075, -.565, 1.300, .060, .048, .040), .03)
    s = smin(s, caps(x, y, z, .165, 1.395, 0., .275, 1.140, -.045, .062, .050), .05); s = smin(s, caps(x, y, z, .275, 1.140, -.045, .175, .955, .060, .048, .038), .03) + f
    s = max(s, .90 - y); d = smin(d, s, .012)
    # skin: hands, neck, head
    d = smin(d, elli(x, y, z, -.640, 1.315, .056, .072, .046, .024), .02); d = smin(d, elli(x, y, z, .150, .935, .085, .045, .050, .032), .015)
    d = smin(d, caps(x, y, z, -.012, 1.42, -.004, -.022, 1.54, .012, .058, .052), .03); h = smin(elli(x, y, z, -.030, 1.625, .020, .076, .108, .092), elli(x, y, z, -.040, 1.575, .045, .052, .055, .058), .03)
    d = smin(d, h, .02)
    # hat
    X = x + .030; Y = y - 1.690 + .10 * (z - .02) + .05 * X; Z = z - .015; r = math.sqrt(X * X + (Z * .92) ** 2); b = smax(r - .178, abs(Y - .20 * max(0., r - .09) ** 1.5) - .007, .008); d = min(d, b)
    d = smin(d, max(elli(X, Y, Z, 0., .035, 0., .098, .092, .108), -Y), .02)
    # boots
    d = smin(d, max(smin(elli(x, y, z, .125, .045, .045, .050, .052, .135), caps(x, y, z, .116, .06, -.02, .116, .17, -.02, .058, .060), .03), -y), .012); d = smin(d, max(smin(elli(x, y, z, -.150, .045, .110, .050, .052, .135), caps(x, y, z, -.136, .06, .045, -.136, .17, .045, .058, .060), .03), -y), .012)
    return d


@njit(parallel=True, cache=True)
def mgrid(o, h, n):
    f = np.empty((n[0], n[1], n[2]), np.float32)
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]): f[i, j, k] = manf(o[0] + i * h, o[1] + j * h, o[2] + k * h)
    return f


@njit(parallel=True, cache=True)
def mshade(V, e):
    n = len(V); P = np.zeros((n, 10), np.float32)
    for i in prange(n):
        x, y, z = V[i]; a = manf(x + e, y, z) - manf(x - e, y, z); b = manf(x, y + e, z) - manf(x, y - e, z); c = manf(x, y, z + e) - manf(x, y, z - e); l = math.sqrt(a * a + b * b + c * c) + 1e-9; a /= l; b /= l; c /= l; o = 0.; w = 1.; W = 0.
        for t in (.02, .05, .11, .22): o += w * min(1., max(0., manf(x + a * t, y + b * t, z + c * t) / t)); W += w; w *= .8
        P[i, 0] = x; P[i, 1] = y; P[i, 2] = z; P[i, 3] = a; P[i, 4] = b; P[i, 5] = c; P[i, 6] = o / W; P[i, 7] = 0.
    return P


# --- banana plant, units of the scene (its leaves are single surfaces, drawn from both sides) -----------------------------------
def plant(seed):
    r = np.random.default_rng(seed); V = []; T = []; n = 0

    def add(p, k, l, w, h, flip=False):                                  # grid of points w x h
        nonlocal n
        p = np.asarray(p, float).reshape(w, h, 3); du = np.gradient(p, axis=0); dv = np.gradient(p, axis=1); nr = np.cross(du, dv); nr /= np.linalg.norm(nr, axis=-1, keepdims=True) + 1e-9
        i = (np.arange(w - 1)[:, None] * h + np.arange(h - 1)[None]).ravel() + n; T.append(np.concatenate([np.stack([i, i + h, i + 1], 1), np.stack([i + 1, i + h, i + h + 1], 1)])); V.append(np.concatenate([p.reshape(-1, 3), (-nr if flip else nr).reshape(-1, 3), np.asarray(k, float).reshape(-1, 2), np.asarray(l, float).reshape(-1, 2)], 1)); n += w * h
    top = np.array([.10 * r.normal(), 1.55 + .25 * r.random(), .10 * r.normal()]); a = np.linspace(0, 2 * math.pi, 15); u = np.linspace(0, 1, 18)   # stem of wrapped leaf bases
    R = .150 - .070 * u + .02 * np.exp(-u * 14); c = u[:, None] * top + np.stack([.05 * np.sin(u * 3), 0 * u, .04 * np.sin(u * 2.4 + 1)], 1)
    add(c[:, None] + np.stack([R[:, None] * np.cos(a) * (1 + .05 * np.sin(3 * a + 5 * u[:, None])), 0 * a + 0 * u[:, None], R[:, None] * np.sin(a) * (1 + .05 * np.cos(2 * a + 4 * u[:, None]))], -1), np.stack(np.broadcast_arrays(1., 0 * u[:, None] + 0 * a), -1), np.stack(np.broadcast_arrays(2 + u[:, None], a / 6.2832), -1), 18, 15, True)
    m = 9; ph = r.random() * 6.28
    for q in range(m):
        f = q / (m - 1); az = ph + q * 2.4 + .25 * r.normal(); L = 1.75 * (.82 + .3 * r.random()) * (1 - .22 * f); up = .55 + .85 * f; dr = 1.55 - 1.0 * f + .25 * r.random()      # old leaves hang, young ones stand
        s = np.linspace(0, 1, 60); th = up - dr * s ** 1.35; d = np.array([math.cos(az), 0, math.sin(az)]); st = L / 59; px = np.concatenate([[0], np.cumsum(np.cos(th[:-1]) * st)]); py = np.concatenate([[0], np.cumsum(np.sin(th[:-1]) * st)]); rib = top * (1 - .04 * (1 - f)) + px[:, None] * d + py[:, None] * np.array([0, 1, 0]); tan = np.gradient(rib, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True); side = np.array([-d[2], 0, d[0]]); nor = np.cross(side, tan); nor *= np.sign(nor[:, 1:2] + 1e-6)
        wd = .245 * (.85 + .3 * r.random()) * np.clip((s - .13) / .16, 0, 1) ** .6 * np.clip((1.0 - s) / .22, 0, 1) ** .55
        at = lambda x, A: np.stack([np.interp(x, s, A[:, i]) for i in range(3)], -1)
        for sg in (-1, 1):
            cut = np.sort(np.concatenate([[.13], .16 + .80 * (np.arange(1, 9 + r.integers(0, 5)) / 13 + r.random(1) * .03) * 1.0, [1.0]])); cut = np.clip(cut, .13, 1.0)
            for a0, a1 in zip(cut[:-1], cut[1:]):
                if a1 - a0 < .012: continue
                k = max(4, int((a1 - a0) * 34)); x = np.linspace(a0, a1, k); v = np.linspace(0, 1, 7); dp = .30 + .75 * r.random() * (1 - .55 * f); tw = .10 * r.normal(); gp = .30 * r.random() ** 1.5
                xx = x[:, None] + ((a0 + a1) / 2 - x[:, None]) * gp * v[None] ** 1.5 + .10 * v[None] * (1 - v[None] * .3); w = np.interp(np.clip(x, 0, 1), s, wd)[:, None] * v[None]; an = .42 - dp * v[None] ** 1.3 * 1.25 + tw * v[None]
                p = at(np.clip(xx, 0, 1), rib) + sg * side * (w * np.cos(an))[..., None] + at(np.clip(xx, 0, 1), nor) * (w * np.sin(an))[..., None] + at(np.clip(xx, 0, 1), nor) * (.006 * np.sin(x[:, None] * 160 + v[None] * 2) * v[None])[..., None]
                ed = np.maximum(v[None] ** 6, np.exp(-np.minimum(x - a0, a1 - x) / .006)[:, None] * v[None] ** .7); add(p, np.stack(np.broadcast_arrays(1. - .25 * (1 - v[None]) * (x[:, None] * 0 + 1), ed), -1), np.stack(np.broadcast_arrays(xx, v[None] * sg), -1), k, 7, sg > 0)
        b = np.linspace(0, 2 * math.pi, 7); rr = np.interp(s, [0, .13, 1], [.042, .020, .004]); add(rib[:, None] + (side[None] * np.cos(b)[:, None])[None] * rr[:, None, None] + nor[:, None] * (np.sin(b)[None] * rr[:, None])[..., None], np.stack(np.broadcast_arrays(1., 0 * s[:, None] + 0 * b), -1), np.stack(np.broadcast_arrays(3 + s[:, None], b / 6.2832), -1), 60, 7)
    return np.concatenate(V).astype(np.float32), np.concatenate(T)


def main():
    os.makedirs(OUT, exist_ok=True); blob = []; meta = {}; off = 0; T0 = time.time()

    def put(name, P, t, **k):
        nonlocal off
        a = P.astype(np.float32); t = np.ascontiguousarray(t).astype(np.uint32); meta[name] = dict(v=off, nv=len(a), i=off + a.nbytes, ni=t.size, **k); blob.append(a.tobytes()); blob.append(t.tobytes()); off += a.nbytes + t.nbytes
    for name, N, e, det in (("ball", 300, .0028, True), ("ballS", 64, .01, False), ("b1", 84, .009, True), ("b2", 40, .02, True), ("b3", 18, .04, True)):
        U, t = cube(N); put(name, shade_ball(U, e, det), t); print(name, len(U), f"{time.time() - T0:.0f}s", flush=True)
    r = np.random.default_rng(5); S = []; k = 0
    while len(S) < 15 and k < 99999:                                    # pieces of the broken ball: a few large ones, many small ones
        k += 1; u = unit(r.normal(size=3)); p = u * r.uniform(.50, .74)
        if all(np.linalg.norm(p - s) > .46 - .000004 * k for s in S): S.append(p)
    S = np.array(S); W = .17 * r.random(len(S)) ** 1.6; n = 0
    for P, t in pieces(0, S, W, .0125, 1.06):
        o = P[:, :3].mean(0); P[:, :3] -= o; put(f"p{n}", P, t, o=o.tolist(), size=float(np.linalg.norm(P[:, :3], axis=1).max())); n += 1
    meta["pieces"] = n; print("pieces", n, f"{time.time() - T0:.0f}s", flush=True); n = 0; M = 56
    i = np.arange(M) + .5; a = np.arccos(1 - 2 * i / M); b = i * 2.39996; S = np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], 1) * 1.10 + r.normal(size=(M, 3)) * .07; S = S[S[:, 1] > -1.02]
    for P, t in pieces(1, S, .05 * r.random(len(S)), .0185, 1.40):
        o = P[:, :3].mean(0); P[:, :3] -= o; put(f"f{n}", P, t, o=o.tolist(), size=float(np.linalg.norm(P[:, :3], axis=1).max())); n += 1
    meta["flakes"] = n; print("flakes", n, f"{time.time() - T0:.0f}s", flush=True)
    h = .0095; o = np.array([-.76, -.01, -.26]); q = np.ceil(np.array([1.16, 1.84, .56]) / h).astype(int); f = mgrid(o, h, q); v, t, _, _ = marching_cubes(f, 0.); P = mshade((v * h + o).astype(float), .004); t = wind(P, t); P[:, :3] *= .8; put("man", P, t)
    for i in range(3): P, t = plant(30 + i); put(f"plant{i}", P, t)
    print("man, plants", meta["man"]["nv"], meta["plant0"]["nv"], f"{time.time() - T0:.0f}s"); open(OUT + "/gule.bin", "wb").write(b"".join(blob)); json.dump(meta, open(OUT + "/gule.json", "w")); print(f"{off / 1e6:.0f} MB")


if __name__ == "__main__": main()
