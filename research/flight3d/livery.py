"""Repaint the Sketchfab A350 (CC-BY, Newbie99999993) from Airbus house colours to an Air India-style livery.

  python research/flight3d/livery.py   ->  research/flight3d/assets/models/a350/textures/airindia_baseColor.png

The fuselage and fin share one planar side projection in the texture (measured with Blender, error < 0.3 px):
  port (+y):      px = 2064.4 + 54.1·x    py = 2908.2 + 54.1·z      (upside down in the image)
  starboard (−y): px = 2080.3 − 54.1·x    py = 3689.2 − 54.1·z      (mirrored in the image)
so the livery is drawn once as a side view in metres and stamped onto both sides.
Steps: wipe the Airbus graphics (keep doors, window rows, panel lines), redraw the windows the big "1000" covered,
paint the fin (red → aubergine with a gold window-arch outline) and the red AIR INDIA titles above the windows.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(HERE, 'assets', 'models', 'a350', 'textures')
SRC, OUT = os.path.join(T, 'Material.014_baseColor.png'), os.path.join(T, 'airindia_baseColor.png')
K = 54.1                                   # px per metre
RED, AUB, GOLD = (200, 16, 46), (78, 22, 66), (214, 168, 78)
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'

im = np.asarray(Image.open(SRC).convert('RGB')).copy()
H, W, _ = im.shape
lum = im.astype(int).mean(2)

# ---------- 1. wipe the Airbus graphics in the fuselage band ----------
band = np.zeros((H, W), bool); band[2400:, :] = True
dark = band & (lum < 205)
dark = np.asarray(Image.fromarray(dark.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0   # take the halos too
protect = np.zeros((H, W), bool)
ROWS = {'port': 2764, 'stbd': 3832}                       # window-row centres (py)
DOORS = {'port': [830, 1740, 2740, 3610], 'stbd': [441, 1332, 2362, 3195]}
SPANS = {'port': (885, 1700), 'stbd': (2405, 3150)}       # where the big "1000" covers the windows
REAR = {'port': 830, 'stbd': 3195}                         # the aft door: buried in tail stripes, re-stamped below
for s, yc in ROWS.items():
    lo, hi = (REAR[s] + 40, 4096) if s == 'port' else (0, REAR[s] - 40)   # windows only forward of the aft door
    protect[yc - 16:yc + 17, lo:hi] = True
    a, b = SPANS[s]; protect[yc - 16:yc + 17, a:b] = False
    for dx in DOORS[s]:
        if dx != REAR[s]: protect[yc - 70:yc + 70, dx - 40:dx + 40] = True
protect[2735:2840, :210] = True; protect[3720:3820, 3860:] = True      # grey tail-cone panels at both ends
wipe = dark & ~protect
ORIG = np.asarray(Image.open(SRC).convert('RGB'))
im[wipe] = 255
im[2675:2740, 3470:3600] = 255                              # last speck of the XWB logo above the port row
for (y0, y1, x0, x1) in [(2735, 2840, 0, 210), (3720, 3820, 3860, 4096)]:   # tail-cone panels: stripes -> panel grey
    blk = im[y0:y1, x0:x1]; m = blk.astype(int).mean(2) < 110; blk[m] = (150, 150, 152)
for s, yc in ROWS.items():                                  # clean aft door: copy door 2's outline
    src = DOORS[s][1] if s == 'port' else DOORS[s][2]; dst = REAR[s]
    im[yc - 70:yc + 70, dst - 40:dst + 40] = ORIG[yc - 70:yc + 70, src - 40:src + 40]

# ---------- 2. redraw the windows under the "1000" ----------
for s, yc in ROWS.items():
    row = lum[yc - 12:yc + 13, :] < 140
    col = row.any(0); e = np.flatnonzero(np.diff(np.r_[0, col.astype(int), 0])); runs = list(zip(e[::2], e[1::2]))
    a, b = SPANS[s]
    cs = [(p + q) / 2 for p, q in runs if 14 <= q - p <= 26 and not (a - 20 < (p + q) / 2 < b + 20)]
    cs = np.array(sorted(cs)); pitch = 34.5
    ref = cs[len(cs) // 2]                               # windows sit on one grid: ref + k·pitch
    c0 = int(round(ref)); sprite = np.asarray(Image.open(SRC).convert('RGB'))[yc - 16:yc + 17, c0 - 17:c0 + 18].copy()
    x = ref + np.ceil((a - ref) / pitch) * pitch
    while x < b:
        if all(abs(x - d) > 45 for d in DOORS[s]):
            xi = int(round(x)); im[yc - 16:yc + 17, xi - 17:xi + 18] = np.minimum(im[yc - 16:yc + 17, xi - 17:xi + 18], sprite)
        x += pitch

# ---------- 3. livery as a side view in metres (x −38…38, z −10…9) ----------
X0, X1, Z0, Z1 = -38.0, 38.0, -10.0, 9.0
CW, CH = int((X1 - X0) * K), int((Z1 - Z0) * K)
def c(x, z): return ((x - X0) * K, (Z1 - z) * K)       # metres -> canvas px


def tail_layer():
    lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    # fin outline (measured): leading edge (−27.0, 0.75)…(−33.44, 8.23), trailing (−32.9, 0.75)…(−36.77, 8.23); pad 0.3 m
    fin = [(-25.3, -0.35), (-33.2, 8.6), (-37.3, 8.6), (-34.4, -0.35)]   # down to the fin fillet
    mask = Image.new('L', (CW, CH), 0); ImageDraw.Draw(mask).polygon([c(*p) for p in fin], fill=255)
    # red → aubergine, diagonal (top-leading red, bottom-trailing aubergine)
    xs, zs = np.meshgrid(np.arange(CW) / K + X0, Z1 - np.arange(CH) / K)
    u = np.clip(((zs - 0.0) / 8.2) * 0.75 + ((-xs - 27) / 9.5) * -0.45 + 0.25, 0, 1)        # 1 = red
    u = u * u * (3 - 2 * u)
    rgb = np.stack([AUB[i] + (RED[i] - AUB[i]) * u for i in range(3)], -1).astype(np.uint8)
    grad = Image.fromarray(rgb, 'RGB').convert('RGBA'); grad.putalpha(mask)
    lay.alpha_composite(grad)
    # gold window arch ("vista") outline, large and cropped by the fin edges, two strokes
    d = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); g = ImageDraw.Draw(d)
    def arch(cx, w, zb, zt, width):
        pts = []
        for i in range(0, 41):                           # pointed arch: two arcs meeting at the top
            t = i / 40; ang = np.pi * t
            pts.append((cx - w / 2 * np.cos(ang), zt - (zt - zb) * 0.42 * (1 - np.sin(ang)) - (zt - zb) * 0.0))
        poly = [(cx - w / 2, zb)] + [(cx - w / 2, zt - (zt - zb) * 0.42)] + pts[1:-1] + [(cx + w / 2, zt - (zt - zb) * 0.42), (cx + w / 2, zb)]
        g.line([c(*p) for p in poly], fill=GOLD + (255,), width=int(width * K), joint='curve')
    shear = lambda p: p
    arch(-32.2, 4.6, 0.2, 9.2, 0.22); arch(-32.2, 3.6, 0.2, 8.2, 0.11)
    d = Image.composite(d, Image.new('RGBA', (CW, CH), (0, 0, 0, 0)), mask)
    lay.alpha_composite(d)
    return lay


def title_layer(z_row, mirror):
    """AIR INDIA in red, bottom 0.62 m above the window row, centred between doors 1 and 2 (x ≈ 20.8)."""
    lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    cap = 1.55 * K
    f = ImageFont.truetype(FONT, int(cap / 0.727))       # Inter cap height ≈ 0.727 em
    txt = 'AIR INDIA'
    tw = Image.new('RGBA', (int(cap * 9), int(cap * 1.6)), (0, 0, 0, 0)); td = ImageDraw.Draw(tw)
    td.text((0, 0), txt, font=f, fill=RED + (255,), spacing=0, features=['-kern'])
    bb = tw.getbbox(); tw = tw.crop(bb)
    tw = tw.resize((int(tw.width * 1.08), tw.height), Image.LANCZOS)   # a touch wider, like the airline's titles
    if mirror: tw = tw.transpose(Image.FLIP_LEFT_RIGHT)               # pre-flip: the side's stamp flips it back
    cx, zb = 20.8, z_row + 0.62
    px, py = c(cx, zb); lay.alpha_composite(tw, (int(px - tw.width / 2), int(py - tw.height)))
    return lay


def stamp(layer, side):
    global im
    if side == 'port':      # canvas column c -> px = c + 8.6 ; row r -> py = 3395.1 - r  (vertical flip)
        L = layer.transpose(Image.FLIP_TOP_BOTTOM); ox, oy = 8.6, 3395.1 - (CH - 1)
    else:                   # px = 4136.1 - c (horizontal flip) ; py = 3202.3 + r
        L = layer.transpose(Image.FLIP_LEFT_RIGHT); ox, oy = 4136.1 - (CW - 1), 3202.3
    base = Image.fromarray(im).convert('RGBA'); base.alpha_composite(L, (int(round(ox)), int(round(oy)))) if ox >= 0 and oy >= 0 else None
    if ox < 0 or oy < 0:   # crop the layer where it falls off the atlas
        cx0, cy0 = int(round(max(0, -ox))), int(round(max(0, -oy)))
        base.alpha_composite(L.crop((cx0, cy0, L.width, L.height)), (int(round(max(0, ox))), int(round(max(0, oy)))))
    im = np.asarray(base.convert('RGB')).copy()


# winglets: their texture is the black gradient box in the upper atlas (measured with Blender) -> aubergine to red
y0, y1, x0, x1 = 1760, 2412, 1352, 2152
t = np.linspace(0, 1, y1 - y0)[:, None, None]
im[y0:y1, x0:x1] = (np.array(AUB) * (1 - t) + np.array(RED) * t).astype(np.uint8)

z_port = (ROWS['port'] - 2908.2) / K; z_stbd = (3689.2 - ROWS['stbd']) / K
print(f'window rows: port z={z_port:.2f} m, starboard z={z_stbd:.2f} m')
tail = tail_layer()
# The canvas is the plane as seen from starboard (x to the right, z up); the stamps are pure geometry. From the
# port side the nose is on the viewer's left, so the port titles must be drawn mirrored to read left-to-right.
for side, z, pre in [('port', z_port, True), ('stbd', z_stbd, False)]:
    lay = tail.copy(); lay.alpha_composite(title_layer(z, pre)); stamp(lay, side)
Image.fromarray(im).save(OUT, optimize=True); print('wrote', OUT)
