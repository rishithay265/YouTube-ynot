#!/usr/bin/env python3
"""Film copies of the Puri paintings.

    python3 research/puri/art/make_jpgs.py            # all fifteen
    python3 research/puri/art/make_jpgs.py 03_snake_team 11_radar_team

Reads research/puri/art/<id>.png (the image tool's output, never changed) and writes
public/puri/art/<id>.jpg at 2560 x 1428, JPEG quality 90.

A few paintings get a small local touch-up or a crop first, so that the film copy obeys
the film rules (no faces, no figure carvings, no letter-like marks, no paper border):
  02  crop inside the cream paper border the tool painted round the picture
  03  the one man standing in profile: his face is painted over as the back of a head
  04  letter-like scribble on the book cover at the right edge removed
  05  crop off the unpainted white paper strip on the left
  09  two tiny figure-like marks on the distant spire removed
  11  figure-like scratches in two narrow niche panels removed
All coordinates below are pixels of the 2752 x 1536 PNG.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "..", "public", "puri", "art"))
W, H = 2560, 1428
IDS = [
    "01_temple_dawn", "02_towel_team", "03_snake_team", "04_record_room", "05_inscription",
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


def fix_03(im):
    """The standing man at the far left looks sideways: repaint the face as the back of a head."""
    x0, y0, s = 230, 580, 4  # work on a 4x enlargement of a 200 x 180 patch
    patch = im.crop((x0, y0, x0 + 200, y0 + 180)).resize((800, 720), Image.LANCZOS)
    a = np.asarray(patch).astype(np.float32)
    wall = np.median(a[250:340, 520:545].reshape(-1, 3), axis=0)
    hair = np.median(a[230:300, 200:270].reshape(-1, 3), axis=0)
    rng = np.random.default_rng(3)
    # 1 wall colour over the nose, lips and chin that stick out to the right
    cover = [(444, 190), (500, 190), (500, 505), (402, 505), (430, 470), (452, 420), (458, 340), (452, 260)]
    m = np.asarray(poly_mask(patch.size, cover, 1.5)).astype(np.float32)[..., None] / 255
    a = a * (1 - m) + (wall + rng.normal(0, 2.5, a.shape)) * m
    # 2 hair over the face, with a smooth back-of-head outline
    head = [(400, 212), (440, 196), (452, 260), (457, 335), (450, 405), (430, 458), (398, 488),
            (352, 480), (324, 442), (330, 400), (347, 332), (342, 292), (380, 250)]
    m = np.asarray(poly_mask(patch.size, head, 1.2)).astype(np.float32)[..., None] / 255
    grain = rng.normal(0, 5, (a.shape[0], 1, 1)) + rng.normal(0, 3, a.shape)
    a = a * (1 - m) + (hair + grain) * m
    patch = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(patch)
    line = [(440, 196), (452, 260), (457, 335), (450, 405), (430, 458), (398, 488), (352, 480)]
    d.line(line, fill=(22, 18, 16), width=9, joint="curve")
    # a few lighter hair strokes so the patch is not flat
    for i, x in enumerate(range(365, 440, 14)):
        d.line([(x, 250 + i * 6), (x + 6, 330 + i * 8), (x - 4, 410 + i * 6)], fill=tuple(int(c + 22) for c in hair), width=3)
    patch = patch.filter(ImageFilter.GaussianBlur(0.9)).resize((200, 180), Image.LANCZOS)
    im.paste(patch, (x0, y0))


def fix(i, im):
    if i == "03_snake_team":
        fix_03(im)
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
