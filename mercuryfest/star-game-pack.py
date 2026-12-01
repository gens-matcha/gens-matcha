"""Packs stars of mixed sizes into cute shapes for the Mercury Fest wait game.

Each shape is a few coloured parts (shapely geometry, 200x200 box, y down).
A greedy packer puts the biggest star that fits at the roomiest spot, with a
random size cap each time so sizes stay mixed, until nothing >= R_MIN fits.
Usage: python3 star-game-pack.py shapes.json  (takes a few minutes)
Output: JSON of shapes -> [x, y, r, rotation, colourIndex] per star; each
shape's star count must also go into GAME_ANSWERS in mercuryfest-code.gs.
"""
import json, math, random, sys
import numpy as np
from scipy.ndimage import distance_transform_edt
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
from shapely import affinity
from shapely.prepared import prep

PAL = {"red": "#E8734A", "green": "#6FA96B", "brown": "#A9744F", "pink": "#E58AB0",
       "blue": "#6FA5C9", "orange": "#F0A04B", "lime": "#C3D46A", "cream": "#F6E17E"}

def ellipse(cx, cy, rx, ry, rot=0):
    e = affinity.scale(Point(0, 0).buffer(1, 64), rx, ry)
    return affinity.translate(affinity.rotate(e, rot), cx, cy)

def circ(cx, cy, r): return Point(cx, cy).buffer(r, 64)

def leaf(cx, cy, l, w, rot):
    return ellipse(cx, cy, l, w, rot)

def apple():
    body = unary_union([circ(78, 118, 56), circ(122, 118, 56), ellipse(100, 140, 70, 46)])
    body = body.difference(circ(100, 52, 14))
    stem = box(95, 30, 105, 70)
    lf = leaf(130, 44, 24, 11, -28)
    return [("apple", body, "red"), ("stem", stem, "brown"), ("leaf", lf, "green")]

def cat():
    head = ellipse(100, 120, 72, 60)
    ears = unary_union([Polygon([(36, 92), (46, 28), (86, 70)]), Polygon([(164, 92), (154, 28), (114, 70)])])
    return [("cat", unary_union([head, ears]), "orange")]

def mushroom():
    cap = ellipse(100, 92, 82, 58).intersection(box(0, 0, 200, 104))
    stem = unary_union([box(76, 100, 124, 168), ellipse(100, 168, 24, 8)])
    return [("cap", cap, "red"), ("stem", stem, "cream")]

def matcha_cup():
    cup = Polygon([(40, 70), (148, 70), (136, 172), (52, 172)])
    handle = circ(152, 112, 28).difference(circ(152, 112, 13)).difference(cup)
    return [("cup", cup, "green"), ("handle", handle, "green"), ]

def strawberry():
    berry = unary_union([circ(74, 92, 42), circ(126, 92, 42),
                         Polygon([(34, 100), (166, 100), (100, 182)]).buffer(6)])
    berry = berry.intersection(box(0, 74, 200, 200))
    top = unary_union([leaf(78, 66, 26, 10, 20), leaf(122, 66, 26, 10, -20), leaf(100, 58, 10, 22, 0)])
    return [("berry", berry.difference(top), "red"), ("top", top, "green")]

def heart():
    h = unary_union([circ(72, 78, 44), circ(128, 78, 44),
                     Polygon([(30, 92), (170, 92), (100, 176)]).buffer(4)])
    return [("heart", h, "pink")]

def fish():
    body = ellipse(88, 100, 64, 42)
    tail = Polygon([(140, 100), (186, 62), (176, 100), (186, 138)])
    return [("fish", unary_union([body, tail]), "blue")]

def cloud():
    c = unary_union([circ(52, 122, 30), circ(86, 92, 36), circ(124, 80, 42), circ(158, 116, 30),
                     box(52, 110, 158, 152).buffer(10, cap_style=1)])
    c = c.intersection(box(0, 0, 200, 156))
    return [("cloud", c, "blue")]

SHAPES = {"apple": ("an apple", apple), "cat": ("a kitty", cat), "mushroom": ("a mushroom", mushroom),
          "matcha": ("a matcha cup", matcha_cup), "strawberry": ("a strawberry", strawberry),
          "heart": ("a heart", heart), "fish": ("a fish", fish)}

R_MIN, R_MAX, RES = 4.0, 17.0, 2   # star radius in the 200 box; RES grid steps per unit
GAP = 0.7                           # breathing room between neighbouring stars

STAR_PTS = [(12,2),(14.9,8.26),(22,9.27),(17,14.14),(18.18,21.02),(12,17.77),(5.82,21),(7,14.12),(2,9.27),(9.1,8.26)]
def star_poly(x, y, R, rot):
    p = Polygon([((px - 12) / 10, (py - 12) / 10) for px, py in STAR_PTS])
    p = affinity.scale(p, R, R, origin=(0, 0))
    return affinity.translate(affinity.rotate(p, rot, origin=(0, 0)), x, y)

from shapely.strtree import STRtree
BODY = 0.55   # share of the outer radius kept free in the quick distance map

def pack(parts, seed):
    rnd = random.Random(seed)
    n = 200 * RES
    xs = (np.arange(n) + .5) / RES
    X, Y = np.meshgrid(xs, xs)
    avail = np.full((n, n), -1.0)
    owner = np.full((n, n), -1)
    for k, (_, geom, _) in enumerate(parts):
        g = prep(geom)
        mask = np.zeros((n, n), bool)
        minx, miny, maxx, maxy = geom.bounds
        for j in range(max(0, int(miny * RES)), min(n, int(maxy * RES) + 1)):
            for i in range(max(0, int(minx * RES)), min(n, int(maxx * RES) + 1)):
                if g.contains(Point(xs[i], xs[j])): mask[j, i] = True
        d = distance_transform_edt(mask) / RES
        take = mask & (owner == -1)
        owner[take] = k
        avail[take] = d[take]
    inside = [prep(geom.buffer(1.2)) for _, geom, _ in parts]
    stars, polys = [], []
    while True:
        idx = np.argmax(avail)
        if avail.flat[idx] < R_MIN * BODY: break
        j, i = divmod(idx, n)
        x, y, k = xs[i], xs[j], int(owner[j, i])
        R = min(avail.flat[idx] / BODY, R_MIN + (R_MAX - R_MIN) * (rnd.random() ** 1.6))
        near = [polys[q] for q in STRtree(polys).query(Point(x, y).buffer(R_MAX * 2))] if polys else []
        placed = None
        while R >= R_MIN and not placed:
            for _ in range(10):
                rot = rnd.randrange(-36, 36)
                sp = star_poly(x, y, R, rot)
                if not inside[k].contains(sp): continue
                halo = sp.buffer(GAP)
                if any(halo.intersects(o) for o in near): continue
                placed = (sp, rot); break
            if not placed: R *= 0.9
        if not placed:
            avail[np.hypot(X - x, Y - y) < 1.0] = -1   # nothing fits here; skip this spot
            continue
        sp, rot = placed
        stars.append([round(float(x), 1), round(float(y), 1), round(float(R), 2), rot, k])
        polys.append(sp)
        avail = np.minimum(avail, np.hypot(X - x, Y - y) - R * BODY)
    return stars

out = {}
for sid, (label, fn) in SHAPES.items():
    parts = fn()
    stars = pack(parts, seed=sum(map(ord, sid)) * 7919)
    out[sid] = {"label": label, "colors": [PAL[c] for _, _, c in parts], "stars": stars}
    print(sid, len(stars), file=sys.stderr)
json.dump(out, open(sys.argv[1], "w"), separators=(",", ":"))
