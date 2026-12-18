"""Time the FINAL narration (no TTS): align the recorded voice to SCRIPT.md and open the card holds.

  $SP/kvenv/bin/python research/hudson/build_timing.py

Inputs : research/hudson/SCRIPT.md (chapters, narration paragraphs = NARRATION.txt word for word, `>` cards)
         research/hudson/vo/final/narration.wav (ElevenLabs Christian, the master clock)
         research/hudson/vo/final/transcript_words.json (faster-whisper small.en word timestamps)
Outputs: public/hudson/vo.wav (the voice with silent holds inserted between sentences, never inside one)
         src/episodes/hudson/timing.json (what film.tsx reads), research/hudson/vo/final/timing.json (copy)
         out/hudson/miracle-on-the-hudson.en.srt
Nothing is re-voiced, sped up, trimmed or reordered: the voice is only cut in the silences between sentences.
"""
import json, os, re, difflib
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
FINAL = os.path.join(HERE, 'vo', 'final')
LEAD = 0.8            # silence before the first word
TITLE_HOLD = 4.0      # title card between chapter 0 and 1
CH_LEAD = 0.8         # extra breath at the head of chapters 2-7 (chapter titles sit over the picture)
TAIL = 9.0            # end card after the last word

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()


def num_words(n):
    n = int(n)
    if n < 20: return [ONES[n]]
    if n < 100: return [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
    if n < 1000: return [ONES[n // 100], 'hundred'] + (num_words(n % 100) if n % 100 else [])
    if n < 10000: return num_words(n // 1000) + ['thousand'] + (num_words(n % 1000) if n % 1000 else [])
    return [str(n)]


def norm(tok):
    """one transcript or script token -> list of comparable words"""
    t = tok.lower().replace('’', "'").strip()
    t = re.sub(r"[^a-z0-9'.:\- ]", '', t)
    out = []
    for p in re.split(r'[\s\-]+', t):
        p = p.strip(".:'")
        if not p: continue
        if re.fullmatch(r'\d+([.:]\d+)?', p):
            for q in re.split(r'[.:]', p): out += num_words(q)
        elif re.fullmatch(r'[.:]\d+', p):
            out += num_words(p[1:])
        else:
            out.append(p.replace('.', ''))
    return out


def parse(path):
    chapters = []
    for line in open(path).read().split('\n---\n', 1)[1].splitlines():
        s = line.strip()
        m = re.match(r'^## (\S+) \| (.+)$', s)
        if m:
            chapters.append({'id': m.group(1), 'title': m.group(2), 'items': []}); continue
        if not chapters or not s or s.startswith('['):
            continue
        if s.startswith('>'):
            m = re.match(r'^>(\+[\d.]+)?\s*(\d\d:\d\d:\d\d(?:\.\d)?)\s+(.+?)\s+"(.*)"\s*$', s)
            if not m: raise SystemExit('bad card: ' + s)
            chapters[-1]['items'].append({'kind': 'cvr', 'hold': float(m.group(1)[1:]) if m.group(1) else 0.0,
                                          't': m.group(2), 'who': m.group(3), 'text': m.group(4)})
            continue
        sents = re.split(r'(?<=[.!?])\s+(?=[A-Z"])', s)
        for i, x in enumerate(sents):
            chapters[-1]['items'].append({'kind': 'vo', 'text': x, 'para_end': i == len(sents) - 1})
    return chapters


def main():
    chapters = parse(os.path.join(HERE, 'SCRIPT.md'))
    vo = [it for c in chapters for it in c['items'] if it['kind'] == 'vo']
    # script tokens (with the sentence each belongs to) and transcript words
    st, sid = [], []
    for k, it in enumerate(vo):
        for tok in it['text'].split():
            for w in norm(tok): st.append(w); sid.append(k)
    segs = json.load(open(os.path.join(FINAL, 'transcript_words.json')))
    W = [w for s in segs for w in s['w']]
    wt, wid = [], []
    for i, (a, b, tok) in enumerate(W):
        for w in norm(tok): wt.append(w); wid.append(i)
    sm = difflib.SequenceMatcher(None, st, wt, autojunk=False)
    m = [None] * len(st)
    for a, b, n in sm.get_matching_blocks():
        for j in range(n): m[a + j] = wid[b + j]
    matched = sum(x is not None for x in m) / len(st)
    print(f'script tokens {len(st)}, transcript tokens {len(wt)}, matched {matched:.1%}')

    # per sentence: first/last matched transcript word
    first = [None] * len(vo); last = [None] * len(vo)
    for k, x in zip(sid, m):
        if x is None: continue
        if first[k] is None: first[k] = x
        last[k] = x
    bad = [k for k in range(len(vo)) if first[k] is None]
    if bad: print('UNALIGNED sentences:', [vo[k]['text'] for k in bad])
    # split points: between sentence k-1 and k, the transcript boundary with the largest pause
    split = [0] * (len(vo) + 1); split[len(vo)] = len(W)
    for k in range(1, len(vo)):
        a = last[k - 1] if last[k - 1] is not None else split[k - 1]
        b = first[k] if first[k] is not None else a + 1
        cands = range(a + 1, max(a + 2, b + 1))
        split[k] = max(cands, key=lambda i: (W[i][0] - W[i - 1][1]) if 0 < i < len(W) else -1)

    audio, sr = sf.read(os.path.join(FINAL, 'narration.wav'), dtype='float32')
    if audio.ndim > 1: audio = audio.mean(1)
    hop = int(sr * 0.01)
    rms = np.sqrt(np.convolve(audio ** 2, np.ones(hop) / hop, 'same')[::hop] + 1e-12)
    db = 20 * np.log10(rms + 1e-9); thr = max(-45.0, np.percentile(db, 20) + 8)
    def onset(t):   # earliest voiced frame near the transcript start
        i0, i1 = int((t - 0.35) * 100), int((t + 0.15) * 100)
        i0 = max(i0, 0); seg = db[i0:i1]
        v = np.flatnonzero(seg > thr)
        return (i0 + v[0]) / 100 if len(v) else t
    def offset(t):
        i0, i1 = int((t - 0.15) * 100), int((t + 0.4) * 100)
        seg = db[max(i0, 0):i1]; v = np.flatnonzero(seg > thr)
        return (max(i0, 0) + v[-1] + 1) / 100 if len(v) else t
    for k, it in enumerate(vo):
        a, b = split[k], split[k + 1] - 1
        it['s0'] = onset(W[a][0]); it['e0'] = offset(W[b][1])
        it['w'] = (a, b)
    for k in range(1, len(vo)):   # never let a sentence start before the previous one ends
        if vo[k]['s0'] < vo[k - 1]['e0'] + 0.02:
            mid = (W[split[k]][0] + W[split[k] - 1][1]) / 2
            vo[k - 1]['e0'] = min(vo[k - 1]['e0'], mid); vo[k]['s0'] = max(vo[k]['s0'], mid)

    # holds: after a vo item, before the next one. cut = middle of the pause between them.
    holds = []   # (cut time in original audio, seconds)
    flat = [(ci, it) for ci, c in enumerate(chapters) for it in c['items']]
    prev_vo = None
    for ci, it in flat:
        if it['kind'] == 'vo':
            if prev_vo is not None and prev_vo[0] != ci:   # chapter boundary
                h = TITLE_HOLD if ci == 1 else CH_LEAD
                holds.append(((prev_vo[1]['e0'] + it['s0']) / 2, h, ('chapter', ci)))
            prev_vo = (ci, it)
        elif it['hold'] > 0:
            k = vo.index(prev_vo[1]); nxt = vo[k + 1] if k + 1 < len(vo) else None
            cut = (prev_vo[1]['e0'] + nxt['s0']) / 2 if nxt else prev_vo[1]['e0'] + 0.3
            holds.append((cut, it['hold'], ('card', id(it))))
    holds.sort(key=lambda h: h[0])
    def shift(t):   # original audio time -> film time
        return LEAD + t + sum(h for c, h, _ in holds if c <= t + 1e-6)
    hold_at = {}
    for c, h, tag in holds:
        hold_at[tag] = (shift(c - 1e-4), shift(c - 1e-4) + h)

    # assemble the voice track
    pieces, prev = [np.zeros(int(LEAD * sr), np.float32)], 0
    for c, h, _ in holds:
        i = int(c * sr); pieces += [audio[prev:i], np.zeros(int(round(h * sr)), np.float32)]; prev = i
    pieces.append(audio[prev:])
    voice = np.concatenate(pieces)
    total = len(voice) / sr + TAIL
    voice = np.concatenate([voice, np.zeros(int(TAIL * sr), np.float32)])
    os.makedirs(os.path.join(REPO, 'public', 'hudson'), exist_ok=True)
    sf.write(os.path.join(REPO, 'public', 'hudson', 'vo.wav'), voice, sr, subtype='PCM_16')

    # items with film times
    for it in vo:
        it['start'], it['end'] = round(shift(it['s0']), 3), round(shift(it['e0']), 3)
    out = []
    for ci, c in enumerate(chapters):
        items = []; last_vo = None
        for it in c['items']:
            if it['kind'] == 'vo':
                items.append({k: it[k] for k in ('kind', 'text', 'para_end', 'start', 'end')}); last_vo = it
            else:
                prevx = c['items'][c['items'].index(it) - 1]
                if it['hold'] > 0:
                    a, b = hold_at[('card', id(it))]; a += 0.1
                elif prevx['kind'] == 'cvr':   # follows another card: same moment, offset by the transcript clock
                    p0 = items[-1]; clk = lambda s: sum(float(v) * k for v, k in zip(s.split(':'), (3600, 60, 1)))
                    a = p0['start'] + min(2.5, max(0.9, clk(it['t']) - clk(prevx['t'])))
                    b = max(p0['end'], a + 1.6 + 0.045 * len(it['text']))
                else:   # over the narration of the paragraph above: from the sentence that shares the most words
                    para = []
                    for x in reversed(c['items'][:c['items'].index(it)]):
                        if x['kind'] == 'vo':
                            if para and x['para_end']: break
                            para.insert(0, x)
                    q = set(norm(it['text'].replace("'", ' ')))
                    best = max(para, key=lambda x: len(q & set(norm(x['text'].replace("'", ' ')))))
                    a = best['start']; b = max(best['end'], a + 1.6 + 0.045 * len(it['text']))
                items.append({'kind': 'cvr', 't': it['t'], 'who': it['who'], 'text': it['text'], 'hold': it['hold'], 'start': round(a, 3), 'end': round(b, 3)})
        out.append({'id': c['id'], 'title': c['title'], 'items': items})
    for ci, c in enumerate(out):
        vs = [x for x in c['items'] if x['kind'] == 'vo']
        if ci == 0: c['start'] = 0.0
        else:
            pv = [x for x in out[ci - 1]['items'] if x['kind'] == 'vo'][-1]
            c['start'] = round(max(pv['end'] + 0.25, vs[0]['start'] - (TITLE_HOLD if ci == 1 else CH_LEAD) - 0.35), 3)
    for ci, c in enumerate(out):
        c['end'] = out[ci + 1]['start'] if ci + 1 < len(out) else round(total, 3)
        print(f"ch {c['id']} {int(c['start'] // 60)}:{c['start'] % 60:05.2f}  {c['end'] - c['start']:6.1f}s  {c['title']}")
    added = sum(h for _, h, _ in holds)
    tl = {'scratch': False, 'voice': 'elevenlabs:Christian KMLpM4tgKxYUlv81Ue0p (final)', 'duration': round(total, 3),
          'voice_seconds': round(len(audio) / sr, 3), 'added_silence': round(added + LEAD, 3), 'tail': TAIL, 'chapters': out}
    for p in (os.path.join(REPO, 'src', 'episodes', 'hudson', 'timing.json'), os.path.join(FINAL, 'timing.json')):
        json.dump(tl, open(p, 'w'), indent=1)
    print(f'voice {len(audio) / sr:.1f}s + holds {added:.1f}s + lead {LEAD}s + tail {TAIL}s = {total:.1f}s ({int(total // 60)}:{total % 60:04.1f})')

    # SRT: the script's own words (exact), cut into cues of <= 2 lines x 42 chars, timed from the transcript words
    def fmt(t):
        ms = int(round(t * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
    cues = []
    for it in vo:
        words = it['text'].split(); a, b = it['w']
        # map word i of the sentence to a time: proportional over the transcript words of the sentence
        tw = [(shift(W[j][0]), shift(W[j][1])) for j in range(a, b + 1)]
        def wtime(i, end=False):
            j = min(len(tw) - 1, int(i * len(tw) / max(1, len(words)))); return tw[j][1] if end else tw[j][0]
        chunk, start_i = [], 0
        def flush(i_end):
            if not chunk: return
            txt = ' '.join(chunk)
            if len(txt) > 42:   # two lines, split near the middle
                cut = min(range(1, len(chunk)), key=lambda k: abs(len(' '.join(chunk[:k])) - len(txt) / 2))
                txt = ' '.join(chunk[:cut]) + '\n' + ' '.join(chunk[cut:])
            s = it['start'] if start_i == 0 else wtime(start_i)
            e = it['end'] if i_end == len(words) else wtime(i_end - 1, True)
            cues.append([s, e, txt])
        for i, w in enumerate(words):
            rest = len(' '.join(words[i:]))
            if chunk and len(' '.join(chunk + [w])) > 80 and not (rest < 16 and len(' '.join(chunk)) + rest < 96):
                flush(i); chunk.clear(); start_i = i
            chunk.append(w)
        flush(len(words))
    for i in range(len(cues) - 1):
        cues[i][1] = min(max(cues[i][1], cues[i][0] + 0.8), cues[i + 1][0] - 0.04)
    cues[-1][1] = max(cues[-1][1], cues[-1][0] + 1.5)
    os.makedirs(os.path.join(REPO, 'out', 'hudson'), exist_ok=True)
    with open(os.path.join(REPO, 'out', 'hudson', 'miracle-on-the-hudson.en.srt'), 'w') as f:
        for i, (s, e, t) in enumerate(cues, 1):
            f.write(f'{i}\n{fmt(s)} --> {fmt(e)}\n{t}\n\n')
    print(f'{len(cues)} subtitle cues')


if __name__ == '__main__':
    main()
