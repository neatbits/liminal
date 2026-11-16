# Spot the wrong og The Descent

To spillmoduser ved siden av Tape hunt, Lights out og Daily level. Begge starter fra hovedmenyen, Play-menyen eller `app/#spot` og `app/#descent`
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
- Kassettene som åpner døren, bestemmes av `descentTapes` (`explorer.tapeCount`, `view3d/tape-placing.js`), og alle ligger i etasjen man kommer inn i.
- Går man ut midt i et forsøk, teller dybden i rekorden.

Tester: `spot.test.js`, `descent.test.js` og nettlesersjekken `check-modes.mjs`.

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
Nivå 1 er Level 0 med bakken ned i salen, og nivå 97 mezzaninen (begge i `FIXED_LAYOUTS`, `gen/noclip-levels.js`). Mezzaninen
(`gen/mezzanine.js`) er en gang av gult Level 0 langs alle veggene, 5 m oppe i en stor, tom sal; vernet holder en oppe, og nede står
en seng der ekspeditøren fra butikken hviler (`tip`, `lift` på madrassen, `still`: animasjonen spilles ikke, `inBed`: han står ikke
«i» senga i `objectFits`), en stol midt i salen vendt mot senga, og den høye som vakt ved hodeenden (`vanish`). Brev 97 forteller om
det: han lente seg også, for lenge siden, og hviler før han går tilbake – derfor er det ingen ved kassene i slutten. Gangene inn og ut ligger
oppe (`zoneBase`, `raiseSeams` i `gen/zone-corridor.js`), og høydeforskjellen legges i `lift`, så nabonivåene står riktig. Salen er
`level.below`: utenfor rekkevidde for det som plasseres der man går (`reachableCells`), og stemningens endringer holdes utenfor.
Luften er klar (`level.fog`), og lyset i salen bakes som fra lamper 3,2 m over gulvet (`level.hang`, ellers `HANG` = 8 m i
`world/lighting.js`: gulvet nede ble mørkt).
Kartet og den høye ser fra øyehøyde over gulvet man står på (`reveal(…, floor)`, `view3d/tall-one.js`). `noclip-levels.test.js` lager alle hundre og
sjekker tema, brev, tingene fra brevet, at alt passer og at man kommer gjennom til fots (`walkReach`); Variasjonen styres i samme fil: planløsningene går på rundgang per tema (`LAYOUT_ORDER`: den vanlige først, labyrinten i Level 0 sist;
varianter med en egen planløsning – The Deep End, The Tiled Cathedral, The Cubicle Maze – får den), og samme tema får aldri samme planløsning
to ganger på rad. Den sendes som `{ prefer }` (`gen/layouts.js`: brukes bare når den får plass). Spesialrommene er fordelt på forhånd
(`gen/noclip-specials.js`, laget av `scripts/plan-noclip-specials.mjs`, som prøver hver type på hvert nivå): alle 20 typene, høyst fire
ganger hver og aldri innen åtte nivåer; `generateLevel({ special })`. De første nivåene er rolige (`CALM`): ingen motiver til og med nivå 5,
høyst ett til og med 10, ingen spesialrom før 11, og stemningen `noclipMood` (`NOCLIP_MOODS`): Normal 1–5, Liminal 6–12, Abandoned 13–20,
Uncanny fra 21 – men aldri verre enn stemningen man valgte på Noclip-siden (`noclipMood(depth, cap)`, `NOCLIP_MOOD_CHOICES`, lagret i
`settings.noclipMood`, standard Uncanny; ikke Nightmare). Stemningen kan ikke endres underveis (`lockMood` i `view3d/mood.js`: X og velgeren på pause er av).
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
vanlige (3 brede, tak 2,6 m, to lys – brev 7), deretter på rundgang lys ved endene, bue, lukket dør, smal og lav (2 brede), høy (4,2 m),
lavt tak, vann, lyspanel, og fra nivå 13 blinkende, helt mørk og LED-stripe. Selve gangen bygges i `gen/zone-corridor.js`. Alle unntatt krypegangen har en døråpning (eller buen/døren) rett vest for skjøten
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
(`reconnect`, før dørene ryddes). `noclip-levels.test.js` og `noclip-moods.test.js` (alle stemningene) krever at minst 85 % av gulvet
nås (`openShare`; resten er mellom pultene i kontorlandskapene). Ingenting står i gangene, heller ikke møbler ved siden av som rekker inn i dem. `world/clip.js` setter klippebitene inn på egne linjer. Ingen kassetter (`tapeCount` 0). Ingen skitt fra stemningen; områdene er rene til og med nivå 25, deretter er omtrent hvert tredje skittent (`noclipGrime`, per verden med `world.setGrime`). Stemningen følger dybden (`noclipMood`: Normal, Liminal, Abandoned, Uncanny – aldri
Nightmare, så skikkelsen viser seg, men tar deg ikke). Rekorden er dypeste nivå og lengste avstand i meter (`loadRuns().noclip`).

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

Explorer har modusene i `runs` (spot, descent, daily, noclip): den aktive gir HUD-linjen og kan gripe inn med `beforeLevel(depth)`,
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
- **TV-ene som viser deg selv** (`gen/cctv.js`, `view3d/noclip-cctv.js`): på nivå 16, 29, 44, 61, 70 og 87 (`CCTV.LEVELS`), og etter tingen
  ved sperren på 50 og 92 (`event: 'feed'`, `NoclipGate.feeds`), viser TV-ene i rommet deg, filmet fra et overvåkningskamera høyt oppe
  (`cctvMount`: på en vegg foran eller ved siden av TV-en, ellers bak, fritt i rommet, tett i et hjørne – til slutt i TV-en selv) som
  dreier sakte etter deg. Tegnes i et lite mål (320 × 240, 8 bilder i sekundet) bare når en TV er nær og synes, med tynnere tåke og
  lyset forsterket etter hvor mørkt det er der du står (`world.setBoost`: tonemappingen gjelder ikke mål), og settes på skjermene med
  `world.objects.setFeed` (som Night Shift). Kroppen synes (`body.showFor`). Test: `noclip-cctv.test.js`.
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
