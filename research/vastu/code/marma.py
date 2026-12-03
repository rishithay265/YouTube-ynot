"""Vamsas, marmas and atimarmas (Brhatsamhita 52.57-63; Kamikagama 18.14-21;
Mayamata 7.42).

Vertex coordinates: the site is [0, n] x [0, n], x to the east, y to the south;
pada (r, c) is the unit square [c, c+1] x [r, r+1] with centre (c+1/2, r+1/2).

BS 52.61 names six lines (vamsa):  Roga -> Vayu [=Anila],  Pitr -> Hutasana
[=Sikhin],  Sosa -> Vitatha,  Mukhya -> Bhrsa,  Jayanta -> Bhrngaraja,
Aditi -> Sugriva.  52.62: their nine crossings are the atimarmas, and a marma
measures one eighth of a pada.
"""
from fractions import Fraction as Fr
from itertools import combinations, product
from common import banner, bs81, outer_ring, BS_OUTER

H = Fr(1, 2)


def centre(r, c):
    return (Fr(c) + H, Fr(r) + H)


def line_through(p, q):
    """Return (a, b, d) with a x + b y = d, normalised."""
    (x1, y1), (x2, y2) = p, q
    a, b = y2 - y1, x1 - x2
    d = a * x1 + b * y1
    return (a, b, d)


def meet(L1, L2):
    a1, b1, d1 = L1
    a2, b2, d2 = L2
    det = a1 * b2 - a2 * b1
    if det == 0:
        return None
    return ((d1 * b2 - d2 * b1) / det, (a1 * d2 - a2 * d1) / det)


n, A = bs81()
pos = {name: rc for name, rc in zip(BS_OUTER, outer_ring(9))}
pairs = [("Roga", "Anila"), ("Pitr", "Sikhin"), ("Sosa", "Vitatha"),
         ("Mukhya", "Bhrsa"), ("Jayanta", "Bhrngaraja"), ("Aditi", "Sugriva")]

banner("M1. The six vamsas of BS 52.61 drawn through the centres of the named "
       "border padas (convention C1)")
lines = []
for a, b in pairs:
    L = line_through(centre(*pos[a]), centre(*pos[b]))
    lines.append(L)
    (ra, ca), (rb, cb) = pos[a], pos[b]
    kind = "x - y" if L[0] * L[1] < 0 else "x + y"
    val = Fr(L[2], L[0])
    print(f"  {a:8s} pada {pos[a]} -> {b:10s} pada {pos[b]}:  {kind} = {val}")
pts = {}
for i, j in combinations(range(6), 2):
    p = meet(lines[i], lines[j])
    if p is not None and 0 <= p[0] <= n and 0 <= p[1] <= n:
        pts.setdefault(p, set()).update({i, j})
print("number of distinct crossing points inside the site:", len(pts),
      "(52.62 'tat-sampata nava')")


def owner_of_point(x, y):
    r, c = int(y), int(x)
    for k, v in A.items():
        if any((rr, cc) == (r, c) for rr, cc, t in v):
            return k


print("crossing points (x east, y south), the pada they fall in, and its god:")
for (x, y), s in sorted(pts.items(), key=lambda t: (t[0][1], t[0][0])):
    on_centre = (x - H).denominator == 1 and (y - H).denominator == 1
    print(f"   ({str(x):>4},{str(y):>4})  pada (r={int(y)}, c={int(x)})  "
          f"pada centre: {on_centre}  god: {owner_of_point(x, y)}")

banner("M2. Equivalent vertex reading (Kramrisch 1946: lines from the 3rd "
       "perpendicular, counting the border line) and the alternative (4th)")
for k in (2, 3):
    fam1 = [k * s for s in (-1, 0, 1)]              # x - y = const
    fam2 = [n + k * s for s in (-1, 0, 1)]          # x + y = const
    P = sorted(((Fr(s + d, 2), Fr(s - d, 2)) for d in fam1 for s in fam2),
               key=lambda p: (p[1], p[0]))
    same = set(P) == set(pts)
    gods = [owner_of_point(*p) if all(q.denominator == 2 for q in p) else "vertex" for p in P]
    print(f"  lines from vertex index {k} on each side: x-y in {fam1}, x+y in {fam2}")
    print(f"     same nine points as C1: {same};  points: {[(str(a), str(b)) for a, b in P]}")
    print(f"     gods/locations: {gods}")

banner("M3. Parity theorem: where do the atimarmas fall?")
print("For an n x n grid with the two corner diagonals and their parallels at "
      "offset k (k counted in padas):")
rows = []
for nn in range(4, 33):
    for k in range(1, nn // 2):
        P = [(Fr(s + d, 2), Fr(s - d, 2)) for d in (-k, 0, k) for s in (nn - k, nn, nn + k)]
        at_centre = all((p[0] - H).denominator == 1 and (p[1] - H).denominator == 1 for p in P)
        at_vertex = all(p[0].denominator == 1 and p[1].denominator == 1 for p in P)
        rows.append((nn, k, at_centre, at_vertex))
ok_c = all(c == (nn % 2 == 1 and k % 2 == 0) for nn, k, c, v in rows)
ok_v = all(v == (nn % 2 == 0 and k % 2 == 0) for nn, k, c, v in rows)
mixed = all((not c and not v) == (k % 2 == 1) for nn, k, c, v in rows)
print("  checked n = 4..32 and every offset 1 <= k < n/2:")
print("   all nine crossings are PADA CENTRES  iff n odd and k even:", ok_c)
print("   all nine crossings are GRID VERTICES iff n even and k even:", ok_v)
print("   for k odd the nine points are mixed (centres, vertices and edge midpoints):", mixed)
print("  BS 81 (n=9, k=2): pada centres.  64-grid with k=2: grid vertices.")

banner("M4. Pada centres lying on the six vamsas (Iyer's 1884 reading of 52.57 "
       "takes 'the middles of the padas' as marmas)")
on = []
for r, c in product(range(n), range(n)):
    x, y = centre(r, c)
    if any(a * x + b * y == d for a, b, d in lines):
        on.append((r, c))
print("pada centres on at least one vamsa:", len(on), "of 81")
print("pada centres on two vamsas (= atimarmas):",
      sum(1 for r, c in on if sum(1 for a, b, d in lines if a * centre(r, c)[0] + b * centre(r, c)[1] == d) == 2))

banner("M5. Junction census (Kamikagama 18.16-17: catuska = meeting of 4 sutras, "
       "satka = 6, astaka = 8)")


def census(nn, diag_lines):
    """Count interior grid vertices by number of line-ends ('sutras') meeting there.
    Orthogonal grid lines give 4 rays at an interior vertex; each diagonal line
    through the vertex adds 2."""
    cnt = {4: 0, 6: 0, 8: 0}
    for x, y in product(range(1, nn), range(1, nn)):
        m = sum(1 for a, b, d in diag_lines if a * x + b * y == d)
        cnt[4 + 2 * m] += 1
    bound = 4 * (nn - 1)
    return cnt, bound


diag64 = [(1, -1, 0), (1, 1, 8)]
c64, b64 = census(8, diag64)
print(f"64-grid with the two karna-sutras only: catuska {c64[4]}, satka {c64[6]}, astaka {c64[8]}; "
      f"boundary junctions {b64} (+4 corners)")
print("   (Mayamata 7.42, OCR: '...sat-sat-sankhyabhis catuskaih ... astakenaikam' -- "
      "6x6 = 36 catuskas and one astaka agree with this count)")
diag64b = [(1, -1, s) for s in (-2, 0, 2)] + [(1, 1, s) for s in (6, 8, 10)]
c, b = census(8, diag64b)
print(f"64-grid with six vamsas (offset 2): catuska {c[4]}, satka {c[6]}, astaka {c[8]}")
c81, b81 = census(9, lines)
print(f"81-grid with the six vamsas of BS 52.61: catuska {c81[4]}, satka {c81[6]}, astaka {c81[8]}  "
      "(no vertex lies on two vamsas: the atimarmas are pada centres, M3)")
c, b = census(9, [(1, -1, 0), (1, 1, 9)])
print(f"81-grid with the two karna-sutras only: catuska {c[4]}, satka {c[6]}, astaka {c[8]}")

banner("M6. Size of a marma (52.62cd 'padasya astamsah'; Kamikagama 18.17)")
print("marma area = 1/8 pada; nine atimarmas cover 9/8 pada =", Fr(9, 8), "of 81 padas =",
      f"{9/8/81*100:.2f}% of the site")
print("as a disc centred on the crossing: radius = sqrt(1/(8 pi)) pada =",
      f"{(1/(8*3.141592653589793))**0.5:.4f} pada")
print("as a square: side = 1/sqrt(8) =", f"{8**-0.5:.4f} pada")
