"""Build the Hudson film soundtrack: narration + code-generated music bed + sound design, loudness-normalised.

  <kokoro venv>/bin/python research/hudson/build_mix.py [--vo research/hudson/vo/scratch/vo.wav]

Inputs: the narration wav and src/episodes/hudson/timing.json (both from build_vo.py), sfx in research/flight/sfx
(Freesound; credits in research/hudson/CREDITS.md). Everything else (music, thumps, spool-down, wind, splash) is
synthesised here with numpy. Output: public/hudson/mix.wav (48 kHz stereo, two-pass loudnorm to -14 LUFS / -1.5 dBTP).
Cue times mirror the shot anchors in src/episodes/hudson/film.tsx, so keep the two in step.
"""
import json, os, subprocess, sys, tempfile
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VO = sys.argv[sys.argv.index('--vo') + 1] if '--vo' in sys.argv else os.path.join(ROOT, 'research/hudson/vo/scratch/vo.wav')
TIM = json.load(open(os.path.join(ROOT, 'src/episodes/hudson/timing.json')))
CH = TIM['chapters']
DUR = TIM['duration'] + 1.5
N = int(DUR * SR)
rng = np.random.default_rng(1549)

def S(c, i): return CH[c]['items'][i]['start']
def load(path, gain_db=0.0):
    """Decode any audio file to float32 stereo at SR with ffmpeg."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy() * 10 ** (gain_db / 20)
def db(x): return 10 ** (x / 20)
def place(bus, clip, t, fade_in=0.05, fade_out=0.3, length=None, gain=1.0):
    a = int(t * SR)
    if length is not None: clip = clip[: int(length * SR)]
    clip = clip.copy()
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    if fi: clip[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo: clip[-fo:] *= np.linspace(1, 0, fo)[:, None]
    b = min(N, a + len(clip)); bus[a:b] += clip[: b - a] * gain
def lowpass(x, fc):
    """Two cascaded one-pole low-passes applied in the frequency domain (static fc, zero phase)."""
    n = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(n, 1 / SR)
    H = 1 / (1 + (f / fc) ** 2)  # |one-pole|² — gentle 12 dB/oct, no ringing
    return np.fft.irfft(X * H[:, None], n=n, axis=0).astype(np.float32)
def movavg(x, w):
    """Centred moving average via cumulative sums (O(n))."""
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

# ---------------- narration ----------------
vo = load(VO)
voice = np.zeros((N, 2), np.float32); voice[: min(N, len(vo))] = vo[:N]
# envelope of the voice for ducking (50 ms smoothing)
v_env = np.abs(voice[:, 0]); w = int(0.05 * SR)
v_env = movavg(v_env, w)
duck = np.clip(v_env / 0.04, 0, 1)
duck = movavg(duck, int(0.3 * SR))  # smooth release

# ---------------- music bed (original, synthesised) ----------------
t = np.arange(N) / SR
def pad(freqs, amp):
    out = np.zeros(N, np.float32)
    for k, f in enumerate(freqs):
        det = 1 + 0.0015 * np.sin(2 * np.pi * (0.05 + 0.013 * k) * t + k)
        out += np.sin(2 * np.pi * f * det * t + k * 1.3).astype(np.float32) * amp
    return out
# D minor-ish drone that shifts with the chapters; slow swells, no melody to fight the narration
chords = [(0, [73.42, 110.0, 146.83, 174.61]), (CH[1]['start'], [73.42, 110.0, 146.83, 220.0]),
          (CH[2]['start'], [69.30, 103.83, 138.59, 207.65]), (CH[3]['start'], [65.41, 98.0, 130.81, 155.56]),
          (CH[4]['start'], [61.74, 92.5, 123.47, 185.0]), (CH[5]['start'], [73.42, 110.0, 146.83, 174.61]),
          (CH[6]['start'], [87.31, 130.81, 174.61, 220.0]), (CH[7]['start'], [73.42, 110.0, 146.83, 220.0, 293.66])]
bed = np.zeros(N, np.float32)
for i, (st, fr) in enumerate(chords):
    en = chords[i + 1][0] if i + 1 < len(chords) else DUR
    seg = pad(fr, 0.05)
    m = np.zeros(N, np.float32); a, b = int(st * SR), int(en * SR)
    m[a:b] = 1
    xf = int(2.5 * SR)  # crossfade between chords
    m = movavg(m, xf)
    bed += seg * m
swell = 0.75 + 0.25 * np.sin(2 * np.pi * t / 23.0)
bed *= swell.astype(np.float32)
music = np.stack([bed, np.roll(bed, int(0.011 * SR))], axis=1)  # tiny Haas widening
# gentle air on top
air = lowpass(noise(30.0) * 0.02, 900.0)
music += np.tile(air, (int(np.ceil(N / len(air))), 1))[:N]
# silence the bed at the strike for a beat, and before touchdown, for weight
def gain_curve(points):
    xs, ys = zip(*points); return np.interp(t, xs, ys).astype(np.float32)[:, None]
strike = S(0, 2) + 2.6                    # film.tsx: impact frame in the cold open
td5 = S(5, 0) - 0.4 + 7.0                 # film.tsx: ditch shot starts at touchdown − 7 s
mus_g = gain_curve([(0, 0.0), (1.0, 0.6), (strike - 0.05, 0.8), (strike, 0.0), (S(0, 4), 0.0), (S(0, 4) + 2.5, 0.7),
                    (CH[1]['start'] - 1.5, 1.0), (CH[1]['start'] + 3, 0.9), (td5 - 4, 0.9), (td5, 0.0), (td5 + 5, 0.0),
                    (td5 + 9, 0.8), (DUR - 4, 0.8), (DUR, 0.0)])
music *= mus_g
music *= (db(-9) + (1 - db(-9)) * (1 - duck))[:, None].astype(np.float32)  # duck ~9 dB under the voice

# ---------------- sound design ----------------
fx = np.zeros((N, 2), np.float32)
sfx = os.path.join(ROOT, 'research/flight/sfx')
roar = load(os.path.join(sfx, '255211.ogg'))        # CC BY 4.0, The_Sound_Side
runway = load(os.path.join(sfx, '251977.ogg'))      # CC0, clif_creates
lift = load(os.path.join(sfx, '219466.ogg'))        # CC0, bigpickle51
# cold open: steady climb roar, filtered (heard from outside, at distance)
climb = lowpass(roar[int(12 * SR): int(24 * SR)], 1800.0)
place(fx, climb, 0.0, fade_in=1.0, fade_out=0.05, length=strike - 0.0, gain=db(-8))
# impact: three dull thumps + a shudder, then spool-down whine and wind
def thump(f0=55, sec=0.45):
    n = int(sec * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * f0 * tt * (1 - 0.35 * tt / sec)) * np.exp(-tt * 9)
    nz = rng.standard_normal(n) * np.exp(-tt * 30) * 0.4
    x = (s + nz).astype(np.float32); return np.stack([x, x * 0.92], 1)
for k, (dt, f0) in enumerate([(0.0, 52), (0.18, 61), (0.41, 47), (0.75, 58)]):
    place(fx, thump(f0), strike + dt, fade_in=0.002, fade_out=0.05, gain=db(-2 - 2 * k))
shud = lowpass(noise(2.2), 380.0) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * np.arange(int(2.2 * SR)) / SR))[:, None]
place(fx, shud * env(2.2, 0.02, 1.6), strike + 0.1, gain=db(-4))
def spool(sec=7.0, f0=820.0, f1=90.0):
    n = int(sec * SR); tt = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-tt / 1.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * 0.5 + np.sin(ph * 2.01) * 0.2) * np.exp(-tt / 3.0)
    x = x.astype(np.float32); return np.stack([x, x], 1)
place(fx, spool(), strike + 0.2, gain=db(-16))
wind = lowpass(noise(20.0), 520.0)
place(fx, wind, strike + 0.6, fade_in=1.2, fade_out=2.0, length=S(0, 7) - strike - 0.6 + 2, gain=db(-12))

# chapter 1: runway ambience, takeoff roar at "takeoff power", liftoff punch
place(fx, lowpass(runway, 2500.0), S(1, 11), fade_in=1.0, fade_out=1.0, length=S(1, 14) - S(1, 11) + 1, gain=db(-14))
place(fx, roar[int(2 * SR):], S(1, 14), fade_in=0.8, fade_out=2.5, length=S(1, 17) - S(1, 14) + 2, gain=db(-10))
place(fx, lift, S(1, 16) - 0.5, fade_in=0.3, fade_out=3.0, length=8.0, gain=db(-11))
place(fx, lowpass(roar[int(14 * SR):], 1400.0), S(1, 23), fade_in=1.0, fade_out=1.5, length=CH[1]['end'] - S(1, 23) + 1, gain=db(-12))

# chapter 2: the strike again, slowed (engine shot plays at 0.35x)
strike2 = S(2, 6) + 1.6 / 0.35
for k, (dt, f0) in enumerate([(0.0, 46), (0.5, 52), (1.1, 41)]):
    place(fx, thump(f0, 0.8), strike2 + dt, fade_in=0.002, fade_out=0.1, gain=db(-4 - 2 * k))
# chapters 2-4: glide wind (no engines), low under the narration
place(fx, wind, CH[2]['start'] + 2, fade_in=3.0, fade_out=3.0, length=td5 - CH[2]['start'] - 2, gain=db(-20))
# chapter 5: touchdown — a long low impact, water roar, then river ambience
def splash(sec=4.5):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = rng.standard_normal((n, 2)) * (np.exp(-tt * 1.4)[:, None]) * 0.8
    x = lowpass(x.astype(np.float32), 1200.0)
    rum = np.sin(2 * np.pi * 38 * tt) * np.exp(-tt * 1.2) * 0.8
    return x + np.stack([rum, rum], 1).astype(np.float32)
place(fx, splash(), td5, fade_in=0.01, fade_out=1.0, gain=db(-1))
river = lowpass(noise(30.0), 700.0) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * np.arange(int(30 * SR)) / SR))[:, None]
place(fx, river, td5 + 2.5, fade_in=3.0, fade_out=4.0, length=CH[7]['start'] - td5 + 2, gain=db(-20))

fx *= (db(-4) + (1 - db(-4)) * (1 - duck))[:, None].astype(np.float32)  # keep effects under the voice too

mix = voice * db(0) + music * db(-3) + fx
with tempfile.TemporaryDirectory() as td:
    raw = os.path.join(td, 'raw.wav')
    pcm = np.clip(mix, -1, 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', raw], input=pcm.astype(np.float32).tobytes(), check=True)
    j = subprocess.run(['ffmpeg', '-v', 'info', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(j[j.rindex('{'):])
    f = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
         f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    out = os.path.join(ROOT, 'public/hudson/mix.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f, '-ar', str(SR), '-c:a', 'pcm_s16le', out], check=True)
    chk = subprocess.run(['ffmpeg', '-v', 'info', '-i', out, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    c = json.loads(chk[chk.rindex('{'):])
    print('mix.wav', round(DUR, 1), 's · integrated', c['input_i'], 'LUFS · true peak', c['input_tp'], 'dBTP')
