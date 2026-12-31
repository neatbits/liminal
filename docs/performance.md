# Ytelse og visuell kontroll

## Gjenta målingen

`node scripts/measure-world.mjs` måler CPU-arbeid i Node: generering og lysbakte flater i
64 × 48 ruter, frø 6, for Office, Mall, Playroom og School. Én oppvarmingsrunde og medianen
av fem målinger per tema. Geometri og antall lys/objekter vises sammen med tiden.

`node scripts/check-scenes.mjs` starter Vite og en isolert hodeløs Chrome/Edge-profil.
Den laster modeller, kontrollerer shaderfeil og renderer temaene samt vinduer i dagslys,
gyllen time og natt. Skjermbilder lagres under `node_modules/.cache/`. Ingen e-post sendes.
Dette supplerer `npm run test:browser`, som tester brukerflytene i produksjonsbygget.

## Måling 22. oktober 2026

Samme maskin og Node 24.15.0, før/etter endringene i lysoppslag og automatisk vindustetthet:

| Tema | Lysbakte flater før | Etter | Automatisk antall vinduer før → etter |
| --- | ---: | ---: | ---: |
| Office | 117,77 ms | 81,07 ms | 110 → 22 |
| Mall | 303,09 ms | 246,07 ms | 0 → 0 |
| Playroom | 142,16 ms | 95,55 ms | 76 → 13 |
| School | 112,36 ms | 80,85 ms | 126 → 32 |

Dette er omtrent 19–33 % kortere tid for lysbaking og flatebygging i disse rommene. Andre frø
og maskiner vil variere. Vinduer har 25 % av tidligere plasseringssannsynlighet; hvert enkelt
rom vil variere rundt dette. Tettheten testes over 40 frø per tema.

Målingen omfatter ikke nedlasting/dekoding av modeller, maling av canvas-teksturer, all
øvrig verdensgeometri eller GPU-rendering. Mall har uendret antall flatevertexer i målingen.
FPS, mobilbruk, GPU-minne og effekten av ny gulvglans må måles på fysisk maskinvare før
det gis løfter om bildefrekvens. SwiftShader egner seg til funksjonskontroll, ikke GPU-benchmark.

## Bevar disse egenskapene

- Vannets absorpsjon må følge den synlige bunnen/veggen, ikke dybdesonen rett under vannflaten.
  `water/refraction.js` leser dybde fra det eksisterende brytningspasset; ingen ekstra renderpass.
  Inverter den faktiske skrå klippeprojeksjonen, ikke `projectionMatrixInverse`/near/far fra
  originalkameraet. Dybdeteksturen følger render targetets størrelse og frigjøring. Dette gir
  ett ekstra teksturoppslag per vannpiksel og en dybdetekstur i brytningsbildets oppløsning.
  Enkel vannkvalitet bruker jevn optisk tykkelse uten brytningspass. Kjør
  `node scripts/check-water-depth.mjs`: fire kamerabilder/modi og ti GPU/raycast-prøver.
  Den kontrollerer også landing i vann ved 0 % bakgrunnsbølger: synlige plaskringer i alle
  tre vannkvaliteter, ingen bakgrunnsbevegelse, og stille vann igjen når ringene dør ut.
  `waterWaves` styrer bare bakgrunnsbølger; ringer fra plask og gange må aldri skaleres bort.

- `world/light-grid.js` gjenbruker lyskandidater fra de samme romlige bøttene, med maksimalt
  512 bufrede kandidatsett. `near` gir kandidater, ikke en eksakt sirkulær radius.
  Lysbakingen sjekker fortsatt eksakt avstand, normaler og siktlinje. Behandle listen som skrivebeskyttet.
- `lightSampleKey` bruker tall bare for eksakt representerbare 5 cm-punkter med normal på
  0,25-gitteret innenfor faste grenser (gjenstandene avrundes dit i `object-light.js`, før
  nøkkelen). Tilbakekonvertering må gi identiske koordinater. Alle andre punkter får tapsfri
  strengnøkkel, også svært små høydeforskjeller. Ikke rund punkter inne i selve nøkkelen.
- `objectSample` (gjenstander) regner siktlinjene fra selve 5 cm-punktet, med start 2 cm mot
  hvert lys (vannrett), i stedet for 2 cm ut langs normalen som flatene (`sample`) trenger ved
  rutegrensene. Dermed gjenbrukes de for alle normalene og begge sidene der (i snitt 7 prøver per
  punkt i Mall). Eget buffer (svaret avhenger ikke av rekkefølgen), frigjort med
  `releaseObjectSamples` når gjenstandene er bakt. Ikke bruk objectSample for flater.
  Nærbilder mot gammel baking: møbler høyst 3–19 av 255 nivåer (snitt ≤ 0,11). Halvveggene
  endres synlig og riktigere: toppen skygget før for seg selv (startpunktet lå inne i veggens
  skyggeboks), nå får den lys ovenfra. `test/object-light.test.js` dekker selvskyggen.
- Nabovinduer telles med høyst 29 ruteoppslag per vindu, i stedet for alle par. Dermed
  beholdes dagslysets normalisering også i rom med mange håndmalte vinduer.
- `createObjects` deler én `poser(level)` mellom modeller. Lag en ny ved endring av rommet.
- Karm, vindusbrett (utenfor Poolrooms) og eventuelle sprosser er geometri i én materialgruppe. Glasset
  har en prosedyretekstur med himmel, disig silhuett og refleksstriper, uten ekstra renderpass.
  Sprosser krever `theme.window.bars === true` (School, Hotel, Basement). Poolrooms har hele
  innfelte glassfelt og solflekker uten sprosseskygge. Tematilpasset utsikt har analytisk dybde
  uten ekstra renderpass; se `docs/windows.md` for profil, sammenslåing og GPU-kontroll.
- `world/wayfinding.js` legger sparsom dekor på rette vegger uten vinduer/formede hjørner.
  Maksimalt 24 skilt, ett atlas og én mesh per rom. Skiltene endrer ikke lagrede romdata.
- Mall og School bruker eksisterende glansshader på utvalgte gulv. Playroom beholder matte
  skummaterialer. Nye teksturer males én gang og deles via teksturregisteret.
- Level 0 (`textures/yellow.js`) har jevnere, lysere tapet og teppe uten mørke fuktflekker
  eller vannringer. `carpetDamp` er beholdt som historisk teksturnøkkel. Den renere himlingen
  har egen nøkkel, `levelZeroCeiling`; ikke bytt ut den delte `ceilingTiles` for andre temaer.
  Gulfarge, mønster, matte fibre og lysrør er fortsatt en del av uttrykket. Tapet og himling er gule (ca. `#d9bd5e` og
  `#dec97c`), og `ceilingTiles` tar `base` og `grid`, så fargen ikke smitter over på temaene som deler himlingen. Materialendringene
  krever ingen nye renderpass. Sammenlign med `node scripts/check-scenes.mjs level0 windows-day`;
  uten argumenter kontrollerer skriptet alle referansescenene.
  Fargene er målt på skjermen mot ekte Level 0-bilder (lyset og fargebehandlingen drar mot mettet oransje, så teksturene er
  dempet og dratt mot grønngult: `tone`, `WALL`, `CARPET`, `CEILING` i `textures/yellow.js`). Sprettlyset fra gulvet
  (`theme.bounce`, `world/bounce.js`) dobler antallet lyskilder i bakingen: 64 × 64 Level 0 gikk fra 1,1–1,3 s til 1,5–1,7 s
  (Node, `buildWorldMeshes`). Gløden rundt lyspanelene er stram (`bloomRadius` 0,12 i temaet, `view3d/postfx.js`).
- Tema-id `office` og lagrede romnavn er uendret. Temaets etikett er «The Office»;
  eksempelet «The Office at 3 AM» har eksplisitt nattehimmel.

## Store Poolrooms og Playroom: mindre geometri per bilde

`node scripts/measure-render.mjs` måler antall innsendte trekanter og tegnekommandoer i
genererte rom på 48 × 40 og 96 × 80, frø 6, med tre kameravinkler fra samme startpunkt.
Rendererens `info.autoReset` er midlertidig av, så tellingen omfatter alle pass, inkludert
speiling og brytning i Poolrooms. Målingen bruker redusert etterbehandling og 50 % oppløsning
for å kunne gjentas raskt i SwiftShader; vannets speiling/brytning er på. Oppløsningen endrer
ikke geometritellingen. Resultater lagres i `node_modules/.cache/render-measure.json`.

Før/etter denne inndelingen i samme arbeidsområde, før løse fysikkballer ble lagt til, 22. oktober 2026. Gjennomsnitt av de tre
kameravinklene, avrundet:

| Tema / størrelse | Trekanter før | Etter | Reduksjon | Tegnekommandoer før → etter |
| --- | ---: | ---: | ---: | ---: |
| Poolrooms 48 × 40 | 194 777 | 149 527 | 23,2 % | 73 → 117 |
| Poolrooms 96 × 80 | 695 460 | 582 118 | 16,3 % | 174 → 306 |
| Playroom 48 × 40 | 2 915 635 | 1 270 533 | 56,4 % | 31 → 57 |
| Playroom 96 × 80 | 8 143 169 | 2 650 139 | 67,5 % | 140 → 215 |

Dette er redusert innsendt geometri, ikke en dokumentert FPS-økning. Inndelingen gir flere
tegnekommandoer; CPU-kostnaden ved dem må veies mot mindre vertexarbeid på fysisk GPU.
Fordelen er størst i gåmodus med deler av rommet utenfor kameraet. En oversikt som viser hele
rommet trenger fortsatt all geometrien. Modeller, vannets pikselarbeid og fysikk koster fortsatt;
store rom kan fortsatt trenge lavere oppløsning/vannkvalitet på svake maskiner.

- `world/chunks.js` deler store `MeshData`-flater i 16 × 16 m-grupper fra hele firkanter.
  Under 8192 vertexer beholdes en flate samlet. Posisjon, UV, bakt lys, blink og omløp kopieres
  uendret; ingenting forenkles eller fjernes. Bounds beregnes fra reell geometri, så firkanter
  som går over en gruppegrense blir med. Gruppene deler materialer/uniforms.
- Three.js tester hver gruppe mot kameraet for hvert pass, også speil-/brytningskameraene.
  Ikke frys `visible` ut fra hovedkameraet; det kan skjule flater som speilet trenger.
- `world/balls.js` deler de samme ballinstansene i 8 × 8 m-grupper med én delt geometri og
  ett delt materiale. `balls.mesh` er nå en Group; barna er InstancedMesh. Antall baller og
  detaljnivå er uendret. Konservativ boundsmargin omfatter maksimal forskyvning fra alle åtte
  kjølvannspunkter. Shaderen hopper over punkter med null styrke; pause oppfører seg som før.
- Kall `dispose()` på hver instansgruppe, deretter én gang på delt geometri/materiale.
  Rendererens instansattributter må frigjøres ved nivåbytte. `world.stats.vertices` teller nå
  også ballinstansene; høyere rapportert total betyr ikke at flere baller er lagt til.
- Skriptet sammenligner selve canvas-bildet med og uten frustum-culling ved samme tid/kamera.
  Testscenene gir identiske piksler, inkludert vannpass og aktivt kjølvann ved gruppegrenser.
  `test/chunks.test.js` kontrollerer at alle originale firkanter/attributter bevares;
  `test/ball-chunks.test.js` kontrollerer instanser, bounds, uniforms, pause og frigjøring.

Neste ytelsesrunde bør måle GPU-frame-tid på fysisk maskinvare, spesielt vannpass,
fulle oversikter og store mengder modeller, før ytterligere endringer av detaljnivå.

Løse baller med begrenset fysikk og mer ujevne ballbinger er dokumentert i `docs/play-balls.md`.
Den tette ballmassen beholder instansgruppene; hele bassenget skal ikke gis individuell fysikk.

## Måling 24. oktober 2026: modeller, ballbinger og tegnekall

Brukerrapport 24. oktober 2026: flytende på Samsung Galaxy S25+ (toppmodell). Mellomklasse- og
eldre telefoner er ikke testet ennå – det er der gevinsten bør bekreftes.

Lastetid varierer mye med varme på en bærbar maskin (samme bygg: 0,6–1,0 s); sammenlign derfor
vekselvis med og uten en endring i samme økt, ikke med tall fra en annen dag.

Ekte GPU (RTX 5070 Ti Laptop, ANGLE/D3D11), 1600 × 900, Full effekter, faste frø (Mall: frø 7,
`gallery`). Bildetid måles med `readPixels` etter hvert bilde, så vsync ikke skjuler den. På dette
kortet er bildetiden 1–8 ms før og etter; gevinsten gjelder svakere GPU-er og mobil (færre
vertexer og tegnekall), og må bekreftes der.

| Rom / visning | Før | Etter |
| --- | ---: | ---: |
| Playroom gåmodus, trekanter | 1 187 341 | 407 419 |
| Mall gåmodus, trekanter | 3 585 440 | 1 754 218 |
| Mall gåmodus, tegnekall (alle pass) | 1 420 | 646 |
| Office gåmodus, trekanter | 199 085 | 119 071 |
| Mall lastetid, bufrede modeller (A/B, bare lysbakingen) | ~3,0 s | ~1,2 s |

- Ballbinger: grupper lenger unna enn `BALL_LOD_DISTANCE` (6 m fra gruppens kant) bytter til
  impostorer. Et grovt ikosaeder (20 trekanter) ble forkastet: sekskantet på nært hold.
- `object-batches.js`: 32 m-grupper ga knapt færre kall (1113 → 1068), men 10 % flere
  trekanter; 16 m beholdes.
- `object-parts.js` + `object-atlas.js`: like materialer slås sammen, teksturer med ellers likt
  utseende (UV innenfor 0–1, flipY = false) får et atlas per modell (maks 4096, 8 px kant) og
  fargedeler en palett. Piksler mot uten sammenslåing: kassaapparat/TV-benk/kiosk identiske,
  HiFi 0,05 % og apotekhylle 0,3 % av pikslene med små filtreringsforskjeller ved flisekanter.
  Skjermstøy (`screen`, UV-områder) og arkadekassene (bytter tekstur per del) holdes utenfor.
- Gulvspeilingen (Mall) står for omtrent en tredel av kallene; møbler lenger unna enn 12 m og
  kontaktskygger er utelatt der, uten synlig forskjell i referansebildet.
- Lysbaking av gjenstander er fortsatt det tyngste ved lasting (~0,9 s i Mall), nå mest selve
  lysløkken (avstand og vinkel per kandidat). Neste steg kan være å bake i en worker.

## Måling 28. oktober 2026: fysikken i store nivåer

Brukerrapport: gåmodus i store nivåer blir tung, og lavere grafikk hjelper lite – altså CPU, ikke GPU.
Målt i hodeløs Chrome (SwiftShader) med JS-tid per bilde i gåmodus, nivåer i størrelsen Huge (frø 5),
60 bilder fra startpunktet. Tegningen (`postfx.render`) var 1–6 ms i Level 0/Poolrooms/Office; det tunge
var `play.update` → `SoftPhysics.step` (cannon-es) for løse gjenstander (stoler, baller), selv med
bare 19–32 av dem:

| Nivå (Huge) | Kropper (faste) | Fysikk før | Etter |
| --- | ---: | ---: | ---: |
| Level 0, 88 × 79 | 793 (773) | 9,0 ms | 2,0 ms |
| Poolrooms, 88 × 79 | 1 524 (1 491) | 16,6 ms | 4,1 ms |
| Playroom, 88 × 79 (193 klosser/baller), de første sekundene | 1 511 (1 317) | ~15 ms | 9,8 ms |
| Playroom etter 15 s (klossene sover, 24 baller ruller) | | | 1,5 ms |

- `SAPBroadphase` bryter ikke søket for par av to faste kropper, så alle vegg-/gulvbokser sjekkes mot
  hverandre hvert steg (kvadratisk). `world/mover-broadphase.js` søker bare fra det som beveger seg
  (våkne kropper mot de faste i et 4 m-rutenett rundt seg og mot de andre som beveger seg, sovende bare
  mot de andre som beveger seg; svært store faste kropper som gulvplanet sjekkes alltid) med AABB +
  cannons kuletest. Søket i Playroom: 5,9 → 1,1 ms. Samme
  mulige kontakter (`test/mover-broadphase.test.js` mot en fullstendig sjekk av alle par). Merk: cannon
  merker ikke AABB-en utdatert når `position` settes etter at formen er lagt til – faste kropper regnes
  derfor ut én gang, de som beveger seg hvert steg.
- `ArrayCollisionMatrix` har én plass per par av kropper (≈ 1,2 mill. i Poolrooms Huge, to stykker) og
  nullstilles hvert steg; `ObjectCollisionMatrix` lagrer bare parene som berører hverandre.
- Gjenstående: Mall Huge har ~1 000 tegnekall (alle pass) og 10–20 ms CPU i `render` i SwiftShader;
  det må måles på ekte GPU før noe endres. Tåken gjør alt utenfor ~2,5/tetthet m usynlig (60–200 m),
  så en kortere `camera.far` i gåmodus gir bare noe i de aller største nivåene.

## Måling 3. november 2026: lyskart (Lighting detail: Detailed)

Lyskartene (`world/lightmap.js`, `world/lightmapper.js`) regnes ut etter at verdenen er bygget, i det felles
tidsbudsjettet (6 ms per bilde, `world/frame-budget.js`), og byttes inn når de er ferdige. De venter bak bakingen av
gjenstandene (`{ wait: true }`): et Noclip-område vises først når gjenstandene er bakt, så de må ikke stå bak et lyskart
(7. november: neste område klart etter 1–4 s i stedet for 4 s til over 9 s med Detailed). Målt på ekte GPU
(Intel, ANGLE D3D11) med `generateLevel`, frø 3, tid fra bygget til byttet og det lengste bildet etter de fem første:

| Nivå | Firkanter | Atlas (teksler) | Utregning | Lengste bilde, Standard → Detailed |
| --- | ---: | ---: | ---: | --- |
| Level 0, 80 × 60 | 44 324 | 413 696 | 0,9 s | 12 → 16 ms |
| Office, 100 × 80 | 29 182 | 512 000 | 0,9–1,5 s | 24 → 16 ms |
| Hotel, 90 × 70 | 88 966 | 770 048 | 1,9 s | 29 → 23 ms |
| Level 0, 128 × 128 | 64 379 | 1 122 304 | 2,6 s | 21 ms |

- Uten forhåndskompilering ga byttet ett bilde på 260–300 ms første gang et tema fikk lyskart. `compileAsync` mot
  skjermen hjalp ikke: verdenen tegnes til etterbehandlingens buffer (uten tonemapping, lineært), så det ble en
  annen variant. Kompileres nå mot `postfx.composer.readBuffer` (view3d/viewer.js, `setLightmapGpu`).
- Lysprøvene i lyskartet bruker `sampleFresh` (uten buffer): tekselpunktene ligger ikke på 5 cm-rutenettet til
  `lightSampleKey`, og en bufret prøve per teksel ville gitt hundretusenvis av strengnøkler.
- `BUDGET` (1,5 mill. teksler) og `MAX` (4096²) senker tettheten i de største nivåene i stedet for å vente lenge.
- Minne: 8 byte per teksel (to RGBA8-teksturer), ca. 6 MB for et nivå på 100 × 80.

## Måling 4. november 2026: vannvalgene (Water)

Eksempelet The Poolrooms, gåmodus med blikket utover vannet, 1920 × 1080, Effects: Full, ekte GPU (Intel, ANGLE D3D11),
snitt av 60 bilder etter `readPixels` (to runder):

| Water | Per bilde |
| --- | ---: |
| Normal | 10,8–11,0 ms |
| Detailed | 16,3–18,3 ms |
| Realistic | 15,5–15,9 ms |

Realistic koster det samme som Detailed: det er speil- og brytningsbildet i full oppløsning som teller, ikke støyen,
de ekstra teksturprøvene i vannet (tre for brytningen, tre for speilingen) eller kaustikken i tre fargekanaler.

## Måling 23. desember 2026: hakking mellom nivåene i Noclip

`node scripts/measure-noclip-seams.mjs --hardware 2 4` går østover fra nivå 2 over fire skjøter (1920 × 1080) og skriver
bildetider (median/p95/p99/maks), de tregeste funksjonene per langt bilde (CPU-profil), trege GL-kall (programkompilering,
teksturopplasting) og når `_assemble`/`_cross`/`_arrived` kjørte. `LONG=50` endrer grensen, `TRACE=1` lagrer en Chrome-trace.
Profilen: `node_modules/.cache/noclip-seams.cpuprofile`.

På Intel-iGPU (ANGLE/D3D11) tar en stor flateshader 0,45–3,3 s å kompilere i D3D (byens 3,2 s), og et synkront kall mot
programmet før det er ferdig stopper hele bildet. Derfor: kompiler før noe tegnes (`compileAsync`, også gjenstander som kommer
etter at området vises: `objects.prepare`), behold programmene som går igjen (byen, skybakeren), last store teksturer opp i
strimler (`world/texture-strips.js`) og del de faste (himmelpanoramaet). Før → etter: p99 121–163 → ~79 ms, bilder over 70 ms
77–180 → 35–51. Igjen: stopp på GPU-siden (CPU-en venter) på 200–800 ms rett etter skjøter, særlig når lekerommet vises,
og av og til ett på ~2,5 s; byen rundt bygges fortsatt på ~75 ms og `batchMeshes` slår sammen gjenstandene på ~150 ms.

## Måling 23. desember 2026: Ultra og stopp ved skjøtene (RTX 5070 Ti)

`node scripts/measure-frame.mjs --preset=ultra --size=2560x1600 2 8 26` måler GPU per pass, CPU, tegnekall og trekanter i fire
retninger (`--shots=mappe` lagrer bildene, `--intel` velger iGPU-en). `PRESET=ultra node scripts/measure-noclip-seams.mjs --hardware 5 4`
måler skjøtene. **Maskinen varierer 2–5 ganger** med varme og strøm: kjør alltid før og etter om hverandre, eller sammenlign tegnekall.

| Utsikt (to runder) | tegnekall før → etter | trekanter | ms per bilde |
| --- | --- | --- | --- |
| Nivå 26, 0° | 1459–1654 → 514–735 | 5,7–6,1 → 0,8–2,0 M | 51–56 → 29–30 |
| Nivå 8, 0° | 1327–1538 → 935–938 | 3,3–3,6 → 2,3 M | 63–88 → 40–62 |

De lette utsiktene er omtrent som før. CPU-en (tegnekallene) er flaskehalsen, ikke skjermkortet.

Skjøtene, nivå 5 → 9: lengste bilde 5,7–7,4 s → 0,4–0,8 s når maskinen går normalt (opptil 2 s når den struper seg). De lange stoppene
var D3D: et program som brukes før det er ferdig kompilert, stanser hele GPU-prosessen. D3D limer inn hvert funksjonskall, så **en tung
GLSL-funksjon skal kalles ett sted**: byens skyggelegger gikk fra 4,2 til 1,9 s alene bare ved å slå sammen to like kall. Sporing:
`TRACE=1 TRACE_CATS="gpu,gpu.angle,toplevel,disabled-by-default-gpu.service"` viser `D3DCompile` med HLSL-kilden.

Behold: naboene skjules bare under tegningen (`ZoneSights.hide`/`show`); speilene og proben ser alt. Pikseloppsett i WebGL settes
gjennom `renderer.state.pixelStorei` – three.js husker verdiene, og et direkte kall gir snudde teksturer senere.

## Måling 24. desember 2026: tegnekall fra gjenstander og dører

`measure-frame` på Ultra, RTX 5070 Ti. Tegnekall før → etter i den retningen som er nevnt:

| Utsikt | tegnekall |
| --- | --- |
| Nivå 5, 0° | 553 → 285 |
| Nivå 8, 180° | 1060 → 608 |
| Nivå 33, 0° | 587 → 379 |
| Nivå 34, 0° | 1184 → 720 |
| Nivå 35, 0° | 739 → 357 |
| Nivå 3, 0° | 271 → 161 |

Nivå 8 ved 0° (vann og speil) og nivå 11, 22, 26 og 57 er nesten uendret. Maskinen strupet seg opptil 10 ganger under målingen, så
tidene er usikre: en tidlig runde om hverandre, før løse gjenstander og dører ble samlet, ga CPU 611 → 544 ms og GPU 337 → 305 ms
summert over 36 utsikter. Stoppene ved skjøtene (33 → 36) var like innenfor støyen. Ikke målt på Intel-iGPU eller i Electron.

Behold:
- Geometri i `parts()` må ha indeks (`withIndex`), ellers blir gjenstanden ikke samlet.
- En original som er slått sammen, har `userData.replaced`; kode som viser skjulte ting igjen, må hoppe over den.
- Det som flytter en løs gjenstand, må kalle `objects.follow(item)` (dører: `resting.follow`), ellers står kopien igjen i samlingen.
- Nye slags gjenstander som beveger seg, må utelukkes i `staysPut`.
- Etter endringer i `still-matrix.js`, skjøtene eller samlingen: `node scripts/check-all-levels.mjs <mappe> 1 34 --hardware` (og 34 67, 67 100 samtidig, under to minutter i alt).
- Scenen har `matrixAutoUpdate = false`; flytt ting ved å endre posisjon, dreining eller størrelse, ikke matrisen direkte.

Igjen å hente: vannspeilingen på nivå 8, gjenstander med hver sin tekstur (rulleport, stereo, kasse) og de 127 skiltene på nivå 35.

## Måling 24. desember 2026: blir Noclip tyngre av å gå?

`node scripts/measure-noclip-growth.mjs --hardware 12 30` går fra nivå 12 til 30 og starter så på nytt rett på nivå 30, med samme ståsted
(RTX 5070 Ti Laptop, 1920 × 1080, balanced). Geometri, objekter, JS-heap og lyttere vokste ikke. Teksturene gjorde det:

| Nivå 30 | teksturer | teksturminne | minne på kortet |
| --- | --- | --- | --- |
| Gått dit, før | 521 | 1538 MB | 2083 MB |
| Gått dit, etter | 179 | 579 MB | 1148 MB |
| Startet rett der | 163 | 572 MB | 933 MB |

Teksturene er delt og bufret, så verdenen som kastes, eier dem ikke. `view3d/zone-textures.js` tar dem bort når ingen verden bruker dem.
De utpakkede bildene ligger fortsatt i vanlig minne (bufferne i `model-load.js` og `textures/`); hvor mye det blir, er ikke målt.

**Bildetidene i denne målingen kan ikke tilskrives rettelsen.** Maskinen struper seg etter rundt 20 s: stille på nivå 30 gikk bildetiden fra
9,7 til 16–25 ms, mens CPU-ytelsen falt fra 58 til 11 % og GPU-en var strømbegrenset til 35 W (P5). Sammenlign derfor teksturer og minne, ikke ms.

## Måling 24. desember 2026: maskinen struper seg etter noen nivåer

`node scripts/measure-heat.mjs 2 walk:80` (Ultra, 5120 × 1440, RTX 5070 Ti Laptop, balansert modus, nystartet maskin) går østover fra nivå 2:

| | strømgrense GPU | temperatur | CPU-ytelse | bilder/s |
| --- | --- | --- | --- | --- |
| Hvile før | 94–95 W | 79 °C | 200 % | |
| Nivå 3–9 | 67–95 W | 86–89 °C (varmegrensen er 87) | 130–190 % | 32–159 |
| Nivå 10–11 | **35 W** | 84–89 °C | **11–12 %** | 71 → 5 |
| Etter lukking | 35 W | 80 °C | 10–11 % | |

Kortet senket klokken av varme (`SW thermal slowdown`, 0x20) i nesten et minutt før maskinen låste seg. Stille på nivå 30, i 75 s på samme maskin,
låste den seg ikke (46–50 W, høyst 85 °C).

Samme tur på samme maskin i **ytelsesmodus** (Fn+Q, rødt lys), ti minutter senere og uten omstart: strømgrense 115–140 W, høyst 77 °C, CPU-ytelse
156–206 %, ingen struping gjennom nivå 2–12, og 54 °C 18 s etter lukking. Byttet av modus løste også opp den låste tilstanden (35 → 140 W).
Etterpå, tilbake i **balansert modus** og fra kald maskin (47 °C): høyst 67 °C, 65–95 W, ingen struping gjennom nivå 2–12. Balansert modus i seg selv
er altså ikke årsaken: viftestyringen så ut til å ha hengt seg, og byttet av modus løste den opp (mest sannsynlig, ikke bevist; viftetallene kan ikke leses
uten administrator). Kortet på nesten 80 °C uten spill er kjennetegnet. Noter temperaturen i hvile før nye målinger.

## Måling 30. desember 2026: naboområdet settes sammen i steg

`WAIT=5000 LONG=30 node scripts/measure-noclip-seams.mjs --hardware <fra> 6`, RTX 5070 Ti Laptop, 1920 × 1080, balanced. Bilder over 30 ms
fra den første gangen man går (oppstarten av målingen er ikke med), én runde før og én etter:

| Skjøter | før | etter |
| --- | --- | --- |
| 5 → 11 | 6 (35–111 ms) | 0 |
| 30 → 36 | 5 (49–90 ms) | 1 (89 ms) |

Hakkene var `_assemble` 250 ms etter skjøten: `buildWorld` i ett bilde, og byen regnet ut på nytt fordi naboen kom mens den ble laget.

Behold:
- Tungt arbeid i `worldSteps` (world/build.js) skal ha en `yield` foran seg, og store løkker en i hver runde (`swingDoorSteps`, `surfaceSteps`).
- Området kan bli forlatt mens det settes sammen: `prepareZone` gjør det ferdig og kaster det (`alive`).
- En ny variant av byens skyggelegger må inn i `view3d/city-warm.js`.

Igjen: første tegning av den blanke gulvspeilingen (30 → 31, 60–90 ms, på GPU-siden) og havet på nivå 78 (`createSea` regner ut havnebyen, 40 ms). Ikke målt på Intel-iGPU.

## Måling 30. desember 2026: stopp på 0,2–2,7 s i selve programmet

`node scripts/desktop.mjs scripts/measure-desktop-seams.mjs [fra=1] [skjøter=5] [vent=6000] [fresh] [gpucanvas]` (etter `npx vite build`) går gjennom skjøtene i
Electron. Målt i 5120 × 1440 på Ultra (RTX 5070 Ti Laptop). Testnettleseren (`measure-noclip-seams.mjs`) viste bare 0,1–0,3 s: **mål alltid i programmet også.**

| Skjøtene 8 → 14, bilder over 90 ms | kjøring 1 | 2 | 3 |
| --- | --- | --- | --- |
| `electron.exe` | 3 (2,2 s i alt) | 3 (1,7 s) | 3 (2,5 s) |
| samme fil som `chrome.exe` | 1 (0,3 s) | 0 | 0 |
| samme fil som `Liminal Simulator.exe` (etter `chrome.exe`) | 0 | 0 | 0 |

Hver stopp kom rett etter at en skyggelegger ble tegnet for første gang. Driveren gjør den siste jobben da, og bildet (`Present`) venter. For `electron.exe`
ser den ikke ut til å huske resultatet til neste gang. Derfor starter `npm run desktop` under spillets navn (`scripts/electron-exe.mjs`).

I tillegg, målt som `electron.exe` og derfor mest for den som spiller første gang:
- 2D-lerret på skjermkortet deler tråd med spillet og ventet bak alle skyggeleggerne: 9 stopp på opptil 2,7 s på fem skjøter, mot 1 med `disable-accelerated-2d-canvas`.
- `CompileQueue` holder to skyggeleggere i gang om gangen; `hurry` ved skjøten ber om resten (`compileRest`).
- `ProgramKeep` holder programmene i live når nivået kastes: nye programmer på nivå 9–15 falt fra 51 til 22.

Prøvd uten hell: 2 s pause før nye skyggeleggere tegnes, og ANGLE på Vulkan eller D3D11on12 (dårligere).

Ikke målt: første gang på en maskin der driveren aldri har sett skyggeleggerne, og andre skjermkort enn NVIDIA.
