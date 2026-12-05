"""Flight short: sound mix from real Freesound recordings (see research/flight/CREDITS.md).

  python research/flight/build_audio.py  ->  public/flight/mix.wav   (cued to src/episodes/flight/film.tsx)

Video timeline (s): taxi 0-9.5 · takeoff 9.5-21.5 (spool 9.5-11.5, rotate 16.9, liftoff 19.1) · cruise 21.5-24.5 ·
landing 24.5-38.5 (touchdown 30.5, reversers 31.1-36.1) · fade 37.3-38.5.
"""
import os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 48000; TOTAL = 38.5


def load(i, rate=1.0):
    af = ['-af', f'asetrate={int(SR * rate)},aresample={SR}'] if rate != 1.0 else []
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, 'sfx', f'{i}.ogg'), '-ac', '2', '-ar', str(SR), *af,
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); z = np.zeros(2)
    for k in range(len(x)):
        z = (1 - a) * x[k] + a * z; y[k] = z
    return y


buf = np.zeros((int(TOTAL * SR) + SR, 2))


def place(x, at, src0, src1, gain_db, fin=0.3, fout=0.3, swap=False):
    seg = x[int(src0 * SR):int(src1 * SR)].copy()
    if swap: seg = seg[:, ::-1]
    n = len(seg); env = np.ones(n)
    fi, fo = int(fin * SR), int(fout * SR)
    if fi: env[:fi] = np.linspace(0, 1, fi) ** 1.5
    if fo: env[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    o = int(at * SR); buf[o:o + n] += seg * env[:, None] * 10 ** (gain_db / 20)


idle, take, take2, land, squeak = load('251977'), load('255211'), load('219466'), load('262755'), load('104026', rate=0.82)

# 1. taxi: jets idling on the runway (steady), into the spool-up
place(idle, 0.0, 0.5, 11.5, +3, fin=0.8, fout=1.6)
# 2. takeoff roll: roadside stereo recording, spool from silence, pans left→right as the plane does
place(take, 9.5, 0.0, 13.0, +6, fin=0.05, fout=1.2)
#    extra punch at rotation / liftoff (the peak of a second recording)
place(take2, 16.6, 6.8, 11.6, -4, fin=1.2, fout=1.5)
# 3. cruise: the distant roar after the pass, muffled (wind above the clouds)
place(lowpass(take[int(28 * SR):int(33 * SR)], 700), 21.0, 0.0, 4.0, +10, fin=0.6, fout=1.0)
# 4. approach: jet passing low overhead, peak aligned to the touchdown (channels swapped: plane moves left→right)
place(land, 24.3, 9.4, 21.5, 0, fin=0.8, fout=1.5, swap=True)
# 5. touchdown: two tyre chirps (main bogies), pitched down for airliner tyres
place(squeak, 30.50, 0.0, 0.55, -3, fin=0.005, fout=0.25)
place(squeak, 30.62, 0.0, 0.45, -9, fin=0.005, fout=0.2)
# 6. reverse thrust: full-power roar, centred, swells in and dies away as the plane slows
rev = take[int(14 * SR):int(20.5 * SR)]; rev = np.repeat(rev.mean(axis=1, keepdims=True), 2, axis=1)
place(rev, 31.0, 0.0, 6.0, +8, fin=0.7, fout=1.8)
# 7. rollout: back to idle
place(idle, 35.0, 12.0, 15.5, +3, fin=1.2, fout=0.2)

end = int(TOTAL * SR); buf = buf[:end]
fo = int(1.4 * SR); buf[-fo:] *= (np.linspace(1, 0, fo) ** 1.5)[:, None]
raw = os.path.join(ROOT, 'public', 'flight', 'mix_raw.wav'); fin = os.path.join(ROOT, 'public', 'flight', 'mix.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', raw],
               input=buf.astype(np.float32).tobytes(), check=True)
# two-pass loudnorm in linear mode: one fixed gain, so the takeoff stays louder than the taxi (no dynamic squashing)
import json, re
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'],
                   capture_output=True, text=True).stderr
j = json.loads(re.search(r'\{[^{}]*\}', m[m.rfind('Parsed_loudnorm'):], re.S)[0])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=20:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
      f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', str(SR), '-c:a', 'pcm_s16le', fin], check=True)
os.remove(raw); print('wrote', fin)
