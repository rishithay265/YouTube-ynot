"""Build the Hudson film soundtrack: the recorded narration + a low code-generated score + sound design.

  <venv with numpy>/bin/python research/hudson/build_mix.py

Inputs: public/hudson/vo.wav (the recorded narration placed on the film clock by build_timing.py),
src/episodes/hudson/timing.json (sentence times) and src/episodes/hudson/cues.json (strike, touchdown and other picture
cues; film.tsx reads the same file, so picture and sound stay in step). Sfx: research/flight/sfx (Freesound; credits in
research/hudson/CREDITS.md). Everything else (score, thumps, spool-down, wind, warning tones, splash, river, boat engines)
is synthesised here with numpy. Output: public/hudson/mix.wav, 48 kHz stereo, two-pass loudnorm to -14 LUFS with a
-2.0 dBTP ceiling so the AAC encode stays under -1.5 dBTP.
"""
import json, os, subprocess, tempfile
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VO = os.path.join(ROOT, 'public/hudson/vo.wav')
TIM = json.load(open(os.path.join(ROOT, 'src/episodes/hudson/timing.json')))
CUE = json.load(open(os.path.join(ROOT, 'src/episodes/hudson/cues.json')))
CH = TIM['chapters']
DUR = TIM['duration']
N = int(round(DUR * SR))
rng = np.random.default_rng(1549)
t = np.arange(N) / SR

def V(c, needle):
    for x in CH[c]['items']:
        if x['kind'] == 'vo' and needle.lower() in x['text'].lower(): return x['start']
    raise KeyError(needle)
def load(path, gain_db=0.0):
    """Decode any audio file to float32 stereo at SR with ffmpeg."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy() * 10 ** (gain_db / 20)
def db(x): return 10 ** (x / 20)
def place(bus, clip, at, fade_in=0.05, fade_out=0.3, length=None, gain=1.0):
    a = int(at * SR)
    if length is not None:
        n = int(length * SR)
        if len(clip) < n: clip = np.tile(clip, (int(np.ceil(n / len(clip))), 1))
        clip = clip[:n]
    clip = clip.copy()
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    if fi: clip[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo: clip[-fo:] *= np.linspace(1, 0, fo)[:, None]
    b = min(N, a + len(clip)); bus[a:b] += clip[: b - a] * gain
def lowpass(x, fc):
    """Two cascaded one-pole low-passes in the frequency domain (static fc, zero phase)."""
    n = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * (1 / (1 + (f / fc) ** 2))[:, None], n=n, axis=0).astype(np.float32)
def highpass(x, fc):
    n = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(n, 1 / SR)
    H = (f / fc) ** 2 / (1 + (f / fc) ** 2)
    return np.fft.irfft(X * H[:, None], n=n, axis=0).astype(np.float32)
def movavg(x, w):
    c = np.cumsum(np.concatenate([np.zeros(1), x.astype(np.float64)]))
    h = w // 2; i = np.arange(len(x)); lo = np.clip(i - h, 0, len(x)); hi = np.clip(i - h + w, 0, len(x))
    return ((c[hi] - c[lo]) / np.maximum(1, hi - lo)).astype(np.float32)
def noise(sec): return rng.standard_normal((int(sec * SR), 2)).astype(np.float32)
def env(sec, a, r):
    n = int(sec * SR); e = np.ones(n, dtype=np.float32)
    ai, ri = int(a * SR), int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if ri: e[-ri:] = np.minimum(e[-ri:], np.linspace(1, 0, ri))
    return e[:, None]
def gain_curve(points):
    xs, ys = zip(*points); return np.interp(t, xs, ys).astype(np.float32)[:, None]

# ---------------- narration (master clock; untouched) ----------------
vo = load(VO)
voice = np.zeros((N, 2), np.float32); voice[: min(N, len(vo))] = vo[:N]
v_env = movavg(np.abs(voice[:, 0]), int(0.05 * SR))
duck = movavg(np.clip(v_env / 0.03, 0, 1), int(0.35 * SR))  # 1 while the voice is talking

# ---------------- score: low, slow, original (synthesised) ----------------
def pad(freqs, amp):
    out = np.zeros(N, np.float32)
    for k, f in enumerate(freqs):
        det = 1 + 0.0015 * np.sin(2 * np.pi * (0.05 + 0.013 * k) * t + k)
        out += (np.sin(2 * np.pi * f * det * t + k * 1.3) + 0.18 * np.sin(4 * np.pi * f * det * t + k)).astype(np.float32) * amp
    return out
chords = [(0, [73.42, 110.0, 146.83, 174.61]), (CH[1]['start'], [73.42, 110.0, 146.83, 220.0]),
          (CH[2]['start'], [69.30, 103.83, 138.59, 207.65]), (CH[3]['start'], [65.41, 98.0, 130.81, 155.56]),
          (CH[4]['start'], [61.74, 92.5, 123.47, 185.0]), (CH[5]['start'], [73.42, 110.0, 146.83, 174.61]),
          (CH[6]['start'], [87.31, 130.81, 174.61, 220.0]), (CH[7]['start'], [73.42, 110.0, 146.83, 220.0, 293.66])]
bed = np.zeros(N, np.float32)
for i, (st, fr) in enumerate(chords):
    en = chords[i + 1][0] if i + 1 < len(chords) else DUR
    m = np.zeros(N, np.float32); m[int(st * SR): int(en * SR)] = 1
    bed += pad(fr, 0.045) * movavg(m, int(3.0 * SR))
bed *= (0.72 + 0.28 * np.sin(2 * np.pi * t / 23.0)).astype(np.float32)
# a slow low pulse under the glide (chapters 3-4): tension without a melody
pulse = (np.sin(2 * np.pi * 41.2 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 1.9 - 1.5)) ** 3).astype(np.float32) * 0.05
pm = np.zeros(N, np.float32); pm[int(CH[3]['start'] * SR): int((CUE['touchdown'] - 4) * SR)] = 1
bed += pulse * movavg(pm, int(4 * SR))
music = np.stack([bed, np.roll(bed, int(0.011 * SR))], axis=1)
air = lowpass(noise(30.0) * 0.015, 900.0)
music += np.tile(air, (int(np.ceil(N / len(air))), 1))[:N]
S0, S1, TD = CUE['strike_open'], CUE['strike'], CUE['touchdown']
music *= gain_curve([(0, 0.0), (1.5, 0.55), (S0 - 0.05, 0.7), (S0, 0.0), (S0 + 5, 0.0), (S0 + 8, 0.6),
                     (CH[1]['start'], 1.0), (CH[1]['start'] + 5, 0.85), (S1 - 1.5, 0.85), (S1, 0.0), (S1 + 7, 0.0), (S1 + 11, 0.8),
                     (TD - 5, 0.8), (TD - 3.5, 0.0), (TD + 9, 0.0), (TD + 14, 0.75), (CUE['endcard'] - 1, 0.9), (CUE['endcard'] + 1, 1.0),
                     (DUR - 3.0, 0.9), (DUR, 0.0)])
music *= (db(-11) + (1 - db(-11)) * (1 - duck))[:, None].astype(np.float32)  # about 11 dB under the voice

# ---------------- sound design ----------------
fx = np.zeros((N, 2), np.float32)
sfx = os.path.join(ROOT, 'research/flight/sfx')
roar = load(os.path.join(sfx, '255211.ogg'))        # CC BY 4.0, The_Sound_Side
runway = load(os.path.join(sfx, '251977.ogg'))      # CC0, clif_creates
lift = load(os.path.join(sfx, '219466.ogg'))        # CC0, bigpickle51

def thump(f0=55, sec=0.45):
    n = int(sec * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * f0 * tt * (1 - 0.35 * tt / sec)) * np.exp(-tt * 9)
    nz = rng.standard_normal(n) * np.exp(-tt * 30) * 0.4
    x = (s + nz).astype(np.float32); return np.stack([x, x * 0.92], 1)
def spool(sec=7.0, f0=820.0, f1=90.0):
    n = int(sec * SR); tt = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-tt / 1.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = ((np.sin(ph) * 0.5 + np.sin(ph * 2.01) * 0.2) * np.exp(-tt / 3.0)).astype(np.float32)
    return np.stack([x, x], 1)
wind = lowpass(noise(24.0), 520.0)
def strike_at(at, big=1.0):
    for k, (dt, f0) in enumerate([(0.0, 52), (0.18, 61), (0.41, 47), (0.75, 58)]):
        place(fx, thump(f0), at + dt, fade_in=0.002, fade_out=0.05, gain=db(-2 - 2 * k) * big)
    shud = lowpass(noise(2.2), 380.0) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * np.arange(int(2.2 * SR)) / SR))[:, None]
    place(fx, shud * env(2.2, 0.02, 1.6), at + 0.1, gain=db(-4) * big)
    place(fx, spool(), at + 0.2, gain=db(-15) * big)

# cold open: the climb, heard from outside; the strike; wind as the engines die
climb = lowpass(roar[int(12 * SR): int(30 * SR)], 1800.0)
place(fx, climb, 0.0, fade_in=1.5, fade_out=0.05, length=S0, gain=db(-9))
strike_at(S0)
place(fx, wind, S0 + 0.5, fade_in=1.0, fade_out=2.5, length=V(0, 'From that moment') + 1.5 - S0, gain=db(-12))
# chapter 1: runway, takeoff power, liftoff, the climb toward the Bronx
clr, pwr, lo = V(1, 'At three twenty-four'), V(1, 'Both engines'), V(1, 'lifts off')
place(fx, lowpass(runway, 2500.0), clr, fade_in=1.5, fade_out=1.0, length=pwr - clr + 1, gain=db(-16))
place(fx, roar[int(2 * SR):], pwr, fade_in=0.8, fade_out=2.5, length=lo - pwr + 4, gain=db(-11))
place(fx, lift, lo - 0.5, fade_in=0.3, fade_out=3.0, length=8.0, gain=db(-12))
place(fx, lowpass(roar[int(14 * SR):], 1400.0), lo + 3, fade_in=2.0, fade_out=0.05, length=S1 - lo - 3, gain=db(-14))
# chapter 2: the strike, then the slow-motion replay
strike_at(S1)
slow = CUE['strike_replay']
for k, (dt, f0) in enumerate([(0.0, 44), (0.5, 50), (1.1, 40)]):
    place(fx, thump(f0, 0.9), slow + dt, fade_in=0.002, fade_out=0.1, gain=db(-7 - 2 * k))
# the glide: wind and airframe hiss only, low under the narration, swelling a little in the last minute
g0, g1 = CUE['glide']
place(fx, wind, g0 + 1.0, fade_in=3.0, fade_out=0.3, length=g1 - g0 - 1.0, gain=db(-19))
place(fx, highpass(lowpass(noise(20.0), 3000.0), 600.0), TD - 60, fade_in=20.0, fade_out=0.3, length=60, gain=db(-30))
# ground-proximity warnings: a voiceless two-tone alert (no recorded voice), muffled as if heard through a headset
a0, a1 = CUE['gpws']
n = int((a1 - a0) * SR); tt = np.arange(n) / SR
ph = np.mod(tt, 0.9)
tone = np.where(ph < 0.32, np.sin(2 * np.pi * 760 * tt), np.where((ph > 0.4) & (ph < 0.72), np.sin(2 * np.pi * 570 * tt), 0.0))
tone = lowpass(np.stack([tone, tone], 1).astype(np.float32), 1800.0)
place(fx, tone, a0, fade_in=0.4, fade_out=0.8, gain=db(-27))
# touchdown: a long low impact, a roar of water, then the river
def splash(sec=5.0):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = lowpass((rng.standard_normal((n, 2)) * np.exp(-tt * 1.2)[:, None] * 0.8).astype(np.float32), 1300.0)
    rum = np.sin(2 * np.pi * 36 * tt) * np.exp(-tt * 1.1) * 0.85
    return x + np.stack([rum, rum], 1).astype(np.float32)
place(fx, splash(), TD, fade_in=0.01, fade_out=1.2, gain=db(-1))
for k, (dt, f0) in enumerate([(0.0, 40), (0.35, 48)]):
    place(fx, thump(f0, 0.9), TD + dt, fade_in=0.002, fade_out=0.1, gain=db(-3 - 3 * k))
place(fx, splash(3.5) * 0.6, CUE['touchdown_replay'], fade_in=0.05, fade_out=1.0, gain=db(-9))
r0, r1 = CUE['river']
lap = lowpass(noise(30.0), 700.0) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * np.arange(int(30 * SR)) / SR))[:, None]
place(fx, lap, r0 + 2.5, fade_in=3.0, fade_out=4.0, length=r1 - r0, gain=db(-20))
# boats: diesel engines approaching (harmonic hum with a slow beat), several at once later on
b0, b1 = CUE['boats']
def diesel(sec, f0, seed):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f0 * h * tt + seed * h) / h for h in range(1, 7))
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * (f0 / 6.0) * tt) ** 2
    x = lowpass(np.stack([x, np.roll(x, 37)], 1).astype(np.float32), 500.0)
    return x * 0.25
for i, (dt, f0) in enumerate([(0.0, 31.0), (14.0, 27.5), (21.0, 35.0), (27.0, 29.0)]):
    place(fx, diesel(b1 - b0 - dt, f0, i), b0 + dt, fade_in=6.0, fade_out=5.0, gain=db(-17 - i))
d0, d1 = CUE['dusk']
place(fx, lowpass(noise(d1 - d0 + 4), 400.0), d0, fade_in=3.0, fade_out=5.0, gain=db(-25))

fx *= (db(-6) + (1 - db(-6)) * (1 - duck))[:, None].astype(np.float32)  # effects step back under the voice

mix = voice + music * db(-4) + fx
with tempfile.TemporaryDirectory() as td:
    raw = os.path.join(td, 'raw.wav')
    pcm = mix  # float wav, no clipping before the limiter
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', raw], input=pcm.astype(np.float32).tobytes(), check=True)
    def measure(path, pre=''):
        j = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', (pre + ',' if pre else '') + 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
        return json.loads(j[j.rindex('{'):])
    # gain to -14 LUFS, then a peak limiter run at 4x the sample rate (so inter-sample peaks are caught) at -2.4 dBFS;
    # the limiter only touches rare peaks, so one correction pass brings the loudness back onto -14
    out = os.path.join(ROOT, 'public/hudson/mix.wav')
    g = -14.0 - float(measure(raw)['input_i'])
    for _ in range(3):
        chain = f"volume={g:.3f}dB,aresample=192000,alimiter=limit={db(-2.4):.4f}:attack=0.5:release=40:level=disabled,aresample=48000"
        m = measure(raw, chain)
        err = -14.0 - float(m['input_i'])
        if abs(err) < 0.15: break
        g += err
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', chain, '-ar', str(SR), '-c:a', 'pcm_s16le', out], check=True)
    chk = subprocess.run(['ffmpeg', '-v', 'info', '-i', out, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    c = json.loads(chk[chk.rindex('{'):])
    print('mix.wav', round(DUR, 2), 's · integrated', c['input_i'], 'LUFS · true peak', c['input_tp'], 'dBTP · LRA', c['input_lra'])
