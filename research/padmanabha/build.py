"""ఆరో తలుపు (Padmanabhaswamy Vault B, Telugu): beat timeline + sound mix.

  python research/padmanabha/build.py <narration.wav> <align_words.json>
      ->  src/episodes/padmanabha/timeline.json,  public/padmanabha/mix.wav,  research/padmanabha/captions_te.srt

align_words.json: every script word with its start and end in the narration (forced alignment of NARRATION.txt to the WAV).
Each beat starts on a paragraph of the script (or on a phrase inside one); each cue is a phrase inside the beat.
Music: an original tanpura-style drone made here in code. Effects: library/sfx.
"""
import glob, json, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SR = 48000; FPS = 30
LEAD, OUTRO = 0.7, 6.5     # silence before the first word; end card after the last
HOLDS = {42: 2.6}           # seconds of held silence before this paragraph (the answer is left on screen for a moment)
rng = np.random.default_rng(7)

# (paragraph index, scene, {cue: phrase}, optional phrase the beat starts on)
B = [
 (0, 'hook', dict(never='ఎప్పుడూ తెరవలేదని', naga='నాగబంధం ఉందని', garuda='గరుడ మంత్రం', sea='సముద్రం ఊరిని')),
 (1, 'hookDates', dict(seven='ఏడు తేదీలు', y1990='పంతొమ్మిది వందల తొంభైలో', y2002='రెండు వేల రెండులో')),
 (2, 'question', {}),
 (3, 'method', dict(sc='సుప్రీంకోర్టు తీర్పు', book='పంతొమ్మిది వందల ముప్పై మూడులో', audit='ఆడిట్ మీద', these='ఇవే మా ఆధారాలు', rec='ఏది పత్రాల్లో ఉంది', bel='ఏది నమ్మకం', unk='ఏది ఇప్పటికీ', respect='నమ్మకాన్ని నమ్మకంగానే')),
 (4, 'ch', {}),
 (5, 'temple', dict(desam='నూట ఎనిమిది', inscr='అతి పాత శాసనం')),
 (6, 'idol', dict(len='విగ్రహం పొడవు', d1='మొదటి ద్వారంలో', d2='రెండో ద్వారంలో', d3='మూడో ద్వారంలో')),
 (7, 'katu', dict(katu='కటు శర్కర యోగం', eight='ఎనిమిది సహజ', sal='పన్నెండు వేల ఎనిమిది')),
 (8, 'dedication', dict(date='పదిహేడు వందల యాభై', king='మార్తాండ వర్మ', name='త్రిప్పడిదానం', owner='రాజ్యానికి యజమాని', dasa='పద్మనాభదాసులు', remember='ఈ మాట గుర్తుపెట్టుకోండి')),
 (9, 'chest', dict(slot='చిన్న రంధ్రం', lower='నేలమాళిగల్లోకి దించేవారని')),
 (10, 'plan', dict(kallara='కల్లరలు అంటారు', six='వాటి సంఖ్య ఆరు', names='ఎ నుంచి ఎఫ్', cd='సి, డి గదుల్లో', ef='ఇ, ఎఫ్ గదులు', ab='ఎ, బి గదులు', b='ఆరో తలుపు అని', story='మన కథ అంతా')),
 (11, 'ch', {}),
 (12, 'hatch', dict(only='ఒకే ఒక పాత ఆధారం', name='ఎమిలీ హ్యాచ్', year='పంతొమ్మిది వందల ముప్పై మూడులో')),
 (13, 'torches', dict(ago='సుమారు ఇరవై ఐదేళ్ల', torch='కాగడాలు పట్టుకుని', cobra='నాగుపాములు కనిపించాయి', ran='పరుగెత్తారు', gods='దేవతలే')),
 (14, 'nextLine', dict(next='ఆ తర్వాతి వాక్యం')),
 (15, 'reopened', dict(again='మళ్లీ తెరిచారు', light='కరెంటు దీపాలు', fan='ఫ్యాన్లు పెట్టారు', out='క్షేమంగా బయటికి')),
 (16, 'twoThings', dict(one='ఆమె ఎక్కడా', only='నేలమాళిగలు అని మాత్రమే', touch='కథకు అందం తెచ్చే', so='అంటే పాముల కథకు')),
 (17, 'hindu', dict(hindu='ది హిందూ')),
 (18, 'y1931', dict(date='డిసెంబర్ ఆరు', ten='ఉదయం పది', amb='అంబులెన్స్‌ను', rust='తుప్పు పట్టిన', broke='తలుపులు పగలగొట్టారు', flood='ఫ్లడ్ లైట్లు', chests='నాలుగు ఇత్తడి', bin='గాదె లాంటి', pots='మూడు వందలకు', box='ఆరు అరల', shut='మధ్యాహ్నం మూడున్నరకు')),
 (19, 'names', dict(n1='మహాభారత కోణత్తు', n2='భరతకోణ్ కల్లర', close='పేర్లు దగ్గరగా', but='కానీ ఆ రోజు', so='అందుకే మేమూ')),
 (20, 'ch', {}),
 (21, 'petition', dict(y2009='రెండు వేల తొమ్మిదిలో', hc='కేరళ హైకోర్టులో', jan='రెండు వేల పదకొండు జనవరిలో', museum='మ్యూజియంలో', sc='సుప్రీంకోర్టుకు చేరింది')),
 (22, 'order2011', dict(date='మే రెండున', list='వివరమైన జాబితా', small='చిన్న మాట', quote='ఎ, బి గదులను వందేళ్లకు', no='తెరవలేదు అని కోర్టు', said='అలా చెబుతున్నారు అని')),
 (23, 'lakh', dict(june='జూన్ ఇరవై ఏడున', a='ఎ గది తెరిచారు', news='ఒకటే వార్త', lakh='లక్ష కోట్ల రూపాయల')),
 (24, 'noValue', dict(no='అధికారిక విలువ', est='అనధికారిక అంచనా', aff='ప్రమాణ పత్రంలో', know='జాబితా ఉద్దేశం', need='విలువ కట్టాల్సిన')),
 (25, 'inventory', dict(full='పూర్తి జాబితాను', idol='నాలుగడుగుల బంగారు', chain='పద్దెనిమిది అడుగుల బంగారు', press='పత్రికా కథనాల్లో', rec='కోర్టు రికార్డులో', id='గుర్తింపు సంఖ్య', d3='త్రీడీ చిత్రం')),
 (26, 'attempt', dict(tried='ప్రయత్నం జరిగింది', one='ఒక కథనం ప్రకారం', three='మూడు తాళాలున్న', grill='ఇనుప గ్రిల్', two='రెండు తాళాలు తీశారు', third='మూడోది తెరుచుకోలేదు', other='ఇంకో కథనం', leg='కాలికి గాయమైందని', nodoc='అధికారిక పత్రం మాకు దొరకలేదు')),
 (27, 'locks', dict(every='ప్రతి కథనంలోనూ', nokey='తాళం చెవి రంధ్రం', none='ఏ కథనంలోనూ లేదు')),
 (28, 'july', dict(said='భద్రతా ఏర్పాట్లు')),
 (29, 'sundar', dict(died='కన్నుమూశారు', curse='ఇది శాపమేనా', age='డెబ్బై ఏళ్లు', natural='మరణం సహజమైనదేనని')),
 (30, 'ch', {}),
 (31, 'amicus', dict(name='గోపాల్ సుబ్రమణియం', amicus='అమికస్ క్యూరీ', y2014='రెండు వేల పద్నాలుగులో', audit='ప్రత్యేక ఆడిట్', more='ఒకటి కంటే ఎక్కువసార్లు')),
 (32, 'rai', dict(name='వినోద్ రాయ్')),
 (33, 'dna', dict(quoted='యథాతథంగా ప్రచురించింది|ఉటంకించింది')),
 (34, 'dates', dict(y1990='పంతొమ్మిది వందల తొంభైలో', d1='జూన్ ఎనిమిది', d2='జూలై తొమ్మిది', y2002='రెండు వేల రెండులో', d3='మార్చి తొమ్మిది', d4='ఏప్రిల్ పదిహేడు', d5='ఏప్రిల్ ఇరవై ఏడు', d6='డిసెంబర్ పదహారు', d7='డిసెంబర్ ఇరవై ఒకటి', silver='వెండి కడ్డీలను', gold='బంగారు పాత్రలను', again='తర్వాత మళ్లీ')),
 (35, 'mahazar', dict(mud='ముదల్‌పడి', books='మహజరు పుస్తకాలు', own='ఆలయం సొంత రికార్డులు')),
 (36, 'admit', dict(one='ఒకటి, ఆ ఆడిట్', read='మేము చదివింది', two='రెండు, ఇదే నివేదిక', three='మూడుసార్లు', six='ఆరుసార్లు', seven='ఏడు అంటోంది', so='అందుకే మేము')),
 (37, 'family', dict(notdeny='కాదనలేదు', y2017='రెండు వేల పదిహేడులో', ante='ముందుగది మాత్రమే', main='ప్రధాన గదిని', proof='ఆలయ పత్రాలే')),
 (38, 'verdict', dict(side='పక్కపక్కన', part='కొంత భాగం', dec='రెండు వేల రెండు డిసెంబర్', audit='ఆడిట్ చెప్పిన', fam='కుటుంబం కూడా', q='ఎవరైనా వెళ్లారా', yes='వెళ్లారని చెప్పే', no='వెళ్లలేదని చెప్పే', so='అంటే ఎప్పుడూ తెరవలేదని', first='మొదటి తలుపు కాదు', inner='ఇంకో తలుపు')),
 (42, 'audit2', dict(pots='బంగారు కుండల లెక్కలో', fam='కుటుంబం దాన్ని ఒప్పుకోలేదు', nums='కుండల మీద రాసిన', sc='రెండు వేల ఇరవైలో', no='నిర్ధారణ ఏదీ చేయలేదు', we='కాబట్టి మేమూ')),
 (43, 'ch', {}),
 (44, 'reason', dict(sacred='రహస్యమైన, పవిత్రమైన', astro='జ్యోతిష ప్రశ్నలో', energy='శక్తి ప్రవాహం', tantri='తంత్రి తెరవమంటే', against='పూర్తిగా వ్యతిరేకం', name='అశ్వతి తిరునాళ్')),
 (45, 'legends', dict(naga='నాగబంధం', garuda='గరుడ మంత్రం', sea='సముద్రం. వీటి', none='ఏ శాసనమూ', grantha='ఏ గ్రంథమూ', witness='ఏ సాక్షీ', seastory='సముద్రం కథ', unnamed='పేరు చెప్పని', mal='మలయాళంలో', belief='నమ్మకాలుగానే')),
 (46, 'respect', dict(need='చరిత్రగా మార్చాల్సిన')),
 (47, 'judgment', dict(date='జూలై పదమూడు', nine='తొమ్మిదేళ్ల తర్వాత', judges='యూయూ లలిత్')),
 (48, 'shebait', dict(family='రాజ కుటుంబానిదే', sheb='షెబైత్ హక్కు', two='రెండు కమిటీలను', adm='పాలనా కమిటీ', adv='సలహా కమిటీ')),
 (49, 'both', dict(dont='తెరవద్దని చెప్పింది', do='తెరవమని చెప్పింది', wrong='రెండూ సరికాదు')),
 (50, 'sentence', dict(quote='ఈ విషయాన్ని కమిటీల')),
 (51, 'neither', dict(yes='అవునూ అనలేదు', no='కాదూ అనలేదు', comm='నిర్ణయం కమిటీలది', tantri='ప్రధాన తంత్రి')),
 (52, 'ch', {}),
 (53, 'meeting', dict(date='ఆగస్టు ఏడు', joint='ఉమ్మడి సమావేశం', nair='వేలప్పన్ నాయర్', propose='ప్రతిపాదించారు', silent='స్పందించలేదని', tantri='తంత్రి అభిప్రాయం', absent='సమావేశంలో లేరు')),
 (54, 'status', dict(asof='డిసెంబర్ చివరి నాటికి', reply='తంత్రి జవాబు', date='తెరిచే తేదీ', closed='గది మూసే ఉంది')),
 (55, 'whose', dict(fam='రాజ కుటుంబానిదా', gov='ప్రభుత్వానిదా')),
 (56, 'affidavit', dict(state='రాష్ట్ర ప్రభుత్వం సుప్రీంకోర్టుకు', trustee='ఆలయ ధర్మకర్త', same='ఒకే మాట', god='ఈ వస్తువులు దేవుడివి', noright='ఎలాంటి హక్కూ')),
 (57, 'legal', dict(person='న్యాయ వ్యక్తి', name='ఆయన పేరు మీదే', sheb='షెబైత్ మాత్రమే', pay='పారితోషికం')),
 (58, 'callback', dict(remember='గుర్తుందా', owner='రాజ్యం స్వామిది', later='రెండు వందల డెబ్బై', same='అదే మాట')),
 (59, 'ch', {}),
 (60, 'repair', dict(repair='మరమ్మతు పనులు', trad='సంప్రదాయ పద్ధతిలోనే', hc='కేరళ హైకోర్టు', five='ఐదుగురు శిల్పుల')),
 (61, 'ghee', dict(date='డిసెంబర్ ఇరవై రెండు', five='ఐదు కిలోల', total='ఇరవై కిలోలు')),
 (62, 'contrast', dict(lakh='లక్ష కోట్ల', ghee='ఇరవై కిలోల నెయ్యి', hands='ఐదుగురు శిల్పుల చేతులు')),
 (63, 'nammalvar', dict(name='నమ్మాళ్వార్', ten='పాశుర దశకం', seventh='ఏడో పాశురం', sweep='వాకిలిని ఊడ్చి', sins='ఎంతటి పాపాలైనా')),
 (64, 'seva', dict(seva='వాకిలి ఊడ్వమని|వాకిలి ఊడ్చడం')),
 (65, 'close', dict(decide='తంత్రి, కమిటీలు', but='కానీ ఇకపై', which='ఏ తలుపు అని')),
 (66, 'sources', dict(link='డిస్క్రిప్షన్‌లో', wrong='ఎక్కడైనా తప్పు', fix='సరిచేస్తాం')),
 (67, 'om', {}),
]
# chapter that starts at the beat on this paragraph -> title (also the YouTube chapters)
CHAPTERS = [
 (0, 'ఆరో తలుపు'), (4, 'ఈ సంపద ఎక్కడిది?'), (11, 'నాగుపాముల కథ ఎక్కడిది?'), (17, '1931: తెరిచిన రోజు'), (20, 'కోర్టుకు చేరిన కథ'),
 (26, 'బి గది దగ్గర ఏం జరిగింది?'), (30, 'ఆ ఏడు తేదీలు'), (38, 'మరి ఏ తలుపు?'), (43, 'ఎందుకు తెరవరు?'), (47, 'సుప్రీంకోర్టు తుది తీర్పు'),
 (52, '2025: మళ్లీ వార్తల్లోకి'), (55, 'ఈ సంపద ఎవరిది?'), (59, 'ఆలయం నుంచి తాజా వార్త'), (63, 'వాకిలి ఊడ్చే సేవ'),
]

norm = lambda w: re.sub(r'[^\u0C00-\u0C7F]', '', w.replace('\u200c', ''))


def load(path, ch=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x.reshape(-1, ch) if ch > 1 else x


def lufs(path):
    out = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])


def write(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-c:a', 'pcm_s24le', path], input=x.astype(np.float32).tobytes(), check=True)


# ---------------------------------------------------------------- timeline
def timeline(al):
    words = [w for w in al['words'] if w['s'] is not None and norm(w['w'])]
    first = {}                                   # paragraph -> index of its first word
    for i, w in enumerate(words): w['n'] = norm(w['w']); first.setdefault(w['p'], i)
    # held silences: cut the narration in the gap before a paragraph and push everything after it later
    cuts = []; shift = 0.0
    for p in sorted(HOLDS):
        i = first[p]; cuts.append((round((words[i - 1]['e'] + words[i]['s']) / 2, 3), HOLDS[p]))
    for w in words:
        sh = sum(h for c, h in cuts if w['s'] >= c); w['s'] = round(w['s'] + sh, 3); w['e'] = round(w['e'] + sh, 3)
    dur = al['dur'] + sum(HOLDS.values())

    def find(phrase, a, b):
        for alt in phrase.split('|'):
            ph = [norm(x) for x in alt.split() if norm(x)]
            for i in range(a, b - len(ph) + 1):
                if all(words[i + j]['n'] == ph[j] for j in range(len(ph))): return i
        raise SystemExit(f'cue not found: "{phrase}" in words {a}..{b}: ' + ' '.join(w['w'] for w in words[a:min(b, a + 40)]))

    starts = []
    for b in B:
        i = first[b[0]]
        if len(b) > 3: i = find(b[3], first[b[0]], first.get(b[0] + 1, len(words)))
        starts.append(i)
    beats = []
    for k, b in enumerate(B):
        a = starts[k]; z = starts[k + 1] if k + 1 < len(B) else len(words)
        s = 0.0 if k == 0 else round(LEAD + words[a]['s'] - 0.22, 3)
        cues = {}; at = a
        for name, ph in b[2].items():           # cues are listed in spoken order
            at = find(ph, at, z); cues[name] = round(LEAD + words[at]['s'] - 0.08, 3)
        beats.append(dict(scene=b[1], p=b[0], s=s, cues=cues, last=round(LEAD + words[z - 1]['e'], 3)))
    total = round(LEAD + dur + OUTRO, 3)
    for k, bt in enumerate(beats): bt['e'] = beats[k + 1]['s'] if k + 1 < len(beats) else total
    ch = -1; chs = []
    for k, bt in enumerate(beats):
        for n, (p, title) in enumerate(CHAPTERS):
            if p == bt['p']: ch = n; chs.append(dict(n=n, title=title, s=bt['s'], beat=k))
        bt['ch'] = ch
    assert len(chs) == len(CHAPTERS)
    return dict(total=total, len=int(round(total * FPS)), audio='padmanabha/mix.wav', lead=LEAD, voiceEnd=round(LEAD + dur, 3), cuts=cuts, beats=beats, chapters=chs), words


NUMW = re.compile('^(ఒక|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది|పది|పద|పన్నె|పదకొ|పంతొ|ఇరవై|ముప్పై|నలభై|యాభై|అరవై|డెబ్బై|ఎనభై|తొంభై|వంద|వేల|వేయి|లక్ష|కోట్ల)')
# Captions only. FIXES: a word the aligned script has but the narrator does not say.
FIXES = [('రెండు వేల పదిహేడులో ఒక పత్రికతో', 'రెండు వేల పదిహేడులో పత్రికతో')]
BREAKS = {   # sentence opening -> the words each later caption starts on
 'కానీ ఆలయం సొంత': ['ఏడు తేదీలు'],
 'కేరళ రాజధాని': ['ఈ ఆలయం'],
 'ఇక్కడ దొరికిన అతి': ['పదకొండు వందల', 'పంతొమ్మిది వందల'],
 'కటు శర్కర యోగం': ['ఎనిమిది సహజ'],
 'దాని లోపల పన్నెండు': ['సుప్రీంకోర్టుకు అందిన'],
 'ఈ ఆలయ చరిత్రలో': ['పదిహేడు వందల'],
 'ట్రావెన్‌కోర్ రాజు మార్తాండ': ['దానపత్రం రాసి'],
 'మేము వెతికినంతలో': ['ఒకే ఒక'],
 'పాముల సంగతిని': ['కథకు అందం'],
 'ఆ నాటి పత్రికా': ['ది హిందూ'],
 'ఉదయం పది గంటల': ['మహారాజా చిత్తిర'],
 'తర్వాత వచ్చిన ఆడిట్': ['బి గదిని'],
 'కానీ ఆ రోజు': ['ఆ వార్తలు'],
 'ఎ నుంచి ఎఫ్': ['వస్తువులన్నింటికీ వివరమైన'],
 'బి గదిని ఒకటి': ['ఆ నివేదికలో'],
 'ఆ ఆడిట్ చేసింది': ['దేశ మాజీ'],
 'రెండు వేల పదిహేను మార్చిలో': ['ఆ ఆడిట్'],
 'జ్యోతిష ప్రశ్నలో': ['ఒక ప్రత్యేకమైన'],
 'ఆచారాలకు సంబంధించిన': ['ప్రధాన తంత్రి'],
 'రాష్ట్ర ప్రభుత్వ ప్రతినిధి': ['బి గది'],
 'ఆ మరమ్మతు కోసం': ['ఐదు కిలోల'],
 'లక్ష కోట్ల నిధి ఉందని': ['ఇప్పుడు కావలసింది', 'ఐదుగురు శిల్పుల'],
 'అనంతుడి మీద': ['ఆలయ వాకిలిని', 'ఎంతటి పాపాలైనా'],
 'ఆ లోపలి తలుపు': ['తంత్రి, కమిటీలు'],
}
DIGITS = [   # captions only: years, dates and large counts as digits (longest phrase first)
 ('పంతొమ్మిది వందల ముప్పై ఒకటి, డిసెంబర్ ఆరు,', '1931 డిసెంబర్ 6,'),
 ('రెండు వేల ఇరవై ఆరు, డిసెంబర్ ఇరవై రెండు.', '2026 డిసెంబర్ 22.'),
 ('రెండు వేల ఇరవై ఐదు, ఆగస్టు ఏడు.', '2025 ఆగస్టు 7.'),
 ('రెండు వేల ఇరవై, జూలై పదమూడు.', '2020 జూలై 13.'),
 ('రెండు వేల పదకొండు మే రెండున', '2011 మే 2న'),
 ('పంతొమ్మిది వందల ముప్పై మూడులో', '1933లో'),
 ('పంతొమ్మిది వందల ముప్పై మూడు నాటి', '1933 నాటి'),
 ('పంతొమ్మిది వందల తొంభైలో', '1990లో'),
 ('పదకొండు వందల అరవై ఐదు నాటిదని', '1165 నాటిదని'),
 ('పదిహేడు వందల యాభై జనవరిలో', '1750 జనవరిలో'),
 ('పదిహేడు వందల యాభైలో', '1750లో'),
 ('రెండు వేల ఇరవై ఆరు డిసెంబర్', '2026 డిసెంబర్'),
 ('రెండు వేల ఇరవై ఐదు నవంబర్‌లో', '2025 నవంబర్‌లో'),
 ('రెండు వేల పదకొండు జనవరిలో', '2011 జనవరిలో'),
 ('రెండు వేల పదకొండు జూలైలో', '2011 జూలైలో'),
 ('రెండు వేల పదిహేను మార్చిలో', '2015 మార్చిలో'),
 ('రెండు వేల రెండు డిసెంబర్', '2002 డిసెంబర్'),
 ('రెండు వేల పదకొండులో', '2011లో'),
 ('రెండు వేల పద్నాలుగులో', '2014లో'),
 ('రెండు వేల పదిహేడులో', '2017లో'),
 ('రెండు వేల తొమ్మిదిలో', '2009లో'),
 ('రెండు వేల ఇరవైలో', '2020లో'),
 ('రెండు వేల రెండులో', '2002లో'),
 ('జూన్ ఇరవై ఏడున', 'జూన్ 27న'),
 ('అదే నెల పదిహేడున', 'అదే నెల 17న'),
 ('జూన్ ఎనిమిది.', 'జూన్ 8.'), ('జూలై తొమ్మిది.', 'జూలై 9.'), ('మార్చి తొమ్మిది.', 'మార్చి 9.'),
 ('ఏప్రిల్ పదిహేడు.', 'ఏప్రిల్ 17.'), ('ఏప్రిల్ ఇరవై ఏడు.', 'ఏప్రిల్ 27.'),
 ('డిసెంబర్ పదహారు.', 'డిసెంబర్ 16.'), ('డిసెంబర్ ఇరవై ఒకటి.', 'డిసెంబర్ 21.'),
 ('పన్నెండు వేల ఎనిమిది సాలగ్రామాలు', '12,008 సాలగ్రామాలు'),
 ('నూట ఎనిమిది దివ్యదేశాల్లో', '108 దివ్యదేశాల్లో'),
 ('పద్దెనిమిది అడుగుల', '18 అడుగుల'),
 ('మూడు వందలకు పైగా', '300కు పైగా'),
 ('రెండు వందల డెబ్బై ఏళ్ల', '270 ఏళ్ల'),
 ('డెబ్బై ఏళ్లు', '70 ఏళ్లు'),
 ('ఇరవై కిలోల', '20 కిలోల'),
 ('ఐదు కిలోల', '5 కిలోల'),
]
def srt(al, words, path):
    """One caption per sentence, timed from the aligned words. A long sentence is split at the comma nearest
    its middle (or at the middle word), never leaving a piece under three words and never inside a number."""
    def ts(t):
        t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
        return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}'
    def split(ws):
        if len(ws) <= 9 and sum(len(w['w']) + 1 for w in ws) <= 78 or len(ws) < 6: return [ws]
        mid = len(ws) / 2
        cand = [i for i in range(3, len(ws) - 2)]
        ok = [i for i in cand if not (NUMW.match(ws[i - 1]['w']) and NUMW.match(ws[i]['w']))] or cand
        commas = [i for i in ok if ws[i - 1]['w'][-1] in ',;:' and abs(i - mid) <= len(ws) * 0.3]
        # "… అని <name> అన్నారు": keep the attribution together by breaking before అని when it is near the end
        ani = [i for i in ok if ws[i]['w'] == 'అని' and len(ws) - i <= 6]
        i = min(commas or ani or ok, key=lambda i: abs(i - mid))
        return split(ws[:i]) + split(ws[i:])
    sents = []; cur = []
    for w in words:
        if cur and w['p'] != cur[-1]['p']: sents.append(cur); cur = []
        cur.append(w)
        if w['w'][-1] in '.?!': sents.append(cur); cur = []
    if cur: sents.append(cur)
    def cut(ws):   # hand-set breaks for sentences where the middle falls inside a name, a number or a phrase
        text = ' '.join(w['w'] for w in ws)
        for start, marks in BREAKS.items():
            if text.startswith(start + ' '):
                at = [0]
                for m in marks:
                    k = len(m.split())
                    at.append(next(i for i in range(at[-1] + 1, len(ws)) if ' '.join(w['w'] for w in ws[i:i + k]) == m))
                return [ws[a:b] for a, b in zip(at, at[1:] + [len(ws)])]
        return split(ws)
    def show(text):
        for a, b in FIXES + DIGITS: text = text.replace(a, b)
        return text
    caps = [(LEAD + c[0]['s'], LEAD + c[-1]['e'], show(' '.join(w['w'] for w in c))) for s in sents for c in cut(s)]
    with open(path, 'w', encoding='utf8') as f:
        for n, (a, b, text) in enumerate(caps):
            nxt = caps[n + 1][0] if n + 1 < len(caps) else b + 1
            f.write(f'{n + 1}\n{ts(a - 0.05)} --> {ts(min(max(b + 0.25, a + 0.9, a + len(text) / 17), nxt - 0.09))}\n{text}\n\n')
    return len(caps)


# ---------------------------------------------------------------- sound
def T(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def env(n, a, r, shape=2.0):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    e[na:] = (1 - np.linspace(0, 1, n - na)) ** shape
    return e
def smooth(x, n):
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.full(n // 2, x[-1])]))
    return (c[n:n + len(x)] - c[:len(x)]) / n

def pluck(f0, d=5.0):
    """one tanpura string: rich harmonics, the bright band climbing as it rings."""
    t = T(d); out = np.zeros_like(t)
    for n in range(1, 26):
        centre = 4 + 13 * (1 - np.exp(-t * 0.8))
        a = (1 / n ** 0.75) * (0.35 + np.exp(-((n - centre) ** 2) / 10))
        out += a * np.sin(2 * np.pi * f0 * n * t + n) * np.exp(-t * (0.45 + n * 0.03))
    return nrm(lp(out, 4200)) * env(len(t), 0.012, d, 1.1)

def bell(f0, d=7.0):
    """a small temple bell: inharmonic partials in detuned pairs, so it beats as it fades."""
    t = T(d); out = np.zeros_like(t)
    for ratio, amp, dec in ((0.5, 0.4, 0.45), (1, 1, 0.7), (2.0, 0.5, 1.1), (2.76, 0.35, 1.5), (5.4, 0.16, 2.4)):
        for det in (-0.5, 0.5): out += amp * np.sin(2 * np.pi * (f0 * ratio + det) * t) * np.exp(-t * dec)
    return nrm(out)

def sfx(name):
    m = sorted(glob.glob(os.path.join(ROOT, 'library', 'sfx', name + '-*.mp3')))
    return nrm(load(m[0])) if m else None


def mix(wav, tl, out):
    v = load(wav); N = int(tl['total'] * SR)
    voice = np.zeros(N); o = int(tl['lead'] * SR); a = 0
    for c, h in list(tl['cuts']) + [(len(v) / SR, 0.0)]:      # copy piece by piece, leaving each hold silent
        b = min(len(v), int(c * SR)); seg = v[a:b].copy(); k = int(0.01 * SR)
        if a: seg[:k] *= np.linspace(0, 1, k)
        if b < len(v): seg[-k:] *= np.linspace(1, 0, k)
        voice[o:o + len(seg)] = seg; o += len(seg) + int(h * SR); a = b
    # --- music: tanpura in D (Sa = 146.8 Hz), a low breathing pad, and a warm high pad that opens for the answer and the close
    D = 146.83
    strings = {'Pa': pluck(D * 0.75), 'Sa1': pluck(D), 'Sa2': pluck(D * 1.003), 'Sa': pluck(D / 2)}
    tan = np.zeros((N + 12 * SR, 2)); cyc, f = 5.2, 0.0
    while f < N / SR:
        for j, (s, pan) in enumerate((('Pa', -0.3), ('Sa1', 0.1), ('Sa2', 0.3), ('Sa', -0.1))):
            a = max(0, int((f + j * cyc / 4 + rng.uniform(-0.02, 0.02)) * SR)); x = strings[s] * rng.uniform(0.85, 1.0)
            l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); n = min(len(x), len(tan) - a)
            if n > 0: tan[a:a + n, 0] += x[:n] * l; tan[a:a + n, 1] += x[:n] * r
        f += cyc
    tan = tan[:N]; t = np.arange(N) / SR
    pad = (np.sin(2 * np.pi * D / 2 * t) * 0.6 + np.sin(2 * np.pi * D * 0.75 * t) * 0.25 + np.sin(2 * np.pi * D * t) * 0.25) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.05 * t))
    warm = lp(sum(np.sin(2 * np.pi * D * 2 * r * t + k) for k, r in enumerate((1, 5 / 4, 3 / 2, 2))) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * t)), 2200)
    # levels per beat: (tanpura, low pad, warm pad)
    LV = {'hook': (.5, .7, 0), 'hookDates': (.3, .9, 0), 'question': (.2, 1, .2), 'dates': (.25, .9, 0), 'verdict': (.45, .6, .55),
          'respect': (.6, .4, .6), 'sentence': (.4, .6, .5), 'callback': (.6, .4, .7), 'contrast': (.6, .4, .7), 'nammalvar': (.7, .3, .8),
          'seva': (.7, .3, .9), 'close': (.6, .4, .9), 'sources': (.6, .4, .9), 'om': (.7, .4, 1.0), 'ch': (.8, .5, .4)}
    lv = np.zeros((N, 3))
    for bt in tl['beats']:
        a, b = int(bt['s'] * SR), int(bt['e'] * SR); lv[a:b] = LV.get(bt['scene'], (.7, .55, .12))
    for c in range(3): lv[:, c] = smooth(lv[:, c], 3 * SR)
    music = tan * lv[:, :1] * 0.5 + np.stack([pad, pad], 1) * lv[:, 1:2] * 0.35 + np.stack([warm, np.roll(warm, 1200)], 1) * lv[:, 2:3] * 0.07
    fi, fo = int(2.5 * SR), int(5.0 * SR)
    music[:fi] *= np.linspace(0, 1, fi)[:, None]; music[-fo:] *= (np.linspace(1, 0, fo) ** 1.5)[:, None]
    # --- effects: a bell on each chapter, soft paper and stamp sounds on the document moments
    fx = np.zeros((N + 10 * SR, 2))
    def put(at, snd, g, pan=0.0):
        if snd is None: return
        a = int(at * SR); n = min(len(snd), len(fx) - a); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        fx[a:a + n, 0] += snd[:n] * g * l; fx[a:a + n, 1] += snd[:n] * g * r
    bl = bell(D * 4); bh = bell(D * 6, 5.0); paper = sfx('paper_land'); stamp = sfx('stamp'); swoosh = sfx('swoosh'); tick = sfx('counter_tick'); scribble = sfx('select_draw')
    for c in tl['chapters'][1:]: put(c['s'] + 0.05, bl, 0.16, -0.1)
    cue = {(k, n): tt for k, bt in enumerate(tl['beats']) for n, tt in bt['cues'].items()}
    by = {}
    for k, bt in enumerate(tl['beats']): by.setdefault(bt['scene'], []).append((k, bt))
    def at(scene, name=None, i=0):
        k, bt = by[scene][i]; return bt['s'] if name is None else bt['cues'][name]
    put(at('hookDates') + 0.1, paper, 0.30, 0.3)
    put(at('question') + 0.05, bl, 0.2)
    for n in ('d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'): put(at('dates', n), tick, 0.22, 0.2)
    put(at('dates') + 0.1, paper, 0.28, 0.2)
    for sc, n in (('noValue', 'no'), ('attempt', 'nodoc'), ('verdict', 'no'), ('both', 'wrong'), ('status', 'closed')): put(at(sc, n) + 0.25, stamp, 0.30, 0.1)
    for sc in ('order2011', 'sentence', 'affidavit', 'family', 'verdict'): put(at(sc) + 0.1, paper, 0.22, -0.2)
    put(at('verdict', 'inner'), bh, 0.14); put(at('seva'), bh, 0.12); put(at('om') + 0.2, bl, 0.2)
    fx = fx[:N]
    # --- master: voice to -16 LUFS, bed about 15 LU under it and ducked a little more while he speaks
    tmp = os.path.join(os.path.dirname(out), '_tmp'); os.makedirs(tmp, exist_ok=True)
    pv, pm, pf = (os.path.join(tmp, n) for n in ('voice.wav', 'music.wav', 'fx.wav'))
    write(pv, np.stack([voice, voice], 1)); write(pm, music); write(pf, fx)
    vg = -16.0 - lufs(pv); mg = -31.0 - lufs(pm)
    graph = (f'[0:a]highpass=f=70,volume={vg:.2f}dB,asplit=2[v][key];[1:a]volume={mg:.2f}dB[mus];'
             f'[mus][key]sidechaincompress=threshold=0.02:ratio=2.5:attack=80:release=700:makeup=1[duck];'
             f'[2:a]volume=-9dB[fx];[v][duck][fx]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample={SR}[m]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pv, '-i', pm, '-i', pf, '-filter_complex', graph, '-map', '[m]', '-c:a', 'pcm_s16le', out], check=True)
    for p in (pv, pm, pf): os.remove(p)
    os.rmdir(tmp)
    return lufs(out)


if __name__ == '__main__':
    wav, alp = sys.argv[1], sys.argv[2]
    al = json.load(open(alp, encoding='utf8'))
    al['dur'] = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    tl, words = timeline(al)
    os.makedirs(os.path.join(ROOT, 'src', 'episodes', 'padmanabha'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'public', 'padmanabha'), exist_ok=True)
    json.dump(tl, open(os.path.join(ROOT, 'src', 'episodes', 'padmanabha', 'timeline.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    n = srt(al, words, os.path.join(HERE, 'captions_te.srt'))
    print(f"beats {len(tl['beats'])}  chapters {len(tl['chapters'])}  captions {n}  total {tl['total']:.1f}s ({tl['total'] / 60:.2f} min)")
    for c in tl['chapters']: print(f"  {int(c['s'] // 60)}:{int(c['s'] % 60):02d}  {c['title']}")
    if '--no-mix' not in sys.argv:
        print('mix', round(mix(wav, tl, os.path.join(ROOT, 'public', 'padmanabha', 'mix.wav')), 1), 'LUFS')
