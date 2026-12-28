"""తిరుమల: కుబేరుడి అప్పు, దేవస్థానం లెక్కలు (Tirumala Kubera loan, Telugu): beat timelines, captions and the sound mix.

  python3 research/tirumala/build.py --seg 03            one segment's timeline (what a scene writer runs; several may run at once)
  python3 research/tirumala/build.py --seg 03 07         two segments
  python3 research/tirumala/build.py                     all ten timelines
  python3 research/tirumala/build.py --captions          all timelines + research/tirumala/captions_te.srt
  python3 research/tirumala/build.py --mix               all timelines + public/tirumala/mix.wav

Reads   research/tirumala/align_words.json   every narration word with its start and end (its `dur` is the narration length)
        research/tirumala/beats/sNN.json     the beats of segment NN (see below)
Writes  src/episodes/tirumala/timeline/sNN.json   beats with global start, end, last word time and cue times
        src/episodes/tirumala/timeline/meta.json  total, len (frames), lead, voiceEnd, chapters, segments
        src/episodes/tirumala/timeline/paras.json the 78 paragraphs (for the placeholder scene)
A run with --seg writes only those segments' timeline files. meta.json and paras.json depend on the alignment alone, so they are
identical whoever writes them and are only rewritten when they differ. Every file is written to a temp file and renamed.

A beats file is a JSON list. One beat:
  { "p": 21, "scene": "firstPrint", "start": "సాక్షి పేరు లేదు", "cues": { "site": "ఒడిశా వార్తా సైట్లో", "sfx_stamp": "రికార్డు పేరు లేదు" }, "mood": "tense" }
  p      paragraph index (0-based) the beat starts in
  scene  key in the segment's SCENES
  start  optional phrase inside paragraph p that the beat starts on (without it the beat starts on the paragraph's first word)
  cues   name -> phrase, listed in spoken order; a phrase may lie anywhere in the words the beat covers (up to the next beat).
         "a|b" tries a, then b.  "phrase @+0.4" shifts the cue 0.4 s later.  A name starting with sfx_stamp, sfx_paper, sfx_tick,
         sfx_swoosh, sfx_draw, sfx_bell, sfx_coin or sfx_gong also plays that sound in the mix.
  mood   optional: calm | tense | warm | reveal (music bed)
A beat runs until the next beat starts; a segment's last beat ends where the next segment's first paragraph starts.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
TLDIR = os.path.join(ROOT, 'src', 'episodes', 'tirumala', 'timeline'); BEATDIR = os.path.join(HERE, 'beats')
ALIGN = os.path.join(HERE, 'align_words.json')
VOICE = os.path.join(ROOT, 'out', 'tirumala', 'tirumala-narration-joined.wav'); MIXOUT = os.path.join(ROOT, 'public', 'tirumala', 'mix.wav')
SR = 48000; FPS = 30
LEAD, OUTRO = 0.7, 7.0     # silence before the first word; end card after the last
PRE_BEAT, PRE_CUE = 0.22, 0.08   # a beat starts this long before its first word; a cue this long before its phrase

# segment id -> first and last paragraph
SEGS = [('01', 0, 5), ('02', 6, 17), ('03', 18, 27), ('04', 28, 35), ('05', 36, 40), ('06', 41, 45), ('07', 46, 51), ('08', 52, 58), ('09', 59, 68), ('10', 69, 77)]
# chapter that starts on this paragraph -> title (also the YouTube chapters)
CHAPTERS = [
 (0, 'ఒకే ప్రశ్న: అప్పు ఎక్కడ రాసి ఉంది?'), (6, 'పురాణంలో ఎక్కడ?'), (9, 'అప్పు కథ'), (14, 'అప్పు పత్రంలో ఏముంది?'), (18, 'పత్రంలో లేని మూడు మాటలు'),
 (21, 'దేవస్థానం ఆరు పుస్తకాలు'), (28, 'వెళ్లి చూడగల చోట్లు'), (31, 'ఈ కథ ఎంత పాతది?'), (36, 'వడ్డికాసులవాడు'), (38, 'నాణేలు, వాటి బరువు'),
 (41, 'శాసనాలు: ఆలయం పెట్టుబడి'), (46, 'హుండీ చరిత్ర'), (52, 'ఈనాటి బడ్జెట్'), (57, 'దేవస్థానాన్ని అడిగితే?'), (59, 'పరకామణి: హుండీ లెక్కింపు'),
 (63, 'ప్రతి ఉదయం లెక్క ఎవరికి?'), (69, 'నాలుగు జవాబులు'),
]
MOODS = ('calm', 'tense', 'warm', 'reveal')
SFX_PREFIX = ('sfx_stamp', 'sfx_paper', 'sfx_tick', 'sfx_swoosh', 'sfx_draw', 'sfx_bell', 'sfx_coin', 'sfx_gong')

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
        return dict(total=self.total, len=int(round(self.total * FPS)), fps=FPS, audio='tirumala/mix.wav', lead=LEAD, voiceEnd=round(LEAD + self.dur, 3), chapters=chs, segs=segs)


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

    def find(phrase, a, b, what, beat_a=None):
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
        if beat_a is not None and any(all(W[i + j]['n'] == ph[j] for j in range(len(ph))) for i in range(beat_a, a)):
            hint = '\n  it is spoken EARLIER in this beat: list the cues in spoken order (each is searched from the cue before it onwards)'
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
            at = find(ph, at, z, f'beat {k} (p {b["p"]}, scene "{b["scene"]}") cue "{name}"', a)
            cues[name] = round(LEAD + W[at]['s'] - PRE_CUE + off, 3)
        bt = dict(scene=b['scene'], p=b['p'], s=s, e=0.0, last=round(LEAD + W[z - 1]['e'], 3), ch=max(n for n, c in enumerate(chs) if c <= s + 1e-6), cues=cues)
        if b.get('mood'): bt['mood'] = b['mood']
        out.append(bt)
    for k, bt in enumerate(out): bt['e'] = out[k + 1]['s'] if k + 1 < len(out) else al.pstart(p1 + 1)
    return dict(seg=seg, p0=p0, p1=p1, s=al.pstart(p0), e=al.pstart(p1 + 1), beats=out)


def scene_warnings(seg, tl):
    """a beat whose scene name does not appear in the segment's code (the film shows a red slate for it)."""
    path = os.path.join(ROOT, 'src', 'episodes', 'tirumala', 'seg', f's{seg}.tsx')
    if not os.path.exists(path): return [f'seg/s{seg}.tsx does not exist yet']
    src = open(path, encoding='utf8').read()
    names = sorted({b['scene'] for b in tl['beats'] if not re.search(r'(?<![A-Za-z0-9_])' + re.escape(b['scene']) + r'\s*[:,(=}]', src)})
    return [f'scene "{n}" is in beats/s{seg}.json but not found in seg/s{seg}.tsx' for n in names]


# ---------------------------------------------------------------- captions
# Number phrases of this script -> digits (each checked against FACTS.md). Matched on whole words, longest first; the matched words
# become one piece that a caption break can never cut. The style, one rule for the whole film:
#   years, dates, clock times, weights, percentages and counts of ten and more are digits with Indian grouping (14,00,000 · 4,32,000);
#   money and crowds told in crores keep the words కోట్లు and లక్షలు, as he says them (5,456 కోట్ల 26 లక్షల రూపాయలు), so a caption reads aloud
#   exactly like the voice; small counts stay words (మూడు చోట్ల, ఆరు పుస్తకాలు); "వెయ్యి" stays a word where it is the paper's own term
#   (సహస్రాంతే, వెయ్యి చివర, వెయ్యేళ్లు) and is a digit only in our own arithmetic (paragraph 19).
Y = {1318: 'పదమూడు వందల పద్దెనిమిది', 1491: 'పద్నాలుగు వందల తొంభై ఒకటి', 1493: 'పద్నాలుగు వందల తొంభై మూడు', 1514: 'పదిహేను వందల పద్నాలుగు', 1517: 'పదిహేను వందల పదిహేడు',
     1803: 'పద్దెనిమిది వందల మూడు', 1821: 'పద్దెనిమిది వందల ఇరవై ఒకటి', 1831: 'పద్దెనిమిది వందల ముప్పై ఒకటి', 1843: 'పద్దెనిమిది వందల నలభై మూడు', 1881: 'పద్దెనిమిది వందల ఎనభై ఒకటి',
     1930: 'పంతొమ్మిది వందల ముప్పై', 1953: 'పంతొమ్మిది వందల యాభై మూడు', 1981: 'పంతొమ్మిది వందల ఎనభై ఒకటి', 1987: 'పంతొమ్మిది వందల ఎనభై ఏడు',
     2014: 'రెండు వేల పద్నాలుగు', 2015: 'రెండు వేల పదిహేను', 2016: 'రెండు వేల పదహారు', 2020: 'రెండు వేల ఇరవై', 2022: 'రెండు వేల ఇరవై రెండు', 2023: 'రెండు వేల ఇరవై మూడు',
     2024: 'రెండు వేల ఇరవై నాలుగు', 2025: 'రెండు వేల ఇరవై ఐదు', 2026: 'రెండు వేల ఇరవై ఆరు'}
DATES = [(1491, 'జూన్', 27, 'ఇరవై ఏడు'), (1821, 'జూలై', 25, 'ఇరవై ఐదు'), (2026, 'ఫిబ్రవరి', 28, 'ఇరవై ఎనిమిది'), (2022, 'నవంబరు', 5, 'ఐదు'), (2023, 'ఫిబ్రవరి', 5, 'ఐదు'), (2026, 'డిసెంబరు', 27, 'ఇరవై ఏడు'),
         (None, 'జనవరి', 31, 'ముప్పై ఒకటి'), (None, 'సెప్టెంబరు', 30, 'ముప్పై')]
def _date(y, m, d, w, x):                            # "ఐదు" + న -> "ఐదున"
    return ((Y[y] + ' ' if y else '') + f'{m} {w}{x}', (f'{y}, ' if y else '') + f'{m} {d}{x}')
DIGITS = (
 [(w + x, f'{n}{x}') for n, w in Y.items() for x in ('', 'లో')] + [_date(*d, x) for d in DATES for x in ('', 'న')] + [
 ('రెండు వేల ఇరవై ఆరు ఇరవై ఏడు ఆర్థిక', '2026-27 ఆర్థిక'), ('రెండు వేల ఇరవై ఆరు మే', '2026 మే'), ('రెండు వేల పద్నాలుగు డిసెంబరులో', '2014 డిసెంబరులో'),
 ('నాలుగు నుంచి నాలుగుంపావు వరకు', '4:00 నుంచి 4:15 వరకు'), ('తొమ్మిది వందల అరవై ఆరో సంవత్సరంలో', '966వ సంవత్సరంలో'),
 ('పదిహేనో శతాబ్దం', '15వ శతాబ్దం'), ('పదహారో శతాబ్దపు', '16వ శతాబ్దపు'), ('పద్దెనిమిదో శతాబ్దం', '18వ శతాబ్దం'), ('పదకొండో అధ్యాయంలో', '11వ అధ్యాయంలో'),
 ('ఐదు వందల ముప్పై ఐదు ఏళ్ల', '535 ఏళ్ల'), ('రెండు వందల ఏళ్ల', '200 ఏళ్ల'), ('నూట నలభై ఐదేళ్లుగా', '145 ఏళ్లుగా'), ('తొంభై ఏళ్ల', '90 ఏళ్ల'), ('పన్నెండేళ్ల', '12 ఏళ్ల'),
 # the loan, the Kali Yuga
 ('పద్నాలుగు లక్షల', '14,00,000'), ('పద్నాలుగు లక్షలు', '14,00,000'), ('కోటి పద్నాలుగు లక్షల', '1,14,00,000'), ('కోటి పద్నాలుగు లక్షలు', '1,14,00,000'),
 ('నాలుగు లక్షల ముప్పై రెండు వేల సంవత్సరాలు', '4,32,000 సంవత్సరాలు'), ('వెయ్యి సంవత్సరాలకు', '1,000 సంవత్సరాలకు'), ('నాలుగు వందల ముప్పై రెండు రెట్లు', '432 రెట్లు'), ('వంద రామ నాణేలకు', '100 రామ నాణేలకు'),
 # coins and weights
 ('పదిహేను గ్రాముల', '15 గ్రాముల'), ('మూడు పాయింట్ నాలుగు గ్రాములు', '3.4 గ్రాములు'), ('నాలుగు వేల ఏడు వందల అరవై కిలోలు', '4,760 కిలోలు'), ('ఇరవై ఒక్క వేల కిలోలు', '21,000 కిలోలు'),
 ('పన్నెండు వందల పదమూడు బంగారు నాణేలు', '1,213 బంగారు నాణేలు'), ('పది వేల రెండు వందల యాభై ఎనిమిది కిలోలు', '10,258 కిలోలు'),
 # inscriptions
 ('ఇరవై మూడు వజ్రాలు', '23 వజ్రాలు'), ('పదహారు పెద్ద ముత్యాలు', '16 పెద్ద ముత్యాలు'), ('ముప్పై వేల', '30,000'), ('పదిహేను వందల పణాల', '1,500 పణాల'), ('నూట ఎనభై పణాల', '180 పణాల'), ('పన్నెండు శాతం', '12 శాతం'),
 # money
 ('పద్నాలుగు వందల యాభై కోట్ల రూపాయలు', '1,450 కోట్ల రూపాయలు'), ('ఐదు వేల నాలుగు వందల యాభై ఆరు కోట్ల ఇరవై ఆరు లక్షల రూపాయలు', '5,456 కోట్ల 26 లక్షల రూపాయలు'),
 ('పద్దెనిమిది వందల ఎనభై కోట్లు', '1,880 కోట్లు'), ('పన్నెండు వందల ఐదు కోట్లు', '1,205 కోట్లు'), ('ఆరు వందల యాభై కోట్లు', '650 కోట్లు'), ('మూడు వందల పది కోట్లు', '310 కోట్లు'), ('నూట డెబ్బై ఐదు కోట్లు', '175 కోట్లు'),
 ('పద్దెనిమిది వందల యాభై తొమ్మిది కోట్ల డెబ్బై ఐదు లక్షలు', '1,859 కోట్ల 75 లక్షలు'), ('తొమ్మిది వందల డెబ్బై నాలుగున్నర కోట్లు', '974.5 కోట్లు'), ('ఏడు వందల కోట్లు', '700 కోట్లు'),
 ('రెండు వందల ఒక్క కోటి', '201 కోట్లు'), ('నూట యాభై ఐదు కోట్లు', '155 కోట్లు'), ('పదిహేను వేల తొమ్మిది వందల ముప్పై ఎనిమిది కోట్ల రూపాయలు', '15,938 కోట్ల రూపాయలు'),
 ('నాలుగు కోట్ల డెబ్బై ఆరు లక్షల రూపాయలు', '4 కోట్ల 76 లక్షల రూపాయలు'),
 # the counting hall, one day
 ('పదమూడు పద్నాలుగు హుండీలు', '13-14 హుండీలు'), ('ఆరు వందల మంది', '600 మంది'), ('పది సంచుల్లో', '10 సంచుల్లో'), ('ఎనభై శాతం', '80 శాతం'),
 ('రెండు కోట్ల యాభై ఐదు లక్షల మంది', '2 కోట్ల 55 లక్షల మంది'), ('తొంభై రెండు వేల మందికి', '92,000 మందికి'), ('ఇరవై ఒక్క వేల మందికి', '21,000 మందికి')])
# names and set phrases a caption break must not cut (the last word may carry any ending)
NAMES = ['వేంకటేశ్వర స్వామి', 'పద్మావతీ దేవి', 'పద్మావతీ అమ్మవారి', 'గోవిందరాజ స్వామి', 'భోగ శ్రీనివాస మూర్తి', 'కొలువు శ్రీనివాస మూర్తి', 'శ్రీనివాస మూర్తి', 'శ్రీనివాస మంగాపురం', 'శ్రీనివాస కల్యాణం', 'వరాహ స్వామి', 'ఆకాశ రాజు', 'అగస్త్య మహర్షి',
 'తిరుమల తిరుపతి దేవస్థానాలు', 'వేంకటాచల మాహాత్మ్యం', 'తిరువేంగడ మాహాత్మ్యం', 'వరాహ పురాణ', 'స్కాంద పురాణ', 'భవిష్యోత్తర పురాణ', 'స్వామి పుష్కరిణి', 'ధనద తీర్థం', 'కుబేర తీర్థం', 'పాండవ తీర్థం', 'అశ్వత్థ రాజం', 'యావత్ కలియుగం',
 'రావి చెట్టు', 'రావి చెట్ల', 'అప్పు పత్రం', 'రామ ముద్ర', 'రామ టంకా', 'రామ నాణేల', 'మంగళ సూత్రం', 'విలంబి నామ సంవత్సరం', 'వైశాఖ శుద్ధ సప్తమి', 'చతుర్ముఖ బ్రహ్మ', 'బ్రిటిష్ మ్యూజియం', 'తిరుమల మ్యూజియం', 'ఈస్ట్ ఇండియా కంపెనీ', 'ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్',
 'ఆర్కాటు నవాబు', 'వెబ్ సైట్', 'వెబ్ సైటు', 'వెబ్ పేజీ', 'వార్తా సైట్', 'చరిత్ర గ్రంథ', 'వడ్డికాసుల వాడె', 'హనుమంత ముద్ర', 'హాథీరాంజీ మఠం', 'ఆర్థిక సంవత్సర', 'సమాచార హక్కు చట్టం', 'శ్వేత పత్రం', 'బడ్జెట్ పుస్తకం', 'తోమాల సేవ', 'నిత్యైశ్వర్యో భవ', 'ఆణివార ఆస్థానం', 'తాళం చెవు',
 'జీయరు స్వాము', 'జీయరు గారి', 'చక్రవర్తి నీరో', 'గోవిందా గోవింద', 'స్వచ్ఛంద సేవకులు', 'ఆదాయ వ్యయాల', 'మే నెలలో', 'అప్పులు అడ్వాన్సులు', 'తెలుగు కవి', 'ఇంగ్లీషు అనువాదం', 'ఇంగ్లీషు కథనం', 'నిర్వహణ నిబంధనల పుస్తకం', 'రాతి శాసనా', 'బంగారం డిపాజిట్', 'లెక్క చదవ', 'నాణేల పరీక్షకుడు']
# number words, to find the phrases left in words (and to keep a small count next to its noun)
NUMW = re.compile('^(ఒక్క$|ఒక్కరి$|రెండ|మూడ|మూడి|నాలుగ|ఐద|ఆరు|ఆరేళ్ల|ఏడు$|ఎనిమిద|తొమ్మిద|పది|పదక|పదహ|పదమూ|పన్నె|పద్నా|పద్దె|పంతొ|ఇరవై|ముప్పై|నలభై|యాభై|అరవై|డెబ్బై|ఎనభై|తొంభై|వంద|నూట|నూటి|వేల$|వెయ్యి|వెయ్యే|లక్ష|కోటి$|కోట్ల|ఒంటి$)')
LEANR = ('ఆ', 'ఈ', 'ఏ', 'ఒక', 'ఇంకో', 'మరో', 'కొన్ని', 'కొద్ది', 'చిన్న', 'పాత', 'కొత్త', 'ప్రతి', 'చాలా', 'సుమారు', 'దాదాపు', 'ప్రత్యేక', 'పూర్తి', 'ఇతర', 'అతి', 'పెద్ద', 'మామూలు', 'బంగారు', 'వెండి', 'అన్న', 'ఉన్న')   # these lean on the word after them
ANEW = ('కానీ', 'కాబట్టి', 'అందుకే', 'అంటే', 'లేదా')                                                  # good words to open a caption
TAIL = ('అని', 'అన్న', 'అనే', 'మాట', 'మాటా', 'అన్నది', 'లేదు', 'లేదని', 'కాదు', 'మాత్రం', 'మాత్రమే', 'కూడా', 'వరకు', 'పైగా', 'తర్వాత', 'ముందు', 'నుంచి', 'మీద', 'దగ్గర', 'గురించి', 'ప్రకారం', 'పక్కన', 'ఉంది', 'ఉన్నాయి',
        'చెప్పారు', 'అన్నారు', 'వల్ల', 'వల్లే', 'కోసం', 'కింద', 'లోపల', 'బయట', 'ఉన్న', 'గుండా', 'ఎదుట', 'లేవు', 'ఉన్నారు', 'లో', 'చేత', 'వైపు', 'నాటికి')  # these lean on the word before them


def caption_pieces(al):
    """the words of each paragraph with number phrases turned into digits -> [[{text, s, e, glue}]]; and a report."""
    rules = sorted((([norm(x) for x in ph.split()], out) for ph, out in DIGITS), key=lambda r: -len(r[0]))
    names = [[norm(x) for x in n.split()] for n in NAMES]
    paras = [[] for _ in al.paras]
    for w in al.words: paras[w['p']].append(w)
    used = {}; left = {}; out = []
    for p, ws in enumerate(paras):
        toks = []; i = 0
        while i < len(ws):
            hit = next((r for r in rules if [w['n'] for w in ws[i:i + len(r[0])]] == r[0]), None)
            if hit:
                k = len(hit[0]); last = ws[i + k - 1]['w']; tail = re.search(r'[^\u0C00-\u0C7F\u200c]*$', last).group(0)
                src = ' '.join(w['w'] for w in ws[i:i + k]); used.setdefault((src.rstrip('.,?'), hit[1]), []).append(p)
                toks.append(dict(text=hit[1] + tail, s=ws[i]['s'], e=ws[i + k - 1]['e'], n=[w['n'] for w in ws[i:i + k]], num=False)); i += k; continue
            w = ws[i]; num = bool(NUMW.match(w['n']))
            if num and w['n'] not in ('మూడోదాని', 'రెండూ'): left.setdefault(' '.join(x['w'] for x in ws[i:i + 2]), []).append(p)
            toks.append(dict(text=w['w'], s=w['s'], e=w['e'], n=[w['n']], num=num)); i += 1
        for j, t in enumerate(toks): t['glue'] = (t['num'] or t['text'] in LEANR or t['text'][-1].isdigit()) and t['text'][-1] not in ',.?'         # no break after this piece
        flat = [(n, j) for j, t in enumerate(toks) for n in t['n']]
        for nm in names:
            for a in range(len(flat) - len(nm) + 1):
                if all(flat[a + k][0] == nm[k] for k in range(len(nm) - 1)) and flat[a + len(nm) - 1][0].startswith(nm[-1]):
                    for j in range(flat[a][1], flat[a + len(nm) - 1][1]):
                        if toks[j]['text'][-1] not in ',.?': toks[j]['glue'] = True
        out.append(toks)
    return out, used, left


def captions(al, path, maxc=66):
    """One caption per sentence. A long one is cut where it costs least: at commas and at the pauses the narrator makes, never inside
    a number or a name, never leaving a word that leans on the one before it at the start of a caption."""
    paras, used, left = caption_pieces(al)
    ln = lambda ts: sum(len(t['text']) + 1 for t in ts) - 1

    def split(ts):
        if ln(ts) <= maxc: return [ts]
        n = len(ts); INF = 1e9; best = [INF] * (n + 1); prev = [0] * (n + 1); best[0] = 0
        parts = max(2, -(-ln(ts) // maxc)); goal = ln(ts) / parts
        def brk(j):                                           # cost of a break before piece j
            a, b = ts[j - 1], ts[j]
            if a['glue']: return 60
            c = 6 - 14 * min(0.4, max(0, b['s'] - a['e']))
            if a['text'][-1] in ',;:': c -= 5
            if b['n'][0] in TAIL: c += 9
            if b['n'][0] in ANEW: c -= 2
            if a['n'][-1] in TAIL or a['n'][-1].endswith(('ప్పుడు', 'క')): c -= 2
            return c
        for j in range(1, n + 1):
            for i in range(j):
                L = ln(ts[i:j])
                c = best[i] + (brk(i) if i else 0) + ((L - goal) / 11) ** 2 + (max(0, L - maxc) * 1.5) + (12 if j - i < 2 else 0)
                if c < best[j]: best[j] = c; prev[j] = i
        cuts = []; j = n
        while j: cuts.append(ts[prev[j]:j]); j = prev[j]
        return cuts[::-1]

    caps = []
    for toks in paras:
        sents = []; cur = []
        for t in toks:
            cur.append(t)
            if t['text'][-1] in '.?!': sents.append(cur); cur = []
        if cur: sents.append(cur)
        joined = []                                           # a one-word sentence would only flash: join it to its neighbour
        for s in sents:
            fresh = s[0]['text'][0].isdigit() and len(s) == 1 and 'కోట్ల' in s[0]['text']       # an amount said on its own belongs to the budget head before it
            if joined and (len(s) == 1 and s[0]['n'][0] not in ('అడిగారు', 'లేదు') or fresh) and ln(joined[-1]) + ln(s) + 1 <= maxc and s[0]['s'] - joined[-1][-1]['e'] < 1.0: joined[-1] = joined[-1] + s
            elif joined and ln(joined[-1]) + ln(s) + 1 <= 50 and (ln(s) < 16 or ln(joined[-1]) < 16) and s[0]['s'] - joined[-1][-1]['e'] < 1.0: joined[-1] = joined[-1] + s
            else: joined.append(s)
        for s in joined: caps += [(LEAD + c[0]['s'], LEAD + c[-1]['e'], c) for c in split(s)]

    def lines(ts):                                            # two balanced lines when it does not fit one
        full = ' '.join(t['text'] for t in ts)
        if len(full) <= 36 or len(ts) < 2: return full
        def cost(j):
            a = ts[j - 1]
            wide = max(0, max(ln(ts[:j]), ln(ts[j:])) - 34)      # a line stays within about 34 characters
            return abs(ln(ts[:j]) - ln(ts[j:])) + 6 * wide + (40 if a['glue'] else 0) - (24 if a['text'][-1] in '.?' else 9 if a['text'][-1] == ',' else 0) + (14 if ts[j]['n'][0] in TAIL else 0)
        j = min(range(1, len(ts)), key=cost)
        return ' '.join(t['text'] for t in ts[:j]) + '\n' + ' '.join(t['text'] for t in ts[j:])

    def ts_(t):
        ms = int(round(max(0, t) * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
    buf = []
    for n, (a, b, c) in enumerate(caps):
        nxt = caps[n + 1][0] if n + 1 < len(caps) else b + 1.5
        end = min(max(b + 0.25, a + 1.0, a + ln(c) / 17), nxt - 0.09)
        buf.append(f'{n + 1}\n{ts_(a - 0.05)} --> {ts_(end)}\n{lines(c)}\n')
    write_atomic(path, '\n'.join(buf))
    rep = [f'number phrases shown as digits: {len(used)}'] + [f'  {a}  ->  {b}   (p {", ".join(map(str, sorted(set(ps))))})' for (a, b), ps in used.items()]
    seen = {d for _, d in used}; idle = [f'{ph} -> {d}' for ph, d in DIGITS if d not in seen and not re.fullmatch(r'\d{4}(లో)?|.*\d(న)?', d)]
    if idle: rep += [f'WARNING: {len(idle)} phrases of the DIGITS table never matched: ' + ' · '.join(idle)]
    rep += [f'number words left in words (counts under ten, "a second", and the like): {len(left)}', '  ' + ' · '.join(f'{k} (p{ps[0]})' for k, ps in left.items())]
    return len(caps), '\n'.join(rep)


# ---------------------------------------------------------------- the sound mix
def mix(al, meta, tls):
    """voice + an original drone-and-bell bed + the effects the beats ask for -> public/tirumala/mix.wav. Returns (LUFS, true peak, seconds)."""
    import numpy as np
    from scipy.signal import butter, sosfilt
    rng = np.random.default_rng(23); N = int(round(meta['total'] * SR)); F = np.float32

    def load(path):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        return np.frombuffer(raw, F).copy()
    def loud(path):
        o = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
        return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1])
    def write(path, x):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', path], input=memoryview(np.ascontiguousarray(x, F)).cast('B'), check=True)
    tt = lambda d: np.arange(int(d * SR)) / SR
    nrm = lambda x: x / (np.abs(x).max() + 1e-9)
    lp = lambda x, f: sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
    def put(buf, at, snd, g, pan=0.0):
        a = max(0, int(at * SR)); n = min(len(snd), len(buf) - a)
        if n > 0:
            buf[a:a + n, 0] += (snd[:n] * g * np.cos((pan + 1) * np.pi / 4)).astype(F); buf[a:a + n, 1] += (snd[:n] * g * np.sin((pan + 1) * np.pi / 4)).astype(F)

    def pluck(f0, d=5.5):                                      # one tanpura string: the bright band climbs as it rings
        t = tt(d); o = np.zeros_like(t)
        for n in range(1, 26):
            c = 4 + 13 * (1 - np.exp(-t * 0.8)); o += (1 / n ** 0.75) * (0.35 + np.exp(-((n - c) ** 2) / 10)) * np.sin(2 * np.pi * f0 * n * t + n) * np.exp(-t * (0.45 + n * 0.03))
        o = nrm(lp(o, 3800)); a = int(0.012 * SR); o[:a] *= np.linspace(0, 1, a); return o * (1 - t / d) ** 1.1
    def bell(f0, d=7.0):                                       # a small temple bell: detuned pairs, so it beats as it fades
        t = tt(d); o = np.zeros_like(t)
        for r, amp, dec in ((0.5, 0.4, 0.45), (1, 1, 0.7), (2.0, 0.5, 1.1), (2.76, 0.35, 1.5), (5.4, 0.16, 2.4)):
            for det in (-0.5, 0.5): o += amp * np.sin(2 * np.pi * (f0 * r + det) * t) * np.exp(-t * dec)
        return nrm(o) * np.minimum(1, (d - t) / 0.5)
    def string(f0, d=3.6):                                     # a soft struck string for the few melody notes
        t = tt(d); o = sum((1 / n ** 1.5) * np.sin(2 * np.pi * f0 * n * (1 + 0.0004 * n * n) * t) * np.exp(-t * (0.9 + 0.7 * n)) for n in range(1, 9))
        o = nrm(o); a = int(0.006 * SR); o[:a] *= np.linspace(0, 1, a); return o * np.minimum(1, (d - t) / 0.4)
    def thump(f0, d=0.9):                                      # the low pulse of the tense beats: felt more than heard
        t = tt(d); return nrm(np.sin(2 * np.pi * (f0 * t + 9 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 6.5)) * np.minimum(1, t / 0.012)

    def coins(d=1.9):                                          # a few gold coins settling: small bright discs, each touching down two or three times
        r = np.random.default_rng(7); o = np.zeros(int(d * SR))
        for c in range(5):
            f0 = r.uniform(2300, 3400); at = 0.02 + c * 0.13 + r.uniform(0, 0.06); gap = r.uniform(0.10, 0.17); amp = r.uniform(0.6, 1.0)
            while at < d - 0.6 and amp > 0.12:                 # the bounces come closer together and softer
                t = tt(0.55); x = sum(q * np.sin(2 * np.pi * f0 * k * t + k) * np.exp(-t * dk) for k, q, dk in ((1, 1, 13), (1.52, .55, 17), (2.31, .35, 26), (2.9, .16, 38)))
                x[:48] *= np.linspace(0, 1, 48); a = int(at * SR); o[a:a + len(x)] += amp * x * np.minimum(1, (0.55 - t) / 0.1); at += gap; gap *= 0.62; amp *= 0.5
        return nrm(lp(o, 7500))
    def gong(f0, d=9.0):                                       # one soft temple gong: a felt mallet, the upper ring blooms after the stroke, the uneven pairs shimmer
        t = tt(d); o = np.zeros_like(t)
        for r, amp, dec, up in ((1, 1, .42, .012), (1.48, .55, .55, .05), (2.02, .5, .65, .10), (2.74, .34, .9, .16), (3.63, .2, 1.2, .22), (4.6, .1, 1.7, .25)):
            for det, q in ((-0.35, 1), (0.4, 0.4)): o += q * amp * np.sin(2 * np.pi * (f0 * r + det) * t + r) * np.exp(-t * dec) * (1 - np.exp(-t / up))
        return nrm(o) * np.minimum(1, (d - t) / 1.5)

    # moods per beat: (tanpura, low pad, warm pad, pulse); the pulse belongs to "tense" alone, the warm colour to "warm" and "reveal"
    LV = {'calm': (.72, .42, .12, 0), 'tense': (.34, .80, 0, .6), 'warm': (.68, .32, .80, 0), 'reveal': (.56, .50, .75, 0)}
    beats = [b for s in sorted(tls) for b in tls[s]['beats']]
    CR = 100; M = N // (SR // CR) + 2; lv = np.tile(np.array(LV['calm'], F), (M, 1))
    for b in beats: lv[int(b['s'] * CR):int(b['e'] * CR)] = LV[b.get('mood') or 'calm']
    k = np.hanning(3 * CR); k /= k.sum()
    lv = np.stack([np.convolve(np.pad(lv[:, c], (len(k) // 2, len(k) - 1 - len(k) // 2), 'edge'), k, 'valid') for c in range(4)], 1)
    ctl = np.arange(M) * (SR // CR)
    gain = lambda at, c: float(np.interp(at * CR, np.arange(M), lv[:, c]))

    SA = 116.54                                                # Sa = B flat, a tone below the Puri film (C)
    music = np.zeros((N, 2), F)
    st = {'Pa': pluck(SA * 0.75), 'Sa1': pluck(SA), 'Sa2': pluck(SA * 1.003), 'Sa': pluck(SA / 2)}
    f = 0.0; cyc = 5.6
    while f < meta['total']:
        for j, (s, pan) in enumerate((('Pa', -0.3), ('Sa1', 0.1), ('Sa2', 0.3), ('Sa', -0.1))):
            at = f + j * cyc / 4 + rng.uniform(-0.03, 0.03); put(music, at, st[s], 0.5 * rng.uniform(0.82, 1.0) * gain(max(0, at), 0), pan)
        f += cyc
    for a in range(0, N, 20 * SR):                             # the pads, twenty seconds at a time (the whole film would not fit in memory)
        n = min(20 * SR, N - a); i = np.arange(a, a + n); t = i / SR; L = [np.interp(i, ctl, lv[:, c]) for c in range(3)]
        s = lambda r, ph=0.0: np.sin(2 * np.pi * ((SA * r * t) % 1.0) + ph)
        low = (0.6 * s(0.5) + 0.25 * s(0.75) + 0.25 * s(1) + 0.12 * s(1.004)) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.05 * t)) * 0.35 * L[1]
        for ch, ph in ((0, 0.0), (1, 1.1)):
            wm = sum(s(2 * r * (1 + 0.0012 * (ch * 2 - 1)), q + ph) for q, r in enumerate((1, 1.25, 1.5, 2))) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * t + ph)) * 0.07 * L[2]
            music[a:a + n, ch] += (low + wm).astype(F)
    th = thump(SA / 2.667); t0 = 0.0
    while t0 < meta['total']:                                  # a slow double pulse, only where a beat is tense
        g = gain(t0, 3)
        if g > 0.03: put(music, t0, th, 0.42 * g); put(music, t0 + 0.34, th, 0.22 * g)
        t0 += 1.9
    # a short phrase of two or three struck notes in the breath before some paragraphs, so that the bed is not a plain drone
    PH = {'calm': ((1.25, 1.125, 1), (1.5, 1.6667, 1.5), (1, 1.25, 1.5)), 'warm': ((1.5, 1.6667, 2), (1.25, 1.5, 1.6667), (2, 1.6667, 1.5)), 'reveal': ((1, 1.5, 2), (1.25, 2)), 'tense': ((1.125, 1),)}
    mood_at = lambda x: next((b.get('mood') or 'calm' for b in beats if b['s'] <= x < b['e']), 'calm')
    notes = {}; lastp = -20.0
    for p in range(1, len(al.paras)):
        i = al.first[p]; at = LEAD + al.words[i - 1]['e'] - 0.05
        if at - lastp < 14: continue
        lastp = at; m = mood_at(at + 0.6); ph = PH[m][int(rng.integers(len(PH[m])))]
        for j, r in enumerate(ph):
            if r not in notes: notes[r] = string(SA * 2 * r)
            put(music, at + j * 0.42, notes[r], (0.20 if m != 'tense' else 0.11) * (1 - 0.15 * j), 0.25 - 0.2 * j)
    fi, fo = int(2.5 * SR), int(5.0 * SR)
    music[:fi] *= np.linspace(0, 1, fi, dtype=F)[:, None]; music[-fo:] *= (np.linspace(1, 0, fo, dtype=F) ** 1.5)[:, None]

    fx = np.zeros((N, 2), F); bl = bell(SA * 4); bh = bell(SA * 6, 5.0); count = {}
    for c in meta['chapters'][1:]: put(fx, c['s'] + 0.05, bl, 0.16, -0.1)
    put(fx, meta['voiceEnd'] + 0.3, bl, 0.18, 0.0)
    def lib(name):
        m = sorted(glob.glob(os.path.join(ROOT, 'library', 'sfx', name + '-*.mp3')))
        if not m: raise BuildError(f'library/sfx has no {name}-*.mp3')
        return nrm(load(m[0]))
    SND = {'sfx_stamp': (lib('stamp'), .30, .1), 'sfx_paper': (lib('paper_land'), .25, -.2), 'sfx_tick': (lib('counter_tick'), .22, .2), 'sfx_swoosh': (lib('swoosh'), .16, 0), 'sfx_draw': (lib('select_draw'), .18, .15), 'sfx_bell': (bh, .14, 0),
           'sfx_coin': (coins(), .22, .2), 'sfx_gong': (gong(SA), .34, -.1)}
    for b in beats:
        for name, at in b['cues'].items():
            if not name.startswith('sfx_'): continue
            key = next((x for x in SFX_PREFIX if name.startswith(x)), None)
            if not key: print(f'   warning: cue "{name}" (p {b["p"]}) names no known sound: use one of {", ".join(SFX_PREFIX)}'); continue
            snd, g, pan = SND[key]; put(fx, at, snd, g, pan); count[key] = count.get(key, 0) + 1

    v = load(VOICE); voice = np.zeros((N, 2), F); o = int(LEAD * SR); n = min(len(v), N - o); voice[o:o + n] = v[:n, None]
    os.makedirs(os.path.dirname(MIXOUT), exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='mix_', dir=os.path.join(ROOT, 'out', 'tirumala')) as tmp:
        pv, pm, pf, pre, bed, out = (os.path.join(tmp, x) for x in ('voice.wav', 'music.wav', 'fx.wav', 'pre.wav', 'bed.wav', 'mix.wav'))
        write(pv, voice); write(pm, music); write(pf, fx); del voice, music, fx
        vg = -16.0 - loud(pv)[0]; mg = -31.0 - loud(pm)[0]
        # voice to -16 LUFS; the bed about 15 LU under it, thinned where the consonants live (2.4 kHz) and ducked a little more while he speaks
        graph = (f'[0:a]highpass=f=70,volume={vg:.2f}dB,asplit=2[v][key];[1:a]equalizer=f=2400:t=o:w=1.6:g=-5,volume={mg:.2f}dB[mus];[mus][key]sidechaincompress=threshold=0.02:ratio=2.5:attack=80:release=700:makeup=1,asplit=2[duck][bed];'
                 f'[2:a]volume=-9dB[fx];[v][duck][fx]amix=inputs=3:normalize=0[m]')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pv, '-i', pm, '-i', pf, '-filter_complex', graph, '-map', '[m]', '-c:a', 'pcm_f32le', pre, '-map', '[bed]', '-c:a', 'pcm_f32le', bed], check=True)
        # final pass: one gain for the whole film to -14 LUFS and a 4x oversampled limiter under -1.5 dB true peak (no pumping)
        g = -14.0 - loud(pre)[0]
        for _ in range(3):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pre, '-af', f'volume={g:.3f}dB,aresample={SR * 4},alimiter=limit={10 ** (-1.8 / 20):.4f}:attack=4:release=60:level=0,aresample={SR}', '-c:a', 'pcm_s16le', out], check=True)
            I, tp = loud(out)
            if abs(I + 14) <= 0.15: break
            g += -14.0 - I
        def short(path, at):                                  # loudest short-term (3 s) loudness in the ten seconds from `at`
            o = subprocess.run(['ffmpeg', '-nostats', '-ss', f'{at:.2f}', '-t', '10', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
            return max([float(x) for x in re.findall(r' S:\s*(-?[\d.]+)', o)][30:] or [-99.0]) + g
        print('bed against voice (short-term LUFS at final level, ten seconds of speech each):')
        for md in MOODS:                                       # one place per mood that the film uses, three places at least
            ats = [b['s'] + 4 for b in beats if (b.get('mood') or 'calm') == md and b['e'] - b['s'] > 14]
            for at in ([ats[int(k * (len(ats) - 1))] for k in (.1, .5, .9)] if md == 'calm' and ats else ats[len(ats) // 2:][:1]) if len(ats) != 1 else ats:
                sb, sv = short(bed, at), short(pv, at) + vg; print(f'  {fmt(at):>8s}  {md:<7s} bed {sb:6.1f}   voice {sv:6.1f}   bed is {sv - sb:.1f} LU under')
        at = meta['voiceEnd'] - 1; print(f'  {fmt(at):>8s}  end card (no voice) bed {short(bed, at):6.1f}')
        dur = os.path.getsize(out) / (SR * 4); os.replace(out, MIXOUT); os.chmod(MIXOUT, 0o644)
    return I, tp, dur, count


def fmt(t): return f'{int(t // 60)}:{t % 60:05.2f}'


def main():
    ap = argparse.ArgumentParser(description='Tirumala film: timelines, captions, sound mix')
    ap.add_argument('--seg', nargs='+', metavar='NN', help='segment numbers (01..10); without it, all ten')
    ap.add_argument('--captions', action='store_true', help='also write research/tirumala/captions_te.srt')
    ap.add_argument('--mix', action='store_true', help='also write public/tirumala/mix.wav')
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
    if failed and not (a.captions or a.mix): sys.exit(1)
    if not a.quiet and not a.seg:
        print(f'total {meta["total"]:.2f} s ({meta["total"] / 60:.2f} min), {meta["len"]} frames')
        for c in meta['chapters']: print(f'  {int(c["s"] // 60)}:{int(c["s"] % 60):02d}  {c["title"]}')
    if a.captions:
        n, report = captions(al, os.path.join(HERE, 'captions_te.srt'))
        print(report); print(f'captions {n} -> research/tirumala/captions_te.srt')
    if a.mix:
        for seg in ids:                              # segments not built in this run (or broken now): their last good timeline
            path = os.path.join(TLDIR, f's{seg}.json')
            if seg not in tls and os.path.exists(path): tls[seg] = json.load(open(path, encoding='utf8'))
        I, tp, dur, count = mix(al, meta, tls)
        print(f'mix -> public/tirumala/mix.wav  {I:.1f} LUFS  true peak {tp:.1f} dB  {dur:.2f} s (film {meta["total"]:.2f} s)  effects: {count or "none asked for"}')
    if failed: sys.exit(1)


if __name__ == '__main__':
    main()
