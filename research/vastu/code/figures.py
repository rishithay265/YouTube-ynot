"""Generate every figure of the paper (vector PDF) into ../paper/figs/.

All drawings are produced from the allocations in common.py; no image is
copied from any publication.  Palette as in the companion Kubera paper:
blue #257de0 (structure) and orange #f47230 (highlight), with light fills;
every region is also labelled, so colour never carries identity alone.
"""
import math
import os
from fractions import Fraction as Fr
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import Polygon, Rectangle, Circle, FancyArrow, Wedge
from common import (bs81, bs64, ss81, mm81, mm64, ap64, IAST, owner_map, area, TRI)
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()):
    from apartment import PLANS, raster, zones
    from gridtypes import KA

BLUE, ORANGE, INK, MUTED, GRID = "#257de0", "#f47230", "#1a1a1a", "#6b6b6b", "#c8c8c8"
FILL = {"brahma": "#f6d8a8", "card": "#fde3d6", "inner": "#dbe8f8", "outer1": "#ffffff",
        "outer2": "#eef2f6", "sesq": "#e4ecf4", "half": "#f3f7fc"}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "paper", "figs")
os.makedirs(OUT, exist_ok=True)
LIB = "/usr/share/fonts/truetype/liberation/"
for f in ("LiberationSerif-Regular.ttf", "LiberationSerif-Bold.ttf", "LiberationSerif-Italic.ttf"):
    if os.path.exists(LIB + f):
        font_manager.fontManager.addfont(LIB + f)
plt.rcParams.update({"font.family": ["Liberation Serif", "DejaVu Serif"], "font.size": 8, "pdf.fonttype": 42,
                     "axes.edgecolor": MUTED})


def tri_poly(r, c, t):
    ctr = (c + .5, r + .5)
    return {"N": [(c, r), (c + 1, r), ctr], "E": [(c + 1, r), (c + 1, r + 1), ctr],
            "S": [(c + 1, r + 1), (c, r + 1), ctr], "W": [(c, r + 1), (c, r), ctr]}[t]


def tri_edges(r, c, t):
    p = tri_poly(r, c, t)
    return [tuple(sorted((p[i], p[(i + 1) % 3]))) for i in range(3)]


def name_of(k):
    base = k.replace("Indra2", "Indra")
    return IAST.get(base, base)


def draw_alloc(ax, n, A, classes, label=True, fs=6.0, inner_names=(), lw=0.9, minfs=4.2):
    own = owner_map(A)
    for (r, c, t), k in own.items():
        ax.add_patch(Polygon(tri_poly(r, c, t), closed=True, fc=FILL[classes(k, A)],
                             ec=FILL[classes(k, A)], lw=0.3))
    # thin pada grid
    for i in range(n + 1):
        ax.plot([0, n], [i, i], color=GRID, lw=0.35, zorder=1)
        ax.plot([i, i], [0, n], color=GRID, lw=0.35, zorder=1)
    # region boundaries
    E = {}
    for (r, c, t), k in own.items():
        for e in tri_edges(r, c, t):
            E.setdefault(e, set()).add(k)
    for (p, q), ks in E.items():
        if len(ks) > 1 or (p[0] in (0, n) and q[0] == p[0]) or (p[1] in (0, n) and q[1] == p[1]):
            ax.plot([p[0], q[0]], [p[1], q[1]], color=INK, lw=lw, zorder=3,
                    solid_capstyle="round")
    if label:
        for k, v in A.items():
            pts = np.array([np.mean(tri_poly(r, c, t), axis=0) for r, c, t in v])
            x, y = pts.mean(axis=0)
            cells = {(r, c) for r, c, t in v}
            rs = [r for r, c in cells]; cs = [c for r, c in cells]
            h, w = max(rs) - min(rs) + 1, max(cs) - min(cs) + 1
            rot = 90 if (h > w and h >= 2) else 0
            a = float(area(v))
            size = fs * (1.25 if a >= 4 else 1.0) * (0.9 if a < 1 else 1.0)
            nm = name_of(k)
            if len(nm) > 9 and a <= 1 and rot == 0:
                size *= 0.82
            if a < 1 and len(nm) > 7:
                cut = {"Pāpayakṣman": 4, "Rājayakṣman": 4, "Vibudhādhipati": 7,
                       "Antarikṣa": 6}.get(nm, len(nm) // 2)
                nm = nm[:cut] + "-\n" + nm[cut:]
            ax.text(x, y, nm, ha="center", va="center", rotation=rot,
                    fontsize=max(size, minfs), color=INK, zorder=4,
                    fontweight="bold" if k == "Brahma" else "normal")
    ax.set_xlim(-0.05, n + 0.05); ax.set_ylim(n + 0.05, -0.05)
    ax.set_aspect("equal"); ax.axis("off")


def cls_by_size(k, A):
    a = area(A[k])
    if k == "Brahma":
        return "brahma"
    if a >= 3:
        return "card"
    if a == Fr(3, 2):
        return "sesq"
    if a == 2:
        return "outer2"
    if a == Fr(1, 2):
        return "half"
    return "outer1"


def compass(ax, x, y, s=0.6, up="N"):
    ax.annotate("", xy=(x, y - s), xytext=(x, y + s * 0.2),
                arrowprops=dict(arrowstyle="-|>", color=INK, lw=0.8))
    ax.text(x, y - s - 0.15, up, ha="center", va="bottom", fontsize=7)


# ---------------------------------------------------------------- Fig: BS 81
n, A = bs81()
inner13 = {"Brahma", "Aryaman", "Savitr", "Vivasvat", "Vibudhadhipati", "Mitra",
           "Rajayaksman", "Prthividhara", "Apavatsa", "Apa", "Savitra", "Jaya", "Rudra"}


def cls81(k, A):
    if k == "Brahma":
        return "brahma"
    if area(A[k]) == 3:
        return "card"
    if k in inner13:
        return "inner"
    return "outer2" if area(A[k]) == 2 else "outer1"


fig, ax = plt.subplots(figsize=(7.0, 7.2))
draw_alloc(ax, n, A, cls81, fs=7.6, minfs=5.6)
for side, (x, y, rot) in {"N": (4.5, -0.32, 0), "E": (9.3, 4.5, -90), "S": (4.5, 9.32, 0),
                          "W": (-0.3, 4.5, 90)}.items():
    ax.text(x, y, {"N": "north (udīcī)", "E": "east (prācī)", "S": "south (avācī)",
                   "W": "west (pratīcī)"}[side], ha="center", va="center", rotation=rot,
            fontsize=8, color=MUTED, style="italic")
ax.text(8.5, -0.32, "Īśāna →", ha="center", va="center", fontsize=7.5, color=ORANGE)
ax.set_xlim(-0.6, 9.6); ax.set_ylim(9.6, -0.6)
fig.tight_layout(pad=0.2)
fig.savefig(os.path.join(OUT, "fig_bs81.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: BS 64
n, A = bs64()
inner13_64 = {"Brahma", "Aryaman", "Vivasvat", "Mitra", "Prthividhara", "Apavatsa", "Apa",
              "Savitr", "Savitra", "Vibudhadhipati", "Jaya", "Rajayaksman", "Rudra"}


def cls64(k, A):
    if k == "Brahma":
        return "brahma"
    if k in ("Aryaman", "Vivasvat", "Mitra", "Prthividhara"):
        return "card"
    if k in inner13_64:
        return "inner"
    return cls_by_size(k, A)


fig, (ax, ax2) = plt.subplots(1, 2, figsize=(7.0, 3.75), gridspec_kw=dict(width_ratios=[1, 1.08]))
draw_alloc(ax, n, A, cls64, fs=6.0, minfs=4.6, lw=0.8)
for d in ((0, 0, 8, 8), (8, 0, 0, 8)):
    ax.plot([d[0], d[2]], [d[1], d[3]], color=BLUE, lw=0.6, ls=(0, (3, 2)), zorder=5)
ax.text(4, -0.3, "north", ha="center", fontsize=7, color=MUTED, style="italic")
ax.text(8.3, 4, "east", ha="center", va="center", rotation=-90, fontsize=7, color=MUTED, style="italic")
ax.set_xlim(-0.3, 8.5); ax.set_ylim(8.2, -0.6)
ax.set_title("(a) 64 padas: BS 52.55–56 (names after Samarāṅgaṇa 11.21–25)", fontsize=7.5)
ax = ax2
draw_alloc(ax, n, A, cls64, label=False, lw=0.6)
ax.add_patch(Rectangle((2, 2), 4, 4, fill=False, ec=ORANGE, lw=2.0, zorder=7))
ax.add_patch(Rectangle((7, 3.5), 1, 1, fc="white", ec=INK, lw=0.9, zorder=8, hatch="////"))
ax.text(4, 2.5, "garbha = ½ breadth (BS 55.12)", ha="center", va="center", fontsize=6.8,
        zorder=9, bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.5))
ax.text(4, 4, "Brahmā", ha="center", va="center", fontsize=8, fontweight="bold", zorder=9)
ax.text(4, 5.45, "12 inner attendants", ha="center", va="center", fontsize=6.4, zorder=9,
        bbox=dict(fc="white", ec="none", alpha=0.7, pad=0.4))
ax.text(4, 0.95, "walls on the 32 pada-devatās", ha="center", va="center", fontsize=6.8, zorder=9,
        bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.5))
ax.annotate("door ¼ garbha\n= 1 pada (55.12)", xy=(8.0, 4.0), xytext=(9.15, 6.4), fontsize=6.4,
            ha="center", arrowprops=dict(arrowstyle="-|>", lw=0.6, color=INK), zorder=9)
ax.text(4, -0.3, "north", ha="center", fontsize=7, color=MUTED, style="italic")
ax.set_xlim(-0.2, 10.3); ax.set_ylim(8.2, -0.6)
ax.set_title("(b) temple on 64 padas: sanctum = territory of the 13 inner gods", fontsize=7.5)
fig.tight_layout(pad=0.2)
fig.savefig(os.path.join(OUT, "fig_bs64.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: schemes compared
fig, axs = plt.subplots(2, 3, figsize=(7.0, 4.9))
panels = [("Bṛhatsaṃhitā 52.42–50 (81)", bs81), ("Samarāṅgaṇa 11.1–14 (81)", ss81),
          ("Mayamata 7.58 / Kāmika 17.49–58 (81)", mm81),
          ("Bṛhatsaṃhitā 52.55–56 (64)", bs64), ("Mayamata 7.43–47 (64)", mm64),
          ("Agnipurāṇa 40.2–18 (64)", ap64)]
for ax, (title, fn) in zip(axs.flat, panels):
    n, A = fn()
    draw_alloc(ax, n, A, cls_by_size, label=False, lw=0.7)
    for k, v in A.items():
        a = area(v)
        pts = np.array([np.mean(tri_poly(r, c, t), axis=0) for r, c, t in v])
        x, y = pts.mean(axis=0)
        s = str(a) if a.denominator == 1 else ("½" if a == Fr(1, 2) else "1½")
        ax.text(x, y, s, ha="center", va="center", fontsize=6 if a < 4 else 8, color=INK)
    ax.set_title(title, fontsize=7.5, pad=3)
fig.tight_layout(pad=0.6, h_pad=1.4)
fig.savefig(os.path.join(OUT, "fig_schemes.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: marma
fig, axs = plt.subplots(1, 2, figsize=(7.0, 3.55))
n, A = bs81()
ax = axs[0]
draw_alloc(ax, n, A, cls81, label=False, lw=0.5)
from common import BS_OUTER, outer_ring
pos = dict(zip(BS_OUTER, outer_ring(9)))
pairs = [("Roga", "Anila"), ("Pitr", "Sikhin"), ("Sosa", "Vitatha"), ("Mukhya", "Bhrsa"),
         ("Jayanta", "Bhrngaraja"), ("Aditi", "Sugriva")]
for a, b in pairs:
    (ra, ca), (rb, cb) = pos[a], pos[b]
    ax.plot([ca + .5, cb + .5], [ra + .5, rb + .5], color=BLUE, lw=1.1, zorder=6)
    for nm, (r, c) in ((a, pos[a]), (b, pos[b])):
        ax.text(c + .5, r + .5, name_of(nm), fontsize=4.6, ha="center", va="center",
                zorder=7, bbox=dict(boxstyle="round,pad=0.12", fc="white", ec="none", alpha=0.85))
rad = (1 / (8 * math.pi)) ** 0.5
for x, y in [(4.5, 2.5), (3.5, 3.5), (5.5, 3.5), (2.5, 4.5), (4.5, 4.5), (6.5, 4.5),
             (3.5, 5.5), (5.5, 5.5), (4.5, 6.5)]:
    ax.add_patch(Circle((x, y), rad, fc=ORANGE, ec=INK, lw=0.4, zorder=8))
ax.set_title("81 padas: the six vaṃśas of BS 52.61 and the nine atimarmas (52.62)", fontsize=7.2)
ax = axs[1]
n = 8
for i in range(n + 1):
    ax.plot([0, n], [i, i], color=GRID, lw=0.5); ax.plot([i, i], [0, n], color=GRID, lw=0.5)
ax.add_patch(Rectangle((0, 0), n, n, fill=False, ec=INK, lw=0.9))
ax.plot([0, 8], [0, 8], color=BLUE, lw=1.0); ax.plot([8, 0], [0, 8], color=BLUE, lw=1.0)
for x in range(1, n):
    for y in range(1, n):
        m = (x == y) + (x + y == n)
        if m == 2:
            ax.add_patch(Circle((x, y), 0.17, fc=ORANGE, ec=INK, lw=0.5, zorder=6))
        elif m == 1:
            ax.add_patch(Rectangle((x - .1, y - .1), .2, .2, fc=BLUE, ec="none", zorder=6))
        else:
            ax.add_patch(Circle((x, y), 0.06, fc=INK, ec="none", zorder=6))
ax.set_xlim(-0.1, 8.1); ax.set_ylim(8.1, -0.1); ax.set_aspect("equal"); ax.axis("off")
ax.set_title("64 padas with the two karṇa-sūtras: 36 catuṣka (•), 12 ṣaṭka (■), 1 aṣṭaka (●)",
             fontsize=7.2)
fig.tight_layout(pad=0.3)
fig.subplots_adjust(top=0.91)
fig.savefig(os.path.join(OUT, "fig_marma.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: Vastupurusa orientation
fig, axs = plt.subplots(1, 2, figsize=(3.5, 1.95))
for ax, (title, head, axis_pts, organs) in zip(axs, [
    ("BS 52.51–54: head NE", (8.5, 0.5), ((8.5, 0.5), (0.5, 8.5)),
     [((8.5, .5), "head"), ((7.5, 1.5), "face"), ((6.5, 2.5), "chest"), ((4.5, 4.5), "heart"),
      ((2, 7), "penis"), ((0.5, 8.5), "feet")]),
    ("Mayamata 7.49–53: head E", (8.5, 4.5), ((8.5, 4.5), (0.5, 4.5)),
     [((7.0, 4.5), "head"), ((4.5, 4.5), "body"), ((2.0, 4.5), "Mitra"),
      ((7, 7.2), "R arm"), ((7, 1.8), "L arm"), ((1.5, 7.2), "R foot"), ((1.5, 1.8), "L foot")])]):
    ax.add_patch(Rectangle((0, 0), 9, 9, fc="#fbfbfb", ec=INK, lw=0.8))
    ax.add_patch(Rectangle((3, 3), 3, 3, fc=FILL["brahma"], ec=MUTED, lw=0.5))
    (x0, y0), (x1, y1) = axis_pts
    ax.plot([x0, x1], [y0, y1], color=BLUE, lw=0.9, ls=(0, (3, 2)))
    for (x, y), t in organs:
        ax.text(x, y, t, fontsize=5.3, ha="center", va="center",
                bbox=dict(boxstyle="round,pad=0.1", fc="white", ec="none", alpha=0.9))
    ax.text(4.5, -0.7, "N", ha="center", fontsize=6, color=MUTED)
    ax.text(9.6, 4.5, "E", ha="center", va="center", fontsize=6, color=MUTED)
    ax.set_xlim(-0.4, 10); ax.set_ylim(9.4, -1.2); ax.set_aspect("equal"); ax.axis("off")
    ax.set_title(title, fontsize=6.6)
fig.tight_layout(pad=0.15)
fig.subplots_adjust(top=0.86)
fig.savefig(os.path.join(OUT, "fig_purusha.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: Kamika series
fig, ax = plt.subplots(figsize=(3.45, 2.3))
ks = np.arange(8, 33)
ax.plot(ks, (ks - 6) ** 2, color=GRID, lw=1.2, zorder=1)
ax.plot(ks[1:], (2 * ks[1:] - 12) * 10, color=GRID, lw=1.0, ls="--", zorder=1)
for k, v, b, a, note in KA:
    if k < 8:
        continue
    ok = b == (k - 6) ** 2
    ax.scatter([k], [b], s=18, color=BLUE if ok else ORANGE, zorder=3, edgecolor="white", lw=0.6)
    if a is not None and k >= 9:
        ok2 = a == 2 * k - 12
        ax.scatter([k], [a * 10], s=14, marker="s", color=BLUE if ok2 else ORANGE, zorder=3,
                   edgecolor="white", lw=0.6)
ax.annotate("gaṇita (k=19):\n69 for 169, 36 for 26", (19, 69), xytext=(20.5, 20), fontsize=5.8,
            arrowprops=dict(arrowstyle="-", lw=0.5, color=MUTED))
ax.text(31.5, 625, "Brahmā (k−6)²", ha="right", va="bottom", fontsize=6.2)
ax.text(26.5, 250, "cardinal god (×10):\n2k−12", ha="left", va="top", fontsize=6.2)
ax.set_xlabel("grid type k (k × k padas)")
ax.set_ylabel("padas")
for s in ("top", "right"):
    ax.spines[s].set_visible(False)
ax.set_xlim(7, 32.5)
fig.tight_layout(pad=0.3)
fig.savefig(os.path.join(OUT, "fig_kamika.pdf")); plt.close(fig)

# ---------------------------------------------------------------- Fig: apartments
ROOMCOL = {"Bedroom 1": "#eef2f6", "Bedroom 2": "#eef2f6", "Bedroom 3": "#eef2f6",
           "Bath 1": "#dbe8f8", "Bath 2": "#dbe8f8", "Kitchen": "#fde3d6", "Utility": "#fde3d6",
           "Balcony": "#f4f4f4", "Living/dining": "#ffffff", "Pooja niche": "#f6d8a8"}
fig, axs = plt.subplots(1, 4, figsize=(7.0, 2.55))
for ax, (name, (W, H, rooms, default)) in zip(axs[:3], PLANS.items()):
    ax.add_patch(Rectangle((0, 0), W, H, fc=ROOMCOL[default], ec=INK, lw=1.0))
    for rn, (u0, v0, u1, v1) in rooms.items():
        ax.add_patch(Rectangle((u0, v0), u1 - u0, v1 - v0, fc=ROOMCOL[rn], ec=INK, lw=0.6))
        ax.text((u0 + u1) / 2, (v0 + v1) / 2, rn.replace(" ", "\n", 1) if len(rn) > 7 else rn,
                fontsize=4.6, ha="center", va="center", zorder=6)
    ax.text(W * 0.33, H * 0.45, default, fontsize=4.8, ha="center", va="center", color=MUTED)
    for i in range(10):
        ax.plot([W * i / 9] * 2, [0, H], color=BLUE, lw=0.25, alpha=0.7, zorder=4)
        ax.plot([0, W], [H * i / 9] * 2, color=BLUE, lw=0.25, alpha=0.7, zorder=4)
    ax.add_patch(Rectangle((W * 6 / 9, H * 6 / 9), W / 3, H / 3, fill=False, ec=ORANGE, lw=1.4, zorder=5))
    ax.add_patch(Rectangle((W * 8 / 9, H * 8 / 9), W / 9, H / 9, fc=ORANGE, alpha=0.45, ec="none", zorder=5))
    R = 0.62 * max(W, H)
    ax.add_patch(Wedge((W / 2, H / 2), R, 90 - 67.5, 90 - 22.5, fill=False, ec=ORANGE, lw=0.6,
                       ls=(0, (2, 2)), zorder=5))
    ax.set_xlim(-0.5, W + 0.8); ax.set_ylim(-0.5, H + 1.6); ax.set_aspect("equal"); ax.axis("off")
    ax.text(W / 2, H + 1.0, "N ↑", ha="center", fontsize=6)
    ax.set_title(name, fontsize=6.6)
# rotated plan C
ax = axs[3]
W, H, rooms, default = PLANS["C: 3BHK, NE kitchen"]
theta = 30.0
th = math.radians(theta)


def rot(u, v):
    # plan frame (u right, v up) -> map frame (x east, y north), plan 'up' at bearing theta
    du, dv = u - W / 2, v - H / 2
    return (du * math.cos(th) + dv * math.sin(th), -du * math.sin(th) + dv * math.cos(th))


def rect_poly(u0, v0, u1, v1):
    return [rot(u0, v0), rot(u1, v0), rot(u1, v1), rot(u0, v1)]


ax.add_patch(Polygon(rect_poly(0, 0, W, H), closed=True, fc="white", ec=INK, lw=1.0))
for rn, (u0, v0, u1, v1) in rooms.items():
    ax.add_patch(Polygon(rect_poly(u0, v0, u1, v1), closed=True, fc=ROOMCOL[rn], ec=INK, lw=0.6))
    cx, cy = rot((u0 + u1) / 2, (v0 + v1) / 2)
    ax.text(cx, cy, rn.split()[0], fontsize=4.4, ha="center", va="center", rotation=-theta, zorder=6)
R = 9.5
ax.add_patch(Wedge((0, 0), R, 90 - 67.5, 90 - 22.5, fc=ORANGE, alpha=0.18, ec=ORANGE, lw=0.7, zorder=5))
ax.annotate("", xy=(0, R + 0.6), xytext=(0, R - 1.2), arrowprops=dict(arrowstyle="-|>", lw=0.7))
ax.text(0, R + 0.9, "true N", ha="center", fontsize=5.5)
ax.text(5.8, 6.3, "NE octant\n22.5°–67.5°", fontsize=5.0, color=ORANGE, ha="center")
ax.set_xlim(-10, 10.5); ax.set_ylim(-10.5, 12); ax.set_aspect("equal"); ax.axis("off")
ax.set_title("C rotated θ = 30°", fontsize=6.6)
fig.tight_layout(pad=0.2)
fig.savefig(os.path.join(OUT, "fig_apartment.pdf")); plt.close(fig)

print("figures written to", os.path.normpath(OUT))
for f in sorted(os.listdir(OUT)):
    print("  ", f)
