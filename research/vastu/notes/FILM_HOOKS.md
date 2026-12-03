# Film hooks: verse-backed facts and visuals

Every item below is either read in a cited text (locus given; Tripathi numbering for the
Brhatsamhita, Kern/Iyer = +1 chapter and +2 verses after v. 60) or computed by
`code/` (script and section given). There are no efficacy claims.

1. **A nameless giant, pinned face-down by the gods.** "Once there was a certain being,
   blocking heaven and earth with its body; the gods seized it and laid it face down"
   (BS 52.2). Each god stayed where he had grabbed it (52.3). *Visual:* a shadow figure
   pressed into a square of 81 cells, gods landing on its limbs.
2. **Head in the north-east.** "This person has his head in the north-east, face
   downward; on his head is Sikhin [Fire]" (BS 52.51). *Visual:* rotate the body 45° onto
   the grid diagonal.
3. **The body's mirror line is the grid's diagonal.** The gods the text puts on the
   head, face, chest, heart, genitals and feet are exactly the gods on the NE-SW diagonal;
   every other god has a mirror twin (BS 52.51-54; `schemes.py` S5). *Visual:* fold the
   maṇḍala along the diagonal so the twins meet.
4. **Fire in the north-east, Wind in the south-east, in the oldest text.** BS 52.43 reads
   "Anila [Wind] at the south-east corner" (also in Kern's 1865 edition). Later texts move
   Agni to the SE and put Isa in the NE (Mayamata 7.34-35; Kamikagama 17.52-55).
   *Visual:* two grids side by side, corner gods swapping places.
5. **Nine "super-vulnerable" points.** Six lines join named gods (BS 52.61); they cross at
   exactly nine atimarmas (52.62), each one-eighth of a cell (52.62; Kamikagama 18.17). All
   nine fall in and around Brahma's centre, on cell centres (`marma.py` M1, M3).
   *Visual:* draw the six lines, then light up the nine dots.
6. **"Do not oppress them."** Impure vessels, pegs, pillars or buried objects on a marma
   hurt the owner "in the corresponding limb" (BS 52.57-58). Kamikagama 18.20 says a
   building put on these points destroys the family. *Visual:* a pillar dropping onto a
   glowing dot.
7. **The shrine rule is a single line.** "In the north-east the god-house; the kitchen in
   the south-east; vessels in the south-west; wealth and grain in the north-west"
   (aiśānyāṃ devagṛham..., BS 52.116; Iyer 1884 53.118). *Visual:* the four corners
   filling in with icons.
8. **Temples on 64 cells, homes on 81.** "A house of a god is always made on sixty-four
   cells" (BS 55.10); "the sixty-four is for the gods, the 81 for men" (Kamikagama
   17.108). *Visual:* 8x8 versus 9x9 morph.
9. **The sanctum is exactly the field of the inner gods.** BS 55.12 makes the sanctum half
   the temple's breadth. On Varahamihira's own 64-cell grid that is precisely the
   territory of Brahma and his 12 attendants, and the walls stand on the 32 border gods
   (`temple.py` T1). *Visual:* walls rising on the outer ring and the sanctum lighting up.
10. **Thirty-two grid sizes, from 1 cell to 1,024.** The k-th plan has k x k cells, from
    sakala (1) to indrakanta/candrakanta (1,024) (Kamikagama 17.1-13; Manasara VII.2-50,
    Acharya tr.). In the Kamikagama Brahma always gets (k-6)^2 cells; a 19x19 entry that
    breaks the rule looks like a copyist's slip (`gridtypes.py` G2). *Visual:* grids
    zooming outward and Brahma's square swelling.
11. **The first stone goes in the south-east, not the north-east.** BS 52.110: "having
    worshipped, lay the first stone in the south-east corner", the rest clockwise. Iyer's
    1884 translation says "north-eastern". *Visual:* the stone moving from NE to SE with
    the Sanskrit highlighted.
12. **Rotate a flat 45° and its "north-east corner" disappears.** At 45° two corners are
    equally far from true NE (42.7° each for a 12x13 m plan) (`apartment.py` A2).
    *Visual:* a floor plan spinning under a fixed compass rose, with the NE wedge sliding
    off the corner onto a wall.
