"""Kubera Mantra 108 times: audio mix + timeline.

  python research/kubera108/build.py <chant_dir>  ->  public/kubera108/mix.wav  and  src/episodes/kubera108/timeline.json

Chant: 6 Vāgdhenu takes of the 35-syllable mantra (kb108_s60 … s65, speed 0.65, Colab), rotated through 108 repetitions so
it never sounds like one loop. Music: Saffron Morning at the chant's Sa (~170 Hz), looped under the chant.
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 48000; FPS = 30; REPS = 108
BGM = os.path.join(ROOT, 'research', 'gita', 'bgm', 'saffron_morning_sa170.wav')
LEAD, GAP, OUTRO = 0.6, 0.9, 9.0
TAKES = [60, 61, 62, 63, 64, 65]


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
    takes = {s: load(os.path.join(chant_dir, f'kb108_s{s}.wav')) for s in TAKES}
    takes = {s: y / rms(y) * 0.16 for s, y in takes.items()}
    t = LEAD; pieces = []; reps = []
    for i in range(REPS):
        s = TAKES[i % len(TAKES)]; y = takes[s]; a, b = voiced(y)
        pieces.append((y, t)); reps.append(dict(n=i + 1, take=s, s=round(t, 3), e=round(t + len(y) / SR, 3), vs=round(t + a, 3), ve=round(t + b, 3)))
        t += len(y) / SR + GAP
    chant_end = t - GAP; total = chant_end + OUTRO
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
    os.makedirs(os.path.join(ROOT, 'public', 'kubera108'), exist_ok=True)
    raw = os.path.join(ROOT, 'public', 'kubera108', 'mix_raw.wav'); fin = os.path.join(ROOT, 'public', 'kubera108', 'mix.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', raw],
                   input=buf.astype(np.float32).tobytes(), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR),
                    '-c:a', 'pcm_s16le', fin], check=True)
    os.remove(raw)
    out = dict(total=round(total, 3), len=int(round(total * FPS)), chantEnd=round(chant_end, 3), audio='kubera108/mix.wav', reps=reps)
    os.makedirs(os.path.join(ROOT, 'src', 'episodes', 'kubera108'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'src', 'episodes', 'kubera108', 'timeline.json'), 'w'), indent=1)
    print(f'reps {len(reps)}  chant ends {chant_end:.1f}s  total {total:.1f}s ({total / 60:.2f} min)')


if __name__ == '__main__':
    main(sys.argv[1])
