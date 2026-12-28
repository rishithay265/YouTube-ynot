# Tirumala Kubera-loan film: build brief (read all of it)

A 25 min 06 s Telugu documentary film for the YouTube channel TheGodmanFiles, built in code with Remotion.
Repo: /home/user/youtube-ynot (branch godmanfiles-tirumala-kubera-appu). Do NOT run git. Do NOT edit any other episode's files
(src/episodes/<other>, research/<other>, public/<other>); read them freely. The film before this one in the series is the model for
tone, structure and quality: src/episodes/puri/ (kit.tsx, shell.tsx, seg/s01.tsx..s10.tsx, three/*.tsx) and its API reference
research/puri/build-notes/KIT.md. This film must look at least as good, with more variety and more life in every shot.

The film asks ONE question: "కుబేరుడి అప్పు ఎక్కడ రాసి ఉంది?" (where is Kubera's loan written?) and looks in three places:
the Purana, the temple body's own printed books, and the published budget. It ends on the accounts that are read out to the Lord every morning.

## Inputs
- Narration (final, recorded): research/tirumala/NARRATION.txt (the story is below the dashed line; 78 paragraphs, index 0..77).
- Word timings: research/tirumala/align_words.json  {paras[], words[{p, w, s, e, c}], dur}  (s/e = seconds in the joined narration).
- Narration audio: out/tirumala/tirumala-narration-joined.wav (24 kHz mono, 1498.36 s).
- Facts with sources: research/tirumala/FACTS.md. Part 1 = safe lines with ids like C12, L4. Part 5 = things that must NOT be said or shown
  (read all of Part 5, and the picture cautions U33..U41 twice). Anything you put on screen must be supported by the narration or by a Part 1
  line. Source names for the source strip come from FACTS.md.

## Film rules (non-negotiable)
1. THE LORD AND PADMAVATHI DEVI ARE SHOWN AS THEMSELVES (the channel owner's decision, 28 Dec 2026; it replaces cautions U33 to U36 of
   FACTS.md Part 5). Sri Venkateswara Swami (Srinivasa) appears in His traditional, instantly recognisable form: dark complexion, tall
   jewelled gold crown, the broad white namam with its red centre line, shankha and chakra, heavy flower garlands, yellow silk, gold ornaments.
   Padmavathi Devi appears as the bride and goddess in Her traditional form (lotus, red and green silk, gold ornaments). Kubera, Brahma
   (four-faced), Shiva, Govindaraja Swami (reclining on Adisesha) and Akasha Raja appear in the same classical way. They appear in the
   PAINTINGS made for this film (ids 22 to 30 and 05, 06), in the tradition of classical South Indian devotional painting, and they are the
   visual stars of the story scenes: give them the best light, the slowest and most loving camera moves, glow, drifting petals, lamp flicker,
   parallax. What stays fixed is reverence: always serene and dignified, never caricatured, comic, worried, poor or begging; no puppet-like
   animation of limbs, eyes or lips (the painting is moved by camera, light and layers, not bent); no 3D model of a deity (it would look crude);
   nothing that pretends to be a photograph or video of the real sanctum.
2. Every picture of the past is an illustration, and the narrator says so. Story scenes (the Lord, the wedding, the loan paper, the feast)
   carry the top-right label "కథ · చిత్రకారుడి ఊహ". Reconstructions of real things (the old hundi, the morning reading, the counting hall, coins)
   carry "నమూనా చిత్రం · నిజమైన ఫోటో కాదు". No real footage, no photo-like view of the inside of the temple, and no aerial or drone-like
   move over the temple or its golden tower: cameras stay at eye level or look at objects, dioramas and paintings.
3. No living person's face or name; no likeness of any real person, past or present. People appear from behind or far away. Offices only
   (కలెక్టర్, మహంతు, కార్యనిర్వహణాధికారి). No party names, flags or symbols. No caste or community named.
4. The loan is the Lord's leela, told exactly as the temple body's own books tell it. Nothing on screen may read as "the story is false",
   as irony, or as a joke about debt. Never imply that offerings are misused or that the temple body hides anything. When we did not find
   something, the screen says "మాకు దొరకలేదు" or "మేము చూడలేదు": about us, never "లేదు" about the world, unless the narrator says లేదు.
5. Every claim wears one of four tags: గ్రంథంలో ఉంది (it is in the text) / జనం చెప్పుకునే మాట (a popular telling) / మాకు దొరకలేదు (we did not find it)
   / మా లెక్క (our own arithmetic). Quoted words show which book or record they come from and its year, and the source strip names it.
6. On-screen text is Telugu (numbers as digits: 14,00,000 · 1803 · ₹5,456.26 కోట్లు). Short lines, large type. Text on screen must agree with
   what the narrator is saying at that moment, word for word where it is a quote, and must never claim more than the narration does.
   Never the word "hymn". No upload days or schedules on screen. Hundi gifts are "కానుకలు", never "ఆదాయం" (except the budget head names the
   narrator reads out). The Lord takes honorific plural verbs (తీసుకున్నారు, రాశారు).
7. Do NOT put on screen: any rupee value, outstanding balance or interest total for Kubera's loan; a weight for the loan without the words
   "మా లెక్క" and both figures (about 4,760 kg and about 21,000 kg) together; "Brahma wrote the paper" as fact (Brahma dictated, Srinivasa wrote);
   "the hundi began on 25 July 1821"; "there is no loan line in the budget" (say: ప్రచురితమైన పద్దుల్లో ఆ పేరుతో ఏదీ మాకు కనిపించలేదు); "the Purana
   says until the end of Kali Yuga"; anything about the laddu ghee case, the counting-hall theft case, the 2018 jewels allegation, or any
   politics. No TTD logo, emblem, seal or book cover art: books appear as plain cloth-bound volumes with our own typeset label
   (year · language · kind of book).
8. Sanskrit and old-book quotes: show only words that the narration itself speaks (సహస్రాంతే, యావత్ కలియుగం, నిత్యైశ్వర్యో భవ, అశ్వత్థ రాజం,
   వడ్డికాసుల వాడె) or that a Part 1 line of FACTS.md quotes exactly. Script inside 3D documents and paintings is abstract strokes, never
   readable words.

## The look
- Calm, warm, documentary, devotional without being a bhajan video. Palette and type come from the kit (cream paper, teak, vermilion,
  lamp gold, plus this film's own accents: Tirumala hill green, turmeric yellow, deep maroon). Fonts Ramabhadra / Noto Serif Telugu / Anek Telugu.
- Three kinds of picture, mixed so the eye gets something new every 4 to 8 seconds and the frame never sits still:
  (a) 3D shots of objects and small dioramas with real materials and weight: the palm-leaf loan paper being incised line by line, gold coins
      pouring and stacking, the old brass hundi vessel with its hanging bag and two gongs, a money bag tied and sealed twice, a ledger opening,
      the bunch of keys, the peepal tree by the temple tank at dawn, a canal filling and fields turning green, gold bars stacking.
      Slow, weighty camera moves (dolly, orbit, crane); objects move with physical ease (a leaf settles, coins slide, a gong swings).
  (b) Painted stills (public/tirumala/art/NN_name.jpg) with slow camera moves and parallax text on top.
  (c) Motion graphics: the loan paper as a document card, the six-book comparison table, quote cards, counters, the year ribbon, budget bars,
      a schematic map of two rivers, the three-places board.
- Recurring devices (they give the film its spine):
  THE THREE-PLACES BOARD: పురాణం · దేవస్థానం పుస్తకాలు · బడ్జెట్. It appears in the hook, is updated when each place has been searched, and
  turns into the FOUR ANSWERS in the recap (పురాణంలో ఉందా? ఉంది · హుండీ, కలియుగాంతం ఆ పత్రంలో ఉన్నాయా? లేవు · దేవస్థానం లెక్కల్లో ఉందా?
  ప్రచురితమైన పద్దుల్లో ఆ పేరుతో లేదు · ఆ పత్రం ఎక్కడైనా భద్రంగా ఉందా? మాకు తెలియదు).
  THE LOAN PAPER: one document with six fields (అప్పు తీసుకున్నవారు, ఇచ్చినవాడు, కాలం, మొత్తం, గడువు, సాక్షులు) that fills in as the narrator reads it, and
  later shows three empty lines (వడ్డీ రేటు, హుండీ, కలియుగం ముగిసే వరకు) marked "ఈ పత్రంలో లేదు".
  THE YEAR RIBBON: 966 · 1491 · 1514 · 1803 · 1821 · 1843 · 1881 · 1933 · 1953 · 1987 · 2014 · 2022 · 2026.
- Nothing may overflow or overlap: keep all text inside x 56..1864, y 110..960 (chapter label is top-left, source strip bottom-left, the
  story / reconstruction label top-right, progress line at the very bottom).

## Tech
- Remotion 4.0.530, React 19, TypeScript strict. 1920x1080, 30 fps. three 0.171 + @react-three/fiber 9 + @remotion/three are installed.
- Everything is a pure function of the frame (no useFrame, no timers, no Math.random without a seed, no network, no async loading inside 3D:
  textures are generated in code with CanvasTexture inside useMemo).
- 3D renders on software graphics here: about 0.5 s per frame with one shadow-casting light, so 3D is rationed. At most ONE shadow-casting
  light per shot, shadow map 1024, modest geometry (no more than ~150 meshes in view; use instancing for coins, leaves, plates), no
  post-processing passes, no transmission/refraction materials. The whole film may spend about 7 minutes in 3D; each segment's allowance is below.
- Renders and stills go only through research/tirumala/stills.sh (it takes one of three shared render slots and waits if all are busy):
    research/tirumala/stills.sh <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
  Never call remotion directly. Other agents render at the same time: ask for a few stills per call, not dozens.
- Type-check:  cd /home/user/youtube-ynot && npx tsc --noEmit 2>&1 | grep -i tirumala | head -40

## Files (who owns what)
- src/episodes/tirumala/kit.tsx          2D kit: starts as a copy of the Puri kit (owner: "kit" agent)
- src/episodes/tirumala/shell.tsx        beat player, chrome, types: a copy of the Puri shell (owner: "kit" agent)
- src/episodes/tirumala/three/base.tsx   re-exports the Puri 3D base unchanged (Stage3D, useMat, lights, Dust, camPath...). Nobody edits it.
- src/episodes/tirumala/three/sets.tsx   this film's 3D sets (owner: "sets" agent)
- src/episodes/tirumala/three/props.tsx  this film's 3D props (owner: "props" agent)
- src/episodes/puri/three/props.tsx      READ-ONLY, may be imported: lamp, scale, coins, documents, keys, containers (see the Puri KIT.md)
- src/episodes/tirumala/seg/sNN.tsx      scenes of segment NN (owner: that segment's agent). Scaffolds are in place.
- research/tirumala/beats/sNN.json       beats and cue phrases of segment NN (owner: that segment's agent)
- src/episodes/tirumala/timeline/*.json  generated by research/tirumala/build.py (never edit by hand)
- research/tirumala/art/*  and  public/tirumala/art/*.jpg   paintings (owner: "art" agent)
- research/tirumala/build-notes/KIT.md   API reference that the foundation agents write and segment agents read (append only, with ">>")
- research/tirumala/build-notes/SEGMENTS.md   the shot plan (owner: "plan" agent)
- Scratch files, stills, logs: /tmp/claude-0/s/127804479880/scratchpad/tirumala_build/<your name>/  (never in the repo)
- Entries: src/tirumala.entry.tsx (TirumalaFilm, TirumalaKitDemo), src/tirumala-gallery.entry.tsx (G-<name>),
  src/episodes/tirumala/entries/sNN.entry.tsx (TirumalaSeg: one segment on the film's clock).

## Paintings (ids are fixed; code may refer to them before the files exist, a missing file must not crash a render)
Places and things (made): 01_hills_dawn · 02_temple_front · 03_tree_tank · 04_palm_leaf_desk · 05_kubera · 06_witnesses · 07_wedding_hall · 08_feast_rows ·
09_wedding_goods · 10_old_hundi_hall · 11_jewel_bundle · 12_collector_desk · 13_inscription_wall · 14_gold_shower · 15_canal_fields · 16_counting_hall ·
17_morning_reading (the empty seat: the question "ఎవరికి చదువుతారు?") · 18_golden_doors · 19_keys_tray · 20_town_gopuram · 21_village_temple
The Lord and the story (the film's key images): 22_srinivasa (the Lord in His traditional form, the hills behind) · 23_loan_deed (under the peepal
tree: Srinivasa writes the paper on a palm leaf, Brahma dictates, Kubera and Shiva beside them) · 24_kubera_bows (Kubera, hands joined, before
Srinivasa: "ఈ ధనమంతా నీదే స్వామీ") · 25_kalyanam (the wedding of Srinivasa and Padmavathi Devi) · 26_shiva_advice (the divine guests gathered,
Shiva speaking to Srinivasa) · 27_padmavathi (Padmavathi Devi as the bride) · 28_koluvu (the morning court: the Lord's small silver image on a
canopied golden throne, a tall lamp, one reader seen from behind with the open account book: the answer "స్వామికే") · 29_govindaraja (Govindaraja
Swami resting on Adisesha, a brass grain measure by His head) · 30_samavai_gift (a tenth-century noblewoman, seen from behind, offering a small
silver image of the Lord)

## 3D sets and props (names are fixed so the plan, the builders and the scene writers agree)
Sets (three/sets.tsx): HillsDawn · TreeTank · PillaredHall · DeskTop · CanalFields · CountingFloor
Props (three/props.tsx): PalmLeafDeed · GoldCoin (kinds: tanka, varaha, roman, modern) · CoinPile · CoinPour · OldHundi (brass vessel, hanging bag, two gongs) ·
MoneyBag (two seals) · KeyBunch · Ledger · PalmBundle · WeddingGoods · LeafPlates · JewelBundle · GoldBars · BookVolume
From the Puri film (import from '../../puri/three/props'): the oil lamp, balance scale, document sheets, and anything else its KIT.md lists.

## Segments (paragraph ranges, 0-based; film seconds; 3D allowance)
S01 p0-5    0:00-2:08   Hook: the loan paper and its three witnesses; the belief; one question, three places; how we work; variants.   3D <= 55 s
S02 p6-17   2:08-5:15   Which Purana; the story (hungry guests, Shiva's advice, Kubera's answer, the paper, money handed back, the feast).   3D <= 70 s
S03 p18-27  5:15-8:21   Three things not in the paper; 1,000 years against 4,32,000; six temple books side by side; "leela".               3D <= 30 s
S04 p28-35  8:21-11:15  Places you can visit; how old the written story is (1491, 1803, 1881); the two rivers; the Nawab's debt.           3D <= 35 s
S05 p36-40  11:15-13:32 The name వడ్డికాసులవాడు; nishka and Rama tanka; what 14 lakh coins would weigh; the Roman coin.                     3D <= 60 s
S06 p41-45  13:32-15:06 Inscriptions: Samavai, Krishnadevaraya, the temple as investor in canals.                                          3D <= 35 s
S07 p46-51  15:06-17:08 The hundi's history: 1803 report, two seals, 1881 vessel and gongs, 1953 jewels, 1831 forecast, who ran the temple. 3D <= 50 s
S08 p52-58  17:08-20:13 The 2026-27 budget heads; no head with Kubera's name; not a verdict; the 2014 RTI; the 2022 white paper.           3D <= 25 s
S09 p59-68  20:13-23:13 Counting the hundi; one day in numbers; the morning reading to the Lord; Anivara Asthanam and the keys.            3D <= 50 s
S10 p69-77  23:13-25:06 The four answers; Kubera's words and the 2015 book's line; the advice; sign-off "గోవిందా గోవింద".                 3D <= 20 s
Chapters (a beat must start on each of these paragraphs): 0, 6, 9, 14, 18, 21, 28, 31, 36, 38, 41, 46, 52, 57, 59, 63, 69.
