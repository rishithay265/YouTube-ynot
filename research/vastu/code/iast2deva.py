"""Mechanical IAST -> Devanagari transliteration of the verses quoted in the
paper.  The GRETIL e-text of the Brhatsamhita and of the Agnipurana is in IAST
only; the Devanagari printed in the paper is produced by this script from the
GRETIL strings (no editing of the readings).  GRETIL's compound marks (^) are
removed and the avagraha (+) is rendered as S.

Run:  python3 iast2deva.py       (prints the quoted verses in both scripts)
"""
VOW = {"a": ("अ", ""), "ā": ("आ", "ा"), "i": ("इ", "ि"), "ī": ("ई", "ी"), "u": ("उ", "ु"),
       "ū": ("ऊ", "ू"), "ṛ": ("ऋ", "ृ"), "ṝ": ("ॠ", "ॄ"), "ḷ": ("ऌ", "ॢ"), "e": ("ए", "े"),
       "ai": ("ऐ", "ै"), "o": ("ओ", "ो"), "au": ("औ", "ौ")}
CON = {"kh": "ख", "gh": "घ", "ch": "छ", "jh": "झ", "ṭh": "ठ", "ḍh": "ढ", "th": "थ", "dh": "ध",
       "ph": "फ", "bh": "भ", "k": "क", "g": "ग", "ṅ": "ङ", "c": "च", "j": "ज", "ñ": "ञ",
       "ṭ": "ट", "ḍ": "ड", "ṇ": "ण", "t": "त", "d": "द", "n": "न", "p": "प", "b": "ब",
       "m": "म", "y": "य", "r": "र", "l": "ल", "v": "व", "ś": "श", "ṣ": "ष", "s": "स", "h": "ह"}
VIRAMA = "्"


SANDHI = {("a", "a"): "ā", ("a", "ā"): "ā", ("ā", "a"): "ā", ("ā", "ā"): "ā",
          ("a", "i"): "e", ("a", "ī"): "e", ("ā", "i"): "e", ("a", "u"): "o", ("a", "ū"): "o",
          ("ā", "u"): "o", ("a", "e"): "ai", ("a", "o"): "au", ("i", "i"): "ī", ("u", "u"): "ū"}


def resolve(s):
    """Resolve GRETIL's analytic marks into ordinary IAST: '^' marks a vowel
    sandhi that the editors split (a^a -> aa), '+a' an elided initial a."""
    import re
    s = s.replace(" +a", " 'a").replace("+a", "'a")
    s = re.sub(r"'a", "'", s)

    def fix(m):
        x, y = m.group(1), m.group(2)
        return SANDHI.get((x, y), x + y)
    s = re.sub(r"(ā|a|i|u)\^(ā|a|ī|i|ū|u|e|o)", fix, s)
    return s.replace("^", "")


def join_words(s):
    """Devanagari convention: a word ending in a consonant is written together
    with the following word; 'S (avagraha) attaches to the preceding word."""
    import re
    s = re.sub(r" '", "'", s)
    return re.sub(r"(?<=[kgṅcjñṭḍṇtdnpbmyrlvśṣsh]) (?=\S)", "", s)


def tr(s):
    s = join_words(resolve(s))
    out, i, prev_cons = [], 0, False
    while i < len(s):
        ch2, ch1 = s[i:i + 2], s[i]
        if ch2 in CON or (ch1 in CON and ch2 not in VOW):
            key = ch2 if ch2 in CON else ch1
            if prev_cons:
                out.append(VIRAMA)
            out.append(CON[key]); prev_cons = True; i += len(key); continue
        if ch2 in VOW or ch1 in VOW:
            key = ch2 if ch2 in VOW else ch1
            out.append(VOW[key][1] if prev_cons else VOW[key][0])
            prev_cons = False; i += len(key); continue
        if prev_cons:
            out.append(VIRAMA); prev_cons = False
        if ch1 == "ṃ":
            out.append("ं")
        elif ch1 == "ḥ":
            out.append("ः")
        elif ch1 == "'":
            out.append("ऽ")
        elif ch1 == "/":
            out.append("।")
        else:
            out.append(ch1)
        i += 1
    if prev_cons:
        out.append(VIRAMA)
    return "".join(out).replace("।।", "॥")


QUOTES = {
    "BS 52.2": "kim api kila bhūtam abhavad rundhānaṃ rodasī śarīreṇa/ tad amaragaṇena sahasā vinigṛhya^adhomukhaṃ nyastam//",
    "BS 52.42": "ekāśītivibhāge daśa daśa pūrvottarāyatā rekhāḥ/ antas trayodaśa surā dvātriṃśad^bāhya^koṣṭhasthāḥ//",
    "BS 52.43ab": "śikhi^parjanya^jayanta^indra^sūrya^satyā bhṛśo +antarikṣaś ca/",
    "BS 52.46ab": "madhye brahmā navakoṣṭhakādhipo +asya^aryamā sthitaḥ prācyām/",
    "BS 52.51ab": "pūrvottaradig^mūrdhā puruṣo +ayam avāṅ^mukho +asya śirasi śikhī/",
    "BS 52.55": "aṣṭa^aṣṭakapadam atha vā kṛtvā rekhāś ca koṇagās tiryak/ brahmā catuṣpado +asminn ardhapadā brahmakoṇasthāḥ//",
    "BS 52.57": "sampātā vaṃśānāṃ madhyāni samāni yāni ca padānām/ marmāṇi tāni vindyān na tāni paripīḍayet prājñaḥ//",
    "BS 52.62": "tatsampātā nava ye tāny atimarmāṇi sampradiṣṭāni/ yaś ca padasya^aṣṭāṃśas tat proktaṃ marma^parimāṇam//",
    "BS 52.64ab": "sukham icchan brahmāṇaṃ yatnād rakṣed gṛhī gṛhāntaḥstham/",
    "BS 52.116": "aiśānyāṃ devagṛhaṃ mahānasaṃ yadi ca^api kāryam āgneyyām/ nairṛtyāṃ bhāṇḍa^upaskaro +arthadhānyāni mārutyām//",
    "BS 55.10ab": "catuḥṣaṣṭi^padaṃ kāryaṃ devatā^āyatanaṃ sadā/",
    "BS 55.12ab": "vistāra^ardhaṃ bhaved garbho bhittayo +anyāḥ samantataḥ/",
    "AP 40.2ab": "catuḥṣaṣṭipade kṣetre īśaṃ koṇārdhasaṃsthitaṃ",
}

if __name__ == "__main__":
    for k, v in QUOTES.items():
        print(f"{k}\n  IAST: {resolve(v)}\n  Deva: {tr(v)}")
