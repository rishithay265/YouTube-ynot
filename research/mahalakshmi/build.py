"""Mahālakṣmī Stotram (Indra's hymn): audio mix + timeline.

  python research/mahalakshmi/build.py <chant_dir>  ->  public/mahalakshmi/mix.wav  and  src/episodes/mahalakshmi/timeline.json

Chant: 44 Vāgdhenu clips (ml052_1 … ml078_2, speed 0.65, Colab). Text: text.json (BVP Prakṛti 39.52–72 + 39.78).
Music: Saffron Morning (the creator's own track), at the chant's Sa (~170 Hz, measured 170.5), looped under the chant.
The chant starts at once (no title card): the first line is heard within a second.
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 48000; FPS = 30
BGM = os.path.join(ROOT, 'research', 'gita', 'bgm', 'saffron_morning_sa170.wav')
LEAD, OUTRO = 0.6, 9.0
GAP_HALF, GAP_VERSE, GAP_PHALA = 0.5, 1.0, 1.8   # a longer breath before the phalaśruti


def load(path, ch=1, sr=SR):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x.reshape(-1, ch) if ch > 1 else x


def voiced(x, db=-35):
    n = 480; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')) + 1e-9
    on = np.where(20 * np.log10(e / e.max()) > db)[0]
    return on[0] / SR, on[-1] / SR


def rms(x):
    return float(np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)))


def main(chant_dir):
    text = json.load(open(os.path.join(HERE, 'text.json'), encoding='utf-8'))
    halves = [(v['n'], h, half) for v in text['verses'] for h, half in enumerate(v['halves'])]
    t = LEAD; pieces = []; lines = []
    for k, (n, h, half) in enumerate(halves):
        y = load(os.path.join(chant_dir, f'ml{n:03d}_{h + 1}.wav')); y = y / rms(y) * 0.16
        a, b = voiced(y); pieces.append((y, t))
        lines.append(dict(id=f'ml{n:03d}_{h + 1}', verse=n, half=h, deva=half['deva'], tr=half['tr'], en=half['en'],
                          s=round(t, 3), e=round(t + len(y) / SR, 3), vs=round(t + a, 3), ve=round(t + b, 3)))
        t += len(y) / SR
        if k + 1 < len(halves):
            nv = halves[k + 1][0]
            t += GAP_PHALA if nv == 78 and n != 78 else (GAP_VERSE if nv != n else GAP_HALF)
    chant_end = t; total = t + OUTRO
    verses = []
    for ln in lines:
        if ln['half'] == 0: verses.append(dict(n=ln['verse'], s=ln['s'], e=ln['e'], deva=[ln['deva']]))
        else: verses[-1]['e'] = ln['e']; verses[-1]['deva'].append(ln['deva'])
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
    lvl = np.full(len(buf), 0.045); lvl[int((chant_end + 0.4) * SR):] = 0.085
    k = int(1.2 * SR); cs = np.concatenate([[0.0], np.cumsum(np.pad(lvl, k, mode='edge'))])
    lvl = (cs[2 * k:] - cs[:-2 * k])[:len(buf)] / (2 * k)
    lvl[:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR)); fo = int(5.0 * SR)
    end = int(total * SR); lvl[end - fo:end] *= np.linspace(1, 0, fo) ** 1.5; lvl[end:] = 0
    buf += bed * lvl[:, None]; buf = buf[:end]
    os.makedirs(os.path.join(ROOT, 'public', 'mahalakshmi'), exist_ok=True)
    raw = os.path.join(ROOT, 'public', 'mahalakshmi', 'mix_raw.wav'); fin = os.path.join(ROOT, 'public', 'mahalakshmi', 'mix.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', raw],
                   input=buf.astype(np.float32).tobytes(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR),
                    '-c:a', 'pcm_s16le', fin], check=True)
    os.remove(raw)
    out = dict(total=round(total, 3), len=int(round(total * FPS)), chantEnd=round(chant_end, 3), audio='mahalakshmi/mix.wav',
               lines=lines, verses=verses)
    os.makedirs(os.path.join(ROOT, 'src', 'episodes', 'mahalakshmi'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'src', 'episodes', 'mahalakshmi', 'timeline.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f'lines {len(lines)}  verses {len(verses)}  chant ends {chant_end:.1f}s  total {total:.1f}s ({total / 60:.2f} min)')


if __name__ == '__main__':
    main(sys.argv[1])
