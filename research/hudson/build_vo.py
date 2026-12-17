"""SCRATCH narration for timing only (local Kokoro TTS). The final voice (ElevenLabs) replaces it.

  kvenv/bin/python research/hudson/build_vo.py [--chapters 0,1]

Parses research/hudson/SCRIPT.md: `## <id> | <title>` chapters, plain paragraphs = narration (one TTS call per
sentence, so timings are exact), `> HH:MM:SS  WHO  "text"` = on-screen CVR/ATC cards (silent holds, never voiced).
Writes research/hudson/vo/scratch/{vo.wav, timing.json} and src/episodes/hudson/timing.json (what the film reads).
"""
import json, os, re, sys
import numpy as np, soundfile as sf

KOKORO = '/tmp/claude-0/-home-user-youtube-ynot/2b52d133-6b6f-5eb9-9583-e79db7442b57/scratchpad/kokoro'
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 24000
GAP, PARA = 0.30, 0.55          # pause between sentences / after a paragraph
CH_LEAD, CH_TAIL = 1.2, 1.4     # silence at the start / end of each chapter
VOICE, SPEED = 'am_michael', 1.0

# respellings for the TTS only (never on screen)
SAY = {r'\bA\.P\.U\.': 'A P U', r'\bA320\b': 'A three-twenty', r'\bNTSB\b': 'N T S B', r'\bUS Airways\b': 'U S Airways',
       r'\b3:(\d\d)\b': r'three \1', r'\bQRH\b': 'Q R H'}


def tts_text(t):
    for k, v in SAY.items():
        t = re.sub(k, v, t)
    return t


def parse(path):
    chapters = []
    for line in open(path).read().split('---', 1)[1].splitlines():
        s = line.strip()
        m = re.match(r'^## (\S+) \| (.+)$', s)
        if m:
            chapters.append({'id': m.group(1), 'title': m.group(2), 'items': []}); continue
        if not chapters or not s or s.startswith('['):
            continue
        if s.startswith('>'):
            m = re.match(r'^>\s*(\d\d:\d\d:\d\d(?:\.\d)?)\s+(.+?)\s+"(.*)"\s*$', s)
            if m:
                chapters[-1]['items'].append({'kind': 'cvr', 't': m.group(1), 'who': m.group(2), 'text': m.group(3)})
            continue
        sents = re.split(r'(?<=[.!?])\s+(?=[A-Z"])', s)
        for i, x in enumerate(sents):
            chapters[-1]['items'].append({'kind': 'vo', 'text': x, 'para_end': i == len(sents) - 1})
    return chapters


def main():
    only = None
    if '--chapters' in sys.argv:
        only = set(sys.argv[sys.argv.index('--chapters') + 1].split(','))
    chapters = parse(os.path.join(HERE, 'SCRIPT.md'))
    if only:
        chapters = [c for c in chapters if c['id'] in only]
    from kokoro_onnx import Kokoro
    k = Kokoro(f'{KOKORO}/kokoro-v1.0.onnx', f'{KOKORO}/voices-v1.0.bin')

    t = 0.0; pieces = []; out = []
    for c in chapters:
        c0 = t; t += CH_LEAD; items = []
        for it in c['items']:
            if it['kind'] == 'vo':
                a, _ = k.create(tts_text(it['text']), voice=VOICE, speed=SPEED, lang='en-us')
                a = a.astype(np.float32); nz = np.flatnonzero(np.abs(a) > 0.01)
                a = a[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else a
                d = len(a) / SR; pieces.append((t, a))
                items.append({**it, 'start': round(t, 3), 'end': round(t + d, 3)})
                t += d + (PARA if it['para_end'] else GAP)
            else:  # a CVR/ATC card holds the screen in silence, long enough to read
                d = 1.6 + 0.045 * len(it['text'])
                items.append({**it, 'start': round(t, 3), 'end': round(t + d, 3)})
                t += d + 0.25
        t += CH_TAIL
        out.append({'id': c['id'], 'title': c['title'], 'start': round(c0, 3), 'end': round(t, 3), 'items': items})
        print(f"ch {c['id']:>2} {c0 / 60:5.2f} min  +{(t - c0):6.1f}s  {c['title']}")
    n = int(t * SR) + SR; vo = np.zeros(n, np.float32)
    for t0, a in pieces:
        i = int(t0 * SR); vo[i:i + len(a)] += a
    vo = vo[:int(t * SR)]
    d = os.path.join(HERE, 'vo', 'scratch'); os.makedirs(d, exist_ok=True)
    sf.write(os.path.join(d, 'vo.wav'), vo, SR)
    tl = {'scratch': True, 'voice': f'kokoro:{VOICE}', 'duration': round(t, 3), 'chapters': out}
    json.dump(tl, open(os.path.join(d, 'timing.json'), 'w'), indent=1)
    os.makedirs(os.path.join(REPO, 'src', 'episodes', 'hudson'), exist_ok=True)
    json.dump(tl, open(os.path.join(REPO, 'src', 'episodes', 'hudson', 'timing.json'), 'w'), indent=1)
    print(f"total {t:.1f}s = {t / 60:.2f} min")


if __name__ == '__main__':
    main()
