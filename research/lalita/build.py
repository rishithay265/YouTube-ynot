"""Śrī Lalitā Sahasranāmam: audio mix + timeline.

  python research/lalita/build.py <chant_dir>   ->  public/lalita/mix.wav  and  src/episodes/lalita/timeline.json

Chant: 368 Vāgdhenu clips (<chant_dir>/l000_1.wav … l183_2.wav, speed 0.65, rendered on Colab), one per half-verse.
Text: text.json (Devanāgarī), names_1.txt + names_2.txt (Bhāskararāya's division of the 1,000 names, English meanings).
Music: Saffron Morning (the creator's own track), already pitched to the chant's Sa (~170 Hz), looped under the chant.
Images: the creator's 8 paintings (public/lalita/scene1..8.jpg), one per section of the stotram, with slow motion.
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 48000; FPS = 30
BGM = os.path.join(ROOT, 'research', 'gita', 'bgm', 'saffron_morning_sa170.wav')
INTRO, OUTRO = 8.0, 10.0           # title card before the dhyānam; closing card after the last line
GAP_HALF, GAP_VERSE = 0.5, 1.0     # breath between the two halves of a verse / between verses
GAP_DHYANA = 1.6                   # after the dhyānam, before the first name

# Which painting carries which verses (first verse of each run). 0 = dhyānam.
SCENES = [(0, 1), (1, 2), (2, 1), (4, 3), (14, 1), (21, 7), (22, 4), (24, 5), (34, 1), (38, 6), (41, 8), (57, 7),
          (61, 8), (67, 1), (76, 3), (82, 7), (88, 8), (98, 6), (111, 3), (118, 1), (123, 7), (125, 8), (134, 4),
          (139, 3), (145, 5), (146, 8), (151, 1), (159, 6), (164, 3), (171, 8), (177, 3), (182, 1), (183, 7)]
# Where the slow zoom settles in each painting (fraction of width, height): the Devi's face.
FOCUS = {1: (0.49, 0.27), 2: (0.49, 0.25), 3: (0.50, 0.33), 4: (0.50, 0.40), 5: (0.40, 0.35), 6: (0.55, 0.30),
         7: (0.50, 0.30), 8: (0.50, 0.28)}

DHYANA_EN = ['Vermilion-red, three-eyed, her crown of rubies lit by the crescent moon; smiling, the nourishing Mother',
             'in her hands a jewelled cup of honey and a red lotus; gentle, her red feet on a jewelled vessel: meditate on the supreme Mother']


def load(path, ch=1, sr=SR):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x.reshape(-1, ch) if ch > 1 else x


def voiced(x, db=-35):
    """Start and end (s) of the sung part of a clip."""
    n = 480; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')) + 1e-9
    on = np.where(20 * np.log10(e / e.max()) > db)[0]
    return on[0] / SR, on[-1] / SR


def rms(x):
    return float(np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)))


def names():
    rows = {}
    for f in ('names_1.txt', 'names_2.txt'):
        for l in open(os.path.join(HERE, f), encoding='utf-8'):
            if l.startswith('#') or not l.strip(): continue
            k, v = l.split(':', 1)
            rows[k.strip()] = [dict(zip(('iast', 'en'), (s.strip() for s in e.split(' = ', 1)))) for e in v.split(' | ')]
    return rows


def main(chant_dir):
    text = json.load(open(os.path.join(HERE, 'text.json'), encoding='utf-8'))
    nm = names()
    # ---- sequence the clips ----
    halves = [('l000_1', 0, 0, text['dhyanam'][0]), ('l000_2', 0, 1, text['dhyanam'][1])]
    for i, v in enumerate(text['verses'], 1):
        for h, line in enumerate(v): halves.append((f'l{i:03d}_{h + 1}', i, h, line))
    t = INTRO; pieces = []; lines = []; count = 0
    for k, (cid, verse, h, deva) in enumerate(halves):
        y = load(os.path.join(chant_dir, cid + '.wav'))
        y = y / rms(y) * 0.16
        a, b = voiced(y)
        pieces.append((y, t))
        if verse == 0:
            entry = dict(names=[], en=DHYANA_EN[h], first=0, last=0)
        elif (verse, h) == (183, 1):
            entry = dict(names=[], en=nm['183b'][0]['en'], first=0, last=0)
        else:
            ns = nm[f"{verse}{'ab'[h]}"]
            entry = dict(names=ns, first=count + 1, last=count + len(ns)); count += len(ns)
        lines.append(dict(id=cid, verse=verse, half=h, deva=deva, s=round(t, 3), e=round(t + len(y) / SR, 3),
                          vs=round(t + a, 3), ve=round(t + b, 3), **entry))
        t += len(y) / SR
        if k + 1 < len(halves):
            nv = halves[k + 1][1]
            t += GAP_DHYANA if verse == 0 and nv == 1 else (GAP_VERSE if nv != verse else GAP_HALF)
    assert count == 1000, count
    chant_end = t; total = t + OUTRO
    # ---- verses (both halves shown together) ----
    verses = []
    for ln in lines:
        if ln['half'] == 0: verses.append(dict(n=ln['verse'], s=ln['s'], e=ln['e'], deva=[ln['deva']]))
        else: verses[-1]['e'] = ln['e']; verses[-1]['deva'].append(ln['deva'])
    # ---- paintings ----
    vstart = {v['n']: v['s'] for v in verses}
    scenes = []
    for j, (vn, img) in enumerate(SCENES):
        s = 0.0 if j == 0 else vstart[vn] - 0.8          # cross-fade lands in the breath before the verse
        e = total if j + 1 == len(SCENES) else vstart[SCENES[j + 1][0]] - 0.8
        fx, fy = FOCUS[img]
        scenes.append(dict(img=img, s=round(s, 3), e=round(e, 3), zin=j % 2 == 0, fx=fx, fy=fy))
    scenes.insert(0, dict(img=3, s=0.0, e=round(INTRO - 0.4, 3), zin=True, fx=FOCUS[3][0], fy=FOCUS[3][1]))
    scenes[1]['s'] = round(INTRO - 1.6, 3)
    # ---- mix ----
    buf = np.zeros((int(total * SR) + SR, 2))
    for y, at in pieces:
        o = int(at * SR); buf[o:o + len(y)] += y[:, None]
    m = load(BGM, ch=2); m /= rms(m[:, 0]); L = len(m); xf = int(2.0 * SR)
    bed = np.zeros_like(buf); pos = 0
    while pos < len(bed):
        n = min(L, len(bed) - pos); seg = m[:n].copy()
        if pos: seg[:min(xf, n)] *= np.linspace(0, 1, min(xf, n))[:, None]
        if n == L: seg[-xf:] *= np.linspace(1, 0, xf)[:, None]
        bed[pos:pos + n] += seg; pos += L - xf
    lvl = np.full(len(buf), 0.085)                     # alone: title and closing
    lvl[int((INTRO - 0.5) * SR):int(chant_end * SR)] = 0.045   # under the chant, steady (no pumping between lines)
    k = int(1.2 * SR); cs = np.concatenate([[0.0], np.cumsum(np.pad(lvl, k, mode='edge'))])
    lvl = (cs[2 * k:] - cs[:-2 * k])[:len(buf)] / (2 * k)
    lvl[:int(2.0 * SR)] *= np.linspace(0, 1, int(2.0 * SR)); fo = int(6.0 * SR)
    end = int(total * SR); lvl[end - fo:end] *= np.linspace(1, 0, fo) ** 1.5; lvl[end:] = 0
    buf += bed * lvl[:, None]; buf = buf[:end]
    os.makedirs(os.path.join(ROOT, 'public', 'lalita'), exist_ok=True)
    raw = os.path.join(ROOT, 'public', 'lalita', 'mix_raw.wav'); fin = os.path.join(ROOT, 'public', 'lalita', 'mix.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', raw],
                   input=buf.astype(np.float32).tobytes(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR),
                    '-c:a', 'pcm_s16le', fin], check=True)
    os.remove(raw)
    out = dict(total=round(total, 3), len=int(round(total * FPS)), intro=INTRO, chantEnd=round(chant_end, 3),
               audio='lalita/mix.wav', lines=lines, verses=verses, scenes=scenes)
    os.makedirs(os.path.join(ROOT, 'src', 'episodes', 'lalita'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'src', 'episodes', 'lalita', 'timeline.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f'lines {len(lines)}  names {count}  scenes {len(scenes)}  chant ends {chant_end / 60:.2f} min  total {total / 60:.2f} min')


if __name__ == '__main__':
    main(sys.argv[1])
