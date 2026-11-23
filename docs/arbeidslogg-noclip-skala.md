# Arbeidslogg: døgnet, bildene og feil skala i Noclip

Startet 2026-11-17. Brukerens valg: himmelen går gjennom et døgn over de hundre nivåene, innrammede bilder av rom man har vært i
(fra ens eget blikk), og «feil skala» med ekstra vekt – alle fire: man er liten, kjempemøbler, dukkehus og feil proporsjoner.
Alt er ucommittet til brukeren ber om det (commit = utgivelse, regel 2 i CLAUDE.md).

## Plan

### 1. Døgnet (status: ferdig)
- Ren logikk: `gen/noclip-sky.js` gir hvert nivå en blanding av to tider (`level.skyBlend = { from, to, t }`): dag til rundt 40,
  så gyllen time, skumring og natt fra rundt 88. Butikken til slutt er fortsatt lørdag ettermiddag (gyllen).
- `skyOf(level)` (core/windows.js) blander SKIES når `skyBlend` finnes; `level.sky` settes til nærmeste nøkkel (himmelkuppelen,
  glasstaket, sidepanelet). `cloneLevel` tar med blandingen. De sjeldne nivåene beholder sin egen himmel.

### 2. Man er liten (status: ferdig)
- Noen faste nivåer der spilleren er omtrent halvparten så stor: øyehøyde, radius, kroppshøyde og fart skaleres (`walker.js`,
  `core/crawl.js` canStand). Man kan stå oppreist i krypeganger. Skaleringen glir over i gangen inn og ut.
- Lyd: fottrinnene lettere. Kroppen (player-body) skaleres.

### 3. Bildene (status: ferdig)
- Ny gjenstand: innrammet fotografi på veggen (`build`, mount: wall). På noen nivåer fanger spillet et lite bilde fra kameraet
  (stille, et stykke inn i nivået); på faste senere nivåer henger det bildet. Uten fanget bilde: et bilde av butikken.
- Bildet lagres lite (JPEG) så det overlever Continue; feil ved lagring er stille (det er pynt, ikke fremgang).

### 4. Kjempemøbler og dukkehus (status: ferdig)
- `o.scale` på gjenstander gjennom hele kjeden: posituren, kollisjon, flater (`surface`), stabling, 3D, baking, samletegning,
  lagring (romformatet). Tester for hver del.
- Spesialrom: et rom med møbler i 2–3 × størrelse og høyt tak, og et dukkehus med alt i miniatyr. Faste plasser i Noclip.

### 5. Feil proporsjoner (status: ferdig)
- En gang som smalner og blir lavere mot enden (falskt perspektiv), en dør i dobbel størrelse og en bitte liten dør nede ved gulvet
  (gjenstander med skala mot veggen), og lignende små brudd.

## Fremdrift

- **Del 1 ferdig**: `gen/noclip-sky.js` (ARC: dag til 38, gyllen 60, skumring 74, natt fra 86), `blendSky`/`skyOf` i
  core/windows.js (bufret per blanding, sola blekner mot natt), satt i `zoneLevel` (også mezzaninen og landskapet; landskapet høyst
  skumring – natt ga et svart felt). De sjeldne nivåene (OWN_SKIES + de innendørs) har sin egen. Test: `noclip-sky.test.js`.
  Sett i nettleseren: nivå 30 (dag), 80 (blått kveldslys), 82 (landskapet i skumring).
- **Del 2 ferdig**: `gen/noclip-scale.js` (SMALL 0,45 på nivå 28, 51, 80, 92), `walker.size`/`scale` (glir med GROW 0,9/s) gir øyne,
  kropp (`body()`), radius, fart (0,4 + 0,6·scale), skritt og hopp (√scale); `canStand` og `crawlPrompt` tar kroppshøyden (liten går
  rett gjennom krypeganger). Satt i view3d/zones.js (begin, _cross, clear → 1). Kroppen (player-body) og fottrinnene følger med.
  Test: `noclip-scale.test.js`. Sett i nettleseren: kontoret på 51 (båsveggene over hodet), biblioteket på 80.
- **Del 3 ferdig**: `gen/noclip-photos.js` (PHOTOS: 9→33, 16→45, 29→64, 50→78, 70→93; tas etter 20 s, 10 m og med minst 5 m sikt,
  `viewDepth`; `placePhoto` fra makeZone), gjenstanden `photo` (props-rooms.js, bildet som egen del `photo` → define PHOTO i
  object-shader.js: bildet er grunnfargen, lyst av rommet; blankt, blekt bilde uten), `setPhoto` i world/objects.js (også på rammer
  som lastes etterpå), `view3d/noclip-photos.js` (snapshot: 320 × 240, sepia og mørke hjørner, JPEG i localStorage; ny tur tømmer,
  testturer lagrer ikke) via NoclipThings. GLSL endret: kjør nettlesersjekken med --hardware til slutt. Test: `noclip-photos.test.js`.
  Sett i nettleseren: tatt på 9, henger på 33.
- **Del 4 ferdig**: `core/object-scale.js` (objectSize, surfaceOf, legColliders, scaleFromJSON); `o.scale` i posituren (utstrekning,
  løft på veggen, flaten oppå), contact-shadows, fullSupport, objectColliders (`o.legs`: bare beina og platen stenger), 3D
  (tipOrigin med skalert størrelse) og romformatet (`scale`, `legs`). Spesialrommene i `gen/special-rooms-scale.js`: giantroom
  (kafébord og stoler × 2,6, krus oppå, taket minst 3 m – et høyt tak gjorde dem til vanlige møbler i en sal) og dollhouse (en stue
  × 0,3 med o.off). I Noclip for hånd på nivåer uten spesialrom: giantroom 45, 75, 99; dollhouse 57, 81. Prøvde lys per rute
  (level.hangs) for et 6,5 m tak – fjernet igjen da taket ble vanlig. Test: `object-scale.test.js`.
- **Del 5 ferdig**: gjenstanden `walldoor` (en dør som ikke går opp, props-rooms.js) med feil størrelse på faste nivåer
  (`gen/noclip-doors.js`: altfor høy × 1,7 på 17, 47, 69; bitte liten × 0,3 på 22, 38, 54, 85; placeWrongDoor fra makeZone), og
  spesialrommet `perspective` (gen/special-rooms-scale.js): et avlangt rom med dører bare i endene smalner til én rute og taket
  synker mot døren i enden (falskt perspektiv). Får sjelden plass; i Noclip på 23 (byttet med pillarforest, som også står på 70).
  Test: `wrong-proportions.test.js`. Sett i nettleseren: den lille døren på 22, gangen i et opplyst rom.
- **Alt ferdig 2026-11-18.** Ucommittet. «Coming next» i about/index.html har de fire punktene.
