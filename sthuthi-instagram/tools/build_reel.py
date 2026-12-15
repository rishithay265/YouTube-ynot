"""Voice-over, caption timings and music bed for one Reel.
  kvenv/bin/python tools/build_reel.py reels/R01.json
Each caption line is spoken separately (Kokoro), so caption timings are exact. Writes public/sthuthi/<id>/vo.wav,
mix.wav (voice + original synth bed + whooshes, -14 LUFS) and timeline.json for the Remotion composition."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
M = '/tmp/claude-0/-home-user-youtube-ynot/2b52d133-6b6f-5eb9-9583-e79db7442b57/scratchpad/kokoro'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, '..', 'public', 'sthuthi')
SR = 24000

spec = json.load(open(sys.argv[1])); rid = spec['id']
out = os.path.join(PUB, rid); os.makedirs(out, exist_ok=True)
def norm_chars(x): return re.sub(r'[^a-z0-9]', '', x.lower())

if spec.get('vo_file'):
    # a single recorded/generated voice-over (e.g. ElevenLabs); caption timings come from local word alignment
    from faster_whisper import WhisperModel
    src = os.path.join(ROOT, spec['vo_file'])
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    nz = np.flatnonzero(np.abs(a) > 0.01); a = a[max(0, nz[0] - 240): nz[-1] + 2400]
    a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = WhisperModel('base.en', device='cpu', compute_type='int8').transcribe(a16, word_timestamps=True)
    words = [(w.word, float(w.start), float(w.end)) for sg in segs for w in sg.words]
    wcum = np.cumsum([max(1, len(norm_chars(w[0]))) for w in words])
    bl = [len(norm_chars(b['cap'])) for b in spec['beats']]; bcum = np.cumsum(bl) * (wcum[-1] / sum(bl))
    lead = spec['lead']; caps = []; i0 = 0
    for bi, b in enumerate(spec['beats']):
        i1 = len(words) - 1 if bi == len(spec['beats']) - 1 else max(i0, int(np.argmin(np.abs(wcum - bcum[bi]))))
        caps.append({'text': b['cap'], 'start': round(lead + words[i0][1], 3), 'end': round(lead + words[i1][2], 3),
                     'scene': b['scene'], 'fx': b.get('fx')})
        print(f"  [{bi}] {b['cap'][:44]:46s} <- {' '.join(w[0].strip() for w in words[i0:i1 + 1])[:60]}")
        i0 = min(i1 + 1, len(words) - 1)
    total = lead + len(a) / SR + spec['tail']
    vo = np.zeros(int(total * SR), np.float32); vo[int(lead * SR): int(lead * SR) + len(a)] = a
else:
    from kokoro_onnx import Kokoro
    k = Kokoro(f'{M}/kokoro-v1.0.onnx', f'{M}/voices-v1.0.bin')
    lang = 'en-gb' if spec['voice'].startswith('b') else 'en-us'

    def speak(text):
        text = re.sub(r'\bSthuthi\b', 'Stoothee', text.replace('*', ''))
        a, sr = k.create(text, voice=spec['voice'], speed=spec['speed'], lang=lang)
        a = a.astype(np.float32)
        nz = np.flatnonzero(np.abs(a) > 0.01)                      # trim Kokoro's own leading/trailing silence
        return a[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else a

    t = spec['lead']; pieces = []; caps = []
    for b in spec['beats']:
        a = speak(b.get('say', b['cap'])); d = len(a) / SR
        caps.append({'text': b['cap'], 'start': round(t, 3), 'end': round(t + d, 3), 'scene': b['scene'], 'fx': b.get('fx')})
        pieces.append((t, a)); t += d + b['gap']
    total = t + spec['tail']
    vo = np.zeros(int(total * SR) + SR, np.float32)
    for t0, a in pieces: i = int(t0 * SR); vo[i:i + len(a)] += a
    vo = vo[:int(total * SR)]

# scene boundaries: a scene starts a little before its first line (cuts land on the breath before the words)
scenes = spec['scenes']; starts = []
for si in range(len(scenes)):
    first = next(c['start'] for c in caps if c['scene'] == si)
    starts.append(0.0 if si == 0 else max(0.0, first - 0.35))
for si, s in enumerate(scenes):
    s['start'] = round(starts[si], 3); s['end'] = round(starts[si + 1] if si + 1 < len(scenes) else total, 3)

# ---- original music bed: slow minor pad (Am - F - C - G), soft pulse, low-passed; whoosh at each cut ----
n = len(vo); tt = np.arange(n) / SR; bed = np.zeros(n, np.float32)
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
bar = 2.4
for ci in range(int(total / bar) + 1):
    t0 = ci * bar; seg = (tt >= t0) & (tt < t0 + bar + 0.6)
    env = np.clip((tt[seg] - t0) / 0.6, 0, 1) * np.clip((t0 + bar + 0.6 - tt[seg]) / 0.8, 0, 1)
    for m in chords[ci % 4]:
        f = 440 * 2 ** ((m - 69) / 12)
        for det in (-0.12, 0.12):
            bed[seg] += 0.035 * env * np.sin(2 * np.pi * f * (1 + det / 100) * tt[seg])
    bass = 440 * 2 ** ((chords[ci % 4][0] - 12 - 69) / 12)
    bed[seg] += 0.05 * env * np.sin(2 * np.pi * bass * tt[seg])
pulse = 0.5 + 0.5 * np.cos(2 * np.pi * tt * (100 / 60))            # gentle 100 bpm breathing
bed *= 0.75 + 0.25 * pulse
# one-pole low-pass for warmth
y = np.zeros_like(bed); a_ = 0.08
for i in range(1, n): y[i] = y[i - 1] + a_ * (bed[i] - y[i - 1])
bed = y
rng = np.random.default_rng(7)
for s in scenes[1:]:
    i0 = int(max(0, s['start'] - 0.35) * SR); L = int(0.7 * SR)
    noise = rng.standard_normal(L).astype(np.float32)
    w = np.sin(np.linspace(0, np.pi, L)) ** 2
    lp = np.zeros(L, np.float32); c = 0.02
    for i in range(1, L): c = 0.02 + 0.25 * (i / L); lp[i] = lp[i - 1] + c * (noise[i] - lp[i - 1])
    bed[i0:i0 + L] += 0.35 * w * lp
for c in caps:                                                        # soft confirmation ping on 'proves'
    if c.get('fx') == 'lock':
        i0 = int((c['start'] + 0.35) * SR); L = int(0.9 * SR); tl = np.arange(L) / SR
        bed[i0:i0 + L] += 0.12 * np.exp(-tl * 5) * (np.sin(2 * np.pi * 1318.5 * tl) + 0.5 * np.sin(2 * np.pi * 1975.5 * tl))
fade = np.clip((total - tt) / 1.5, 0, 1) * np.clip(tt / 0.8, 0, 1); bed *= fade
# duck the bed under the voice
envv = np.convolve(np.abs(vo), np.ones(2400) / 2400, mode='same'); duck = 1 - 0.55 * np.clip(envv / 0.05, 0, 1)
mix = vo + bed * duck
st = np.stack([mix, mix], 1)
sf.write(os.path.join(out, 'raw.wav'), st, SR); sf.write(os.path.join(out, 'vo.wav'), np.stack([vo, vo], 1), SR)
sf.write(os.path.join(out, 'bed.wav'), np.stack([bed, bed], 1), SR)
def norm(src, dst):
    j = subprocess.run(['ffmpeg', '-v', 'info', '-i', src, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    m = json.loads(j[j.rindex('{'):])
    f = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:linear=true"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', f, '-ar', '48000', dst], check=True)
norm(os.path.join(out, 'raw.wav'), os.path.join(out, 'mix.wav'))
os.remove(os.path.join(out, 'raw.wav'))
tl = {'id': rid, 'title': spec['title'], 'duration': round(total, 3), 'captions': caps, 'scenes': scenes}
json.dump(tl, open(os.path.join(out, 'timeline.json'), 'w'), indent=1)
print(json.dumps({'duration': tl['duration'], 'captions': [(c['text'], c['start'], c['end']) for c in caps],
                  'scenes': [(s.get('img') or s.get('video') or s.get('screen') or 'end', s['start'], s['end']) for s in scenes]}, indent=0))
