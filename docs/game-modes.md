# Spot the wrong og The Descent

To spillmoduser ved siden av Tape hunt og Lights out (Daily level er tatt ut for nå). Begge starter fra hovedmenyen, Play-menyen eller `app/#spot` og `app/#descent`
(`playRun` i `app/actions.js`, sidene i `ui/run-dialogs.js`), og begge rydder etter seg i `stop()` når man går ut. Stemningen settes med
`quietMood`, som verken viser melding eller lagres, og den spilleren hadde, settes tilbake. Drømmegangen er av (`walk.noDrift`). Rekordene ligger i
`liminal.runs.v1` (`loadRuns`/`saveRuns`), med tall som kan bli Steam-topplister.

## Spot the wrong

`gen/spot.js` (ren logikk), `view3d/spot.js`. Én gang per forsøk, valgt blant `SPOT_THEMES`, med to dører til ingensteds: bak deg og i enden.
Alt som før: gå videre. Noe feil: snu. Åtte riktige på rad, så er du ute (`SPOT.GOAL`).

- Første runde og runden etter en feil er alltid som den skal være, så man får se gangen.
- Hver runde er en kopi av grunnlaget (`spotRound`). 60 % av rundene har én endring.
- Endringene kommer fra «Make it wrong» (`applyChange` i `gen/wrong.js`) og `OWN` i `gen/spot.js`. `TIERS` går fra det tydelige til det subtile, og hvert tredje
  riktige svar flytter trekningen ett trinn opp. Samme endring kommer ikke to ganger på rad. Nye endringer legges i `TIERS`, og de må være til å se fra gangen.
- Stemningen er Normal: ingen strømbrudd eller hendelser bak ryggen, så alt som er annerledes, er svaret.
- Ved feil svar forteller tittelen hva man overså (`what`).

## The Descent

`gen/descent.js` (ren logikk), `view3d/descent.js`, `view3d/batteries.js`. Ett liv, stadig dypere nivåer.

- Stemningen følger dybden (`descentMood`): Abandoned, Liminal fra nivå 2, Uncanny fra 4 og Nightmare fra 7.
- Skikkelsen kan ta deg fra nivå 4 (`DESCENT.LETHAL`). Da er forsøket over, og den er ikke lenger snill i Uncanny. Krypeganger er eneste skjul.
- Lykten har batteri (`Flashlight.fit`): 200 sekunder med lyset på, svakere og blafrende under 15 %. Et batteri på gulvet fyller 45 %.
  Batterimåleren nede til venstre (`view3d/battery-gauge.js`, hva den viser: `batteryGauge`/`GAUGE` i `gen/descent.js`) står der hele tiden mens man går.
- Kassettene som åpner døren, bestemmes av `descentTapes` (`explorer.tapeCount`, `view3d/tape-placing.js`), og alle ligger i etasjen man kommer inn i.
- Går man ut midt i et forsøk, teller dybden i rekorden.
- Trappene (`gen/descent-stairs.js`, ren; `view3d/descent-stairs.js`): `prepare` legger en trapp ned fra en mørk sjakt i taket nær
  startpunktet (`arrivalStair`), og man begynner øverst i den. Utgangene (dørene til ingensteds) blir trappeoppganger ned
  (`stairExits`: `level.downStairs`): døren står i rutenettet som før og stenger, men bladet tegnes av `view3d/descent-stairs.js`
  (`level.ownLeaves`), veggen bak døråpningen er borte (`level.openBacks`, `world/surfaces.js`), og trappen bak er en egen mesh inne
  i veggen. Den må ha massiv vegg bak seg (`wellFits`, `DESCENT_STAIRS.WELL` ruter); ellers flyttes utgangen. E ved døren
  (`explorer.interact`) åpner den når kassettene er funnet, og `walk.stairsDown` fører gåeren ned til `goDeeper`. Vanlige dører til
  ingensteds er av (`walk.exitsOff`). Nivåene har én etasje (`floors: false`). Selve døren, karmen og skiltet med nivået:
  `view3d/descent-door.js`. Nivåene er under jorden: `underground` (`gen/descent.js`) tar bort vinduene og glasskuppelen.

Tester: `spot.test.js`, `descent.test.js`, `descent-stairs.test.js` og nettlesersjekkene `check-modes.mjs` og `check-descent-stairs.mjs`.

## Noclip

`gen/noclip.js` (ren logikk) og `view3d/noclip.js`. Man starter i en fast oppsatt møbelbutikk (`storeLevel`, skjult tema `store`
i `core/themes-more.js`: lyst, dagslys gjennom vinduene foran, et lager fullt av møbler som venter på å komme ut, med samme vegger og gulv). På lagerveggen er en firkant tegnet
(`noclipmark`, `world/props-rooms.js`); `level.noclip = { x, z, dx, dz }` er ruten foran og retningen mot veggen. Står man inntil og
ser mot den i `NOCLIP.PUSH` s (`againstMark`), glir man gjennom: første nivå er alltid Level 0, og der legger `markWall` en firkant
tilbake til butikken rett der man kommer inn (`storeReturn` er stedet i butikken).

De hundre nivåene er faste (`gen/noclip-levels.js`): alltid de samme, i samme rekkefølge, for alle. `PLAN` (`gen/noclip-plan.js`) gir
tema (og variant, via `levelTraits(theme, rand, variant)`) for hvert nivå. Den lages av `scripts/plan-noclip-levels.mjs` for mest mulig
variasjon:

- Alle temaene får et fast antall (`COUNT`, Level 0 flest), jevnt fordelt etter hvert temas takt.
- Minst fem nivåer mellom to av samme tema (tre for Level 0).
- Alle variantene går på rundgang, med bare de vanlige blant de ti første nivåene.
- Hvert tema får nok nivåer til at alle planløsningene kommer.
- Brevene som er bundet til et sted, låser temaet der (`ANCHORS`): første basseng på nivå 11, hotellet med bjella på 16, flyplassen på
  25, skolen på 29, kjelleren på 35 og sykehuset på 41 (og temaet kommer ikke før), møbelbutikken på 48, The Deep End på 52, gate 0 på
  62, barnetegningen på 72, de hundre brevene på 81 og det grunne bassenget på 86.
- Landskapet legges bare der overgangene er flate.

Andre brev som sier hvor de er, skrives så de passer det planen gir. Kjør skriptet på nytt i stedet for å endre `PLAN`, og så
`scripts/plan-noclip-specials.mjs`. Hvert nivå lages fra sitt frø (`levelSeed`:
`NOCLIP_SEED` + nivå × 7919); blir et nivå feil, får det et annet i `SEEDS` (nivå 1: et vanlig gult Level 0 i moderat størrelse, 49:
vasken i tilfluktsrommet fikk ikke plass). Nivå 42 og 83 er betongsalene (det skjulte temaet `concrete`, `gen/concrete-halls.js`), 67 cisternen, 71 glassbroen og 90 dynene
(de sjeldne nivåene, `docs/rare-levels.md`; satt inn med `REPLACE` i planskriptet, så resten av planen og brevene står): `zoneLevel`
bygger dem for seg (`gen/zone-own.js`), uten planløsning og spesialrom, med `margin` ruter fri i endene så gangene inn og ut ikke
graver bort noe. Dynene er under åpen himmel som landskapet (skur rundt gangene, flate overganger), og glassbroen er uendelig også her
(`level.endless` gjelder selv om Noclip ellers ikke har uendelige ganger). Størrelsesvalget i innstillingene gjelder ikke her.
Bildene (`gen/noclip-photos.js`, `view3d/noclip-photos.js`): på nivå 9, 16, 29, 50 og 70 tas det stille et lite bilde av det man ser
(etter 20 s, 10 m og med minst 5 m sikt), og på 33, 45, 64, 79 og 93 henger det innrammet (`photo`, `setPhoto`; PHOTO i
object-shader.js). Lagres som JPEG i localStorage (`liminal.noclip.photos.v1`); en ny tur tømmer, testturer lagrer ikke, og uten
bilde er fotografiet blekt og nesten hvitt. Dører med feil størrelse (`gen/noclip-doors.js`, gjenstanden `walldoor` som ikke går opp): altfor høye på 17, 47 og 69, bitte små nede ved
gulvet på 22, 38, 54 og 85. Kjempemøblene, dukkehuset og gangen i falskt perspektiv er spesialrom (docs/specials.md).
På nivå 28, 51, 80 og 92 er man liten (`gen/noclip-scale.js`, SMALL = 0,45): `walker.size` settes ved skjøten (view3d/zones.js) og
`walker.scale` glir dit, så man krymper i gangen inn og vokser i gangen ut; øyne, kropp, radius, fart, skritt og hopp følger med, og
liten går man oppreist gjennom krypeganger. Vinduene går gjennom et døgn over de hundre nivåene (`gen/noclip-sky.js`): dag til nivå 38, så gyllen time, skumring og natt fra 86;
hvert nivå får en blanding av to tider (`level.skyBlend`, `skyOf` i core/windows.js), landskapet den nærmeste faste tiden og
høyst skumring, og de sjeldne nivåene sin egen himmel. Nivå 1 er Level 0 med bakken ned i salen, og nivå 97 mezzaninen (begge i `FIXED_LAYOUTS`, `gen/noclip-levels.js`). Mezzaninen
(`gen/mezzanine.js`) er en gang av gult Level 0 langs alle veggene, 5 m oppe i en stor, tom sal; vernet holder en oppe, og nede står
en seng der ekspeditøren fra butikken hviler (`tip`, `lift` på madrassen, `still`: animasjonen spilles ikke, `inBed`: han står ikke
«i» senga i `objectFits`), en stol midt i salen vendt mot senga, og den høye som vakt ved hodeenden (`vanish`). Brev 97 forteller om
det: han lente seg også, for lenge siden, og hviler før han går tilbake – derfor er det ingen ved kassene i slutten. Gangene inn og ut ligger
oppe (`zoneBase`, `raiseSeams` i `gen/zone-corridor.js`), og høydeforskjellen legges i `lift`, så nabonivåene står riktig. Salen er
`level.below`: utenfor rekkevidde for det som plasseres der man går (`reachableCells`), og stemningens endringer holdes utenfor.
Luften er klar (`level.fog`), og lyset i salen bakes som fra lamper 3,2 m over gulvet (`level.hang`, ellers `HANG` = 8 m i
`world/lighting.js`: gulvet nede ble mørkt).

**Scenene fra brevene** (`gen/noclip-scenes.js`, `SCENE_LAYOUTS` i `FIXED_LAYOUTS`; planløsningene heter `scene-…`, så de ikke
blandes med temaenes, som `checkin`): nivåer bygget for hånd rundt det brevet på nivået forteller, med felles hjelp i
`gen/scene-kit.js`. 14 den varme stolen (`scene-office.js`: et ordnet kontorlandskap i dagslys, alle stolene skjøvet inn, én dratt
ut og snudd), 54 skrivemaskinen (`scene-checkin.js`: innsjekkingshall med en gammel pult blant skrankene), 58 Surveyorens dør
(`scene-surveyor.js`: lavt parkeringshus, S-3 og S-2 på pilarene, døren i en betongkasse med krittet – CHALK 11, 16, 17 i
`gen/story.js`), 59 rommet bak døren (samme fil: et jorde med ett bitte lite hus, 2 × 1 ruter inne, og lampen) og 63 rommene av
biter (`scene-collage.js`: hotellgang med en parkert bil, bassenghall med en altfor stor skoleklokke og ting fra andre nivåer).
Elleve til, hver i sitt tema: 2 det samme rommet (`scene-coats.js`: seks rom på rad, dør i dør, med samme plassering av bord,
lampe, stol, klokke og plante, men i nytt «drakt» hver gang – kontor, klasserom, stue, bibliotek, legekontor, butikk med kassen),
9 sangen (`scene-early.js`: arkade med `mallmuzak` som lydsted med `hush`; boomboksen bak døren til personalrommet slår musikken
av, hendelsen `hush` i `view3d/noclip-gate.js`), 29 klokkene (samme fil: skolegang med klasserom; `schoolclock` har `live` og
viser PC-tiden, `world/live-clocks.js`), 30 isen (samme fil: lesesal under vann med en gangbro ut til et bord med lampen),
45 vakten (`scene-middle.js`: hotellgang der den høye står mellom to dører, radioen i lobbyen), 48 utstillingen (samme fil: den
møblerte butikken fra nivå 100 bak en glassvegg, `gen/store-showroom.js`), 64 skuffen (samme fil: kjelleren med en knirkende
veggskuff), 74 lakenene (`scene-deep.js`: varmt, mørkt basseng med møbler under laken, `sheet*` i `world/props-scenes.js`),
76 klokka (samme fil: T-banestasjon med billettluke og ringeklokke som svares langt borte), 89 ikke ennå (`scene-end.js`: nattlig
sykehusgang som ender i den grå døren med skyvestang, som ikke åpner seg) og 99 lampene (samme fil: lager om natten med tente
lamper langs midtgangen). Miniscener og ting som snur seg bak ryggen som sto på disse nivåene, er flyttet; kontorets `open`
står nå på 85. Alle scenenivåene har sperre.

Sju steder på nivåene som før var helt genererte, hvert i sin setting (felles test: `test/noclip-scenes-places.test.js`;
gjenstandene er bygget i koden, `core/object-catalog-places.js`, gruppen «Car wash, party & water park» i objektvelgeren):
4 vaskehallen (`scene-carwash.js`: parkeringshus i to halvplan med ramper, en bilvask med blått lys, børster og portal, venterom bak
glass; kortautomaten er sperren), 5 selskapsrommene (`scene-party.js`: lekeland med seks bursdagsrom dekket på til «i morgen»,
ballbinge, resepsjon; kakeesken i det siste rommet), 6 nedtellingen (`scene-countdown.js`: Level 0-rom som krymper for hvert
krittall S-40 → S-35, til et rom man må bøye seg i, og bak den gløtte døren den største salen; CHALK 24–27), 7 den samme gangen
(`scene-corridor.js`: like ganger, tre brede og åtte lange med to lys og samme klokke, mellom kontorlandskap, pauserom, arkiv,
serverrom og oppussing), 8 sengebutikken (`scene-beds.js`: stengt kjøpesenter med rullegitre, gårdsplass med kuppel, og én åpen
butikk med rader av senger – vekkerklokka og skoene ved den som er sovet i), 19 passasjen (`scene-passage.js`: lang glassbuet
handlegate i gyllent lys, buer, kuppel med fontene, trær og benker; kassen ved et halvt oppe gitter) og 26 badelandet
(`scene-waterpark.js`: lagune med strand, øy og bro, foss, fjellblokker, livredderstol, høyttaleren på en stang i vannet og
mikrofonen i livredderbua som gjør den stille med `hush`).
Scenegjenstanden er nivåets sperreting: den har `gateSpot`, og `placeGate` bruker den i stedet for å lete. Scenene står rene (ingen
«Make it wrong», intet galleri, ingen spesialrom). Lagunen, som rundgangen ga 63, står på 26 (grotten). Tester:
`noclip-scenes.test.js`; nettlesersjekk med bilder: `check-noclip-scenes.mjs`. Det som venter fra brevene: `docs/arbeidslogg-noclip-scener.md`.
**Flere ting fra brevene** (`gen/story-more.js`, 3D i `world/props-letters.js`): STORY har skoene (8), lappene fra andre (10, 23,
43; teksten i `NOTES`, leses med E i `view3d/noclip-notes.js`) og pennen (66); `placeLetterThings` (før `placeGate`) legger
utklippstavlene på sengene (41, den siste med `gateSpot`), avgangstavlen med gate 0 (62), risten som puster (65, plassert lyd
`breath`) og høyttaleren (26, `speech/ellis.mp3` om den finnes); `dressGate` henger prislappen på lampen (48, `dress` i
`gate-items.js`). Blyantsvar på eldre brev: `gen/letter-replies.js` (vises i `ui/letters-dialog.js`). Tester: `story-more.test.js`.
**Roboten** (`test/noclip-bot.js`, fire filer à 25 nivåer): går hvert nivå med spillets gange og kollisjon fra inngangen til
tingen og ut. Tingen må nås innen rekkevidde med fri sikt (`reachThing` i `gen/passage.js` etter `placeGate`), og minst 60 % av
gulvet skal nås til fots fra inngangen (`footShare`, `FOOT_SHARE`; `makeZone` prøver opptil 10 ganger). Hjelp når man står fast:
`world/gate-hint.js`.
Kartet og den høye ser fra øyehøyde over gulvet man står på (`reveal(…, floor)`, `view3d/tall-one.js`). `noclip-levels.test.js` lager alle hundre og
sjekker tema, brev, tingene fra brevet, at alt passer og at man kommer gjennom til fots (`walkReach`); Variasjonen styres i samme fil: planløsningene går på rundgang per tema (`LAYOUT_ORDER`: den vanlige først; labyrintene byttes ut, `withoutMazes`;
varianter med en egen planløsning – The Deep End, The Tiled Cathedral, The Cubicle Maze – får den), og samme tema får aldri samme planløsning
to ganger på rad. Den sendes som `{ prefer }` (`gen/layouts.js`: brukes bare når den får plass). Spesialrommene er fordelt på forhånd
(`gen/noclip-specials.js`, laget av `scripts/plan-noclip-specials.mjs`, som prøver hver type på hvert nivå): alle 20 typene, høyst fire
ganger hver og aldri innen åtte nivåer; `generateLevel({ special })`. De første nivåene er rolige (`CALM`): ingen motiver til og med nivå 5,
høyst ett til og med 10, ingen spesialrom før 11, og stemningen `noclipMood` (`NOCLIP_MOODS`): Normal 1–5, Liminal 6–12, Abandoned 13–20,
Uncanny fra 21 – men aldri verre enn stemningen man valgte på Noclip-siden (`noclipMood(depth, cap)`, `NOCLIP_MOOD_CHOICES`, lagret i
`settings.noclipMood`, standard Uncanny). Nightmare (`NOCLIP_NIGHTMARE`) bygger de samme nivåene som Uncanny (`noclipMood` gir Uncanny), men
fra nivå 21 er stemningen Nightmare mens man går (`noclipLook`, brukt av `view3d/zones.js`): skikkelsen jakter i strømbruddene og de mørke
delene (ikke sky), strømbruddene har egne, sjeldnere tider (`noclipBlackoutTimes`), og tatt betyr tilbake ved inngangen til nivået
(`view3d/nightmare.js wakeAtWayIn`, områdene bygges på nytt som ved Continue). Nettlesersjekk: `scripts/check-noclip-nightmare.mjs`. Stemningen kan ikke endres underveis (`lockMood` i `view3d/mood.js`: X og velgeren på pause er av).
Hvert trinn legger noe til, og tekstene på siden (`NOCLIP_HINTS`, `ui/run-dialogs.js`) sier hva: Abandoned beholder Liminals «Make it wrong»
(`noclipChanges`), og Liminal har ingen strømbrudd – det er rommene som er feil, lyset står på. Mørket kommer gradvis (`NOCLIP_DARK`, `noclipChanges`,
`noclipBlackouts`; Explorer setter strømbruddene på nytt når man krysser til et nivå der de begynner eller slutter, så det er likt om man gikk dit eller fortsatte der): strømbrudd først fra nivå 21
(brevet om det første), mørke deler fra 16, og de døde lysene i Abandoned fra halvparten på 13 til fullt på 21. Høyst to av de fem første
nivåene er Level 0 (`noclip-levels.test.js`). Endres genereringen, sier `noclip-variety.test.js` fra når et planlagt spesialrom ikke lenger får plass – kjør skriptet på nytt.
På nivå 100 (`LAST_LEVEL`) har gangen ut en vanlig dør der døråpningen er (`END_SEAM`, `endDoorway`, `level.endDoor`), med den høye
sittende ved siden av. Bak den er butikken som område nr. `LAST_LEVEL` (`gen/end-store.js`, `endStoreZone`): butikken flyttet `SEAM.S`
østover, og gangen inn går langs baksiden av lageret og inn gjennom veggen der firkanten var. Den er sist (`last`: østskjøten klippes ikke)
og har `noReturn`: man krysser ikke tilbake, og døren er vegg i butikkens kopi av gangen.

Innenfor er det én sammenhengende verden uten dører (`gen/zones.js`, `view3d/zones.js`): hvert område har en gang inn i vest og ut i øst
(`SEAM`: 8 ruter lang ved kanten), og neste område legges slik at gangene ligger oppå hverandre (`zoneOffset`). Gangen har overgangens type
(`gen/seam-kinds.js`, `seamKind(t)` for overgangen fra nivå t til t + 1, som begge sider bygger likt): de første sju og de ved døren er den
vanlige (3 brede, tak 2,6 m, to lys – brev 7), deretter en fast plan (`buildSeamPlan`) som bruker alle de 39 typene (`SEAM_KINDS`:
bue, dør, smal, høy, vann, kanal, sluse, krypekanal, LED, lyspanel, søylegang, hvelv …) minst én gang, helst en som varsler temaet i neste
nivå (`BIOME_SEAMS`); de mørke og blinkende fra nivå 13. Ved utendørsnivåene, der gangen er et skur med dør, og inn og ut av mezzaninen
står bare de typene som passer (`fitsNeighbours`: ved skuret ikke vann, kanal, krypegang, LED, panel eller tak over 3,6 m eller under 2,4 m; ved
mezzaninen ikke vann eller krypegang). Selve gangen bygges i `gen/zone-corridor.js`. Alle unntatt krypegangen har en døråpning (eller buen/døren) rett vest for skjøten
(`SEAM.DOOR`, `seamDoorX`, i midtre rad, på toppen av en trapp): østsiden av karmen er grensen der temaet skifter, så man ser det nye
nivået gjennom en dør i stedet for et brått skille midt i gangen.
Noen overganger er trapper (`LIFT_RUNS`, `seamLift`: 1,8 m opp eller ned, tre trinn, i rekker over flere nivåer): trappen står i
gangen på den laveste siden av skjøten (opp i gangen ut, ned i gangen inn), `makeZone` gir `lift`, og `view3d/zones.js` legger naboene i
høyden `zone.y` og flytter alt, også `walker.floorY`, når man krysser – området man er i, står alltid i origo, så resten av koden er uendret.
Området man er i og naboene er bygget; hvert klippes til sin side av skjøten midt i gangen, 1 cm øst for den (`PAST` i
`view3d/zone-clip.js`), så bare det vestre området tegner karmen (`world/clip.js`, `renderer.localClippingEnabled`).
Krysser man skjøten, blir naboen verdenen man går i (`storeys.adopt`, verdener med `zone` eies av områdene) og alt flyttes til origo,
så det ikke synes. Tåkefargen glir over til det nye temaet (`view3d/fog-light.js`), og eksponeringen, tåketettheten, fargebehandlingen og
bloomen glir også (`view3d/look-ease.js`; før byttet hele bildet i ett bilde, og det blinket). Neste område lages i bakgrunnen (`view3d/zone-worker.js`:
`makeZone` og de tunge flatene med bakt lys, `world/world-meshes.js`, ferdig delt i biter og sendt uten kopiering; ellers på hovedtråden).
Uten hakk (målt på ekte GPU: byttet 3–5 ms, de fleste overganger uten bilder over 50 ms – før opptil 1,2 s): teksturene males og lastes opp
i små biter (`world/texture-warm.js`), 3D-en settes sammen (`buildWorld` med `prebuilt`), gjenstandene bakes i et felles tidsbudsjett per
bilde (`world/frame-budget.js`), skyggeleggerne kompileres i bakgrunnen mot etterbehandlingens buffer, og området legges inn litt om gangen
(`view3d/zone-show.js`). Romklangen og de skumle lydene for neste tema lages på forhånd (`audio/space.js`, `audio/eerie-pool.js`). Igjen:
første gang i en økt man går inn i vann eller speilgulv (bare området man går i, har speiling), kompileres den varianten der og da. Uendelige ganger og hendelser bak
ryggen er av (de bygger om). Det er alltid en vei fra inngangen til gangen ut til fots (`gen/zone-paths.js`: `walkReach` med høyder,
rekkverk – også på trappesider der trinnet er lavt –, krypeganger og faste møbler; ellers graves korteste vei, med jevn gulvhøyde, og
går ikke det heller, lages området på nytt). Gangene gjør de ytterste `SEAM.S` kolonnene til vegg, og der hadde noen planløsninger
koblingene sine (hallene i Level 0, lageret i kjelleren): det man nådde i rånivået (`openArea`), men ikke lenger når, graves fram igjen
(`reconnect`, før dørene ryddes). Møbler som stenger en del man ellers når til fots (minst `MIN_POCKET` ruter), tas bort langs
korteste vei inn (`gen/passage.js` `openPassages`, også i `generateLevel`): etter gangene, og igjen etter brevet, telefonen og
sperren, som da står fast (`keep`; `passage.test.js`). `noclip-levels.test.js` og `noclip-moods.test.js` (alle stemningene) krever at minst 85 % av gulvet
nås (`openShare`; resten er mellom pultene i kontorlandskapene). Ingenting står i gangene, heller ikke møbler ved siden av som rekker inn i dem. `world/clip.js` setter klippebitene inn på egne linjer. Ingen kassetter (`tapeCount` 0). Ingen skitt fra stemningen; områdene er rene til og med nivå 25, deretter er omtrent hvert tredje skittent (`noclipGrime`, per verden med `world.setGrime`). Stemningen følger dybden (`noclipMood`: Normal, Liminal, Abandoned, Uncanny – skikkelsen viser seg, men tar deg ikke,
unntatt med Nightmare valgt, se over). Rekorden er dypeste nivå og lengste avstand i meter (`loadRuns().noclip`).

Continue: turen lagres ved hver skjøt, når man går inn gjennom firkanten og når man går ut (`noclip.resume`: området og meter inn ved
inngangen; `noclipResume`/`withResume` i `gen/noclip.js`; eldre lagringer med frø og temaer fortsetter på samme nivå). Noclip-siden har da
«Continue – level n» som hovedknapp og «New run» ved siden av. Man står i gangen inn til området man var i (`Zones.begin(explorer, resume)`);
nivåene er faste, så alt er likt, og de før lages når man går tilbake. Svar fra bakgrunnen merkes med turens `token`.
Går man tilbake til butikken, er det ingen tur å fortsette. Lagres i `localStorage` (i programmet i Electrons egen profil).

For testing: **Ctrl+G** på Noclip-siden (også i programmet, der man ikke kan skrive en adresse) eller `app/#noclip=57` (1–100) åpner testsiden
med nivået i et tallfelt og «Test – level 57» (`noclipTestPage` i `ui/run-dialogs.js`, `hotkey` i `startPage`; `noclipJump` i `main.js`). Testturen
(`run.test`) lagrer ingenting – ikke Continue, rekorder, prestasjoner, brev eller slutten – og PageDown/PageUp går til neste/forrige nivå
(`NoclipRun.jump`, også fra konsollen: `liminal.viewer.explorer.noclip.jump(57)`, i alle Noclip-turer). Alle brevene henger der, også de man
har tatt før (`Letters.forZone` med `noSave`). Sjekk: slutten av `check-noclip.mjs`.

Explorer har modusene i `runs` (spot, descent, noclip, shift, poolday): den aktive gir HUD-linjen og kan gripe inn med `beforeLevel(depth)`,
`theme(depth)`, `prepare(level, depth)` og `arrive()` (Noclip bruker ingen av dem: områdene erstatter dørene).

Kartet nede til høyre (`view3d/minimap.js`, øverst til høyre på berøringsskjerm) viser det man har sett: åpne ruter innen `SIGHT` (9 m) med fri sikt
fra øyehøyde (`world/discover.js`, `zone.seen`), med vegger rundt, vann i blått og en pil for blikket, nord opp og sammenhengende over skjøtene.
M eller Tab (et trykk på kartet på berøringsskjerm) gjør det stort over nesten hele skjermen; i Noclip er M derfor kartet, ikke lyden
(`view3d/viewer-keys.js`). Man går og ser seg rundt som vanlig med det store kartet oppe, og kartet følger med. Øverst står nivået og navnet
(`noclipName`) til venstre og meter innover og det dypeste i forsøket til høyre, over hvert område «LEVEL n», og nederst en forklaring og tastene.
Rullehjulet zoomer (1,5–18 px per meter, åpnes på 6). Med høyre museknapp holdt nede (`WalkInput.secondary`) drar musa kartet (høyst 400 m bort) og
blikket står stille (`Minimap.steer`); går man videre, glir kartet tilbake. Berøring: én finger drar, to zoomer, et trykk lukker; der lar det store
kartet spaken og knappene nederst være fri. Brev man har sett, er små hvite ark. Tegningen (`view3d/minimap-draw.js`): hvert område er et bilde med
én piksel per rute (`zone.mapImage`, på nytt bare når `reveal` fant noe nytt, `zone.mapDirty`), skalert opp uten utjevning – så det store kartet
er billig å tegne selv langt ute.

### Sperren mellom nivåene

På nivå 1–99 er døren ut av nivået låst til man har funnet nivåets ting og brukt den (E). Tingene er faste, én per nivå
(`GATES` i `gen/gate-items.js`): en gjenstand fra katalogen, et verb («wind the alarm clock») og en reaksjon – en egen tekst (`text`),
en lyd ved tingen (`sound`) eller en hendelse (`event`: `dim`/`dark`/`flicker` demper strømmen, `turn` snur tingen, `vanish` gjør den
borte, `far`/`behind`/`echo`/`everywhere` spiller lyden langt borte, bak en, ved tingen og igjen langt borte, eller overalt). Uten egen
tekst sier HUD-en at en dør låses opp et sted (`UNLOCKED`). `hint` er lyden tingen lager av og til (`HINTS` per gjenstand), fra der
den står (`audio/gate.js`, skumle lyder fra `audio/eerie.js` via bakgrunnen, telefonen og radioen); den høres 20–48 m unna etter
nivåets størrelse.

`placeGate` (`gen/noclip-gates.js`, fra `makeZone`) setter tingen i den lengste halvdelen av veien fra inngangen (ruter man går,
utenom låste dører), ikke i gangene og ikke ved døren, oppå et bord eller en pult om det går; veggting på veggen. Får den ikke plass,
brukes en av `GATE.SPARE`. Døren (`gateDoor`): en lukket dør i vestenden av gangen ut (kolonne `w − SEAM.S`, midtre rad – den nederste av to i
den smale gangen), så gangtypen og døråpningen ved skjøten er uendret; med trapp opp eller vann i gangen og i `door`-gangen får
døråpningen ved skjøten dørbladet, og i landskapet er det døren i skuret. `level.gate = { door, depth }`, tingen har `gate: depth` og
tegnes for seg (`world/objects.js`), så den kan snus eller skjules. Nivå 100 har ingen sperre.

I gåmodus (`view3d/noclip-gate.js`, via `view3d/noclip-things.js`: `prompt`, `use`, `update`, `doorLock` og `power`) er døren låst
(«Locked. Something on this level opens it – listen for it.») til tingen er brukt; `GATE_VIEW.UNLOCK` s etter går låsen opp med et dunk
fra døren, og døren glir opp av seg selv. Åpnede nivåer huskes resten av turen (`opened`, også når området bygges på nytt), og døren er
aldri låst fra østsiden, så man kan gå tilbake (og fortsette en tur). Første gang på nivå 1 sier HUD-en at noe ringer. To ting gjør mer:
lampen på nivå 12 (`night`) gjør det natt i landskapet resten av turen (`world.setNight`, natthimmel med stjerner og måne i
`world/sky-dome.js`, månelyset `NIGHT_LIGHT` ganget inn i lysfargen og tåken), og faksen på nivå 14 (`page`) mater ut et A4-ark (`view3d/gate-page.js`).
Tester: `noclip-gates.test.js`.

### Variasjon gjennom de hundre nivåene

- **Rytmen** (`gen/noclip-rhythm.js`, `planRhythm`, i `noclipLevel` som `size` og `density`): størrelse (small 0,6, medium, large 1,35,
  huge 1,75 × områdenes skala; de små får gå ned til 30 × 22 ruter) og tetthet (sparse 0,4, normal, dense 1,7 × variantens). Trekkes
  fra en pose per ti nivåer: ikke to små eller to store/enorme på rad, etter en enorm hall en pustepause, aldri stappfullt i en enorm
  hall eller to ganger på rad, de fem første vanlige. `zoneLevel` (`gen/zones.js`) bruker den.
- **Overgangene** (`gen/seam-kinds.js`): i tillegg til de vanlige typene `door` (en lukket dør i døråpningen, E) og `crawl` (fire ruter
  krypegang over skjøten i den midterste raden, `crawlSeam` etter sjekken av at man kommer gjennom til fots – man må krype, C).
  Krypingen holder over skjøten (kroppen sjekker taket på nytt i det nye området).
- **Den høye** der brevene nevner ham (brev 22, 45, 67, 84; `STORY` med `distant`/`behind`, `placeTall` i `gen/story.js`): langt inne,
  eller like ved inngangen bak en, med forsiden mot inngangen, aldri i gangene; under et lavt tak litt mindre (`o.scale`). `vanish`:
  tegnes for seg (`world/objects.js`), og `view3d/tall-one.js` gjør ham borte når man har sett ham (synsfeltet, fri sikt, under 45 m) og
  ser bort – aldri mens man ser på ham. Prestasjonen It only arrives.
- **Småtingene** (`gen/noclip-things.js`, `view3d/noclip-things.js`), på faste nivåer (`PHONE_LEVELS`, `LOCK_LEVELS`: temaene med pulter
  og ekte rom, fra nivå 8, minst ti nivåer imellom): en telefon (`deskphone`, `ring`) på en pult eller et bord som ringer når man er
  nærmere enn 16 m (`audio/phone.js`, fra den siden den er); E svarer, og i røret hører man det teksten sier (`CALLS` i
  `audio/phone-calls.js`: en stemme i formantsyntese uten forståelige ord – «…June?», noen som snakker langt borte, noen som teller –
  pust, summetone, fottrinn, trillevogn; `audio/phone-voice.js`, smalt som i et telefonrør). En låst dør (`level.locks`)
  inn til et rom som ikke er på veien videre, med en stol vendt mot veggen; nøkkelen (`key`, glimter litt) ligger 6–30 m unna der man når
  uten døren. `WalkMode.doorLock` sier «Locked» til man har tatt den. Prestasjonene Somebody's calling og The spare key.
- **TV-ene som viser deg selv** (`gen/cctv.js`, `view3d/noclip-cctv.js`): på nivå 1 (den første salen, rett fra butikken), 16, 29, 44, 61, 70 og 87
  (`CCTV.LEVELS`), og etter tingen ved sperren på 92 (`event: 'feed'`, `NoclipGate.feeds`; 50 er bokgangen nå), viser TV-ene i rommet deg, filmet fra et overvåkningskamera høyt oppe
  (`cctvMount`: på en vegg foran eller ved siden av TV-en, ellers bak, fritt i rommet, tett i et hjørne – til slutt i TV-en selv) som
  dreier sakte etter deg. Tegnes i et lite mål (320 × 240, 8 bilder i sekundet) bare når en TV er nær og synes, med tynnere tåke og
  lyset forsterket etter hvor mørkt det er der du står (`world.setBoost`: tonemappingen gjelder ikke mål), og settes på skjermene med
  `world.objects.setFeed` (som Night Shift). Kroppen synes (`body.showFor`). Ga ikke møbleringen en TV med plass til kameraet på de
  faste nivåene, setter `placeTv` (fra `gen/zones.js`) en mot en vegg, nærmest midt i nivået. Test: `noclip-cctv.test.js`.
- **Navnene** (`gen/noclip-names.js`, `noclipName`): hvert av de hundre nivåene har sitt eget navn på tittelkortet, hentet fra brevet som
  henger ved inngangen (det Ellis så eller tenkte der) – unike, korte, aldri det samme som en prestasjon (`noclip-names.test.js`). Bare i
  Noclip; ellers variantens navn (`levelName`).
- Nettlesersjekk: `check-noclip-things.mjs` (telefonen, døren og nøkkelen, den høye, krypegangen). Tester: `noclip-variety-more.test.js`.
- **Hendelsene** (`gen/noclip-events.js`, `view3d/noclip-events.js`): fast plan (`EVENT_PLAN`, eget frø, omtrent 60 % av nivåene fra
  nivå 6, ikke landskapet eller nivå 100): `distant` (én lyd fra stedet lengst fra inngangen, `DISTANT_SOUNDS` etter tur, når man er
  halvveis; laget i bakgrunnen av `audio/eerie-pool.js`), `radio` (gjenstanden `radio` på et bord eller inntil en vegg rundt 60 % inn,
  ikke i nivåer med telefon; lyden er en lydkilde i rommet, `audio/placed-sources.js` + `audio/radio.js`; E slår den av og på, `o.off`
  både i `walk.level` og området), `brownout` (lyset dupper til 30 % i et par sekunder når man passerer `event.x`, ganges inn i
  strømmen i `view3d/explore.js`; aldri midt i et strømbrudd) og `echo` (hvert fottrinn spilles igjen 0,3–0,4 s etter, svakere, via
  `walk.onStep`). `brownout` og `echo` bare når nivåets stemning (`noclipMood` med valget) er en av `moods`. `makeZone` legger inn
  `level.event` uten å trekke tilfeldige tall, så nivåene ellers er uendret. Det som har skjedd, huskes på hendelsen (`done`).
- **Galleriene** (`gen/galleries.js`, `addGallery` fra `makeZone` etter gangene): nivåene fra 10 prøver med en fast sjanse
  (`galleryLevel`), ikke kjøpesenteret, betongsalene eller landskapet. Langs den lengste veggen i et stort rom eller en åpen flate
  (`strips`: vegg bak hele veien, tre rader gulv og raden foran) blir det et dekke 2,8–3,4 m oppe, tre ruter dypt, med en trapp langs
  veggen (repos ved foten), søyler under kanten og høyere tak i en bukt rundt (`BAY`). `tryChange` angrer om noe stenges inne;
  13 nivåer får det.
- **De nye overgangene** `wade` (vann fram til døråpningen; det nye nivået er tørt, der brevet henger), `strip` (ingen lamper, en LED-stripe
  under taket langs nordveggen, fargen per runde: `STRIP_COLORS`) og `panel` (lyspanel i hele taket, `PANEL_TYPES`), bygget i `dress`
  (`gen/zone-corridor.js`). Fontener lages ikke i vann inntil en døråpning (`core/fountain-jets.js`).
- Nettlesersjekk: `check-noclip-variety.mjs` (radioen, lyset, ekkoet, opp trappen til et galleri, de nye gangene; bilder i
  `node_modules/.cache/noclip-gallery*.jpg` og `noclip-seam-*.jpg`). Tester: `noclip-events.test.js`, `galleries.test.js`, `seam-kinds-new.test.js`.

### Brevene

Hundre korte brev på engelsk (`gen/letters-text-1.js`, `-2.js`) som Ellis har stiftet opp, én lapp ved inngangen til hvert område. De er én historie: Ellis
gled gjennom den samme lagerveggen en lørdag og skriver til June, som sto i kassakøen; underveis krittmerkene etter «the Surveyor», den høye skikkelsen,
ferskenboksen og kvitteringen for lampen, døren ved kanten (brev 88: tolv rom lenger inn), og det siste brevet ber deg gå gjennom den. Brev nr. n henger
alltid på nivå n (`Letters.forZone`); et brev man har tatt, henger ikke der resten av turen – en ny tur (`Letters.reset`) henger alle der igjen, så de kan leses i rekkefølge (`taken`: `makeZone` legger alt som om det hang der og tar
bort lappen til slutt, så nivået er det samme).
`makeZone` henger lappen opp (`pinLetter`) i gangen man kommer inn gjennom, like etter skjøten og før åpningen inn i området: på nordveggen
(ellers sørveggen) i x = 5–6, i øyehøyde (`lift` 1,3 m), så man går rett forbi den og når den fra midt i gangen (`REACH` 1,9 m). I det første området
(uten gang inn) henger den på nærmeste vegg fra startpunktet – rett ved firkanten man kom gjennom. Før lå brevene på gulvet 4–12 m inn i området, bare i
hvert tredje område: et flatt A4-ark var en tynn strek på noen meters avstand, og spilleren fant knapt noen.
Lappen (`letter`, bygget i `world/props-rooms.js`: arket hengt litt skjevt, bretten litt ut fra veggen, en stift øverst) har `mount: 'wall'` og `pickup`, så den
tegnes ikke samlet med de faste gjenstandene. I gåmodus (`view3d/letters.js`) tar E den
ned innen `REACH` («E – take the letter»): den blir borte (også om området bygges på nytt), vises midt på skjermen med telleren («12 letters») og legges bort med E eller
når man går fra det. Hvilke man har, lagres med en gang i `loadRuns().noclip.letters`; HUD-linjen viser `LETTERS n`. Telleren sier ikke hvor mange
det er (Ellis kan ikke vite det heller); det kommer fram i brev 81–82. «Letters (n)» på Noclip-siden (`ui/letters-dialog.js`) viser
numrene man har og lar en lese dem igjen, med samme ark (`hud-letter-paper`).

Noclip er hovedspillet: Play i hovedmenyen og «▶ Play» på forsiden går rett dit; de andre modusene ligger under «More ways to play».

Tingene brevene nevner (`gen/story.js`, `STORY`: brev nr. → gjenstander, `CHALK`: krittekstene) legges i området med brevet av
`placeStory` (fra `makeZone`): veggting nærmest inngangen med vegg bak hele bredden, gulvting øst for gangen uten å stenge veien,
`beside` ved det forrige, `under` rett under lappen, `far` (de hundre brevene) leter lenger og tømmer til slutt et lite rom.
Gjenstandene bygges i `world/props-story.js`; krittet er en tegnet tekstur med `alphaTest`. Tester: `story.test.js`.

Prestasjonene (`core/achievements.js`) sjekkes av `noteAchievements` (view3d/achievements.js) når et brev tas, et nytt nivå nås,
man går tilbake til butikken, slutten og varianter i de uendelige nivåene; dybde og avstand fra turen som pågår telles med (`live`).
Første tur: `gen/noclip-intro.js` (trinnene, rene) og `view3d/noclip-intro.js` (meldingene, E fanges med en tastelytter).

Slutten (`gen/noclip-ending.js`, `gen/end-store.js`, `view3d/noclip-ending.js`): går man gjennom døren på nivå 100 og over skjøten,
kommer man rett inn i butikken – ingen svart skjerm (`NoclipRun._endStore`: `ending.arrive`, stemningen Normal, ingen strømbrudd,
tittelkortet «THE STORE», og døren i området bak går igjen med `world.doors.set`). Butikken har forandret seg (`saturdayStore(store, { changed })`):
lørdag ettermiddag (`sky` golden, `tint` warm, `bright` 1,2) – men tom: ingen ekspeditør, ingen firkant, ingen biler (`level.deserted`,
`world/parking.js`). Lampen og kvitteringen ligger på disken. Brev 99: «If the store is empty, wait by the lamps.» Står man stille
(`ENDING.STILL`) innen `REACH` fra lampen i `WAIT` sekunder, avslutter `finish`: svart skjerm, `withEnding` lagrer `finished`, og appen
viser sluttsiden med hvor mange av de hundre brevene man fant (`viewer.options.onEnding`, `noclipEndingDialog`) uten oppsummering i tillegg.
Continue fra butikken går til nivå 100 (turen lagres ikke der). Er historien fullført før, er butikken man begynner i lørdag, men med
firkanten og ekspeditøren. Tilbake gjennom firkanten på nivå 1 er butikken som før. Sjekk: `check-noclip-ending.mjs`.

Når man går ut av en tur i Noclip, kassettjakten eller Lights out, viser appen en oppsummering (`view3d/run-summary.js`: Explorer teller
tid uten pauser, meter på hvert nivå i `arrive`, dypeste nivå, kassetter og nye brev; `runSummaryDialog`). Tittelkortet viser
nivåets navn fra varianten (`levelName`), i Noclip første gang man kommer så dypt. `walk.interact` deles med sikringsskapene
i Lights out (`view3d/explore.js`). Tester: `letters.test.js`, nettlesersjekken `check-noclip.mjs` (bilde: `node_modules/.cache/noclip-letter.png`).

Ikke ferdig ennå: at 3D-byggingen av neste område også blir usynlig (bygges i dag på hovedtråden), mer butikkinnredning (venter på modeller).
Ekspeditøren bak kassen er modellen `cashier` (`docs/models.md`). Står man foran disken, gir E en innspilt replikk
(`view3d/noclip-cashier.js`, via `NoclipThings`; lyden er `speech/come_back_saturday.mp3`, lastet med `audio/speech.js`), med teksten
som undertekst – én gang per tur (`reset` ved ny tur), og ikke i lørdagsbutikken, der replikken ikke passer. Test: `noclip.test.js`, `noclip-zones.test.js`, nettlesersjekken `check-noclip.mjs` (bilder i `node_modules/.cache/noclip-*.jpg`).

## Night Shift

Et vaktrom midt i navet, åtte fløyer rundt, alt fast (likt for alle). Ren logikk: `gen/shift.js` (navet med glassburet – `glasswall` rundt,
murvegg bak pulten, åpen dør mot sør – fløyene som vanlige genererte nivåer i hvert sitt tema med én dør mot navet på kanten som vender mot
det, plasseringen `wingOffset` langt ut på hver side, punktene i fløyene `wingNodes` som en vei fra det innerste til døren, og kameraene
`placeCamera`: høyt, inntil en vegg, ikke nær lamper, ingen dør i siktlinjen), `gen/shift-graph.js` (bygget og grafen: fløyenes punkter →
døren i navet → en av fire sider rundt vaktrommet, i ring → `guard` foran døren; `openNodes` per natt, `route`) og `gen/shift-ai.js`
(`Stalker`: hopper ett punkt når verken punktet den står på eller det neste ses, `NIGHTS` gir tempo, hørevidde og tid i døren; `lure`
gjør et punkt innenfor hørevidden til mål, dårligere for hver gang samme sted; `caught` når den står usett i døren).

I gåmodus (`view3d/shift-run.js`, en modus i `Explorer.runs`): navet er verdenen man er i; fløyene bygges med `buildWorld` og legges i
scenen der de hører hjemme. Mellom navet og fløyene er det dører til ingensteds, så verdenene aldri trenger å henge sammen – den høye «kommer»
gjennom døren. Spilleren sitter fast i stolen (`walker.seated`: ingen gange eller hopp, bare hodet snus). Kamerabildet tegnes alltid på TV-en på
pulten (`view3d/shift-monitor.js`: et eget mål med fløyens tåke og eksponering, `SHIFT_VIEW`, `world.objects.setFeed`); Space zoomer inn
til TV-en fyller bildet med rammen rundt (`SHIFT_TV.zoom`, `margin`), og navnet og tiden legges på glasset (`SHIFT_TV.glass`); ← → bytter kamera, L lokker (gjennom skjermens høyttaler); hørte den det, kommer fjerne fottrinn fra der den var litt etter (`SHIFT_STEPS`), ellers ingenting. Det man ser
selv: punktene rundt vaktrommet som er i synsfeltet, og kameraet TV-en på pulten viser når TV-en er i synsfeltet (den viser det valgte
kameraet, `SHIFT_TV`: et lite mål tegnet noen ganger i sekundet, `world.objects.setFeed` – sne-støyen ellers). En dør går i hallen når den kommer inn fra en fløy. Blikket (`gen/shift-gaze.js`): ser man den for lenge (`stare` per natt), drar den mens man ser på (`Stalker.leave`, svevet i
`view3d/shift-drift.js`); har den ingen steder å dra (ved døren), faller kamerabildet ut eller lyset i hallen går (DROP), og da er
den usett. Forstyrrelsen vises gradvis (`setSignal`, `uFeedOn`). Det som går i fløyene, er skyggen
(`view3d/shift-figure.js`): den svevende, sorte skikkelsen fra Uncanny og Nightmare (`view3d/monster.js`), vendt mot kameraet som ser
den – ikke den høye, som i Noclip er en stille vokter. Tatt: skjermene går ut og den står i døren; 06:00: neste natt åpnes. Skjermen og
klokka: `view3d/shift-screen.js`, `styles/shift.css`. Tester: `shift.test.js`, `scripts/check-shift.mjs` (bilde: `node_modules/.cache/shift.jpg`).

## Pool Day

Ikke mye spill: en varm svømmehall i fjellet, alene. Play-siden i hovedmenyen, Game-menyen i editoren og `app/#poolday`. En modus i
`Explorer.runs` (`view3d/pool-day.js`); stemningen er Normal (`view3d/game-mode.js`), så det er ingen strømbrudd, skikkelse eller
endringer bak ryggen og ingen kassetter. Når man går ut, kommer én setning i stedet for en oppsummering (se under).

**Hvorfor bli værende.** Belønningen er at man er der og legger merke til ting, ikke mål man jobber mot: ingen streaks, ingen pop-ups
som krever noe, ingenting som straffer den som går (belønninger kan ødelegge lysten til noe man allerede liker å gjøre). Tellerne
henger på en tavle man kan gå bort og se på.

- **Hallen husker deg** (`view3d/pool-keep.js`, `core/pool-keep.js`; `loadRuns().poolDay`): klokka (`t`), valgene på bordet (spolingen
  huskes ikke), hvor mange ender som er ute, sortene og hvilke ender som har sin egen (`marked`), øyeblikkene, tellerne (`slid`,
  `rides`, `dawns`, `presence`) og antall besøk. `readPoolDay` retter opp det som er ødelagt. Lagres hvert 20. sekund, når noe nytt
  skjer og når man går; prestasjonene sjekkes da (`noteAchievements`).
- **Andesamlingen** (`core/pool-ducks.js`): `KINDS` er 96 – `COLORS` × `PATTERNS` uten den vanlige gule (`PLAIN`, den kassene gir), og
  den gylne (`rare`). Mønsteret og den andre fargen (`secondColor`) tegnes i andas shader (`world/ducks.js`, `aPattern`/`aSecond`, i
  modellens egne mål). To fra start (`COLLECTION.START`); en ny hvert `EVERY` sekund man er i hallen (`kindDue`, `untilNext`: ekte tid),
  i rekkefølgen `kindOrder(seed)` (stokket per spiller, den gylne etter `GOLD_AFTER`). Endene i bassengene er samlingen: and nr. i er sorten
  `kinds[i]` (`kindFor`), og man kan ikke lage flere selv – Ducks på kontrollbordet viser bare hvor mange og tiden til neste.
  Soloppgangene telles (`dawnsBetween`, `DAWN` i `core/day-arc.js`).
- **Tavla** (`world/pool-board.js`, `BOARD`): på østveggen over benken, tegnet på et lerret (`boardLines`), lyset fra lysfeltet.
- **Øyeblikkene** (`core/pool-moments.js`, `MOMENTS`): kombinasjoner av bordet (indeksene i listene), klokka, natten, hvor man er og
  båten; `MomentWatch` krever at de holdes `MOMENT_HOLD` sekunder. Tavla viser hintet til det første man ikke har (`momentHint`).
- **Om natten** (`core/pool-wonders.js`, ren; `view3d/pool-wonders.js`): nordlys (`auroraAt`, ikke den første natten, ikke i snøvær),
  stjerneskudd (`meteorAt`) og en lykt over bakken (`lanternAt`), alle fra klokka og et frø per natt, i utsikten via `setAlpineWonders`
  (`uAurora`, `uMeteor`, `uLantern` i `world/alpine-shader.js`). Damp over det øvre bassenget (`world/pool-steam.js`) etter natt, snø og
  bobler.
- **Bjørnen** (`bearAt` i `core/pool-wonders.js`, `world/alpine-bear.js`): noen dager, én gang, 20–30 m ute i lia mot nord. Utsikten
  er stråler i glasset, så bjørnen er et kort som furuene: modellen (`bear_animated_walk`, CC BY 4.0, `core/landscape-credits.js`)
  tegnes fra siden inn i en `WebGLRenderTarget` med gåanimasjonen (`mixer.setTime` etter hvor langt den har gått), og
  `world/alpine-shader.js` (`uBearTex`, `uBear`, `uBearCard`) setter kortet i lia, speilet når den går mot +x, bare når `n.z > 0.7`
  (glasset mot nord; ellers kom den også i vinduene mot øst). Utenfor glasset mot nord er x = −verdens x og z = −verdens z.
  `view3d/pool-wonders.js` teller den som sett (`sawBear`, prestasjonen A visitor) når den er innenfor ~18° av blikket i 1,5 s.
- **Lydene** (`level.soundSpots`, `audio/pool-buffers.js`): stedene i `gen/pool-day.js` (vannet i begge bassengene, boblene, strålene,
  båndet, vinden ved glasset mot nord og øst) blir kilder i `audio/placed-sources.js` (`object.off`, `object.level` ganges inn);
  `view3d/pool-controls.js` `_sounds` setter dem etter bordet og natten. Temaet har ikke lysrørsurr, og bare drypp og gurgling.
  Endene som lander: `duckPlop` (`plopBuffer`), høyst ett om gangen og svakere langt unna.
- **Å være der** (`view3d/pool-rest.js`): E ved et sete (`REST.SEATS`: solseng, lenestol, benk) setter en der (`walker.seated`,
  `seatDrop`; holdt på setet hver ramme), tar bort hint og valg (`.hud.resting`) og lar klokka gå `REST.TIME` ganger så fort. E ved
  vedkurven legger på en kubbe (`PoolControls.addLog`, `core/pool-fire.js` `burnDown`/`addLog`/`setFire`: peisen brenner ned).
  De gjemte endene (`core/pool-hidden.js` `HIDDEN`, plassene fra gjenstandene i hallen: `hiddenSpot`, de funne på benken under
  tavla: `shelfSpot`) tegnes av en egen `createDucks`; `PoolKeep.foundHidden`. Kontrollbordet går foran setene for E.
- **Dugg på glasset** (`view3d/pool-fog.js`): én flate med lerret per glassvegg (nord og øst), `base` (mønsteret) minus `mask` (det
  som er tørket bort, blekner med `FOG.REFOG`). R (`walk.chalk.drawing`) tegner i masken der blikket treffer ruta innen `FOG.REACH`. Hintet: `PoolFog.prompt`.
  Defogger på kontrollbordet (`CONTROLS.DEFOG`, `desk.defog`) ganger duggen ned mot null (`PoolDayRun._fog`).
- **Livet ute** (`world/alpine-life.js`): nordlys, stjerneskudd, lykt, bjørn, skiløper (`skierAt`, et kort tegnet av former), stolheis
  (`raySeg`: kabel, master, stoler; mindre dis enn bakken) og røyk fra pipene (`chimneySmoke`, i hytteløkka). Bjørnen, skiløperen og
  stolheisen bare i glasset mot nord (`n.z > 0.7`). Verdiene: `setAlpineWonders` (`skier`, `lift`, `smoke`).
- **Endene lever** (`view3d/pool-life.js`): personlighetene (`TRAITS`, `traitOf`; `DuckLoop.traits` per and nr. i, `steer` i
  `world/duck-traits.js` gir mål, trekk, om sklien/båndet kan ta den, og `calm`), `d.away` for den som bare er ute om natten, og møtet
  (`DuckLoop.meeting`, `ringSlots`). Andeløpet: `view3d/pool-race.js` (`RACE`, `lineUp`, `raceOutcome` i `core/pool-race.js`), den
  12. skjermen på bordet. Svarene i duggen: `rec.fog` (`readFogTrail`, `withStrokes`, `replyFor`), `PoolFog.takeStrokes` og `ghost`.
- **Andestua** (`gen/pool-gallery.js` `GALLERY`, `addGallery`, `gallerySpots`; `view3d/pool-gallery.js`): rommet bak sørveggen (under
  hallen i rutenettet), døren låst via `WalkMode.doorLock` til `rec.kinds` har alle `KINDS`; endene på hyllene i katalogens rekkefølge.
- **Start på nytt** (`startPoolDayOver` i `view3d/pool-keep.js`): sletter `runs.poolDay` (`withoutPoolDay`) og starter besøket på nytt om
  man er der (`PoolDayRun.startOver`; det som går, merkes `test`, så det ikke lagres tilbake). Fra Settings (`settingsDialog`, fjerde
  argument `{ startPoolDayOver }`) og feilsøkingen («=»).
- **Feilsøking** (`view3d/pool-debug.js`): F9, så talltastene og «-» (andestua: døren åpnes med `toggleDoor`, man flyttes inn) (se `ACTIONS`); hoppene setter klokka (`findTime` i
  `core/pool-wonders.js`), og `PoolKeep.test` stopper lagringen og prestasjonene for resten av besøket.
- **Setningen når man går ut** (`poolDayLine`, vist av `runSummaryDialog` med `mode: 'poolday'`): det viktigste som skjedde (ny sort,
  soloppgang, et øyeblikk, stjernene, turer i sklien, ender ned sklien), og tallene. Ingen etter en rask titt.

- **Hallen** (`gen/pool-day.js`, `POOL_DAY`): bygget for hånd, lik hver gang, i det skjulte temaet `poolday`
  (`core/themes-poolday.js`). Glass langs nordveggen og østveggen ved terrassen. Det store bassenget til venstre (vest); til høyre en
  terrasse 1,8 m opp med et grunt basseng senket 0,4 m ned i den (under `GUARD_DROP`, så man går rett ned i det). Vannflaten i hallen
  ligger alltid i `WATER_SURFACE`, så det øvre bassenget får sin egen vannflate med samme shader (`createUpperWater` i
  `world/pool-day-parts.js`: `createWater` med egne vanndata løftet til `basin.water`; speilet og brytningen følger flatens høyde, og
  ringene er egne, `Ripples`). Sklien begynner nede i det øvre bassenget, går ut gjennom hakket i kanten (`NOTCH`, samme bunn som
  bassenget; vernet står åpent der sklien går) og svinger ned til venstre i det store bassenget; trappen fører opp. `level.poolDay` har det strømmen trenger
  (bassengene, båndets linje, hvor endene går inn i sklien).
- **Endene** (`world/duck-loop.js`, ren): hver and er `upper`/`lower` (flyter: egen vandring, et strømmønster som flytter seg og
  et trekk mot `mouth`/`intake` som er svakt langt unna og sterkere nær, `DUCKS.PULL`/`NEAR`), `slide` (glir inn fra der den var,
  `BLEND`; flyter i den fylte rennen til `slideWet` og følger så vannet som renner over kanten ned til hinnen, `spillDepth` – samme
  flate som båndet av vann i rennen, `spillRibbon` – og så `slidePath`), `belt` (går på der den er, flyter
  til beltet løfter den) eller `drop` (faller ned i det øvre). Inn på sklien og båndet går de bare når det er luke (`SLIDE.gap`,
  `BELT.gap`); de holder seg unna sklien og båndet der det stikker opp (`avoid`), skyver på hverandre og på den som vasser, og
  `splashes` gir ringer der de lander. Fast frø: samme rundgang hver gang. `world/ducks.js` tegner dem som én instansgruppe: kroppen i teksturen (oransjegul, tonen
  måles i lineære farger) får andas farge, lyset hentes fra lysfeltet (også dagslyset i gruppe 3), og lommelykten lyser dem opp.
- **Båndet** (`duckbelt`, `world/props-poolday.js`): rammen, beltet og beina som gjenstand med bakt lys og kollisjon. Alt er overhang,
  så det sentreres ikke, og `BELT_LINE` er nøyaktig linjen i `level.poolDay.belt`. Skovlene går i endenes fart (`createPaddles`).
  Vernet på terrassekanten har en åpning der båndet går over (`level.openEdges`, `core/railings.js`).
- **Utsikten** (`level.view = 'alpine'`, `world/landscape-alpine.js`, `world/alpine-shader.js`): som de andre utsiktene treffer
  strålen analytiske former i glasset – snøbakken som stiger fra glasset til en rygg, granholt (to kjegler per tre) og hytter med saltak.
  Over ryggen ligger panoramaet «Lago d'Isola» (Andreas Mischok, Poly Haven, CC0; `src/assets/sky/alpine-view.webp`, lisens i
  mappen), med fjelltoppene midt i nordveggen (`ALPINE.NORTH`). Lia går over i bildet ved ryggen, og disen er bildet rett over
  horisonten i samme retning.
- **Dagen** (`core/day-arc.js`, `ARC`): dag i fem minutter, så gyllen time, skumring og natt etter et kvarter, morgengry etter
  ca. 28 minutter og dag igjen etter `CYCLE` (32,5 min) – så rundt igjen. `dayClock` gir klokka (13:00 ved start).
  `setAlpineDay` farger panoramaet og snøen med lyset ute, legger skumrings-/natthimmelen og stjernene over himmelen i bildet
  (`skyMix`, bare der bildet er himmel) og tenner hyttene (`cabins`). Dagslyset gjennom vinduene bakes i blinkegruppen `level.dayGroup`
  (`world/lighting.js`) og holdes med `FlickerController.pin`, så det dempes uten ny baking (i lampens farge, som blinkelyset).
  Solflekkene og lysstrålene ganges ned med sola.
- **Bakveggene**: `lounge` i `gen/pool-day.js` – ribbepanel (temaets `wall2`, `textures/spa.js`), vegglamper (`sconce`, med
  `wallWashes` i `world/props-poolday-lounge.js` for lyset på veggen rett ved lampen, som det bakte lyset ikke får med), benker og
  planter langs sørveggen og peiskroken i sørvest (peisen, `fireplace`, med `fireglow`, lenestoler, `rug`, sidebord med tent lampe).
- **Sklien** kan man ta selv: gå framover inn i toppen fra det øvre bassenget. `inlet: true` på sklien gir en åpen start uten balje og
  håndtak (`world/slides.js`). Endene som kommer ut i bunnen, faller i en bue (`drop` med `into: 'lower'`).
- **Kontrollbordet** (gjenstanden `controldesk`, `view3d/control-desk.js`): åtte skjermer på ett lerret på den skrå platen (`PANEL` i
  `world/props-poolday.js`). `_aim` finner skjermen man ser på (strålen fra kameraet mot platen), og E/Use trykker på den. Hva de gjør:
  `view3d/pool-controls.js` (`CONTROLS`): Waves, Jets (bobler, og vannkanoner – svanehalser, `JETS.NECK` – med strålen fra tuten, `world/pool-jets.js`), Flow (`DuckLoop.flow`/`beltSpeed`),
  Ducks (bare å se på: hvor mange av de 96 man har og tiden til neste; de kommer av seg selv, `view3d/pool-keep.js`), Hall lights (Full til Off: taklyset i blinkegruppen
  `level.lampGroup`, `flicker.pin`; omgivelseslyset flyttes dit også, utenom `LAMP_AMBIENT_KEEP`, og armaturene slukkes helt på 0), Pool lights (`setGlow` i vannet og lampene i veggene), Snow (`setAlpineSnow`), Time (`TIME_SPEEDS`: Running, Hold, ×12, ×60, ×240), Fire (peisen: flammene i 3D inne i brennkammeret, `world/hearth-fire.js` (`HEARTH`, fire flater i kryss med en flamme-shader, kubber og glør; vedovnen har fortsatt `world/stove-fire.js`), gløden i
  `level.fireGroup`, knitringen `fire` i `audio/placed-sources.js`) og Boat (`view3d/toy-boat.js`).
- **Lånt til resten:** `level.waves` (Waves i editoren, `roomSwell`/`waterFade`; `Floaters.wave` og `walker.waveLift` i
  `view3d/water-play.js`), lekebåten i alle rom (`view3d/rc-boat.js`: `Floaters.steered`/`helm`), og i Noclip nattbassenget på 52
  (`level.poolGlow`) og fjellutsikten på 40 og 85 (`gen/noclip-ambience.js`).
- **Lekebåten** (`view3d/toy-boat.js`, `world/toy-boat.js`): Boat på bordet setter den ut (`DuckLoop.launchBoat`) og gir roret
  (`helm`, `steerBoat` i `world/duck-motion.js`). Man sitter fast (`walker.seated`) og musa snur kameraet rundt båten; kameraet settes
  etter gåmodus (`BoatControl.update`). Hjulet zoomer, Esc slipper roret uten pause (`view3d/boat-escape.js`: Keyboard Lock i fullskjerm – låsen er gåmodusens og slippes aldri når roret slippes, ellers går neste Esc ut av fullskjermen; ellers `escapeGrace`/`lostAt` i
  `view3d/walk-session.js`, så tapet av musa ikke blir en pause – et klikk gir musa tilbake).
  Båten er en «and» i rundgangen: sklien, båndet og fallet tar den med.
- **Bølgene** (Waves): `SWELL.LEVELS` (Off, Gentle, Strong, Big: 0–0,32 m). `world/swell.js` (ren) er formelen for dønningene – samme i JS og GLSL (`SWELL_GLSL`) –, `edgeFade` (som `aEdge` i vannet)
  og `easeSwell`. Vannets vertex-shader løfter flaten (`uSwell`, `setSwell`) og fragmentet legger helningen til; endene flyter på dem
  (`DuckLoop.lift`) og driver med dem (`drift`), og den som svømmer, følger bølgen (`walker.waveLift` → `eyeHeight(…, lift)`). Et mykt skvulp mot
  kanten én gang per bølge (`waveLap` i `audio/effects.js`, `lapBuffer` i `audio/synth.js`: ikke plasklyden). Tester: `swell.test.js`, `wave-lap.test.js`.
- Tester: `pool-day.test.js` (hallen, sklien, båndet og vernet, rundgangen, dagen og `pin`), `pool-keep.test.js` (det som huskes, samlingen, øyeblikkene, natten). Nettlesersjekken `scripts/check-poolday.mjs`
  (bilde: `node_modules/.cache/poolday.jpg`).