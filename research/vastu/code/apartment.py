"""Mapping the 9 x 9 pada grid onto representative apartment plans.

The plans are STYLISED, invented for this analysis (not surveys of real flats).
Coordinates are metres in the plan's own frame: u to the plan's "right",
v toward the plan's "top"; the plan's top edge points to compass bearing
`theta` (0 = north, 90 = east).  A point's compass bearing from the plan
centre is therefore  bearing = theta + atan2(u, v)  (degrees, clockwise from N).

Zones tested for "Isana" (north-east):
  Z1  the NE corner pada of a 9 x 9 grid laid on the walls     (Sikhin's pada, BS 52.43)
  Z2  the five NE padika padas (Sikhin, Parjanya, Diti, Apa, Apavatsa; BS 52.49)
  Z3  the NE ninth (3 x 3 block) of the grid laid on the walls
  Z4  the NE octant by true compass bearing from the centre, 22.5 deg - 67.5 deg
Z1-Z3 presuppose that the walls are cardinal (theta = 0, as every classical
site plan does); Z4 does not.
"""
import math
import numpy as np
from common import banner

RES = 0.05   # raster step in metres

PLANS = {
    # name: (width u, height v, rooms {name: (u0, v0, u1, v1)}, default room)
    "A: 2BHK, NE bedroom": (10.0, 11.0, {
        "Bedroom 2": (6.2, 7.2, 10.0, 11.0),     # NE (top-right)
        "Bath 2": (8.2, 5.4, 10.0, 7.2),
        "Kitchen": (7.2, 0.0, 10.0, 3.6),        # SE
        "Bedroom 1": (0.0, 0.0, 4.2, 3.8),       # SW
        "Bath 1": (0.0, 3.8, 2.2, 5.6),
        "Balcony": (0.0, 9.6, 3.0, 11.0),        # NW
    }, "Living/dining"),
    "B: 2BHK, NE bath": (10.0, 11.0, {
        "Bath 2": (8.0, 9.0, 10.0, 11.0),        # NE corner
        "Bedroom 2": (6.0, 5.4, 10.0, 9.0),
        "Kitchen": (0.0, 8.0, 3.4, 11.0),        # NW
        "Bedroom 1": (0.0, 0.0, 4.2, 3.8),       # SW
        "Bath 1": (4.2, 0.0, 6.2, 2.2),
        "Balcony": (7.0, 0.0, 10.0, 1.4),
    }, "Living/dining"),
    "C: 3BHK, NE kitchen": (12.0, 13.0, {
        "Kitchen": (8.6, 9.6, 12.0, 13.0),       # NE
        "Utility": (10.4, 8.2, 12.0, 9.6),
        "Bedroom 2": (8.2, 4.4, 12.0, 8.2),
        "Bedroom 1": (0.0, 0.0, 4.4, 4.2),
        "Bath 1": (4.4, 0.0, 6.4, 2.2),
        "Bedroom 3": (0.0, 9.0, 4.0, 13.0),      # NW
        "Bath 2": (0.0, 7.2, 2.2, 9.0),
        "Pooja niche": (6.4, 12.2, 7.4, 13.0),   # small niche on the north wall
    }, "Living/dining"),
}


def raster(W, H, rooms, default):
    us = np.arange(RES / 2, W, RES)
    vs = np.arange(RES / 2, H, RES)
    U, V = np.meshgrid(us, vs)
    lab = np.full(U.shape, default, dtype=object)
    for nm, (u0, v0, u1, v1) in rooms.items():
        m = (U >= u0) & (U < u1) & (V >= v0) & (V < v1)
        lab[m] = nm
    return U, V, lab


def zones(U, V, W, H, theta):
    """Boolean masks for the four zones.  Z1-Z3 use the plan's own top-right
    as 'NE' (only meaningful when theta == 0)."""
    gi = np.minimum((U / W * 9).astype(int), 8)          # column 0 = left (west if theta=0)
    gj = np.minimum(((H - V) / H * 9).astype(int), 8)    # row 0 = top (north if theta=0)
    z1 = (gi == 8) & (gj == 0)
    z2 = z1 | ((gi == 8) & (gj == 1)) | ((gi == 7) & (gj == 0)) | ((gi == 7) & (gj == 1)) \
        | ((gi == 6) & (gj == 2))
    z3 = (gi >= 6) & (gj <= 2)
    bearing = (theta + np.degrees(np.arctan2(U - W / 2, V - H / 2))) % 360
    z4 = (bearing >= 22.5) & (bearing < 67.5)
    return {"Z1 NE pada": z1, "Z2 NE padika x5": z2, "Z3 NE ninth": z3, "Z4 NE octant": z4}


banner("A1. Which room occupies the Isana zone (theta = 0: walls cardinal)")
for name, (W, H, rooms, default) in PLANS.items():
    U, V, lab = raster(W, H, rooms, default)
    Z = zones(U, V, W, H, 0.0)
    print(f"{name}   ({W} m x {H} m; one pada = {W/9:.2f} m x {H/9:.2f} m)")
    for zn, m in Z.items():
        tot = m.sum()
        vals, cnt = np.unique(lab[m], return_counts=True)
        share = ", ".join(f"{v} {c/tot:.0%}" for v, c in sorted(zip(vals, cnt), key=lambda t: -t[1]))
        print(f"    {zn:16s} area {tot*RES*RES:5.2f} m2 : {share}")

banner("A2. Rotated flats: the NE octant (Z4) as the plan turns (plan C)")
W, H, rooms, default = PLANS["C: 3BHK, NE kitchen"]
U, V, lab = raster(W, H, rooms, default)
corners = {"top-right": (W, H), "bottom-right": (W, 0), "bottom-left": (0, 0), "top-left": (0, H)}
print(" theta  corner nearest bearing 45   its angular distance  2nd corner distance   rooms in NE octant")
for theta in (0, 15, 30, 40, 45, 50, 60, 75, 90):
    d = {}
    for cn, (u, v) in corners.items():
        b = (theta + math.degrees(math.atan2(u - W / 2, v - H / 2))) % 360
        d[cn] = min(abs(b - 45), 360 - abs(b - 45))
    best = sorted(d.items(), key=lambda t: t[1])
    m = zones(U, V, W, H, theta)["Z4 NE octant"]
    vals, cnt = np.unique(lab[m], return_counts=True)
    top = ", ".join(f"{v} {c/m.sum():.0%}" for v, c in sorted(zip(vals, cnt), key=lambda t: -t[1])[:3])
    print(f"  {theta:4d}   {best[0][0]:13s}           {best[0][1]:6.1f}            "
          f"{best[1][1]:6.1f}            {top}")
phi = math.degrees(math.atan2(W, H))
print(f"""Reading: each top corner of a W x H flat lies phi = atan(W/H) = {phi:.1f} deg either side
of the plan's 'up' direction, so at theta = 45 deg (for ANY rectangle) the top-left and
top-right corners are equally far ({phi:.1f} deg) from true NE: 'the NE corner of the flat' is
undefined, and the NE octant falls on the middle of a wall.""")

banner("A3. How much of a square site the NE octant takes, by rotation")
for theta in (0, 10, 22.5, 30, 45):
    a = 1.0
    us = np.linspace(-0.5, 0.5, 801)
    Uu, Vv = np.meshgrid(us, us)
    b = (theta + np.degrees(np.arctan2(Uu, Vv))) % 360
    frac = ((b >= 22.5) & (b < 67.5)).mean()
    print(f"  theta={theta:5.1f}  NE octant area / site area = {frac:.4f}   (1/8 = 0.1250)")
print("Exact values: theta=0 (octant centred on the corner): (2 - sqrt 2)/4 =",
      f"{(2-2**0.5)/4:.4f};  theta=45 (centred on a wall): (sqrt 2 - 1)/4 = {(2**0.5-1)/4:.4f};")
print("the NE ninth (Z3) is always 1/9 = 0.1111.  The octant is not a fixed share of the site.")
