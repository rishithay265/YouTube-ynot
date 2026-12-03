"""The thirty-two grid types (sakala ... indrakanta) and the Kamikagama's
allocation numbers for the larger grids.

Data are transcribed from:
  KA  Kamikagama, purvabhaga, patala 17 (padavinyasavidhi), e-text in the
      GitHub repository sanskrit/raw_etexts (AgamAH/shaivam/Kamikagama.md);
      verse numbers are those printed in the e-text.
  MS  Manasara VII.2-50, P. K. Acharya's translation (Architecture of Manasara,
      1934), read in the Internet Archive OCR.
  MM  Mayamata 7.1-21 (T. Ganapati Sastri ed., TSS 65, 1919), OCR; used only
      to confirm the order where legible.
"""
from fractions import Fraction as Fr
from common import banner

KA_NAMES = ["sakala", "pecaka", "pitha", "mahapitha", "upapitha", "ugrapitha",
            "sthandila", "manduka", "paramisa (paramasayika)", "asana", "sthaniya",
            "desiya", "ubhayacandika", "bhadra-mahasana", "padmagarbha", "triyuta",
            "vrttabhoga", "karnastaka", "ganitapadaka", "suryavisala", "susamhita",
            "supratikantaka", "visala", "vipragarbha", "visvesa", "vipulabhoga",
            "vipratikantaka", "visalaksa", "viprabhuktika", "visvasara",
            "isvarakantaka", "indrakanta"]
MS_NAMES = ["Sakala", "Pecaka", "Pitha", "Mahapitha", "Upapitha", "Ugrapitha", "Sthandila",
            "Candita", "Paramasayika", "Asana", "Sthaniya", "Desya", "Ubhaya-candita",
            "Bhadra", "Mahasana", "Padmagarbha", "Triyuta", "Karnastaka", "Ganita",
            "Surya-visalaka", "Susamhita", "Supratikanta", "Visalaka", "Vipragarbha",
            "Visvesa", "Vipula-bhoga", "Viprakanta", "Visalaksa", "Viprabhakti",
            "Visvesa-sara", "Isvara-kanta", "Candra-kanta"]
# Manasara VII.2-50 (Acharya): the k-th site has k^2 plots.  The translation
# prints "three hundred and sixty nine" for the 19th (Ganita); every other entry
# equals k^2.
MS_PLOTS = {k: k * k for k in range(1, 33)}
MS_PLOTS[19] = 369   # as printed

banner("G1. The 32 grid types: k-th type has k x k padas (Manasara VII.2-50; "
       "Kamikagama 17.1-13 ordinal list)")
print(f"{'k':>3} {'k^2':>5}  {'Kamikagama 17.1-13':28s} {'Manasara VII (Acharya)':22s}")
for k in range(1, 33):
    flag = "" if MS_PLOTS[k] == k * k else f"  <- translation prints {MS_PLOTS[k]}"
    print(f"{k:>3} {k*k:>5}  {KA_NAMES[k-1]:28s} {MS_NAMES[k-1]:22s}{flag}")
diff = [k for k in range(1, 33) if KA_NAMES[k - 1].split()[0].replace("-", "")[:5].lower()
        != MS_NAMES[k - 1].replace("-", "")[:5].lower()]
print("positions where the two name lists differ (first 5 letters):", diff)
print("sum of all 32 grids' padas = sum k^2 =", sum(k * k for k in range(1, 33)),
      "= 32*33*65/6 =", 32 * 33 * 65 // 6)

banner("G2. Kamikagama 17: Brahma's share and the cardinal gods' share")
# (k, verse, Brahma padas as stated, Aryaman-type share as stated, note)
KA = [
    (4, "17.20", 4, None, "madhye catuspadam brahma"),
    (5, "17.22", 1, 1, "upapithe padam ekam bhunkte pitamahah; Aryaman etc. ekaikapada"),
    (6, "17.28-29", 4, 2, "catuspadam brahmam; Aryaman etc. dvipadam konavarjitam"),
    (7, "17.38-39", 9, 3, "navapadam brahmam; Aryaman etc. tripadam"),
    (8, "17.46-47", 4, 3, "manduka: catuspadam; tanmukhasthas ... tripadah"),
    (9, "17.50", 9, 6, "paramesa: navapadam; catasro ... sat sat pada"),
    (10, "17.62", 16, 8, "asana: sodasabhagastha; tanmukhastha astabhaginah"),
    (11, "17.65-66", 25, 10, "sthaniya: pancavimsatim; aryamadyas ... dasabhaginah"),
    (12, "17.69", 36, 12, "desiya: sattrimsadbhagabhuk; mukhastha dvadasamsinah"),
    (13, "17.71-73", 49, 14, "ubhayacandita: ekonapancasat; aryamadyas caturdasapade"),
    (15, "17.76-77", 81, 18, "padmagarbha: ekasitipadam; astadasamsabhagasthah"),
    (17, "17.80-81", 121, 22, "vrttabhoga: ekavimsacchatapadam; dvavimsadbhoginah"),
    (19, "17.84-85", 69, 36, "ganita: 'ekonasaptatipadam'; 'sattrimsatipade ... mukhasthah'"),
    (21, "17.88", 225, 30, "susamhita: dvisatam pancavimsati; trimsat trimsat"),
    (23, "17.93-94", 289, 34, "visala: dvisatam ca navasiti; catustrimsat"),
    (25, "17.96", 361, None, "visvesa: trisatam caikasastim"),
    (27, "17.99", 441, None, "vipratikanta: catvarimsat tathaikam ... catussatam"),
    (29, "17.101-102", 529, 46, "30 sutras each way: pancasatam ... nava ca vimsatim; "
                                "satcatvarimsadamsakam (named viprabhukti, 17.103)"),
    (31, "17.105", 625, 50, "isvarakanta: satsatam ... pancavimsati; pancasat"),
]
print(f"{'k':>3} {'verse':10s} {'Brahma':>7} {'(k-6)^2':>8} {'A stated':>9} {'2k-12':>6}  status")
for k, v, b, a, note in KA:
    pred_b = (k - 6) ** 2 if k >= 8 else None
    pred_a = 2 * k - 12 if k >= 9 else None
    st = []
    if pred_b is not None:
        st.append("B ok" if b == pred_b else f"B differs ({b} vs {pred_b})")
    if a is not None and pred_a is not None:
        st.append("A ok" if a == pred_a else f"A differs ({a} vs {pred_a})")
    print(f"{k:>3} {v:10s} {b:>7} {str(pred_b):>8} {str(a):>9} {str(pred_a):>6}  {'; '.join(st)}")
print("""
Reading: for every grid k >= 8 whose numbers the Kamikagama states, Brahma holds
(k-6)^2 padas, i.e. a central square with exactly three rings of padas around it;
for k >= 9 each of the four cardinal gods (Aryaman, Vivasvat, Mitra, Prthividhara)
holds 2k-12 = 2(k-6) padas, i.e. a 2 x (k-6) strip along one side of Brahma's
square.  The only two departures occur at k = 19 (ganita), where the text reads
'ekonasaptati' (69) for Brahma and 'sattrimsati' (36) for the cardinal gods; the
rule predicts 169 and 26.  Both look like scribal slips (loss of 'sata'; sat-
trimsati for sad-vimsati), but this is our inference.""")

banner("G3. Conservation: the two inner rings hold 4A + 8x2 padas; the outer ring "
       "holds 4(k-1) padas shared by the 32 border gods")
for k in range(9, 33):
    inner = (k - 2) ** 2 - (k - 6) ** 2
    assert inner == 4 * (2 * k - 12) + 16
print("identity (k-2)^2 - (k-6)^2 = 4(2k-12) + 16 holds for all k (it is 8k-32 on both sides)")
# Outer ring checks against stated shares (corner lords / cardinal-outer lords / the 24 others)
outer = [
    (13, "17.72", dict(corner=3, cardinal=3, other=1), "others 1 each (implied)"),
    (15, "17.77", dict(corner=5, cardinal=3, other=1), "others 1 each (implied)"),
    (17, "17.81", dict(lokapala8=5, other=1), "8 lokapalas 5 each; others 1 (implied)"),
    (19, "17.85", dict(lokapala8=3, other=2), "lokapalas tripada, antarastha dvibhagin"),
    (21, "17.89-90", dict(corner=5, cardinal=3, other=2), "corners 5, Aditya etc. 3, Parjanya etc. 2"),
    (23, "17.94", dict(lokapala8=5, other=2), "text: 'pancasal lokapalah'; rule needs 5 each"),
    (25, "17.97", dict(all32=3), "bahye devas tribhaginah"),
    (27, "17.100", dict(corner=5, other28=3), "konasthah pancabhagah, anye tripada"),
    (29, "17.103", dict(lokapala8=5, other=3), "text: 'pancasal lokapalah'; rule needs 5 each"),
    (31, "17.106", dict(lokapala8=3, other=4), "lokapalas 3 each, Parjanya etc. 4 each"),
]
for k, v, d, note in outer:
    ring = 4 * (k - 1)
    if "all32" in d:
        s = 32 * d["all32"]
    elif "other28" in d:
        s = 4 * d["corner"] + 28 * d["other28"]
    elif "lokapala8" in d:
        s = 8 * d["lokapala8"] + 24 * d["other"]
    else:
        s = 4 * d["corner"] + 4 * d["cardinal"] + 24 * d["other"]
    print(f"k={k:2d} ({v:8s}) outer ring 4(k-1)={ring:3d}; stated shares sum to {s:3d} "
          f"{'OK' if s == ring else 'MISMATCH'}   [{note}]")

banner("G4. Parity (Mayamata 7.30; Manasara VII.71-76): even grids follow the 64, "
       "odd grids the 81")
print("odd k: the centre of the site is the centre of a pada (Brahma's square has a "
      "central pada) -> 'sakala';")
print("even k: the centre is a grid vertex where the two axial sutras cross -> 'niskala'.")
print("Brahma's share as a fraction of the site, (k-6)^2/k^2, for k = 8, 9, 16, 32:",
      [str(Fr((k - 6) ** 2, k * k)) for k in (8, 9, 16, 32)],
      [f"{(k-6)**2/k/k:.3f}" for k in (8, 9, 16, 32)])
