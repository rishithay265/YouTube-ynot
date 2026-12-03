"""Shared definitions for the Vastu-purusa-mandala verification scripts.

Coordinates
-----------
An n x n pada grid is indexed by (r, c) with r = 0 the NORTH row and c = 0 the
WEST column, so the north-east corner pada is (0, n-1).  Cell (r, c) occupies
the unit square [c, c+1] x [r, r+1] in "vertex" coordinates (x east, y south).

Fractional padas
----------------
Half padas in the texts arise only where a corner-to-corner diagonal
(karna-sutra) cuts a pada.  To keep all arithmetic exact, every pada is split by
both of its own diagonals into four quarter-triangles, named by the side they
touch: 'N', 'E', 'S', 'W'.  A deity's holding is a set of (r, c, t) triangles;
one full pada = 4 triangles.  A pada on the main diagonal (r == c, the NW-SE
line) is halved into NE-half {N, E} and SW-half {S, W}; a pada on the
anti-diagonal (r + c == n-1, the NE-SW line) into NW-half {N, W} and SE-half
{S, E}.

Sources of each allocation (see paper, Sec. III, and notes/SOURCES.md):
  BS81  Brhatsamhita (Tripathi ed., GRETIL) 52.42-50   [Kern/Iyer numbering 53]
  BS64  Brhatsamhita 52.55-56 (counts); names from Samaranganasutradhara
        11.21-25 (OCR, one emendation flagged)                    -- reconstruction
  SS81  Samaranganasutradhara 11.1-14 (GOS 25, 1924, OCR)
  MM81  Mayamata 7.33-40, 7.58 (TSS 65, 1919, OCR) = Kamikagama 17.49-58
        = Manasara 7.110-152 (Acharya tr.)  (counts; split of corner blocks
        schematic)
  MM64  Mayamata 7.43-47 (OCR) = Manasara 7.83-106 (Acharya tr.)
  AP64  Agnipurana 40.2-18 (Mitra ed., GRETIL)  -- counts only
"""
from fractions import Fraction as Fr
from itertools import product

TRI = ("N", "E", "S", "W")


def full(r, c):
    return {(r, c, t) for t in TRI}


def half(r, c, n, which):
    """Half of a diagonal pada.  `which` names the compass half: for a pada on
    the main diagonal 'NE' or 'SW'; on the anti-diagonal 'NW' or 'SE'."""
    on_main, on_anti = (r == c), (r + c == n - 1)
    table = {"NE": {"N", "E"}, "SW": {"S", "W"}, "NW": {"N", "W"}, "SE": {"S", "E"}}
    if which in ("NE", "SW"):
        assert on_main, (r, c, which)
    else:
        assert on_anti, (r, c, which)
    return {(r, c, t) for t in table[which]}


def area(cells):
    """Area of a holding in padas (exact)."""
    return Fr(len(cells), 4)


# ---------------------------------------------------------------------------
# Dihedral group D4 acting on an n x n grid of quarter-triangles
# ---------------------------------------------------------------------------
# A symmetry is given by its action on the compass: it maps cell (r,c) to a new
# cell and permutes the triangle labels accordingly.
def _rot90(n):          # clockwise quarter turn (N -> E)
    return (lambda r, c: (c, n - 1 - r)), {"N": "E", "E": "S", "S": "W", "W": "N"}


def d4(n):
    """Return the eight elements of D4 as (name, cellmap, trianglemap)."""
    ident = (lambda r, c: (r, c)), {t: t for t in TRI}
    rot = _rot90(n)

    def compose(g, h):  # g after h
        (gf, gt), (hf, ht) = g, h
        return (lambda r, c: gf(*hf(r, c))), {t: gt[ht[t]] for t in TRI}

    # reflection in the N-S axis (east <-> west)
    mirror = (lambda r, c: (r, n - 1 - c)), {"N": "N", "S": "S", "E": "W", "W": "E"}
    els, g = [], ident
    names = ["id", "rot90", "rot180", "rot270"]
    for k in range(4):
        els.append((names[k], g))
        g = compose(rot, g)
    rnames = ["refl N-S axis", "refl NE-SW diag", "refl E-W axis", "refl NW-SE diag"]
    g = mirror
    for k in range(4):
        els.append((rnames[k], g))
        g = compose(rot, g)
    return [(nm, f, t) for nm, (f, t) in els]


def apply(g, cells):
    _, f, t = g
    return {(*f(r, c), t[x]) for (r, c, x) in cells}


# ---------------------------------------------------------------------------
# Brhatsamhita 52.43-45: the 32 outer deities, clockwise from the NE corner
# (aisanyadi kramasah), as read in the GRETIL e-text (Tripathi ed.).
# ---------------------------------------------------------------------------
BS_OUTER = ["Sikhin", "Parjanya", "Jayanta", "Indra", "Surya", "Satya", "Bhrsa",
            "Antariksa", "Anila",                                     # E side, SE corner
            "Pusan", "Vitatha", "Brhatksata", "Yama", "Gandharva", "Bhrngaraja",
            "Mrga", "Pitr",                                           # S side, SW corner
            "Dauvarika", "Sugriva", "Kusumadanta", "Ambupati", "Asura", "Sosa",
            "Papayaksman", "Roga",                                    # W side, NW corner
            "Ahi", "Mukhya", "Bhallata", "Soma", "Bhujaga", "Aditi", "Diti"]  # N side

# IAST display forms (used in figures)
IAST = {
    "Sikhin": "Śikhin", "Parjanya": "Parjanya", "Jayanta": "Jayanta", "Indra": "Indra",
    "Surya": "Sūrya", "Satya": "Satya", "Bhrsa": "Bhṛśa", "Antariksa": "Antarikṣa",
    "Anila": "Anila", "Pusan": "Pūṣan", "Vitatha": "Vitatha", "Brhatksata": "Bṛhatkṣata",
    "Yama": "Yama", "Gandharva": "Gandharva", "Bhrngaraja": "Bhṛṅgarāja", "Mrga": "Mṛga",
    "Pitr": "Pitṛ", "Dauvarika": "Dauvārika", "Sugriva": "Sugrīva",
    "Kusumadanta": "Kusumadanta", "Ambupati": "Ambupati", "Asura": "Asura",
    "Sosa": "Śoṣa", "Papayaksman": "Pāpayakṣman", "Roga": "Roga", "Ahi": "Ahi",
    "Mukhya": "Mukhya", "Bhallata": "Bhallāṭa", "Soma": "Soma", "Bhujaga": "Bhujaga",
    "Aditi": "Aditi", "Diti": "Diti", "Brahma": "Brahmā", "Aryaman": "Aryaman",
    "Savitr": "Savitṛ", "Vivasvat": "Vivasvat", "Vibudhadhipati": "Vibudhādhipati",
    "Mitra": "Mitra", "Rajayaksman": "Rājayakṣman", "Prthividhara": "Pṛthivīdhara",
    "Apavatsa": "Āpavatsa", "Apa": "Āpa", "Savitra": "Sāvitra", "Jaya": "Jaya",
    "Rudra": "Rudra",
    # Mayamata / Manasara / Samarangana names
    "Isa": "Īśa", "Mahendra": "Mahendra", "Aditya": "Āditya", "Agni": "Agni",
    "Grhaksata": "Gṛhakṣata", "Varuna": "Varuṇa", "Vayu": "Vāyu", "Naga": "Nāga",
    "Bhaga": "Bhaga", "Puspadanta": "Puṣpadanta", "Indraja": "Indrajaya",
    "Rudrajaya": "Rudrajaya", "Bhudhara": "Bhūdhara", "Caraka": "Caraka",
    "Yaksma": "Yakṣmā", "Nabhas": "Nabhas",
}


def outer_ring(n):
    """Clockwise list of the 4(n-1) border cells starting at the NE corner and
    running down the east side."""
    cells = [(r, n - 1) for r in range(n)]                    # east, N->S
    cells += [(n - 1, c) for c in range(n - 2, -1, -1)]       # south, E->W
    cells += [(r, 0) for r in range(n - 2, -1, -1)]           # west, S->N
    cells += [(0, c) for c in range(1, n - 1)]                # north, W->E
    return cells


def inward(r, c, n):
    """The neighbouring cell one step toward the centre (for side cells)."""
    if c == n - 1:
        return (r, c - 1)
    if r == n - 1:
        return (r - 1, c)
    if c == 0:
        return (r, c + 1)
    if r == 0:
        return (r + 1, c)
    raise ValueError


# ---------------------------------------------------------------------------
# Allocations
# ---------------------------------------------------------------------------
def bs81():
    """Brhatsamhita 52.42-50 (81 padas).  Every assignment below is read from
    the verse cited in the comment."""
    n, A = 9, {}
    ring = outer_ring(n)
    # 52.43-45: the 32 outer deities in clockwise order from the NE corner.
    for name, (r, c) in zip(BS_OUTER, ring):
        A[name] = full(r, c)
    # 52.50ab: the remaining outer gods (20) are two-pada (dvipada): each takes
    # its border pada and the pada behind it.  52.49: the five "padika" gods of
    # each corner (corner deity, its two border neighbours, and the two inner
    # corner gods) are single-pada.  On each side the border positions 2..6
    # (0-based from the corner) are therefore dvipada.
    for k, (r, c) in enumerate(ring):
        side_pos = k % (n - 1)
        if 2 <= side_pos <= n - 3:
            A[BS_OUTER[k]] |= full(*inward(r, c, n))
    # 52.46: Brahma lord of the nine central padas
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (3, 4, 5)])
    # 52.46-47: around Brahma (brahmanah paridhau), from Aryaman in the east,
    # clockwise: Savitr, Vivasvat, Vibudhadhipati, Mitra, Rajayaksman,
    # Prthividhara, Apavatsa.  52.50cd: Aryaman etc. in the four directions are
    # tripada (three padas each); the four in the intermediate directions are
    # single-pada members of the corner groups (52.49).
    A["Aryaman"] = full(3, 6) | full(4, 6) | full(5, 6)
    A["Savitr"] = full(6, 6)
    A["Vivasvat"] = full(6, 3) | full(6, 4) | full(6, 5)
    A["Vibudhadhipati"] = full(6, 2)
    A["Mitra"] = full(3, 2) | full(4, 2) | full(5, 2)
    A["Rajayaksman"] = full(2, 2)
    A["Prthividhara"] = full(2, 3) | full(2, 4) | full(2, 5)
    A["Apavatsa"] = full(2, 6)
    # 52.48: Apa in the NE, Savitra in the SE (hautasana), Jaya in the SW
    # (nairrta), Rudra in the NW (anila) "in the inner padas".
    A["Apa"], A["Savitra"], A["Jaya"], A["Rudra"] = full(1, 7), full(7, 7), full(7, 1), full(1, 1)
    return n, A


INNER13_BS = ["Brahma", "Aryaman", "Savitr", "Vivasvat", "Vibudhadhipati", "Mitra",
              "Rajayaksman", "Prthividhara", "Apavatsa", "Apa", "Savitra", "Jaya", "Rudra"]


def bs64():
    """Brhatsamhita 52.55-56 (64 padas).  Counts are the text's; the geometry is
    forced by the karna-sutras (Prop. 3 in the paper); the identities of the
    half-pada and sesquipada gods follow Samaranganasutradhara 11.23-24 (with
    the emendation mrga -> bhrnga flagged in the paper)."""
    n, A = 8, {}
    # Brahma: four central padas (52.55cd)
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4) for c in (3, 4)])
    # Directional gods two padas each (they are among the twenty dvipada, 52.56cd)
    A["Aryaman"] = full(3, 5) | full(4, 5)
    A["Vivasvat"] = full(5, 3) | full(5, 4)
    A["Mitra"] = full(3, 2) | full(4, 2)
    A["Prthividhara"] = full(2, 3) | full(2, 4)
    # Eight half-pada gods at Brahma's corners (52.55cd ardhapada brahmakonasthah).
    # Which half goes to which of the pair is not stated; we keep the 81-grid
    # pairing (ring-2 god on the half facing the cardinal god that precedes it
    # clockwise) purely for drawing.
    A["Apavatsa"], A["Apa"] = half(2, 5, n, "NW"), half(2, 5, n, "SE")
    A["Savitr"], A["Savitra"] = half(5, 5, n, "NE"), half(5, 5, n, "SW")
    A["Vibudhadhipati"], A["Jaya"] = half(5, 2, n, "SE"), half(5, 2, n, "NW")
    A["Rajayaksman"], A["Rudra"] = half(2, 2, n, "SW"), half(2, 2, n, "NE")
    # Outer 32.  Per side (clockwise from the corner half): corner-half god,
    # sesquipada god (border pada + half of the ring-1 corner pada), four
    # dvipada gods (border pada + pada behind), sesquipada god, corner-half god.
    sides = [  # (corner-half at start, sesqui, 4 dvipada, sesqui, corner-half at end)
        ("Sikhin", "Parjanya", ["Jayanta", "Indra", "Surya", "Satya"], "Bhrsa", "Antariksa"),
        ("Anila", "Pusan", ["Vitatha", "Brhatksata", "Yama", "Gandharva"], "Bhrngaraja", "Mrga"),
        ("Pitr", "Dauvarika", ["Sugriva", "Kusumadanta", "Ambupati", "Asura"], "Sosa", "Papayaksman"),
        ("Roga", "Ahi", ["Mukhya", "Bhallata", "Soma", "Bhujaga"], "Aditi", "Diti"),
    ]
    # geometry per side: list of border cells from start corner, and halves
    E = dict(start=(0, 7), start_half="SE", s1=(1, 7), s1_in=(1, 6, "SE"),
             mids=[(r, 7) for r in (2, 3, 4, 5)], s2=(6, 7), s2_in=(6, 6, "NE"),
             end=(7, 7), end_half="NE")
    S = dict(start=(7, 7), start_half="SW", s1=(7, 6), s1_in=(6, 6, "SW"),
             mids=[(7, c) for c in (5, 4, 3, 2)], s2=(7, 1), s2_in=(6, 1, "SE"),
             end=(7, 0), end_half="SE")
    W = dict(start=(7, 0), start_half="NW", s1=(6, 0), s1_in=(6, 1, "NW"),
             mids=[(r, 0) for r in (5, 4, 3, 2)], s2=(1, 0), s2_in=(1, 1, "SW"),
             end=(0, 0), end_half="SW")
    N = dict(start=(0, 0), start_half="NE", s1=(0, 1), s1_in=(1, 1, "NE"),
             mids=[(0, c) for c in (2, 3, 4, 5)], s2=(0, 6), s2_in=(1, 6, "NW"),
             end=(0, 7), end_half="NW")
    for (ch1, se1, dv, se2, ch2), G in zip(sides, (E, S, W, N)):
        A[ch1] = half(*G["start"], n, G["start_half"])
        A[se1] = full(*G["s1"]) | half(G["s1_in"][0], G["s1_in"][1], n, G["s1_in"][2])
        for name, (r, c) in zip(dv, G["mids"]):
            A[name] = full(r, c) | full(*inward(r, c, n))
        A[se2] = full(*G["s2"]) | half(G["s2_in"][0], G["s2_in"][1], n, G["s2_in"][2])
        A[ch2] = half(*G["end"], n, G["end_half"])
    return n, A


def ss81():
    """Samaranganasutradhara 11.1-14 (OCR of GOS 25): cardinals six padas,
    inner corner gods one pada each, eight outer dvipada, 24 outer single."""
    n, A = 9, {}
    outer = ["Agni", "Parjanya", "Jayanta", "Indra", "Surya", "Satya", "Bhrsa", "Nabhas",
             "Anila", "Pusan", "Vitatha", "Grhaksata", "Yama", "Gandharva", "Bhrngaraja",
             "Mrga", "Pitr", "Dauvarika", "Sugriva", "Puspadanta", "Varuna", "Asura",
             "Sosa", "Papayaksman", "Roga", "Naga", "Mukhya", "Bhallata", "Soma",
             "Caraka", "Aditi", "Diti"]
    ring = outer_ring(n)
    for k, (name, (r, c)) in enumerate(zip(outer, ring)):
        A[name] = full(r, c)
        if k % 8 in (2, 6):            # 11.13: Jayanta, Bhrsa, Vitatha, Bhrnga,
            A[name] |= full(*inward(r, c, n))  # Sugriva, Sosa, Mukhya, Aditi
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (3, 4, 5)])
    A["Aryaman"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (6, 7)])
    A["Vivasvat"] = set().union(*[full(r, c) for r in (6, 7) for c in (3, 4, 5)])
    A["Mitra"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (1, 2)])
    A["Prthividhara"] = set().union(*[full(r, c) for r in (1, 2) for c in (3, 4, 5)])
    A["Savitr"], A["Savitra"] = full(6, 6), full(7, 7)
    A["Indra2"], A["Jaya"] = full(6, 2), full(7, 1)
    A["Yaksma"], A["Rudra"] = full(2, 2), full(1, 1)
    A["Apavatsa"], A["Apa"] = full(2, 6), full(1, 7)
    return n, A


MM_OUTER = ["Isa", "Parjanya", "Jayanta", "Mahendra", "Aditya", "Satya", "Bhrsa",
            "Antariksa", "Agni", "Pusan", "Vitatha", "Grhaksata", "Yama", "Gandharva",
            "Bhrngaraja", "Mrga", "Pitr", "Dauvarika", "Sugriva", "Puspadanta", "Varuna",
            "Asura", "Sosa", "Roga", "Vayu", "Naga", "Mukhya", "Bhallata", "Soma", "Bhaga",
            "Aditi", "Diti"]


def mm81():
    """Mayamata 7.33-40, 7.58 (= Kamikagama 17.49-58; Manasara 7.110-152):
    Brahma 9, Aryaman etc. 6, eight inner corner gods 2 each, 32 outer gods
    one each.  The split of each 2x2 inner-corner block between its two gods is
    drawn schematically."""
    n, A = 9, {}
    for name, (r, c) in zip(MM_OUTER, outer_ring(n)):
        A[name] = full(r, c)
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (3, 4, 5)])
    A["Aryaman"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (6, 7)])
    A["Vivasvat"] = set().union(*[full(r, c) for r in (6, 7) for c in (3, 4, 5)])
    A["Mitra"] = set().union(*[full(r, c) for r in (3, 4, 5) for c in (1, 2)])
    A["Bhudhara"] = set().union(*[full(r, c) for r in (1, 2) for c in (3, 4, 5)])
    A["Apa"], A["Apavatsa"] = full(1, 6) | full(2, 6), full(1, 7) | full(2, 7)
    A["Savitr"], A["Savitra"] = full(6, 6) | full(6, 7), full(7, 6) | full(7, 7)
    A["Indra"], A["Indraja"] = full(6, 2) | full(7, 2), full(6, 1) | full(7, 1)
    A["Rudra"], A["Rudrajaya"] = full(2, 1) | full(2, 2), full(1, 1) | full(1, 2)
    return n, A


def mm64():
    """Mayamata 7.43-47 (= Manasara 7.83-106 as tabulated by Acharya):
    Brahma 4; Aryaka etc. 3 each (two side padas + two halves of the ring-2
    corners); Apa etc. 1/2 each (ring-1 corners); 16 outer dvipada; 8 outer
    single (Jayanta, Antariksa, Vitatha, Mrga, Sugriva, Roga, Mukhya, Diti);
    8 corner halves (Isa, Parjanya, Agni, Pusan, Pitr, Dauvarika, Vayu, Naga)."""
    n, A = 8, {}
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4) for c in (3, 4)])
    A["Aryaman"] = full(3, 5) | full(4, 5) | half(2, 5, n, "SE") | half(5, 5, n, "NE")
    A["Vivasvat"] = full(5, 3) | full(5, 4) | half(5, 5, n, "SW") | half(5, 2, n, "SE")
    A["Mitra"] = full(3, 2) | full(4, 2) | half(5, 2, n, "NW") | half(2, 2, n, "SW")
    A["Bhudhara"] = full(2, 3) | full(2, 4) | half(2, 2, n, "NE") | half(2, 5, n, "NW")
    A["Apa"], A["Apavatsa"] = half(1, 6, n, "NW"), half(1, 6, n, "SE")
    A["Savitr"], A["Savitra"] = half(6, 6, n, "NE"), half(6, 6, n, "SW")
    A["Indra"], A["Indraja"] = half(6, 1, n, "SE"), half(6, 1, n, "NW")
    A["Rudra"], A["Rudrajaya"] = half(1, 1, n, "SW"), half(1, 1, n, "NE")
    sides = [  # corner-half (start), single, 4 dvipada, single, corner-half (end)
        ("Parjanya", "Jayanta", ["Mahendra", "Aditya", "Satya", "Bhrsa"], "Antariksa", "Agni"),
        ("Pusan", "Vitatha", ["Grhaksata", "Yama", "Gandharva", "Bhrngaraja"], "Mrga", "Pitr"),
        ("Dauvarika", "Sugriva", ["Puspadanta", "Varuna", "Asura", "Sosa"], "Roga", "Vayu"),
        ("Naga", "Mukhya", ["Bhallata", "Soma", "Bhaga", "Aditi"], "Diti", "Isa"),
    ]
    geo = [((0, 7), "SE", (1, 7), [(r, 7) for r in (2, 3, 4, 5)], (6, 7), (7, 7), "NE"),
           ((7, 7), "SW", (7, 6), [(7, c) for c in (5, 4, 3, 2)], (7, 1), (7, 0), "SE"),
           ((7, 0), "NW", (6, 0), [(r, 0) for r in (5, 4, 3, 2)], (1, 0), (0, 0), "SW"),
           ((0, 0), "NE", (0, 1), [(0, c) for c in (2, 3, 4, 5)], (0, 6), (0, 7), "NW")]
    for (h1, s1, dv, s2, h2), (c1, hh1, sc1, mids, sc2, c2, hh2) in zip(sides, geo):
        A[h1] = half(*c1, n, hh1)
        A[s1] = full(*sc1)
        for name, (r, c) in zip(dv, mids):
            A[name] = full(r, c) | full(*inward(r, c, n))
        A[s2] = full(*sc2)
        A[h2] = half(*c2, n, hh2)
    return n, A


def ap64():
    """Agnipurana 40.2-18 (counts as stated in the verses; positions of the
    outer gods schematic).  Brahma 4 (40.18), Marici/Vivasvat/Indra(=Mitra)/
    Mahidhara 4 each ("catuspadesu", 40.13-17), eight inner corner gods 1 each
    (40.12-17), outer: 8 two-pada, 16 one-pada, 8 corner halves."""
    n, A = 8, {}
    A["Brahma"] = set().union(*[full(r, c) for r in (3, 4) for c in (3, 4)])
    A["Marici"] = full(3, 5) | full(4, 5) | full(3, 6) | full(4, 6)
    A["Vivasvat"] = full(5, 3) | full(5, 4) | full(6, 3) | full(6, 4)
    A["Mitra(Indra)"] = full(3, 2) | full(4, 2) | full(3, 1) | full(4, 1)
    A["Mahidhara"] = full(2, 3) | full(2, 4) | full(1, 3) | full(1, 4)
    for nm, cell in zip(["Apavatsa", "Savitra", "Indra", "Rudra", "Apa", "Savitri",
                         "Indrajaya", "Yaksa"],
                        [(2, 5), (5, 5), (5, 2), (2, 2), (1, 6), (6, 6), (6, 1), (1, 1)]):
        A[nm] = full(*cell)
    # outer ring: dvipada at side positions 2 and 5 take the ring-1 cell behind
    k = 0
    for side in range(4):
        ring = outer_ring(n)[side * 7:(side + 1) * 7 + 1]
        for pos, (r, c) in enumerate(ring[:7]):
            if pos == 0:
                A[f"cornerhalfB{side}"] = half(r, c, n, {0: "SE", 1: "SW", 2: "NW", 3: "NE"}[side])
                continue
            nm = f"outer{side}_{pos}"
            A[nm] = full(r, c)
            if pos in (2, 5):
                A[nm] |= full(*inward(r, c, n))
        r, c = ring[7] if side < 3 else (0, 7)
        A[f"cornerhalfA{side}"] = half(r, c, n, {0: "NE", 1: "SE", 2: "SW", 3: "NW"}[side])
    return n, A


SCHEMES = {"BS81": bs81, "SS81": ss81, "MM81": mm81, "BS64": bs64, "MM64": mm64, "AP64": ap64}


def check_partition(n, A):
    """Every quarter-triangle of the grid is held by exactly one deity."""
    allt = {(r, c, t) for r, c in product(range(n), range(n)) for t in TRI}
    seen = {}
    for name, cells in A.items():
        for x in cells:
            if x in seen:
                raise AssertionError(f"{x} held by {seen[x]} and {name}")
            seen[x] = name
    return set(seen) == allt


def owner_map(A):
    return {x: name for name, cells in A.items() for x in cells}


def banner(title):
    print("\n" + "=" * 76 + "\n" + title + "\n" + "=" * 76)
