"""Temple plan on the 64-pada grid (Brhatsamhita 55.10-12).

55.10ab  catuhsasti-padam karyam devatayatanam sada   (a temple always on 64 padas)
55.10cd  dvaram ca madhyamam ... samadikstham           (door in the middle, facing a cardinal point)
55.12ab  vistarardham bhaved garbho bhittayo 'nyah samantatah
                                                         (sanctum = half the breadth; walls all round)
55.12cd  garbhapadena vistirnam dvaram dvigunam ucchritam
                                                         (door 1/4 of the sanctum wide, twice as high)
"""
from fractions import Fraction as Fr
from common import banner, bs64, mm64, ap64, area

GARBHA = {(r, c) for r in range(2, 6) for c in range(2, 6)}   # central 4 x 4 of 8 x 8

INNER = {
    "BS64": ["Brahma", "Aryaman", "Vivasvat", "Mitra", "Prthividhara", "Apavatsa", "Apa",
             "Savitr", "Savitra", "Vibudhadhipati", "Jaya", "Rajayaksman", "Rudra"],
    "MM64": ["Brahma", "Aryaman", "Vivasvat", "Mitra", "Bhudhara", "Apa", "Apavatsa",
             "Savitr", "Savitra", "Indra", "Indraja", "Rudra", "Rudrajaya"],
    "AP64": ["Brahma", "Marici", "Vivasvat", "Mitra(Indra)", "Mahidhara", "Apavatsa",
             "Savitra", "Indra", "Rudra", "Apa", "Savitri", "Indrajaya", "Yaksa"],
}

banner("T1. Sanctum (garbha) = half the breadth = the central 4 x 4 of the 64-pada temple")
print("garbha area:", len(GARBHA), "padas = 1/4 of the plan; wall zone:", 64 - len(GARBHA), "padas")
for key, fn in (("BS64", bs64), ("MM64", mm64), ("AP64", ap64)):
    n, A = fn()
    inner = INNER[key]
    ia = sum(area(A[k]) for k in inner)
    inside = sum(Fr(1, 4) for k in inner for (r, c, t) in A[k] if (r, c) in GARBHA)
    outer_in = sum(Fr(1, 4) for k, v in A.items() if k not in inner
                   for (r, c, t) in v if (r, c) in GARBHA)
    print(f"{key}: 13 inner gods hold {ia} padas; {inside} of them inside the garbha; "
          f"outer gods inside the garbha: {outer_in}.  garbha == inner-13 region: "
          f"{ia == 16 and inside == 16 and outer_in == 0}")
print("""=> Only under the Brhatsamhita's own 64-pada allocation (52.55-56) does the
   sanctum prescribed in 55.12 coincide exactly with the territory of the 13 inner
   gods (Brahma and his twelve attendants); the walls then stand exactly on the
   32 pada-devatas.""")

banner("T2. Door: width = garbha/4 = 1 pada; height = 2 padas (55.12cd)")
print("door width in padas:", Fr(4, 4), "; on an 8-pada side the axis is a grid line (n even),")
print("so a door 'in the middle' straddles two padas, half on each side of the axial sutra.")
n, A = bs64()
for side, cells in (("east", [(3, 7), (4, 7)]), ("north", [(0, 3), (0, 4)])):
    who = [k for k, v in A.items() if any((r, c) in cells for r, c, t in v)]
    print(f"   {side} door straddles the border padas of: {who}")
