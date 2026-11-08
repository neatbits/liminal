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
vasken i tilfluktsrommet fikk ikke plass). Nivå 42 og 83 er betongsalene (det skjulte temaet `concrete`, `gen/concrete-halls.js`):
`zoneLevel` bygger dem for seg, uten planløsning og spesialrom, med trappene til galleriene `margin` ruter fra endene så gangene inn og
ut ikke graver dem bort. Størrelsesvalget i innstillingene gjelder ikke her. `noclip-levels.test.js` lager alle hundre og
sjekker tema, brev, tingene fra brevet, at alt passer og at man kommer gjennom til fots (`walkReach`); Variasjonen styres i samme fil: planløsningene går på rundgang per tema (`LAYOUT_ORDER`: den vanlige først, labyrinten i Level 0 sist;
varianter med en egen planløsning – The Deep End, The Tiled Cathedral, The Cubicle Maze – får den), og samme tema får aldri samme planløsning
to ganger på rad. Den sendes som `{ prefer }` (`gen/layouts.js`: brukes bare når den får plass). Spesialrommene er fordelt på forhånd
(`gen/noclip-specials.js`, laget av `scripts/plan-noclip-specials.mjs`, som prøver hver type på hvert nivå): alle 20 typene, høyst fire
ganger hver og aldri innen åtte nivåer; `generateLevel({ special })`. De første nivåene er rolige (`CALM`): ingen motiver til og med nivå 5,
høyst ett til og med 10, ingen spesialrom før 11, og stemningen `noclipMood` (`NOCLIP_MOODS`): Normal 1–5, Liminal 6–12, Abandoned 13–20,
Uncanny fra 21 – men aldri verre enn stemningen man valgte på Noclip-siden (`noclipMood(depth, cap)`, `NOCLIP_MOOD_CHOICES`, lagret i
`settings.noclipMood`, standard Uncanny; ikke Nightmare). Mørket kommer gradvis uansett stemning (`NOCLIP_DARK`, `noclipLights`, `noclipBlackouts`): strømbrudd først fra nivå 21
(brevet om det første), mørke deler fra 16, og de døde lysene i Abandoned fra halvparten på 13 til fullt på 21. Høyst to av de fem første
nivåene er Level 0 (`noclip-levels.test.js`). Endres genereringen, sier `noclip-variety.test.js` fra når et planlagt spesialrom ikke lenger får plass – kjør skriptet på nytt.
På nivå 100 (`LAST_LEVEL`) ender gangen ut i en dør til ingensteds (`endDoor`:
én rute inn, vegg bak, `level.noclipDoor`), med den høye sittende ved siden av; områdene etter finnes ikke, og østskjøten klippes ikke.

Innenfor er det én sammenhengende verden uten dører (`gen/zones.js`, `view3d/zones.js`): hvert område har en gang inn i vest og ut i øst
(`SEAM`: 8 ruter lang ved kanten), og neste område legges slik at gangene ligger oppå hverandre (`zoneOffset`). Gangen har overgangens type
(`gen/seam-kinds.js`, `seamKind(t)` for overgangen fra nivå t til t + 1, som begge sider bygger likt): de første sju og de ved døren er den
vanlige (3 brede, tak 2,6 m, to lys – brev 7), deretter på rundgang døråpning, bue (to ruter vest for skjøten, så det vestre området tegner
flatene rundt; rett ved skjøten flimret de), smal og lav (2 brede), høy (4,2 m), lavt tak, og fra nivå 13 blinkende og helt mørk.
Noen overganger er trapper (`LIFT_RUNS`, `seamLift`: 1,8 m opp eller ned, tre trinn, i rekker over flere nivåer): trappen står i
gangen på den laveste siden av skjøten (opp i gangen ut, ned i gangen inn), `makeZone` gir `lift`, og `view3d/zones.js` legger naboene i
høyden `zone.y` og flytter alt, også `walker.floorY`, når man krysser – området man er i, står alltid i origo, så resten av koden er uendret.
Området man er i og naboene er bygget; hvert klippes til sin side av skjøten midt i gangen (`world/clip.js`, `renderer.localClippingEnabled`).
Krysser man skjøten, blir naboen verdenen man går i (`storeys.adopt`, verdener med `zone` eies av områdene) og alt flyttes til origo,
så det ikke synes. Tåken glir over til det nye temaet (`view3d/fog-light.js`). Neste område lages i bakgrunnen (`view3d/zone-worker.js`:
`makeZone` og de tunge flatene med bakt lys, `world/world-meshes.js`, ferdig delt i biter og sendt uten kopiering; ellers på hovedtråden).
Uten hakk (målt på ekte GPU: byttet 3–5 ms, de fleste overganger uten bilder over 50 ms – før opptil 1,2 s): teksturene males og lastes opp
i små biter (`world/texture-warm.js`), 3D-en settes sammen (`buildWorld` med `prebuilt`), gjenstandene bakes i et felles tidsbudsjett per
bilde (`world/frame-budget.js`), skyggeleggerne kompileres i bakgrunnen mot etterbehandlingens buffer, og området legges inn litt om gangen
(`view3d/zone-show.js`). Romklangen og de skumle lydene for neste tema lages på forhånd (`audio/space.js`, `audio/eerie-pool.js`). Igjen:
første gang i en økt man går inn i vann eller speilgulv (bare området man går i, har speiling), kompileres den varianten der og da. Uendelige ganger og hendelser bak
ryggen er av (de bygger om). Det er alltid en vei fra inngangen til gangen ut til fots (`gen/zone-paths.js`: `walkReach` med høyder,
rekkverk – også på trappesider der trinnet er lavt –, krypeganger og faste møbler; ellers graves korteste vei, med jevn gulvhøyde, og
går ikke det heller, lages området på nytt). Ingenting står i gangene, heller ikke møbler ved siden av som rekker inn i dem. `world/clip.js` setter klippebitene inn på egne linjer. Ingen kassetter (`tapeCount` 0). Ingen skitt fra stemningen; områdene er rene til og med nivå 25, deretter er omtrent hvert tredje skittent (`noclipGrime`, per verden med `world.setGrime`). Stemningen følger dybden (`noclipMood`: Normal, Liminal, Abandoned, Uncanny – aldri
Nightmare, så skikkelsen viser seg, men tar deg ikke). Rekorden er dypeste nivå og lengste avstand i meter (`loadRuns().noclip`).

Continue: turen lagres ved hver skjøt, når man går inn gjennom firkanten og når man går ut (`noclip.resume`: området og meter inn ved
inngangen; `noclipResume`/`withResume` i `gen/noclip.js`; eldre lagringer med frø og temaer fortsetter på samme nivå). Noclip-siden har da
«Continue – level n» som hovedknapp og «New run» ved siden av. Man står i gangen inn til området man var i (`Zones.begin(explorer, resume)`);
nivåene er faste, så alt er likt, og de før lages når man går tilbake. Svar fra bakgrunnen merkes med turens `token`.
Går man tilbake til butikken, er det ingen tur å fortsette. Lagres i `localStorage` (i programmet i Electrons egen profil).

For testing: `app/#noclip=57` (1–100) åpner Noclip-siden med «Test – level 57» (`noclipJump` i `main.js`, `noclipDialog({ jump })`). Testturen
(`run.test`) lagrer ingenting – ikke Continue, rekorder, prestasjoner, brev eller slutten – og PageDown/PageUp går til neste/forrige nivå
(`NoclipRun.jump`, også fra konsollen: `liminal.viewer.explorer.noclip.jump(57)`, i alle Noclip-turer). Alle brevene henger der, også de man
har tatt før (`Letters.forZone` med `noSave`). Sjekk: slutten av `check-noclip.mjs`.

Explorer har modusene i `runs` (spot, descent, daily, noclip): den aktive gir HUD-linjen og kan gripe inn med `beforeLevel(depth)`,
`theme(depth)`, `prepare(level, depth)` og `arrive()` (Noclip bruker ingen av dem: områdene erstatter dørene).

Kartet nede til høyre (`view3d/minimap.js`, øverst til høyre på berøringsskjerm) viser det man har sett: åpne ruter innen `SIGHT` (9 m) med fri sikt
fra øyehøyde (`world/discover.js`, `zone.seen`), med vegger rundt og en pil for blikket, nord opp og sammenhengende over skjøtene. M (et trykk på kartet på berøringsskjerm)
gjør det stort midt på skjermen (ca. 90 m på tvers); i Noclip er M derfor kartet, ikke lyden (`view3d/viewer-keys.js`). Hvor dypt man er: skjøtene er stiplede
streker, det store kartet har «LEVEL n» over hvert område, og nederst står nivået og meter innover (det store også det dypeste i forsøket). Rullehjulet zoomer
det store kartet (2–16 px per meter, ca. 280–35 m på tvers). Med det store kartet oppe flytter gåtastene og musa kartet (høyst 400 m
bort), og man står stille (`WalkMode.steer`); mellomrom går tilbake. Berøring: én finger drar, to zoomer, et trykk lukker. Brev man har
sett, er små hvite ark.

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

Slutten (`gen/noclip-ending.js`, `view3d/noclip-ending.js`): E ved døren på nivå 100 går via `walk.onExit` → `goDeeper` → `NoclipRun.leave`,
som går tilbake til butikken med `ending.arrived`. Butikken har da forandret seg (`endingState`, `saturdayStore(store, { changed })`): lørdag ettermiddag
(`sky` golden, `tint` warm, `bright` 1,2), firkanten på lagerveggen er borte og leselampen står på disken. E ved ekspeditøren (innen `REACH` 2,6 m)
avslutter: svart skjerm, `withEnding` lagrer `finished`, og appen viser sluttsiden med hvor mange av de hundre brevene man fant (`viewer.options.onEnding`,
`noclipEndingDialog`) uten oppsummering i tillegg. Er historien fullført før, er butikken lørdag fra starten, men med firkanten og uten at noen venter.
Tilbake gjennom firkanten på nivå 1 er butikken som før. Sjekk: `check-noclip-ending.mjs`.

Når man går ut av en tur i Noclip, kassettjakten eller Lights out, viser appen en oppsummering (`view3d/run-summary.js`: Explorer teller
tid uten pauser, meter på hvert nivå i `arrive`, dypeste nivå, kassetter og nye brev; `runSummaryDialog`). Tittelkortet viser
nivåets navn fra varianten (`levelName`), i Noclip første gang man kommer så dypt. `walk.interact` deles med sikringsskapene
i Lights out (`view3d/explore.js`). Tester: `letters.test.js`, nettlesersjekken `check-noclip.mjs` (bilde: `node_modules/.cache/noclip-letter.png`).

Ikke ferdig ennå: at 3D-byggingen av neste område også blir usynlig (bygges i dag på hovedtråden), mer butikkinnredning (venter på modeller).
Ekspeditøren bak kassen er modellen `cashier` (`docs/models.md`). Test: `noclip.test.js`, `noclip-zones.test.js`, nettlesersjekken `check-noclip.mjs` (bilder i `node_modules/.cache/noclip-*.jpg`).
