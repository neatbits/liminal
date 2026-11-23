# Planløsninger

Nye nivåer i hotell, kontor, Poolrooms, lekerom, skole, sykehus, parkering, Level 0, kjøpesenter og kjeller bygges etter en av tre til fem planløsninger,
eller to side om side. Eksemplene (`vary: false`, layout `'gallery'`) og rom som er for små for alle planløsningene, bruker de gamle oppsettene. Unntatt i
hotell og kontor er det gamle oppsettet også med i trekningen (`classic`), og i Level 0 og kjøpesenteret trekkes det oftest (`weight`). Kjøpesenterets
classic er atriet med gallerier, med sine egne varianter (`gallery`, `cross-court`, `terraces` i `gen/mall-shop-layout.js`).

**Labyrintene er nesten borte**: `maze`, `canyon`, `softmaze`, `canals` og hotellets `staff` har `maze: true` og trekkes
en tidel så ofte som ellers (`MAZE` i `gen/layouts.js`, også i par), og varianten som er bygget rundt dem (The Yellow Maze,
The Soft Tunnels) er sjeldne. I Noclip står de ikke: rundgangen regnes som før, og `withoutMazes` (`gen/noclip-levels.js`)
gir de seks nivåene der det ble en labyrint, noe annet (15, 26, 33, 45, 55 og 93), så de andre nivåene står. `test/mazes.test.js`.

| Tema | Navn | Innhold |
| --- | --- | --- |
| hotel | `wing` | Lange ganger med like, speilvendte rom: bad og entré nærmest gangen, soverom innerst |
| hotel | `lobby` | Høy hall med søyler og resepsjon, rom rundt, ganger ut i begge ender |
| hotel | `conference` | Ballsal i midten, brede ganger rundt, møterom ytterst |
| hotel | `staff` | Labyrint med ganger på én rute, vaskerom og lager |
| office | `open` | Stor flate med båser av halvvegger, små rom langs den ene siden |
| office | `cells` | Kontorer ytterst, ringgang, kjerne med heis, toaletter og kopirom |
| office | `conference` | Brede ganger med store møterom bak glassvegger |
| office | `archive` | Gang gjennom bygget, mørke saler med rader av hyller |
| pool | `cathedral` | Hall med 9–14 m takhøyde, søyler på 3 m i vannet, fire bassenger med ulik dybde |
| pool | `lagoon` | Stor lagune med sklier fra plattformer på 3,6–6 m |
| pool | `abyss` | Smale gangbroer over 3 m dypt vann, alltid svarte fliser, dempet lys og ingen badeting |
| pool | `canals` | Lave ganger under vann (0,5 m), tørre rom og dype sjakter |
| pool | `competition` | Konkurransehall: langt basseng (25–50 m) med 4–8 baner, banetau (`lanerope`, `inWater`), startpaller, stupegrop på 3 m og tribune; ingen søyler eller lavt tak (`noMotifs`) |
| pool | `bathhouse` | Badehus: garderober, dusjrom (`shower`, `gen/furnish-baths.js`), boblebad (1,1 m) og badstuer med trinn langs ganger, fotbad (0,3 m) på tvers av gangene |
| pool | `beach` | Strandbasseng: én hall der dybden øker i trinn på 0,3 m fra 0,3 til 3 m, små øyer og bølgesklien fra en plattform på stranden |
| playroom | `ballsea` | Hele gulvet er ballbinge, med øyer |
| playroom | `softmaze` | Lav labyrint med små binger og krypehull gjennom veggene |
| playroom | `tower` | Høy hall med stor binge og sklier fra høye plattformer |
| playroom | `blacklight` | Saler uten taklys, bare LED-striper |
| playroom | `trampolines` | Trampolinepark: høy hall med et felt av trampoliner, lange baner inn mot en binge, store og små (`gen/trampolines.js`) |
| school | `classrooms` | Brede ganger med skap, klasserom med pultrader mot tavlen |
| school | `gym` | Høy sal med tribune, basketkurver, idrettsgulv (`FINISH.COURT`) med baneoppmerking (`courtlines`, `core/court.js`) og garderober med skap |
| school | `auditorium` | Scene, og en sal der gulvet stiger bakover i rader på 0,3 m |
| school | `library` | Høy sal med rader av bokhyller og lesebord |
| school | `cafeteria` | Lange bord, disk og kjøkken |
| ward | `nightingale` | Lange, åpne sengesaler og venterom |
| ward | `surgery` | Flislagte operasjonsstuer bak glass, og vaskerom |
| ward | `isolation` | Små, låste rom tett i tett langs svake ganger |
| ward | `morgue` | Flislagte rom med likskuffer og tildekkede bårer |
| garage | `bays` | Rader med biler under presenning, søyler og kjørefelt |
| garage | `flooded` | Svart vann over hele planet, bare tørt langs veggene |
| garage | `crypt` | 2,2 m under taket, søyler for hver tredje meter |
| backrooms | `maze` | Trang labyrint med små rom |
| backrooms | `pillars` | Endeløs flate med tynne søyler |
| backrooms | `canyon` | Smale ganger med høyt tak og vegger på én rute imellom |
| backrooms | `lowrooms` | Bred, lav flate med krypehull |
| backrooms | `halls` | Lange, tomme haller (6–9 m brede) etter hverandre: én rad lysrør langs midten, mørke vinduer inn til nabohallen, ventiler i gulvet og en klynge trestoler innerst; blekt tapet, sterkere lys og mindre dis (`weight` 2) |
| backrooms | `slope` | Labyrint oppe, en stor sal (12–18 m bred) der gulvet skråner jevnt ned 2–3,5 m i hele bredden (rampe, `core/ramps.js`), av og til rader av stoler nede vendt mot veggen, og en dør i bunnen til labyrinten nede. Gulvet kan ikke ligge under 0, så alt oppe heves etter `joinRegions` (`ctx.after`); står derfor alltid alene (`pairs: []`). Start oppe med åpningen rett foran (`level.start` → `autoSpawn`). Halvvegger settes ikke mot hevet gulv eller ulik takhøyde. I Noclip bare på nivå 1 (`FIXED_LAYOUTS` i `gen/noclip-levels.js`; ellers trekker `zoneLevel` på nytt, siden gangene går på gulvhøyde 0): `traits.slope` legger den høye enden i vest (nivå 1 har ingen gang inn) og setter av `east` ruter i østenden til gangen ut, så den ligger på gulvet nede og labyrinten nede står igjen; nivået gjøres bredt (`SLOPE` i `gen/zones.js`) |
| mall | `foodcourt` | Kafeer langs veggen (begge når det er plass), høy hall med bord og fontene under glasstak (7 m) |
| mall | `promenade` | Handlegater på 4,6 m med butikker på begge sider, de fleste stengt, benker og trær i midten, ganger i endene |
| mall | `service` | Bakganger på 2,8 m med lager (hyllerader), boder, personalrom og toaletter |
| basement | `storage` | Boder på 2–3 m langs smale ganger, de fleste låst, 2,3 m under taket |
| basement | `boiler` | Fyrrom på 3,4 m med kjeler og søyler, låste tekniske rom langs den ene veggen |
| basement | `shelter` | Tilfluktsrom på 2,2 m med sovesaler med køyesenger, lager og toaletter |
| basement | `laundry` | Fellesvaskeri: vaskerom, tørkerom og boder |
| airport | `concourse` | Lang gang (4,8–6 m tak) med gater på en eller begge sider (seterader mot glassveggene), og en og annen kafé (`eatery`), taxfree (`dutyfree`), toalett eller kontor (`weight` 2) |
| airport | `checkin` | Høy innsjekkingshall (6,5–8 m) med søyler, skranker langs bakveggen og kø-sperrer foran, og kontorer og toaletter bak |
| airport | `baggage` | Bagasjehall med bånd på rekke, traller langs veggene, og toaletter og kontorer bak |

## Slik henger det sammen

- `gen/layouts.js` velger (`LAYOUTS`: `min` = minste størrelse, `pairs` = hva som kan stå ved siden av), bygger, binder sammen,
  henger opp lys og dører og demper rommene i `DIM`. I bygg med minst 40 m lengste side er det 40 % sjanse for to planløsninger.
  `generateLevel({ layout: 'lobby+wing' })` tvinger fram en bestemt (tester og feilsøking).
- Planløsningene tegner i et rektangel i `gen/*-layouts.js`, med byggeklossene i `gen/floorplan.js`.
  `frame(rect)` gir koordinater langs (u) og på tvers (v) av den lengste siden, så de virker i begge retninger.
- `level.plan` er rommene med funksjon (`kind`). Det finnes bare under genereringen, og `onPlan` gir det til tester.
  `gen/furnish-rooms.js` og `gen/furnish-institutions.js` møblerer etter `kind`; av de vanlige `PLANS` brukes da bare småting (`LOOSE` i `gen/furnish.js`). Nye gjenstander
  som hører til et rom, legges der. Krypeganger holder seg utenfor rommene.
- `joinRegions` graver en gang mellom deler som ikke henger sammen, og er det som kobler to planløsninger.
- `corridorRows` (`gen/floorplan.js`) lager parallelle ganger med rader av rom imellom og to ganger i endene: bodene, tilfluktsrommet,
  vaskeriet og bakgangene. Butikkradene i kjøpesenteret er `shops` fra `gen/mall-shop-layout.js`, alltid langs x fordi fasadene leses slik
  (`core/shopfronts.js`); de møbleres i `ctx.after` med `furnishShops`. Høyst 16 butikker får innredning (`MAX_OPEN`), resten står tomme.
  Møbleringen av de nye rommene ligger i `gen/furnish-cellar.js`. Over 6 m takhøyde i kjøpesenteret får atriet en glasskuppel i taket (`core/mall-roof.js`).

## Grenser i Poolrooms og lekerommet

Vannflaten ligger alltid i samme høyde, så trinn i vannet går ikke: det som varierer, er dybde, takhøyde og hvor mye som står under vann.
Hver ballrute koster omtrent 70 tegnede baller, så ballhavet har høyst `PIT_MAX` ruter, og store bygg får gulv rundt det. Hver LED-rute
er en lyskilde, så det mørke rommet har LED på hver tredje vegg-rute. Lyset under 8 m bakes som en søyle (`HANG`), så det når gulvet i katedralen.
`dim` i `LAYOUTS` slukker en andel av lysene, og `look` låser utseendet når planløsningen står alene. Rom-typen `bare` gir bare småting fra `PLANS`.

## Glassvegger og båser

`glasswall` har samme fotavtrykk og navigasjon som `halfwall` (`core/half-walls.js`), men bare den lave sokkelen stenger lyset. Rammen
er en vanlig gjenstand (`world/props-rooms.js`), og glasset legges i butikkvinduenes flategruppe (`world/glass-walls.js`). `glaze` gjør tre
veggruter om til gulv med en bjelke over (takhøyde 2,2 m). Båsene er `halfwall`-gjenstander (`gen/cubicles.js`), høyst 48 fordi hver
av dem koster lysbakingen. De settes inn før startpunktet; pultene kommer med møblene.

## Utseende

`level.look` (`core/looks.js`) gir bygningen egen tapet og teppefarge, per etasje. 0 er temaets eget. Maleriene er varianter med egen palett
(`textures/looks.js`). Feltet lagres bare når det ikke er 0, så eldre rom er uendret. Det velges i romfanen (Style).
Nye utseender legges alltid sist i listen, så indeksene i lagrede rom fortsatt peker på det samme.

## Varianter og personlighet

Genererte nivåer (`vary`, ikke eksemplene) trekker en variant av temaet og en personlighet (`gen/variants.js`, `levelTraits`, eget frø
`seed ^ 0x7a17`). Varianten er håndlaget: utseender (bare navn fra `LOOKS`), takhøyde, lysstyrke, tåke, lysfarge, himmel, lys som fjernes
(`thin`), dør eller blinker, vekter for planløsningene, møbleringstetthet, størrelse og bassengdybde. Personligheten er brede, trekte
knotter oppå (skala 0,7–1,5, tetthet, lys, tåke, «åpenhet» som foretrekker åpne eller trange planløsninger etter `OPENNESS`).
Alt blir vanlige egenskaper i rommet (`gen/apply-traits.js`), så romformatet og delingslenkene er uendret. `level.traits` finnes bare
under genereringen (planløsningene leser den i `buildLayout`) og fjernes til slutt.

- Level 0 er alltid gul: bare de gule tapetene (`test/variants.test.js` sjekker det). Varianter: classic, damp (lavt og fuktig), vast
  (saler på 4,5–7 m), maze, dim og harsh. Poolrooms kan drive langt: classic, pastel, night, grotto (lav, terrakotta), cathedral (6–9 m)
  og deep. Kontoret: classic, daylight, cubicles, retro, night og gutted (bare betong).
- Lekerommet har fjorten: classic, nursery, closed, neon, giant, tunnels, trampolineparkene bounce og glowpark (planløsningen
  `trampolines`; i neonrommet lyser dukene selv), og de seks nyere candy, ocean, jungle, blank, party og pickup
  (med utseendene Candy, Ocean, Jungle og Mono; palettene i `textures/looks.js`). I Noclip har hvert lekeromsnivå sin egen variant
  (nivå 20, 38, 55, 84 og 94 er de nye, og 46 og 77 trampolineparkene – lagt inn for hånd i `gen/noclip-plan.js`; closed og party er
  ikke i Noclip, `noclip: false`).
- Kjøpesenteret: classic, golden, afterhours, dead, neon og opening – med `closed` (andelen stengte butikker), `neon` (lysstriper
  langs veggene) og himmelen i kuppelen. Skolen: classic, night, summer, exam (`exam`: pultrader i gymsalen, `hang` 3,5 m), old og
  grey (`sky: 'overcast'`). I Noclip har hvert nivå sin egen (`gen/noclip-plan.js`, lagt inn for hånd).

### Trampoliner

Fire gjenstander (`trampoline` 2 × 2 m, `trampolinesmall` 1 × 1, `trampolinelong` 2 × 4, `trampolinebig` 3 × 3; `world/props-play.js`)
med `walk: { bounce: true }` (`core/object-walk.js`): de er gangflater, ikke hindringer. I gåmodus (`view3d/walker.js`, `TRAMPOLINE`)
gir duken etter når man står på den (`SAG`), et hopp går ca. 2 m, man spretter videre av seg selv til det dør ut (`KEEP`), og med hopp
holdt inne blir hvert sprett høyere opp til ca. 3,6 m (`GAIN`, `MAX`) – parken har derfor 6–7,5 m under taket. Planløsningen legger
trampolinene i `level.plan` (`items`), og `PLAY_ROOMS.trampolines` setter inn dem som fortsatt står på gulv. I Noclip kommer parken
bare med variantene som er bygget for den (`OWN_ONLY` i `gen/noclip-levels.js`). Små trampoliner står også spredt i vanlige lekerom
(`PLANS`). Test: `trampolines.test.js`.
- Temaer uten varianter får bare personligheten. Størrelsen (`scale`) brukes bare i de uendelige nivåene (`gen/endless.js`), der
  egenskapene bestemmes før målene; et rom man lager i editoren beholder størrelsen man valgte.
- En planløsning med eget utseende (avgrunnen, hallene i Level 0) beholder det.

## Motiver

`gen/motifs.js` legger ett til tre strukturelle innslag inn i hvert genererte nivå (etter møbleringen, før spesialrommene): søyleskog,
søyler i vannet (Poolrooms), lavt parti (taket ned til 2,25–2,45 m, bare der alt som står får plass), skyhøyt parti (4,5–7,5 m), en lang
gang to ruter bred tvers gjennom bygget, en glassvegg i ytterveggen og buer (`gen/arches.js` med `any`). Genererte nivåer får ingen
ramper eller hevede plattformer (Ramp-verktøyet i editoren finnes fortsatt, `core/ramps.js`). Utvalget og vektene står i `MOTIF_POOLS` per tema (`gen/motif-pools.js`, som også trekker); variantene kan gjøre noen mer sannsynlige (`motifs`), og
personlighetens åpenhet foretrekker søyler og høye partier eller lave partier. Level 0 får aldri vinduer, kjøpesenteret ingen motiver.

- Hver endring går gjennom `tryChange` (`gen/safe-change.js`, delt med spesialrommene): den angres hvis en rute man nådde blir borte
  eller noe som kom til ikke får plass. Motivene lar møblene stå: søyler settes ikke der noe står, og den lange gangen graver aldri i
  vegger noe står inntil (posituren regnes fra veggen bak, så møbelet ville flyttet seg), inntil dører eller nær krypeganger.
- Ingen søyler eller lave tak der en vannsklie går (`nearSlide`); heisen legges ikke inntil en dør eller bue (`gen/elevators.js`).
- `level.motifs` (id-ene) er til tester og sjekker og lagres ikke. Tester: `motifs.test.js`.

## Modellen

`double_bed` (Victorian Bed, CC BY 4.0) er skalert til 2 m lengde og forenklet til en firedel (`model.json`), fordi en romfløy kan ha over
20 senger. Toalettet og vasken er modeller (`docs/models.md`); nattbord, speil, vaskemaskin, kopimaskin, arkivhyller og heisdører bygges av enkle former. Hver arkivsal har høyst 30 hyller.

Egne former: bokhylle, basketkurv, operasjonsbord og -lampe, likskuffer, båre og tildekket bil (`world/props-institution.js`), fyrkjel
(`world/props-cellar.js`). Køyesengen er en modell (`docs/models.md`); begge står i gruppen Basement i objektvelgeren. Modellen
`book_shelf` i `3dmodels/` er Sketchfab Standard og skal ikke brukes.

Tester: `layouts.test.js`, `extreme-layouts.test.js`, `institution-layouts.test.js`, `cellar-layouts.test.js` og nettlesersjekken `check-layouts.mjs` (bilder i `node_modules/.cache/layout-*.jpg`).

## Poolrooms i Noclip

Konkurransehallen, badehuset og strandbassenget (`gen/pool-halls.js`) og variantene lido og steam kom etter at de hundre
Noclip-nivåene ble lagt, og er satt inn uten å flytte resten: The Lido på nivå 18 og The Steam Baths på 74 (`REPLACE` i
`scripts/plan-noclip-levels.mjs`), og `LAYOUT_ORDER.pool` i `gen/noclip-levels.js` har alle åtte, i en rekkefølge der hvert av de ni
bassengnivåene får en som passer (konkurransehallen til The Lido, strandbassenget til det grunne bassenget på 86).
`noclip-variety.test.js` og `pool-halls.test.js` sjekker det. En planløsning kan si fra
om motiver som ikke passer (`noMotifs` i `LAYOUTS`, lest av `gen/motif-pools.js`); bare de nye bruker det, så de gamle er som før.
