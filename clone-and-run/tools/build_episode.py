"""Clone and Run episode builder: voice-over, segment timings, music bed, subtitles, chapters.

  kvenv/bin/python clone-and-run/tools/build_episode.py clone-and-run/episodes/E01.json

Spec: {id, voice, speed, segments:[{type, vo:[sentence,...], dur?, hold?, chapter?, ...visual props}]}
Each sentence is spoken separately (local Kokoro TTS), so subtitle timings are exact. A segment lasts as long as
its narration (plus `hold`), or `dur` when it has no narration. Writes public/clonerun/<id>/{mix.wav,timeline.json}
and clone-and-run/out/<id>/{<id>.srt, chapters.txt}.
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

KOKORO = '/tmp/claude-0/-home-user-youtube-ynot/2b52d133-6b6f-5eb9-9583-e79db7442b57/scratchpad/kokoro'
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 24000
LEAD, GAP = 0.25, 0.32
# minimum on-screen time per segment type, so animations and terminal output can land
MIN = {'verdict': 7.5, 'claim': 9.0, 'term': 8.0, 'media': 5.5, 'repo': 9.0, 'board': 12.0}

# words the TTS mispronounces -> phonetic respelling (only affects audio, never on-screen text)
SAY = {r'\bREADME\b': 'read me', r'\bnpx\b': 'N P X', r'\bnpm\b': 'N P M', r'\bCLI\b': 'C L I', r'\bMCP\b': 'M C P',
       r'\bGLB\b': 'G L B', r'\bFFmpeg\b': 'F F mpeg', r'\bGPU\b': 'G P U', r'\bRAM\b': 'ram', r'\bMB\b': 'megabytes',
       r'\bms\b': 'milliseconds', r'\bgcc\b': 'G C C', r'\bapt\b': 'apt', r'\bSculta\b': 'Skull-ta', r'\bsculta\b': 'Skull-ta',
       r'\bHyperFrames\b': 'Hyper Frames', r'\bhyperframes\b': 'Hyper Frames', r'\bMP4\b': 'M P 4', r'\bHTML\b': 'H T M L',
       r'\bVM\b': 'V M', r'\bSVG\b': 'S V G', r'\bAPI\b': 'A P I', r'\bUI\b': 'U I', r'\bx86\b': 'x 86',
       r'\bvs\.?\b': 'versus', r'\bLFS\b': 'L F S', r'\b(\d+)×': r'\1 times', r'\bOS\b': 'O S', r'\bSHA\b': 'shah',
       r'\bGTFA\b': 'G T F A', r'±': 'plus or minus ', r'(\d)%': r'\1 percent', r'\blibasound2\b': 'lib A sound 2',
       r'\bHeyGen\b': 'Hey Gen', r'\b1080p\b': 'ten eighty P', r'\bcc\b': 'C C', r'\bBig-O\b': 'Big Oh',
       r'\bQ-learning\b': 'Q learning', r'\bpytrends\b': 'pie trends'}


def tts_text(t):
    t = t.replace('*', '').replace('_', ' ')
    for k, v in SAY.items():
        t = re.sub(k, v, t)
    return t


def main():
    spec = json.load(open(sys.argv[1])); eid = spec['id']
    pub = os.path.join(REPO, 'public', 'clonerun', eid); os.makedirs(pub, exist_ok=True)
    outd = os.path.join(REPO, 'clone-and-run', 'out', eid); os.makedirs(outd, exist_ok=True)
    from kokoro_onnx import Kokoro
    k = Kokoro(f'{KOKORO}/kokoro-v1.0.onnx', f'{KOKORO}/voices-v1.0.bin')
    lang = 'en-gb' if spec['voice'].startswith('b') else 'en-us'

    def speak(text):
        a, _ = k.create(tts_text(text), voice=spec['voice'], speed=spec.get('speed', 1.0), lang=lang)
        a = a.astype(np.float32); nz = np.flatnonzero(np.abs(a) > 0.01)
        return a[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else a

    t = 0.0; pieces = []; subs = []; segs = []; chapters = []
    for s in spec['segments']:
        seg = {k2: v for k2, v in s.items() if k2 not in ('vo', 'hold')}
        seg['start'] = round(t, 3)
        if s.get('chapter'):
            chapters.append((t, s['chapter']))
        lines = s.get('vo') or []
        if lines:
            tt = t + LEAD
            for line in lines:
                a = speak(line); d = len(a) / SR
                pieces.append((tt, a)); subs.append((tt, tt + d, line.replace('*', '').replace('_', '')))
                tt += d + GAP
            dur = max(s.get('dur', MIN.get(s['type'], 0)), tt - t - GAP + s.get('hold', 0.55))
        else:
            dur = s.get('dur', 3.0)
        seg['dur'] = round(dur, 3); segs.append(seg); t += dur
        print(f"  {seg['type']:8s} {seg['start']:7.2f}s  +{dur:5.2f}s  {(lines[0] if lines else '')[:60]}")
    total = t
    n = int(total * SR) + SR
    vo = np.zeros(n, np.float32)
    for t0, a in pieces:
        i = int(t0 * SR); vo[i:i + len(a)] += a
    vo = vo[:int(total * SR)]; n = len(vo)

    # ---- original bed: minor-key pluck arpeggio over a sub pulse (110 bpm), low-passed; ticks on cuts ----
    tt = np.arange(n) / SR; bed = np.zeros(n, np.float32)
    beat = 60 / 110; prog = [[57, 64, 69, 72], [53, 60, 65, 69], [48, 55, 60, 64], [55, 62, 67, 71]]
    step = beat / 2; nsteps = int(total / step) + 1
    for si in range(nsteps):
        t0 = si * step; ch = prog[(si // 16) % 4]; m = ch[si % 4] + (12 if (si // 4) % 2 else 0)
        L = int(0.5 * SR); i0 = int(t0 * SR)
        if i0 >= n: break
        L = min(L, n - i0); tl = np.arange(L) / SR; f = 440 * 2 ** ((m - 69) / 12)
        bed[i0:i0 + L] += 0.03 * np.exp(-tl * 9) * (np.sin(2 * np.pi * f * tl) + 0.3 * np.sin(4 * np.pi * f * tl))
        if si % 2 == 0:
            fb = 440 * 2 ** ((ch[0] - 24 - 69) / 12); Lb = min(int(beat * SR), n - i0); tb = np.arange(Lb) / SR
            bed[i0:i0 + Lb] += 0.06 * np.exp(-tb * 4) * np.sin(2 * np.pi * fb * tb)
    y = np.zeros_like(bed); c = 0.12
    for i in range(1, n): y[i] = y[i - 1] + c * (bed[i] - y[i - 1])
    bed = y
    for s in segs[1:]:                                   # soft tick on every cut
        i0 = int(s['start'] * SR); L = min(int(0.08 * SR), n - i0)
        if L > 0:
            tl = np.arange(L) / SR; bed[i0:i0 + L] += 0.05 * np.exp(-tl * 60) * np.sin(2 * np.pi * 2400 * tl)
    for s in segs:                                       # stamp thump on verdicts
        if s['type'] == 'verdict':
            i0 = int((s['start'] + 0.25) * SR); L = min(int(0.4 * SR), n - i0); tl = np.arange(L) / SR
            bed[i0:i0 + L] += 0.25 * np.exp(-tl * 12) * np.sin(2 * np.pi * 70 * tl * (1 - tl))
    fade = np.clip((total - tt) / 2.0, 0, 1) * np.clip(tt / 1.0, 0, 1); bed *= fade
    env = np.convolve(np.abs(vo), np.ones(2400) / 2400, mode='same'); duck = 1 - 0.6 * np.clip(env / 0.05, 0, 1)
    mix = vo + bed * duck
    raw = os.path.join(pub, 'raw.wav'); sf.write(raw, np.stack([mix, mix], 1), SR)
    j = subprocess.run(['ffmpeg', '-v', 'info', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    m = json.loads(j[j.rindex('{'):])
    f = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
         f":measured_thresh={m['input_thresh']}:linear=true")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f, '-ar', '48000', os.path.join(pub, 'mix.wav')], check=True)
    os.remove(raw)

    tl = {'id': eid, 'duration': round(total, 3), 'vo': f'clonerun/{eid}/mix.wav', 'segments': segs}
    json.dump(tl, open(os.path.join(pub, 'timeline.json'), 'w'), indent=1)

    def ts(x):
        h, r = divmod(x, 3600); mi, se = divmod(r, 60)
        return f"{int(h):02d}:{int(mi):02d}:{int(se):02d},{int(round((se % 1) * 1000)) % 1000:03d}"
    with open(os.path.join(outd, f'{eid}.srt'), 'w') as fh:
        for i, (a, b, text) in enumerate(subs, 1):
            fh.write(f"{i}\n{ts(a)} --> {ts(b)}\n{text}\n\n")
    with open(os.path.join(outd, 'chapters.txt'), 'w') as fh:
        for t0, name in chapters:
            fh.write(f"{int(t0 // 60)}:{int(t0 % 60):02d} {name}\n")
    print(f"total {total:.1f}s ({total / 60:.1f} min), {len(subs)} lines, {len(chapters)} chapters")


if __name__ == '__main__':
    main()
