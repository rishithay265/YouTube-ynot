#!/usr/bin/env python3
"""Film copies of the Tirumala paintings.

    python3 research/tirumala/art/make_jpgs.py                 # all twenty-one
    python3 research/tirumala/art/make_jpgs.py 05_kubera 14_gold_shower

Reads research/tirumala/art/<id>.png (the image tool's output, never changed) and writes
public/tirumala/art/<id>.jpg at 2560 x 1428, JPEG quality 90. No image calls.

Small local touch-ups, so that the film copy obeys the film rules (no figure carvings, no letter-like
marks, no faces, nothing that could be mistaken for something else):
  01  thin crop inside the ragged paper edge on the left
  02  figure-like shapes on the gateway tower and letter-like marks on the gold tower wiped
  05  forehead mark reduced to a red dot; letter-like marks on the crown band turned into beads
  06  a fifth arm of Brahma removed (four are left)
  08  thin crop inside the paper edge; letter-like grass marks at the bottom wiped
  11  eyelash on the cheek line of the nearest woman removed
  12  branching river on the map cut back, so that two separate rivers are left
  14  the body and sari behind the two hands painted out (the prompt asked for hands and forearms only)
  15  bow-like object on one man's back removed; faces of the women who faced us turned into hair
  17  handwriting in the account book replaced by plain wavy strokes
  19  cross-shaped cut-outs in the key bits filled
  20, 21  figure-like shapes in the gable of the gateway tower wiped
All coordinates below are pixels of the 2752 x 1536 PNG.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "..", "public", "tirumala", "art"))
W, H = 2560, 1428
IDS = [
    "01_hills_dawn", "02_temple_front", "03_tree_tank", "04_palm_leaf_desk", "05_kubera", "06_witnesses",
    "07_wedding_hall", "08_feast_rows", "09_wedding_goods", "10_old_hundi_hall", "11_jewel_bundle",
    "12_collector_desk", "13_inscription_wall", "14_gold_shower", "15_canal_fields", "16_counting_hall",
    "17_morning_reading", "18_golden_doors", "19_keys_tray", "20_town_gopuram", "21_village_temple",
]


def poly_mask(size, pts, blur=0.0):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([(float(x), float(y)) for x, y in pts], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def descratch(im, pts, thr=22, grow=2, seed=1):
    """Remove dark ink strokes inside a polygon, keeping the wash underneath:
    every pixel clearly darker than its row's usual tone is replaced by that tone plus grain."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, y0, x1, y1 = int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1
    box = im.crop((x0, y0, x1, y1))
    a = np.asarray(box).astype(np.float32)
    m = np.asarray(poly_mask(box.size, [(x - x0, y - y0) for x, y in pts])) > 127
    lum = a.mean(axis=2)
    rng = np.random.default_rng(seed)
    allmed = np.median(a[m], axis=0)
    out = a.copy()
    rep = np.zeros(m.shape, bool)
    tone = np.zeros_like(a)
    for r in range(a.shape[0]):
        row = m[r]
        if row.sum() < 3:
            tone[r] = allmed
            continue
        med_l = np.median(lum[r][row])
        light = row & (lum[r] >= med_l - thr * 0.5)
        tone[r] = np.median(a[r][light], axis=0) if light.sum() >= 3 else allmed
        rep[r] = row & (lum[r] < med_l - thr)
    # smooth the tone down the rows so the fill has no banding
    tone = np.asarray(Image.fromarray(tone.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    rep_img = Image.fromarray((rep * 255).astype(np.uint8))
    for _ in range(grow):
        rep_img = rep_img.filter(ImageFilter.MaxFilter(3))
    soft = np.asarray(rep_img.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)[..., None] / 255.0
    soft = soft * m[..., None]
    fill = tone + rng.normal(0, 3.4, a.shape).astype(np.float32)
    out = a * (1 - soft) + fill * soft
    im.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)), (x0, y0))


def clone(im, box, dx, dy, feather=3):
    """Cover box with the patch found dx, dy away (soft edge)."""
    x0, y0, x1, y1 = box
    src = im.crop((x0 + dx, y0 + dy, x1 + dx, y1 + dy))
    m = Image.new("L", src.size, 0)
    ImageDraw.Draw(m).rectangle((feather, feather, src.size[0] - feather - 1, src.size[1] - feather - 1), fill=255)
    im.paste(src, (x0, y0), m.filter(ImageFilter.GaussianBlur(feather * 0.6)))


def wall_fill(im, mask, sigma=14, ink=60, seed=5, avoid=()):
    """Replace the masked pixels by the smooth tone of the unmasked, un-inked paper around them, plus grain.
    avoid: polygons (people, elephants) whose colours must not bleed into the fill."""
    x0, y0, x1, y1 = mask.getbbox()
    p = sigma * 5
    box = (max(0, x0 - p), max(0, y0 - p), min(im.width, x1 + p), min(im.height, y1 + p))
    a = np.asarray(im.crop(box)).astype(np.float32)
    m = np.asarray(mask.crop(box)).astype(np.float32) / 255
    med = np.median(a[m < 0.01], axis=0)
    ok = ((m < 0.01) & (np.abs(a - med).max(axis=2) < ink)).astype(np.float32)

    def blur(z, s):
        r = int(s * 3) + 1
        k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
        k /= k.sum()
        for ax in (0, 1):
            pad = [(r, r) if i == ax else (0, 0) for i in range(2)]
            z = np.apply_along_axis(np.convolve, ax, np.pad(z, pad), k, mode="valid")
        return z

    for pts in avoid:
        ok *= np.asarray(poly_mask(im.size, pts).filter(ImageFilter.MaxFilter(9)).crop(box)) < 10
    num = np.zeros_like(a)
    den = np.zeros_like(m)
    for s, w in ((sigma, 1.0), (sigma * 3, 0.02), (sigma * 8, 0.0004)):
        num += w * np.stack([blur(a[..., c] * ok, s) for c in range(3)], axis=2)
        den += w * blur(ok, s)
    tone = num / np.maximum(den, 1e-9)[..., None]
    rng = np.random.default_rng(seed)
    grain = blur(rng.normal(0, 14, m.shape).astype(np.float32), 0.9)[..., None]
    out = a * (1 - m[..., None]) + (tone + grain) * m[..., None]
    im.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)), box[:2])


def stroke(im, pts, fill, width):
    """Smooth ink line (drawn at 4x and scaled down)."""
    S, p = 4, int(width) + 4
    xs, ys = [q[0] for q in pts], [q[1] for q in pts]
    x0, y0, x1, y1 = int(min(xs)) - p, int(min(ys)) - p, int(max(xs)) + p, int(max(ys)) + p
    m = Image.new("L", ((x1 - x0) * S, (y1 - y0) * S), 0)
    d = ImageDraw.Draw(m)
    q = [((x - x0) * S, (y - y0) * S) for x, y in pts]
    d.line(q, fill=255, width=int(width * S), joint="curve")
    r = width * S / 2
    for x, y in (q[0], q[-1]):
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    m = m.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    im.paste(Image.new("RGB", m.size, fill), (x0, y0), m)


def flat(im, pts, color, blur=0.8, grain=5, seed=2):
    """Fill a polygon with one colour plus paper grain."""
    m = poly_mask(im.size, pts, blur)
    x0, y0, x1, y1 = m.getbbox()
    g = np.random.default_rng(seed).normal(0, grain, (y1 - y0, x1 - x0, 1))
    im.paste(Image.fromarray((np.array(color, float) + g).clip(0, 255).astype(np.uint8)), (x0, y0), m.crop((x0, y0, x1, y1)))


def beads(im, path, band, width, dot, size, step=10):
    """Cover a strip of letter-like marks with a plain band and a row of beads."""
    stroke(im, path, band, width)
    d, acc = 6.0, 0.0
    for (xa, ya), (xb, yb) in zip(path, path[1:]):
        n = math.hypot(xb - xa, yb - ya)
        while d <= acc + n:
            t = (d - acc) / n
            x, y = xa + (xb - xa) * t, ya + (yb - ya) * t
            stroke(im, [(x, y), (x + 0.1, y)], dot, size)
            d += step
        acc += n


def tone_at(im, box):
    return np.median(np.asarray(im.crop(box)).reshape(-1, 3), axis=0)


INK = (16, 11, 12)


def fix_02(im):
    descratch(im, [(456, 240), (488, 240), (488, 283), (478, 284), (457, 296)], thr=9, grow=3)
    wall_fill(im, poly_mask(im.size, [(953, 398), (964, 397), (965, 384), (988, 384), (988, 417), (953, 410)], 0.6), sigma=6, ink=45)
    stroke(im, [(951, 411.5), (987, 418)], INK, 4)
    wall_fill(im, poly_mask(im.size, [(407, 367), (429, 367), (430, 385), (430, 396), (411, 407), (407, 407)], 0.6), sigma=6, ink=30,
              avoid=[[(430, 384), (452, 374), (452, 412), (411, 409)]])
    stroke(im, [(408, 407.5), (430, 395.5)], INK, 3.6)
    flat(im, [(501, 313), (510, 313), (516, 333), (504, 335), (502, 325)], tone_at(im, (506, 330, 514, 338)))
    descratch(im, [(1180, 837), (1208, 836), (1207, 848), (1180, 851)], thr=10, grow=3)


def fix_05(im):
    descratch(im, [(2116, 390), (2149, 389), (2142, 432), (2131, 437), (2117, 435)], thr=12, grow=3)
    left = [(2073, 381), (2079, 376.5), (2087, 372), (2097, 368), (2107, 366), (2118, 364.5)]
    right = [(2162, 366), (2176, 367.5), (2188, 370.5), (2200, 375), (2211, 381), (2222, 388.5), (2233, 397.5), (2241, 405), (2250, 413)]
    for path in (left, right):
        beads(im, path, (238, 205, 165), 10.5, (150, 40, 24), 5.5)


def fix_06(im):
    arm = [(1776, 484), (1815, 480), (1816, 456), (1830, 456), (1852, 486), (1853, 522), (1838, 566), (1836, 576), (1840, 590), (1839, 612),
           (1857, 641), (1861, 655), (1860, 700), (1857, 732), (1857, 739), (1846, 739), (1828, 722), (1808, 690), (1796, 655), (1785, 624),
           (1774, 612), (1770, 588), (1774, 566), (1771, 540), (1780, 518), (1774, 505)]
    m = poly_mask(im.size, arm)
    m = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    low = np.asarray(m).copy()
    top = low.copy()
    top[672:] = 0
    low[:672] = 0
    dx = -72
    x0, x1, y0, y1 = 1790, 1864, 664, 745
    src = im.crop((x0 + dx, y0, x1 + dx, y1))
    im.paste(src, (x0, y0), Image.fromarray(low).crop((x0, y0, x1, y1)))
    wall_fill(im, Image.fromarray(top), sigma=10, ink=40)
    # letter-like marks on Brahma's collar
    beads(im, [(2003, 488), (2008, 504), (2016, 518), (2027, 529), (2040, 536), (2055, 541), (2068, 542), (2081, 539), (2095, 533), (2108, 525),
               (2117, 513), (2123, 498)], (226, 150, 44), 11, (120, 58, 18), 5)


def fix_08(im):
    descratch(im, [(1220, 1470), (1270, 1470), (1270, 1492), (1220, 1492)], thr=12, grow=3)


def fix_12(im):
    path = [(1822, 850), (1845, 853), (1870, 861), (1900, 871), (1918, 877), (1970, 880), (2010, 877), (2035, 878), (2080, 862), (2110, 862),
            (2160, 870), (2195, 868), (2225, 848), (2262, 842), (2275, 825), (2300, 814), (2335, 808), (2352, 796), (2368, 788)]
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).line(path, fill=255, width=25, joint="curve")
    ImageDraw.Draw(m).rectangle((2300, 0, 2752, 788), fill=0)
    wall_fill(im, m.filter(ImageFilter.GaussianBlur(0.8)), sigma=9, ink=38)
    stroke(im, [(1829, 832), (1822, 841), (1813, 851), (1800, 857)], (52, 58, 76), 2.4)


def fix_14(im):
    up = [(2328, 0), (2752, 0), (2752, 162), (2700, 210), (2648, 254), (2598, 296), (2572, 296), (2548, 302), (2536, 328), (2505, 354), (2487, 369),
          (2460, 369), (2440, 377), (2433, 396), (2426, 380), (2426, 330), (2426, 250), (2420, 200), (2396, 140), (2356, 80)]
    lo = [(2752, 377), (2700, 407), (2674, 421), (2672, 446), (2653, 469), (2633, 463), (2584, 504), (2579, 528), (2553, 544), (2521, 538), (2516, 560),
          (2499, 593), (2475, 653), (2458, 686), (2442, 706), (2402, 736), (2385, 738), (2374, 760), (2378, 830), (2368, 930), (2380, 1000), (2384, 1120),
          (2396, 1200), (2396, 1300), (2384, 1536), (2752, 1536)]
    m = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(m)
    d.polygon(up, fill=255)
    d.polygon(lo, fill=255)
    a = np.asarray(im).astype(np.float32)
    # slivers of red cloth still showing between the outline and the hand or bangles
    red = Image.fromarray(((a[..., 0] - a[..., 1] > 88) & (a[..., 1] < 95) & (a[..., 0] > 95)).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))
    near = m.filter(ImageFilter.MaxFilter(25))
    m = Image.fromarray(np.maximum(np.asarray(m), np.minimum(np.asarray(red), np.asarray(near))))
    spot = np.zeros((1536, 2752), np.uint8)
    spot[690:750, 2380:2440] = 255
    m = Image.fromarray(np.maximum(np.asarray(m), np.minimum(np.asarray(red), spot)))
    ImageDraw.Draw(m).polygon([(2374, 723), (2396, 716), (2398, 758), (2374, 758)], fill=255)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.0))).copy()
    # long soft edge on the left, clear of the plate, so that no seam shows
    ramp = np.clip((np.arange(2752) - 2302) / 75.0, 0, 1) * 255
    m[775:] = np.maximum(m[775:], ramp[None, :].astype(np.uint8))
    m[0:125, 2322:2440] = np.maximum(m[0:125, 2322:2440], (np.clip((np.arange(118)) / 10.0, 0, 1) * 255).astype(np.uint8)[None, :])
    m = Image.fromarray(m)
    # one tone per row, taken from the dark hall and the golden haze just left of the sari
    rows = np.median(a[:, 2290:2365], axis=1)
    rows[:760] = np.median(a[760:800, 2290:2360].reshape(-1, 3), axis=0)
    k = np.exp(-0.5 * (np.arange(-60, 61) / 22) ** 2)
    k /= k.sum()
    rows = np.stack([np.convolve(np.pad(rows[:, c], 60, mode="edge"), k, mode="valid") for c in range(3)], axis=1)
    rng = np.random.default_rng(14)
    w = 2752 - 2300
    small = rng.normal(0, 1, (24, 9, 1)).repeat(3, 2)
    cloud = np.stack([np.asarray(Image.fromarray(small[..., c].astype(np.float32)).resize((w, 1536), Image.BICUBIC)) for c in range(3)], axis=2)
    fill = rows[:, None, :] * (1 + 0.10 * cloud) * np.linspace(1.0, 0.82, w)[None, :, None] + rng.normal(0, 2.2, (1536, w, 1))
    f = Image.fromarray(fill.clip(0, 255).astype(np.uint8))
    im.paste(f, (2300, 0), m.crop((2300, 0, 2752, 1536)))


def fix_15(im):
    bow = [(912, 343), (914, 372), (923, 379), (926, 390), (925, 412), (917, 432), (920, 442), (920, 456), (936, 456), (943, 380), (941, 336), (922, 336)]
    wall_fill(im, poly_mask(im.size, [(x, y + 1000) for x, y in bow], 0.7), sigma=8, ink=50)
    stroke(im, [(908, 1376), (917, 1379), (922, 1386), (922, 1398)], INK, 2.2)
    flat(im, [(1134, 894), (1138, 890.5), (1142, 892), (1144, 899), (1141, 903), (1137, 903), (1134, 900)], (40, 38, 44), grain=4)
    flat(im, [(645, 1021), (653, 1018), (660, 1021), (661, 1032), (656, 1038), (648, 1037), (643, 1030)], (48, 48, 58), grain=4)


def fix_17(im):
    page = [(1902, 1094), (1955, 1084), (1960, 1100), (1920, 1119), (1908, 1108)]
    page2 = [(1962, 1081), (1985, 1075), (2036, 1071), (2040, 1080), (2030, 1094), (1985, 1104), (1968, 1090)]
    page3 = [(2060, 1070), (2128, 1057), (2128, 1100), (2094, 1108), (2078, 1088)]
    for p in (page, page2, page3):
        descratch(im, p, thr=14, grow=2)
    rng = np.random.default_rng(17)
    rows = [(1906, 1098, 1952, 1090), (1912, 1106, 1955, 1098), (1919, 1114, 1957, 1106), (1966, 1086, 2034, 1078), (1975, 1092, 2030, 1085),
            (1983, 1100, 2020, 1094), (2066, 1073, 2124, 1062), (2074, 1083, 2124, 1073), (2082, 1093, 2122, 1085), (2091, 1103, 2120, 1097)]
    for xa, ya, xb, yb in rows:
        n = int((xb - xa) / 3)
        pts = [(xa + (xb - xa) * i / n, ya + (yb - ya) * i / n + (1.5 if i % 2 else -1.5) * rng.uniform(0.3, 1)) for i in range(n + 1)]
        stroke(im, pts, (112, 84, 52), 1.2)


def fix_19(im):
    flat(im, [(1601, 770), (1645, 772), (1648, 798), (1633, 802), (1623, 804), (1612, 811), (1603, 808), (1600, 790)], tone_at(im, (1590, 785, 1600, 815)), grain=7)
    stroke(im, [(1621, 805), (1634, 801)], INK, 3)
    flat(im, [(2273, 1144), (2315, 1144), (2315, 1195), (2273, 1195)], tone_at(im, (2285, 1132, 2315, 1143)), grain=5)
    stroke(im, [(2331, 1168), (2315, 1168), (2315, 1179), (2331, 1179)], INK, 3)
    flat(im, [(2508, 1045), (2523, 1045), (2541, 1062), (2540, 1072), (2529, 1071), (2519, 1057), (2511, 1062)], tone_at(im, (2495, 1045, 2506, 1055)), grain=6)
    stroke(im, [(2514, 1063), (2520, 1058), (2530, 1071)], INK, 3)


def fix_21(im):
    descratch(im, [(2182, 377), (2214, 377), (2224, 400), (2229, 428), (2230, 441), (2223, 445), (2220, 436), (2195, 427), (2182, 432), (2179, 410)], thr=8, grow=3)
    lit = [(2103, 464), (2121, 464), (2121, 486), (2126, 493), (2126, 497), (2094, 503), (2095, 492), (2103, 488)]
    shade = [(2122, 464), (2134, 464), (2140, 484), (2139, 498), (2127, 497), (2122, 486)]
    flat(im, lit, tone_at(im, (2092, 474, 2102, 486)), grain=5)
    flat(im, shade, tone_at(im, (2140, 474, 2150, 486)), grain=4)
    stroke(im, [(2092, 490), (2122, 484), (2142, 489)], INK, 2)


def fix(i, im):
    if i == "11_jewel_bundle":
        flat(im, [(1960, 298), (1971, 298), (1971, 312), (1960, 312)], tone_at(im, (1952, 300, 1961, 312)), grain=4)
    elif i == "20_town_gopuram":
        descratch(im, [(2240, 200), (2262, 200), (2263, 213), (2275, 234), (2275, 251), (2254, 242), (2243, 246), (2238, 243)], thr=9, grow=3)
    elif "fix_" + i[:2] in globals():
        globals()["fix_" + i[:2]](im)
    return im


# crop boxes (x0, y0, x1, y1) in PNG pixels, same shape as the output
CROP = {
    "01_hills_dawn": (64, 36, 2752, 1536),
    "08_feast_rows": (45, 25, 2707, 1510),
}


def make(i):
    im = Image.open(os.path.join(HERE, i + ".png")).convert("RGB")
    im = fix(i, im)
    if i in CROP:
        im = im.crop(CROP[i])
    im = im.resize((W, H), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, i + ".jpg")
    im.save(out, quality=90, optimize=True)
    print(i, im.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    for i in sys.argv[1:] or IDS:
        make(i)
