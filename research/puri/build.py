"""పూరీ రత్న భాండాగారం (Puri Ratna Bhandar, Telugu): beat timelines, captions and the sound mix.

  python3 research/puri/build.py --seg 03            one segment's timeline (what a scene writer runs; several may run at once)
  python3 research/puri/build.py --seg 03 07         two segments
  python3 research/puri/build.py                     all ten timelines
  python3 research/puri/build.py --captions          all timelines + research/puri/captions_te.srt
  python3 research/puri/build.py --mix               all timelines + public/puri/mix.wav

Reads   research/puri/align_words.json   every narration word with its start and end (its `dur` is the narration length)
        research/puri/beats/sNN.json     the beats of segment NN (see below)
Writes  src/episodes/puri/timeline/sNN.json   beats with global start, end, last word time and cue times
        src/episodes/puri/timeline/meta.json  total, len (frames), lead, voiceEnd, chapters, segments
        src/episodes/puri/timeline/paras.json the 100 paragraphs (for the placeholder scene)
A run with --seg writes only those segments' timeline files. meta.json and paras.json depend on the alignment alone, so they are
identical whoever writes them and are only rewritten when they differ. Every file is written to a temp file and renamed.

A beats file is a JSON list. One beat:
  { "p": 21, "scene": "firstPrint", "start": "సాక్షి పేరు లేదు", "cues": { "site": "ఒడిశా వార్తా సైట్లో", "sfx_stamp": "రికార్డు పేరు లేదు" }, "mood": "tense" }
  p      paragraph index (0-based) the beat starts in
  scene  key in the segment's SCENES
  start  optional phrase inside paragraph p that the beat starts on (without it the beat starts on the paragraph's first word)
  cues   name -> phrase, listed in spoken order; a phrase may lie anywhere in the words the beat covers (up to the next beat).
         "a|b" tries a, then b.  "phrase @+0.4" shifts the cue 0.4 s later.  A name starting with sfx_stamp, sfx_paper, sfx_tick,
         sfx_swoosh, sfx_draw or sfx_bell also plays that sound in the mix.
  mood   optional: calm | tense | warm | reveal (music bed)
A beat runs until the next beat starts; a segment's last beat ends where the next segment's first paragraph starts.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
TLDIR = os.path.join(ROOT, 'src', 'episodes', 'puri', 'timeline'); BEATDIR = os.path.join(HERE, 'beats')
ALIGN = os.path.join(HERE, 'align_words.json')
VOICE = os.path.join(ROOT, 'out', 'puri', 'puri-narration-joined.wav'); MIXOUT = os.path.join(ROOT, 'public', 'puri', 'mix.wav')
SR = 48000; FPS = 30
LEAD, OUTRO = 0.7, 7.0     # silence before the first word; end card after the last
PRE_BEAT, PRE_CUE = 0.22, 0.08   # a beat starts this long before its first word; a cue this long before its phrase

# segment id -> first and last paragraph
SEGS = [('01', 0, 8), ('02', 9, 17), ('03', 18, 30), ('04', 31, 40), ('05', 41, 48), ('06', 49, 56), ('07', 57, 68), ('08', 69, 78), ('09', 79, 90), ('10', 91, 99)]
# chapter that starts on this paragraph -> title (also the YouTube chapters)
CHAPTERS = [
 (0, 'నాలుగు ప్రశ్నలు'), (9, 'ఈ ఖజానా ఎలాంటిది?'), (13, 'తాళం చెవుల నిబంధన'), (18, '2018: తనిఖీ రోజు'), (20, 'పాముల కథ ఎక్కడిది?'),
 (24, 'మాయమైన తాళం చెవులు'), (31, 'ఈ సంపద ఎక్కడిది?'), (41, '2024: గది తెరిచిన రోజు'), (49, 'లోపల పాములు ఉన్నాయా?'),
 (57, 'సొరంగం ఉందా? రాడార్ సర్వే'), (65, 'అసలు ముప్పు: నీరు'), (69, '1978 లెక్క'), (79, '2026: కొత్త లెక్క'), (91, 'నాలుగు జవాబులు'),
]
MOODS = ('calm', 'tense', 'warm', 'reveal')
SFX_PREFIX = ('sfx_stamp', 'sfx_paper', 'sfx_tick', 'sfx_swoosh', 'sfx_draw', 'sfx_bell')

norm = lambda w: re.sub(r'[^\u0C00-\u0C7F]', '', w.replace('\u200c', ''))


class BuildError(Exception):
    pass


def write_atomic(path, text, only_if_changed=False):
    """temp file in the same folder, then rename: a reader never sees half a file, two writers never mix."""
    if only_if_changed and os.path.exists(path):
        with open(path, encoding='utf8') as f:
            if f.read() == text: return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.' + os.path.basename(path) + '.', suffix='.tmp', dir=os.path.dirname(path))
    with os.fdopen(fd, 'w', encoding='utf8') as f: f.write(text)
    os.chmod(tmp, 0o644); os.replace(tmp, path)
    return True


def dumps(obj): return json.dumps(obj, ensure_ascii=False, indent=1) + '\n'


# ---------------------------------------------------------------- alignment
class Align:
    def __init__(self, path=ALIGN):
        al = json.load(open(path, encoding='utf8'))
        self.paras = al['paras']; self.dur = float(al['dur'])
        self.words = [dict(w, n=norm(w['w'])) for w in al['words'] if w['s'] is not None and norm(w['w'])]
        self.first = {}                              # paragraph -> index of its first word
        for i, w in enumerate(self.words): self.first.setdefault(w['p'], i)
        missing = [p for p in range(len(self.paras)) if p not in self.first]
        if missing: raise BuildError(f'align_words.json has no timed word for paragraphs {missing}')
        self.total = round(LEAD + self.dur + OUTRO, 3)

    def pidx(self, p): return self.first[p] if p in self.first else len(self.words)      # first word of paragraph p (or the end)
    def pstart(self, p):                                                                 # the moment a beat on paragraph p starts
        return 0.0 if p <= 0 else self.total if p >= len(self.paras) else round(LEAD + self.words[self.first[p]]['s'] - PRE_BEAT, 3)

    def meta(self):
        segs = [dict(id=i, p0=a, p1=b, s=self.pstart(a), e=self.pstart(b + 1)) for i, a, b in SEGS]
        chs = [dict(n=n, p=p, title=t, s=self.pstart(p), seg=next(i for i, a, b in SEGS if a <= p <= b)) for n, (p, t) in enumerate(CHAPTERS)]
        return dict(total=self.total, len=int(round(self.total * FPS)), fps=FPS, audio='puri/mix.wav', lead=LEAD, voiceEnd=round(LEAD + self.dur, 3), chapters=chs, segs=segs)


# ---------------------------------------------------------------- timeline of one segment
def load_beats(seg):
    path = os.path.join(BEATDIR, f's{seg}.json')
    if not os.path.exists(path): raise BuildError(f'{path} does not exist')
    def pairs(kv):                                   # JSON silently keeps the last of two equal keys: refuse instead
        keys = [k for k, _ in kv]; dup = sorted({k for k in keys if keys.count(k) > 1})
        if dup: raise BuildError(f'beats/s{seg}.json: the same key twice in one object: {dup}')
        return dict(kv)
    try: beats = json.load(open(path, encoding='utf8'), object_pairs_hook=pairs)
    except json.JSONDecodeError as e: raise BuildError(f'beats/s{seg}.json is not valid JSON: {e}')
    if not isinstance(beats, list) or not beats: raise BuildError(f'beats/s{seg}.json must be a non-empty list of beats')
    return beats


def seg_timeline(al, seg):
    """-> the timeline dict of segment `seg` (raises BuildError with a message a writer can act on)."""
    sid, p0, p1 = next(s for s in SEGS if s[0] == seg)
    W = al.words; where = f'beats/s{seg}.json'
    beats = load_beats(seg)
    seg_a, seg_z = al.pidx(p0), al.pidx(p1 + 1)

    def said(a, b, n=60): return ' '.join(w['w'] for w in W[a:min(b, a + n)]) + (' …' if b - a > n else '')

    def find(phrase, a, b, what):
        for alt in phrase.split('|'):
            ph = [norm(x) for x in alt.split() if norm(x)]
            if not ph: raise BuildError(f'{where}: {what}: the phrase "{phrase}" has no Telugu word in it')
            for i in range(a, b - len(ph) + 1):
                if all(W[i + j]['n'] == ph[j] for j in range(len(ph))): return i
        hint = ''
        ph = [norm(x) for x in phrase.split('|')[0].split() if norm(x)]
        for i in range(a, b - len(ph) + 1):          # same words, but the last one only begins the same way
            if all(W[i + j]['n'] == ph[j] for j in range(len(ph) - 1)) and W[i + len(ph) - 1]['n'].startswith(ph[-1]):
                hint = f'\n  did you mean: "{" ".join(w["w"] for w in W[i:i + len(ph)])}" ? (whole words must match)'; break
        raise BuildError(f'{where}: {what}: phrase not found: "{phrase}"{hint}\n  words searched ({b - a}): {said(a, b, 400)}')

    starts = []
    for k, b in enumerate(beats):
        what = f'beat {k}'
        if not isinstance(b, dict): raise BuildError(f'{where}: {what} must be an object')
        extra = set(b) - {'p', 'scene', 'start', 'cues', 'mood', 'note'}
        if extra: raise BuildError(f'{where}: {what}: unknown keys {sorted(extra)} (allowed: p, scene, start, cues, mood, note)')
        p = b.get('p'); what = f'beat {k} (p {p}, scene "{b.get("scene")}")'
        if not isinstance(p, int) or not p0 <= p <= p1: raise BuildError(f'{where}: {what}: "p" must be a paragraph of this segment ({p0}..{p1})')
        if not isinstance(b.get('scene'), str) or not re.fullmatch(r'[A-Za-z_][A-Za-z0-9_]*', b['scene']): raise BuildError(f'{where}: {what}: "scene" must be a name like "keysFail"')
        if b.get('mood') is not None and b['mood'] not in MOODS: raise BuildError(f'{where}: {what}: "mood" must be one of {", ".join(MOODS)}')
        cues = b.get('cues', {})
        if not isinstance(cues, dict) or not all(isinstance(v, str) for v in cues.values()): raise BuildError(f'{where}: {what}: "cues" must be an object of name -> phrase')
        i = al.pidx(p)
        if b.get('start'): i = find(b['start'], al.pidx(p), al.pidx(p + 1), what + ' start')
        if starts and i <= starts[-1]:
            raise BuildError(f'{where}: {what} does not start after the beat before it (beats must be in spoken order; two beats on one paragraph need a "start" phrase on the second)')
        starts.append(i)
    if starts[0] != seg_a:
        raise BuildError(f'{where}: the first beat must start on paragraph {p0} without a "start" phrase (the segment begins there)')
    for p, title in CHAPTERS:
        if p0 <= p <= p1 and not any(b['p'] == p and not b.get('start') for b in beats):
            raise BuildError(f'{where}: chapter "{title}" starts on paragraph {p}: a beat must start there (an entry with "p": {p} and no "start")\n  paragraph {p}: {al.paras[p][:120]}')

    chs = [al.pstart(p) for p, _ in CHAPTERS]
    out = []
    for k, b in enumerate(beats):
        a = starts[k]; z = starts[k + 1] if k + 1 < len(beats) else seg_z
        s = al.pstart(p0) if k == 0 else round(LEAD + W[a]['s'] - PRE_BEAT, 3)
        cues = {}; at = a
        for name, ph in b.get('cues', {}).items():      # cues are listed in spoken order
            if not re.fullmatch(r'[A-Za-z_][A-Za-z0-9_]*', name): raise BuildError(f'{where}: beat {k}: cue name "{name}" must look like "keys" or "sfx_stamp_2"')
            m = re.fullmatch(r'(.*?)\s*@\s*([+-]\d+(?:\.\d+)?)\s*', ph); off = 0.0
            if m: ph, off = m.group(1), float(m.group(2))
            at = find(ph, at, z, f'beat {k} (p {b["p"]}, scene "{b["scene"]}") cue "{name}"')
            cues[name] = round(LEAD + W[at]['s'] - PRE_CUE + off, 3)
        bt = dict(scene=b['scene'], p=b['p'], s=s, e=0.0, last=round(LEAD + W[z - 1]['e'], 3), ch=max(n for n, c in enumerate(chs) if c <= s + 1e-6), cues=cues)
        if b.get('mood'): bt['mood'] = b['mood']
        out.append(bt)
    for k, bt in enumerate(out): bt['e'] = out[k + 1]['s'] if k + 1 < len(out) else al.pstart(p1 + 1)
    return dict(seg=seg, p0=p0, p1=p1, s=al.pstart(p0), e=al.pstart(p1 + 1), beats=out)


def scene_warnings(seg, tl):
    """a beat whose scene name does not appear in the segment's code (the film shows a red slate for it)."""
    path = os.path.join(ROOT, 'src', 'episodes', 'puri', 'seg', f's{seg}.tsx')
    if not os.path.exists(path): return [f'seg/s{seg}.tsx does not exist yet']
    src = open(path, encoding='utf8').read()
    names = sorted({b['scene'] for b in tl['beats'] if not re.search(r'(?<![A-Za-z0-9_])' + re.escape(b['scene']) + r'\s*[:,(=}]', src)})
    return [f'scene "{n}" is in beats/s{seg}.json but not found in seg/s{seg}.tsx' for n in names]


def fmt(t): return f'{int(t // 60)}:{t % 60:05.2f}'


def main():
    ap = argparse.ArgumentParser(description='Puri film: timelines, captions, sound mix')
    ap.add_argument('--seg', nargs='+', metavar='NN', help='segment numbers (01..10); without it, all ten')
    ap.add_argument('--captions', action='store_true', help='also write research/puri/captions_te.srt')
    ap.add_argument('--mix', action='store_true', help='also write public/puri/mix.wav')
    ap.add_argument('--quiet', action='store_true')
    a = ap.parse_args()
    ids = [s[0] for s in SEGS]
    want = [f'{int(x):02d}' if x.isdigit() else x for x in (a.seg or ids)]
    bad = [x for x in want if x not in ids]
    if bad: sys.exit(f'unknown segment {bad}: use 01..10')
    al = Align()
    meta = al.meta()
    write_atomic(os.path.join(TLDIR, 'meta.json'), dumps(meta), only_if_changed=True)
    write_atomic(os.path.join(TLDIR, 'paras.json'), dumps(al.paras), only_if_changed=True)
    failed = False; tls = {}
    for seg in want:
        try:
            tl = seg_timeline(al, seg)
        except BuildError as e:
            failed = True; print(f'ERROR  {e}', file=sys.stderr); continue
        tls[seg] = tl
        write_atomic(os.path.join(TLDIR, f's{seg}.json'), dumps(tl))
        if not a.quiet:
            print(f's{seg}  paragraphs {tl["p0"]}..{tl["p1"]}  {fmt(tl["s"])} .. {fmt(tl["e"])}  ({tl["s"]:.2f} s .. {tl["e"]:.2f} s)  {len(tl["beats"])} beats')
            if a.seg:
                for b in tl['beats']:
                    cues = '  '.join(f'{k}@{v - b["s"]:.1f}' for k, v in b['cues'].items())
                    print(f'   {b["s"]:8.2f}  {b["e"] - b["s"]:5.1f}s  p{b["p"]:<2d} {b["scene"]:<16s} {cues}')
            for w in scene_warnings(seg, tl): print(f'   warning: {w}')
    if failed: sys.exit(1)
    if not a.quiet and not a.seg:
        print(f'total {meta["total"]:.2f} s ({meta["total"] / 60:.2f} min), {meta["len"]} frames')
        for c in meta['chapters']: print(f'  {int(c["s"] // 60)}:{int(c["s"] % 60):02d}  {c["title"]}')
    if a.captions:
        n, report = captions(al, os.path.join(HERE, 'captions_te.srt'))
        print(report); print(f'captions {n} -> research/puri/captions_te.srt')
    if a.mix:
        print('mix', mix(al, meta), 'LUFS')


if __name__ == '__main__':
    main()
