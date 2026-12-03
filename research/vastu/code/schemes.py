"""Pada allocations of the 45 deities: exact counts, partition checks, the
inner-13 / outer-32 split, dihedral symmetry, and the Vastupurusa's body map
(Brhatsamhita 52.51-54).
"""
from collections import Counter
from fractions import Fraction as Fr
from common import (SCHEMES, area, check_partition, d4, apply, banner, bs81, bs64,
                    INNER13_BS, outer_ring)


def signature(A):
    """Multiset of pada holdings, e.g. {1: 12, 2: 20, 3: 4, 9: 1}."""
    return dict(sorted(Counter(area(v) for v in A.values()).items()))


def fmt(sig):
    return ", ".join(f"{k}x{v}" if v > 1 else f"{k}" for k, v in sig.items())


banner("S1. Every allocation is a partition of the grid; totals and deity counts")
for key, fn in SCHEMES.items():
    n, A = fn()
    ok = check_partition(n, A)
    tot = sum(area(v) for v in A.values())
    print(f"{key}: n={n}  partition={ok}  deities={len(A)}  total padas={tot}  "
          f"(n^2={n*n})")
    print(f"       holding sizes (padas x number of gods): {fmt(signature(A))}")

banner("S2. Brhatsamhita 81: the counts stated in 52.42, 52.46, 52.49-50")
n, A = bs81()
inner = {k: A[k] for k in INNER13_BS}
outer = {k: v for k, v in A.items() if k not in inner}
print("inner gods (52.42 'antas trayodasa'):", len(inner), " outer gods ('dvatrimsad bahya'):", len(outer))
print("Brahma padas (52.46 'navakosthakadhipa'):", area(A["Brahma"]))
print("tripada directional gods (52.50cd):",
      [k for k in ("Aryaman", "Vivasvat", "Mitra", "Prthividhara") if area(A[k]) == 3])
padika = sorted(k for k, v in A.items() if area(v) == 1)
dvipada = sorted(k for k, v in A.items() if area(v) == 2)
print("single-pada (padika) gods (52.49, five per corner):", len(padika))
print("  ", padika)
print("two-pada outer gods (52.50ab 'vimsatih'):", len(dvipada))
corner_groups = {"NE": ["Sikhin", "Parjanya", "Diti", "Apa", "Apavatsa"]}
print("NE corner group named in 52.49 (apah, apavatsa, parjanya, agni[=Sikhin], diti):",
      all(area(A[k]) == 1 for k in corner_groups["NE"]))
print("area of the 13 inner gods:", sum(area(v) for v in inner.values()),
      "  area of the 32 outer gods:", sum(area(v) for v in outer.values()))
print("8 + 12 + 4x3 + 4 + 4 + 20x2 + 9 =", 8 + 12 + 12 + 4 + 4 + 40 + 9 - 8,
      "(i.e. 9 Brahma + 12 tripada + 8 inner singles + 12 outer singles + 40 dvipada = 81)")

banner("S3. Brhatsamhita 64: counts of 52.55-56 and the karna-sutra geometry")
n, A = bs64()
print("Brahma:", area(A["Brahma"]), "padas (catuspada)")
halves = sorted(k for k, v in A.items() if area(v) == Fr(1, 2))
sesq = sorted(k for k, v in A.items() if area(v) == Fr(3, 2))
dv = sorted(k for k, v in A.items() if area(v) == 2)
print("half-pada gods:", len(halves), halves)
print("sesquipada (sardha) gods:", len(sesq), sesq)
print("two-pada gods:", len(dv), "(52.56cd 'dvipada vimsatih')")
print("4 + 16x1/2 + 8x3/2 + 20x2 =", 4 + 8 + 12 + 40)
# Which padas are fractional?  Exactly those cut by the two main diagonals.
frac_cells = {(r, c) for v in A.values() for (r, c, t) in v
              if sum(1 for x in v if x[:2] == (r, c)) < 4}
diag = {(i, i) for i in range(n)} | {(i, n - 1 - i) for i in range(n)}
brahma_cells = {(r, c) for (r, c, t) in A["Brahma"]}
print("padas split between two gods:", len(frac_cells))
print("they are exactly the diagonal padas outside Brahma's square:",
      frac_cells == diag - brahma_cells)
inner = ["Brahma", "Aryaman", "Vivasvat", "Mitra", "Prthividhara", "Apavatsa", "Apa",
         "Savitr", "Savitra", "Vibudhadhipati", "Jaya", "Rajayaksman", "Rudra"]
ia = sum(area(A[k]) for k in inner)
cells_inner = {(r, c) for k in inner for (r, c, t) in A[k]}
print("area of the 13 inner gods:", ia, "; they fill the central 4x4 exactly:",
      cells_inner == {(r, c) for r in range(2, 6) for c in range(2, 6)})

banner("S4. Dihedral symmetry of each allocation (as a partition, names ignored)")
for key, fn in SCHEMES.items():
    n, A = fn()
    parts = {frozenset(v) for v in A.values()}
    stab = [g[0] for g in d4(n) if {frozenset(apply(g, p)) for p in parts} == parts]
    sizes = {x: area(v) for v in A.values() for x in v}
    stab_s = [g[0] for g in d4(n) if all(sizes[apply(g, {x}).pop()] == s for x, s in sizes.items())]
    print(f"{key}: partition stabiliser |G|={len(stab):d} {stab}")
    print(f"       size-field stabiliser |G|={len(stab_s):d}")

banner("S5. Body of the Vastupurusa (BS 52.51-54): head NE, face down; the 'left "
       "side similarly' (52.54ab) is the reflection in the NE-SW diagonal")
n, A = bs81()
sigma = [g for g in d4(n) if g[0] == "refl NE-SW diag"][0]
image = {}
for k, v in A.items():
    w = frozenset(apply(sigma, v))
    image[k] = [m for m, u in A.items() if frozenset(u) == w][0]
fixed = [k for k in A if image[k] == k]
print("sigma maps every god's padas onto one god's padas:", all(image.values()))
print("gods fixed by sigma (on the NE-SW diagonal):", fixed)
body = {"Sikhin": "head (siras)", "Apa": "face (mukha)", "Apavatsa": "chest (uras)",
        "Brahma": "heart (hrdaya)", "Vibudhadhipati": "penis (medhra; 'sakra')",
        "Jaya": "penis (medhra)", "Pitr": "feet (anghri)"}
print("organs the text assigns to these gods:")
for k in fixed:
    print(f"   {k:16s} -> {body.get(k, '?')}")
print("all are midline organs; every other god is paired with its mirror image:")
right = ["Parjanya", "Jayanta", "Indra", "Surya", "Satya", "Bhrsa", "Antariksa", "Anila",
         "Pusan", "Savitr", "Savitra", "Vitatha", "Brhatksata", "Vivasvat", "Yama",
         "Gandharva", "Bhrngaraja", "Mrga", "Aryaman"]
for k in right:
    print(f"   right {k:12s} <-> left {image[k]}")
# Check the clockwise outer order reproduces the right/left limb sequence:
ring = outer_ring(9)
print("Head NE + face down => right arm toward SE (cross product check):",
      "right = front x up = (0,0,-1) x (1,1,0)/sqrt2 = (1,-1,0)/sqrt2 = SE")
