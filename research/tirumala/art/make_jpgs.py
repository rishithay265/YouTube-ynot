#!/usr/bin/env python3
"""Film copies of the Tirumala paintings.

    python3 research/tirumala/art/make_jpgs.py            # all fourteen in the film
    python3 research/tirumala/art/make_jpgs.py 03_snake_team 11_radar_team

Reads research/tirumala/art/<id>.png (the image tool's output, never changed) and writes
public/tirumala/art/<id>.jpg at 2560 x 1428, JPEG quality 90.

A few paintings get a small local touch-up or a crop first, so that the film copy obeys
the film rules (no faces, no figure carvings, no letter-like marks, no paper border):
  01  small seated-figure marks under the two roof crowns wiped to plain stone knobs
  02  crop inside the cream paper border the tool painted round the picture
  03  the one man standing in clear profile removed; the first seated man's face turned away
  04  letter-like scribble on the book cover at the right edge removed
  05  NOT USED in the film: its carved rows look like real letters (the film shows the 3D JayaVijayaDoor instead)
  07  fifteen of the 31 painted elephants removed, so that sixteen are left
  09  two tiny figure-like marks on the distant spire removed
  11  figure-like scratches in two narrow niche panels removed; crop off a carved figure at the right edge
All coordinates below are pixels of the 2752 x 1536 PNG.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "..", "public", "tirumala", "art"))
W, H = 2560, 1428
IDS = [
    "01_temple_dawn", "02_towel_team", "03_snake_team", "04_record_room",  # 05_inscription is left out on purpose: its carved rows look like real letters
    "06_gajapati", "07_elephants", "08_palm_leaf", "09_rath", "10_court",
    "11_radar_team", "12_repair", "13_count_table", "14_jeweller", "15_town_sea",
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
    fill = tone + rng.normal(0, 2.2, a.shape).astype(np.float32)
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


def slide_fill(im, box, slope):
    """Fill box from the columns just left and right of it, sliding along the slope of the road,
    so that the road edges carry on straight through."""
    x0, y0, x1, y1 = box
    a = np.asarray(im).astype(np.float32).copy()
    ys = np.arange(y0, y1)
    for x in range(x0, x1):
        t = (x - x0 + 0.5) / (x1 - x0)
        j = (x * 7) % 3  # vary the source column a little so the grain does not streak
        yl = np.clip(np.round(ys + slope * (x0 - 1 - x)).astype(int), 0, a.shape[0] - 1)
        yr = np.clip(np.round(ys + slope * (x1 - x)).astype(int), 0, a.shape[0] - 1)
        a[ys, x] = a[yl, x0 - 1 - j] * (1 - t) + a[yr, x1 + j] * t
    im.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)))


def fix_01(im):
    """Small seated-figure shapes under the two roof crowns: wipe the marks so they read as plain stone knobs."""
    knobs = [
        [(1642, 406), (1652, 406), (1656, 416), (1655, 432), (1640, 438), (1642, 420)],
        [(1684, 376), (1692, 374), (1697, 384), (1702, 402), (1692, 410), (1682, 412), (1682, 398), (1686, 388)],
        [(1785, 364), (1795, 364), (1799, 374), (1804, 384), (1808, 400), (1796, 400), (1786, 401), (1776, 404), (1777, 390), (1784, 380)],
        [(1885, 376), (1892, 377), (1893, 387), (1896, 402), (1897, 416), (1884, 412), (1878, 408), (1879, 392)],
        [(1926, 410), (1935, 410), (1936, 420), (1940, 436), (1929, 434), (1922, 422), (1920, 416)],
        [(2183, 813), (2190, 814), (2196, 826), (2180, 830), (2178, 824)],
        [(2219, 800), (2227, 797), (2234, 803), (2240, 820), (2230, 822), (2218, 824), (2218, 812)],
        [(2306, 802), (2316, 793), (2324, 796), (2330, 812), (2330, 817), (2304, 819), (2302, 812)],
        [(2385, 808), (2396, 799), (2401, 806), (2405, 821), (2382, 821)],
    ]
    for k, pts in enumerate(knobs):
        m = poly_mask(im.size, pts, 0.8)
        lum = np.asarray(im.convert("L"))[np.asarray(m) > 200]
        tone = np.asarray(im)[np.asarray(m) > 200][lum >= np.percentile(lum, 45)].mean(axis=0)
        x0, y0, x1, y1 = m.getbbox()
        rng = np.random.default_rng(k)
        g = rng.normal(0, 6, (y1 - y0, x1 - x0, 1)) - np.linspace(-6, 12, x1 - x0)[None, :, None]
        im.paste(Image.fromarray((tone + g).clip(0, 255).astype(np.uint8)), (x0, y0), m.crop((x0, y0, x1, y1)))


def fix_03(im):
    """The man standing behind the bench was painted in clear profile: take him (and his two hooks) out
    and leave plain wall; turn the first seated man's face a little further away."""
    gone = [(160, 622), (205, 622), (236, 690), (244, 640), (256, 600), (300, 590), (356, 606), (356, 690),
            (362, 655), (380, 642), (404, 650), (404, 688), (390, 692), (390, 850), (402, 858), (382, 872),
            (368, 889), (360, 914), (355, 940), (300, 940), (212, 866), (204, 850), (206, 745), (158, 655)]
    keep = [(213, 864), (225, 848), (242, 838), (255, 830), (261, 815), (270, 814), (262, 796), (256, 780),
            (254, 765), (257, 745), (269, 731), (285, 727), (310, 726), (333, 732), (344, 741), (350, 757),
            (341, 759), (342, 790), (338, 816), (331, 832), (318, 834), (323, 842), (328, 852), (339, 866),
            (347, 885), (352, 905), (355, 930), (356, 960), (200, 960)]
    S = 4
    m = Image.new("L", (300 * S, 400 * S), 0)
    d = ImageDraw.Draw(m)
    d.polygon([((x - 140) * S, (y - 580) * S) for x, y in gone], fill=255)
    d.polygon([((x - 140) * S, (y - 580) * S) for x, y in keep], fill=0)
    m = m.resize((300, 400), Image.LANCZOS)
    full = Image.new("L", im.size, 0)
    full.paste(m, (140, 580))
    orange = [(425, 770), (424, 840), (397, 857), (381, 871), (367, 888), (359, 913), (354, 945), (354, 1100), (560, 1100), (560, 770)]
    wall_fill(im, full, sigma=12, avoid=[keep, orange, [(200, 860), (360, 860), (360, 1100), (170, 1100)]])
    # ink line down the cheek and jaw of the first seated man, in place of brow, nose and lips
    patch = im.crop((300, 740, 380, 860)).resize((80 * S, 120 * S), Image.LANCZOS)
    line = [(341, 758), (342, 774), (342, 790), (340, 804), (337, 818), (331, 831), (318, 834)]
    ImageDraw.Draw(patch).line([((x - 300) * S, (y - 740) * S) for x, y in line], fill=(24, 18, 16), width=11, joint="curve")
    im.paste(patch.resize((80, 120), Image.LANCZOS), (300, 740))


def fix_07(im):
    """The tool painted 31 elephants; the legend says sixteen. Take out the fifteen farthest."""
    for box in [(1883, 712, 1916, 745), (1932, 708, 1966, 740), (1984, 706, 2017, 736), (2029, 703, 2062, 732),
                (2073, 699, 2104, 729), (2116, 699, 2146, 726), (2152, 697, 2182, 724), (2187, 695, 2215, 720),
                (2223, 692, 2249, 715), (2255, 689, 2284, 713), (1835, 718, 1868, 752)]:
        slide_fill(im, box, -0.085)
    slide_fill(im, (1842, 760, 1890, 810), 0.17)
    slide_fill(im, (1803, 754, 1842, 800), 0.17)
    slide_fill(im, (1773, 722, 1828, 762), -0.14)
    slide_fill(im, (1773, 756, 1804, 792), 0.17)
    road = [(1774, 758), (1822, 763), (1896, 763), (1902, 797), (1892, 807), (1840, 798), (1774, 786)]
    wall_fill(im, poly_mask(im.size, road, 2), sigma=9, ink=45, avoid=[[(1903, 765), (1950, 765), (1950, 830), (1903, 830)]])


def fix(i, im):
    if i == "01_temple_dawn":
        fix_01(im)
    elif i == "03_snake_team":
        fix_03(im)
    elif i == "07_elephants":
        fix_07(im)
    elif i == "04_record_room":
        descratch(im, [(2626, 986), (2752, 972), (2752, 1008), (2626, 1008)], thr=14, grow=2)
    elif i == "09_rath":
        descratch(im, [(836, 300), (866, 300), (866, 350), (836, 350)], thr=10, grow=2)
        clone(im, (936, 294, 964, 338), -5, -40)
    elif i == "11_radar_team":
        descratch(im, [(1594, 152), (1621, 152), (1621, 328), (1594, 328)], thr=14, grow=2)
        descratch(im, [(1661, 130), (1687, 130), (1687, 314), (1661, 314)], thr=14, grow=2)
    return im


# crop boxes (x0, y0, x1, y1) in PNG pixels, same shape as the output
CROP = {
    "02_towel_team": (146, 62, 2686, 1479),
    "05_inscription": (275, 154, 2752, 1536),
    "11_radar_team": (0, 72, 2625, 1536),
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
