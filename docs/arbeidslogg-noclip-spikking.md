# Arbeidslogg: spikking av Noclip

Startet 2026-11-20 (Claude). Brukerens valg: (1) hjelp når man står fast, (3) en robot som går gjennom alle 100 nivåene,
(4) det nye utseendet fra Level 0 (sprettlys, fargemåling) i andre temaer, lyd i overgangene mellom områdene, og ting fra brevene
(«Venter» i `docs/arbeidslogg-noclip-scener.md`). Alt er ucommittet til brukeren ber om det (commit = utgivelse, regel 2).

## Plan

1. **Hjelp når man står fast**: lyden fra sperretingen blir stille og trinnvis tydeligere (oftere, sterkere, hørbar lenger unna)
   etter 90 s, full etter 5 min, og ett hint i teksten etter 4 min (`world/gate-hint.js`, `view3d/noclip-gate.js`).
2. **Roboten**: går hvert nivå fra inngangen til tingen, bruker den, og ut døren – med kollisjonen fra spillet, i Node.
3. **Lyd i overgangene**: romklangen og bakgrunnen glir over når man krysser en skjøt mellom områdene.
4. **Utseendet i andre temaer**: sprettlys og målte farger for kontor, hotell og kjøpesenter (som Level 0).
5. **Ting fra brevene**: så mange av «Venter» som går.

## Fremdrift

- 2026-11-20: (1) ferdig med test (`test/gate-hint.test.js`).
- (2) ferdig: `test/noclip-bot.js` + `noclip-bot-1…4.test.js` (25 nivåer hver, ~25 s). Roboten fant og vi rettet:
  tingen bak møbler på 7, 16, 61, 78, 95 (ny `reachThing` i `gen/passage.js`, kalt etter `placeGate`; det tingen «står på» er nå
  bare det den står oppå, ikke en plante ved siden av); tingen på et platå 5 m oppe på 69 (`placeGate` bruker `walkReach` med
  høydene i tillegg til `reachableCells`); og aulaen på 69 der 92 % av gulvet ikke kunne nås (ny `footShare` i
  `gen/zone-paths.js`: `makeZone` lager nytt når under 60 % nås, opptil 10 forsøk). Roboten går rundt skjulte hindringer
  (skliestøtter) som en spiller, og hopper over ting på gallerier (rutenettet ser ikke dekkene).
- (3) ferdig: `audio/engine.js` – hvert lydbilde har sin egen utgang (`out`); et nytt tema mens lyden går, toner det gamle ut
  (`CROSSFADE.OUT` 2,2 s, rives etterpå) og det nye inn (1,6 s). Musikken går utenom og fortsetter som før. Test i
  `test/audio-engine.test.js`.
- (4) ferdig: sprettlys i kontor (+ stram glød), hotell og kjøpesenter. Kjøpesenterets tak 68 → 104; kontoret lite endret
  (mørkt teppe og tett, mørk tåke i Noclip-variantene), hotellet beholder den mørke stemningen.
- (5) ferdig, sett i bilder: sko (8), lapper (10, 23, 43), utklippstavler (41, `nightingale`), prislapp (48), gate 0 (62), rist
  som puster (65), høyttaler (26, trenger `speech/ellis.mp3` for å si noe), penn (66), blyantsvar (33/76). Underveis: 69 fikk vanlig størrelse (`OWN_SIZE`) og `makeZone` velger beste forsøk.
- 35 ferdig (2026-11-21): nivå 35 fikk bodene (`storage`, byttet med den vanlige kjelleren på 50). `cageBoxes` i
  `gen/story-more.js` finner bodene (6–9 ruter gulv, én dør), bruker esken som står der eller setter en så langt inn som den får
  plass med forsiden mot døren, og fester `boxname` (maskeringstape, `world/props-letters.js`) på forsiden. 129 av 137 boder fikk
  eske (resten er fulle); dørene er lukket, så man åpner og ser navnet. Sett i bilde med lommelykt (bodene er mørke).
