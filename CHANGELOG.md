# Endringslogg

Alle merkbare endringer i prosjektet føres her.
Formatet følger [Keep a Changelog](https://keepachangelog.com/no/1.1.0/), og prosjektet
bruker [semantisk versjonering](https://semver.org/lang/no/).

## [Ukommet]

## [0.9.1] – 2026-12-31

### Rommene bak vinduene i byen
- Vinduene i betongblokkene går lenger ned (kanten 0,6 m over gulvet), og hver femte søyle har brede stuevinduer, så møblene synes (`world/basement-city-surfaces.js`).
- Sola skinner inn: skarpe flekker på gulv, vegger og møbler med skyggen av sprossen, og litt lys videre i rommet. Rommene er også lysere om dagen.
- Bilder, bokhyller og dører på gløtt på tomme bakvegger, pendellamper, og karmer med egen farge per bygg (`world/city-window-parts-glsl.js`).

### Jevnere gange mellom nivåene i Noclip
- Naboområdet settes sammen litt per bilde (`world/steps.js`, `worldSteps` i `world/build.js`, `view3d/zone-world.js`) i stedet for i ett bilde på 25–100 ms rett etter skjøten. Rekker man fram først, gjøres resten ferdig med en gang.
- Byen rundt et område lages på nytt i bakgrunnen når en nabo kommer til imens. Før ble resultatet kastet og byen regnet ut midt i et bilde.
- Skyggeleggerne bes om del for del (`compileSliced`), og byens to varianter kompileres mens lasteskjermen vises (`view3d/city-warm.js`).
- Havet på nivå 78 kompileres med speiling på forhånd (stoppet bildet i 0,2 s), og store bilder pakkes ut utenfor hovedtråden og lastes opp i striper også når et område vises.
- Omrisset av byen i horisonten og spredningen av gresset regnes ut én gang.
- `npm run desktop` starter Electron som «Liminal Simulator.exe» (`scripts/electron-exe.mjs`). NVIDIA-driveren husker ikke ferdige skyggeleggere for `electron.exe`, og da sto spillet i 0,2–2 s på de samme stedene hver gang.
- Skyggeleggerne til neste nivå bes om to om gangen (`view3d/compile-queue.js`), og de beholdes når nivået kastes (`view3d/program-keep.js`): fra nivå 5 var over halvparten laget før på samme tur.
- 2D-lerretene tegnes på CPU-en i programmet (`desktop/main.mjs`): på skjermkortet ventet de bak skyggeleggerne og stoppet bildet i opptil 2,7 s.
- `scripts/measure-desktop-seams.mjs` måler hakk mellom nivåene i selve programmet.

## [0.9.0] – 2026-12-30

### Byens arkiv, terminaler, radio og kassettspiller i Noclip
- **Byens arkiv** (`gen/city-archive.js`, `view3d/city-archive.js`, `ui/archive-dialog.js`): tolv dokumenter om betongbyen er spredt over bynivåene som messingplaketter, blåkopier og terminaler. Alle tolv gir et UV-filter på lommelykten (U) som viser skjulte merker på veggene.
- **City Archive** i hovedmenyen (`gen/archive-room.js`, `view3d/archive-run.js`): et eget 3D-arkivrom som låses opp med det første dokumentet og fylles etter hvert.
- **Spillbare DOS-terminaler** (`core/terminal-dos.js`, `core/dos-*.js`, `view3d/terminal-play.js`, `view3d/terminal-screen.js`): kommandoer skrives rett på skjermen til PC-er og laptoper, med spillene CORRIDOR, RELAY, STACKS (nivå 21) og SECTOR (nivå 85).
- **Kortbølgeradio** med fire sendinger (`audio/radio-tuner.js`, `ui/radio-dialog.js`) og **Walkman** som spiller funne Surveyor-kassetter på nytt (`audio/cassette-player.js`, `ui/walkman-dialog.js`).
- Innspilte stemmer i `speech/`: intro-kassett på nivå 1, Surveyor-kassettene, telefonsamtaler, radio og takhøyttalere (nivå 10, 26, 41, 48 og 62). Introen og høyttalerne har undertekster på alle fem språk.
- Åtte feltfotografier: bilder tatt på bestemte steder henges opp på korktavlen i Home & Home (`gen/photo-finds.js`, `world/store-photoboard.js`).

### Home & Home og nivåene
- Butikken står nå på en egen tomt man kan gå rundt, med parkeringsplass, plen, trær og nabolag (`gen/store-level.js`, `world/store-exterior.js`, `world/store-neighborhood.js`, `world/store-trees.js`). Slutten er flyttet etter.
- Ny bilvaskportal med bevegelige børster og ny billettautomat med levende skjerm (`models/car_wash.glb`, `models/ticket_machine.glb`, begge CC BY 4.0).
- Atmosfærekonsoll på nivå 12, lysbildeshow i kinoen på nivå 28, kassaapparat med skuff og skjerm, brusbokser fra brusmaskinene og nytt perrongtak på nivå 3.
- Overgangene mellom nivåene velges etter temaet før og etter (`gen/seam-kinds.js`).

### Program, ytelse og språk
- Lydlooper og romklang lages i bakgrunnstråden, og modeller, teksturer og shadere varmes opp på forhånd (`audio/eerie-worker.js`, `world/model-warm.js`, `view3d/shader-warm.js`).
- Programmet lagrer asynkront, fortsatt med `.bak` (`desktop/save-store.mjs`).
- Editoren, hovedmenyen og de nye dialogene er oversatt til tysk, fransk, spansk og brasiliansk portugisisk (`core/lang/*-editor.js`), og språket byttes uten omstart.
- Filmkamera for opptak i gåmodus (F7, `view3d/cinematic.js`).
- Vedlikeholdssiden og `docs/steam-store.md` er oppdatert med Steam-siden.

### Bassengstiger, fri dykking, mer musikalsk variasjon og Pool Day-galleri i Noclip
- **Grafisk overhaling i Noclip: mikroteksturer på prosedyrelle objekter, 512 px-oppgradering, draperte laken og ekte 3D-gress innendørs** (`world/props-microtex.js`, `world/props-geo.js`, `world/props-scenes.js`, `world/props-trim.js`, `world/props-shop.js`, `world/props-classroom.js`, `world/meadow-cover.js`, `world/meadow-grass.js`, `textures/{doors,spa,mall,lift,windows,arcade-room,playroom}.js`):
  - Alle prosedyrelle 3D-deler uten egen tekstur får nå delte, sømløse 128 × 128 mikroteksturer og ARM-ruhetskart (`steel`/`chrome`/`brass` børstet metall, `wood` treårer, `fabric` linvev, `paint` og `matte` finkorn) slik at ingen møbler, pilastre, bjelker eller kanaler ser ut som glatt ensfarget plast.
  - Alle gjenværende 256 px-teksturer (`doors.js`, `spa.js`, `mall.js` `mallFascia`/`shopCarpet`, `lift.js` `liftFloor`, `windows.js` `skyCanvas`/`sunCanvas`, `arcade-room.js` `arcadePanel`, `playroom.js` `ballBed`) er løftet til 512 px (256 px for `sunCanvas`).
  - Lakenmøblene på nivå 74 (`props-scenes.js`) er skulptert med myke, vertikale tøyfolder, avrundede hjørner og linvev i stedet for skarpe bokser.
  - Innendørs gressflater (`FINISH.LAWN` i bl.a. Atrium 24, sykehus 41, klostergården 57, Vinterhagen 61, nivå 84 og `garden`-overganger) får nå ekte, rolig 3D-gress (`meadow-cover.js` + `meadow-grass.js`) over teksturen.
- **Spillbar minigolfpark på nivå 94 (*Sunset Greens*) med 3D-putter og ekte banefysikk** (`core/minigolf.js`, `gen/scene-minigolf.js`, `world/props-minigolf.js`, `world/props-halls-b.js`, `world/ball-physics.js`, `view3d/minigolf-putter.js`, `audio/minigolf.js`): bygde om nivå 94 til en varm 80-talls innendørs feriepark med to brede trapper ned fra den buede S-broen (fortsatt 100 % valgfri), velkomstbue (*Sunset Greens · 9 Holes*), køllestativ (`golfrack`), steinsatte promenader, varme parklykter, turkis innendørs dam med buet trebro og 9 unike, nummererte minigolfhull med åpen banefysikk (filtgulv, banke-vanter, hindringer og roterende vindmøllevinge i stedet for massiv ytterboks). Plukk opp putteren med `E`, sikt langs bakken med siktelinje og hold venstre museknapp for å slå (`R` legger ballen tilbake på utslaget), med slagteller, *Hole in one / Birdie / Par*-meldinger og egen putter-/kopplyd.
- **Kastbare smågjenstander i flere baner + hvitere snø i Whiteout** (`core/throw-targets.js`, `world/props-throw.js`, `world/ball-physics.js`, `view3d/ball-carry.js`, `gen/noclip-throwables.js`, `textures/snow.js`, `core/themes-rare-more.js`): utvidet kaste- og fysikksystemet fra basketballen til åtte aktiviteter på tvers av Noclip og Pool Day – papirballer i søppelbøtter på kontorene (`2, 7, 14, 85`), flytende badeballer og gummiender i bassengene (`11, 18, 26, 86` + Pool Day), snøballer i snøfeltet (`96`), kulebanekuler foran skeeball-maskinene i arkadene (`9, 60, 73`), ekstra basketballer oppe på galleriet i gymsalen (`65`), ønskemynter ved fontenen i glassgården (`24`), kastesteiner i cisternen (`67`) og ved havet (`78`), golfballer på minigolfbroen (`94`) og kastbare lekeballer (`playball`) i lekerommene. Lysnet også snøteksturen og himmel-/tåkelyset i *Whiteout* for friskere, hvitere snø.
- **Unike telefonsamtaler og bedre telefonrør-lyd i Noclip** (`audio/phone-calls.js`, `audio/phone-voice.js`, `audio/phone.js`, `view3d/noclip-things.js`): fjernet den gjentatte «static / trolley wheel»-beskjeden som alltid spilte først; hver av de åtte ringende telefonene i Noclip (`14, 25, 35, 45, 56, 69, 80, 91`) har nå sin egen faste, unike samtale og lydscene (rør-løfteklikk, ekte 320–2900 Hz fasttelefon-båndpass med karbonmikrofon-resonans, saktnende flyplassklokke, nummerskive + hotellbjelle, varmere pust, totoners summetone + butikkdørbjelle og skarpt reléklikk når linjen legges på).
- **Mer variasjon i den genererte musikken etter tema** (`core/harmonic-music.js`, `audio/harmonic-synth.js`, `audio/music.js`): utvidet fra 8 til 13 klangfamilier (egne uttrykk for bl.a. lekerom/spilledåse, arkade/80-tallssynth, kjøpesenter/puls, bibliotek/orgel og harpe, skole/sykehus/glass, betongby/dyp bass, ørken/hav) med 9 distinkte synthstemmer, 6 generative mønstre (arpeggio, 80-tallsarp, vuggevise, vals, puls, sparsom melodi), egen basslinje og romtilpasset ekko – fortsatt låst til G-dur og 100 Hz lysrørsurr.
- **Noclip nivå 55 (*Behind the Pool Glass*) – se rett inn i Pool Day** (`gen/scene-poolday.js`, `gen/craft-levels-b.js`, `gen/noclip-names.js`, `gen/letters-text-2.js`): erstatter det gjentakende lekerommet på nivå 55 med en visningskorridor bak en lang glassvegg der man går rett forbi svømmehallen fra *Pool Day* med badeender, hvit vannsklie, andebånd, bassengstiger, peiskrok og snøfjell utenfor.
- **Realistiske, klatrebare bassengstiger (`swimladder`)** (`core/pool-ladders.js`, `gen/pool-ladders.js`, `world/props-pool.js`, `view3d/pool-climb.js`, `view3d/climb.js`, `core/object-catalog-built.js`, `ui/object-info.js`): børstet rustfri stålstige med buede bøyler over bassengkanten, festeflenser, gummiknotter mot bassengveggen og sklisikre trinn som tilpasser seg bassengdybden. Kan klatres opp av vannet og ned fra kanten med `E` (`W`/`S` for å klatre). Plasseres automatisk i genererte Poolrooms, i Noclip-bassengene, i Pool Day og i editoren (*Pool & water*).
- **Fri dykking i dype bassenger (≥ 1,7 m)** (`core/dive.js`, `view3d/dive.js`, `view3d/walker.js`, `view3d/underwater.js`, `world/water/water.js`, `world/water/shader.js`, `audio/underwater.js`, `styles/hud-fx.css`): hold `C` / `Ctrl` (eller se ned + `W`) i dypt vann for å dykke fritt i 3D uten tidsbegrensning (`Space` opp, `C` dypere). Vannflaten rendres nå også sett nedenfra med Snells vindu og totalrefleksjon, sammen med blågrønn undervannståke, dempet vignettering, lavpassfiltrert undervannslyd og rolige bobler.
- **Undervannsovergang i Noclip nivå 26 (*My Name to the Water*)** (`gen/scene-waterpark.js`, `world/dive-tunnels.js`, `core/heights.js`, `test/noclip-bot.js`): en grottevegg stenger østre utgangskammer helt over vann; man dykker ned gjennom en opplyst undervannspassasje med bunnlys og klatrer opp bassengstigene til utgangen mot nivå 27.

### Ryddigere spillmoduser under *More ways to play* + 7 nye prestasjoner
- **Ingen z-fighting i butikkinnganger** (`world/shopfronts.js`): trakk glassfasaden og messingrammene 7 mm inn i veggåpningen (`0.455 ± 0.038`) så vindusrammer og bunnlist ikke lenger ligger i samme plan som dørkarmer (`doors.js`), skilte overligger, stolper og rosa fasade rent i høyden (`topBar = head - 0.065`), fjernet begravd overligger over dører på bakkeplan, og ga `shopReveal` ved åpne innganger 15 mm klaring fra fasadekanten (opp fra 2 mm).
- **Løftet de sterkeste modusene øverst** (`app/start-menu.js`, `app/menu-config.js`): *More ways to play* og `Play`-menyen viser nå **Night Shift**, **Spot the wrong** og **The Descent** først, fulgt av **Endless**.
- **Slått sammen Tape hunt og Lights out til *Endless* med målvelger** (`ui/game-dialog.js`, `app/actions.js`, `view3d/game-mode.js`, `view3d/explore.js`): én felles side med valg av mål (**VHS Tapes**, **Lights Out** eller **Free Walk** uten låste dører), nivåstørrelse og stemning (beholder `#play`- og `#lights`-lenkene).
- **7 nye Steam-klare prestasjoner for tilleggsmodusene** (`core/achievements.js`, `view3d/shift-run.js`, `view3d/spot.js`, `view3d/descent.js`, `view3d/lights-out.js`, `core/lang/*.js`, `test/achievements.test.js`): *Six in the morning* (`SHIFT_FIRST`), *Full week* (`SHIFT_ALL`), *Good eye* (`SPOT_ESCAPE`), *Nothing gets past you* (`SPOT_FAST`), *Into the dark* (`DESCENT_DEEP`), *No way back up* (`DESCENT_ABYSS`) og *Power restored* (`ENDLESS_LIGHTS`) – nå 43 prestasjoner totalt, alle oversatt til de, es, fr og pt-BR.

### Sømløs vegg-portal i lageret og strammere Noclip-stemninger
- **Gå rett gjennom lagerveggen uten loading screen** (`view3d/noclip-portal.js`, `world/collision.js`, `gen/noclip.js`, `core/object-catalog-rooms.js`, `view3d/noclip.js`): Level 0 forhåndsbygges og kompileres stille i bakgrunnen mens man går i butikken; så snart campingsettet er plukket opp, forblir lagerveggen synlig mens man går rett gjennom den innenfor den svarte rammen (`noclipmark`) og glir sømløst ut i Level 0 (og tilsvarende rett tilbake) i én bevegelse uten lasteskjerm eller sort skjerm.
- **Nytt nettsted klart for `liminalsimulator.com`** (`web/index.html`, `web/site.css`, `web/.htaccess`, `web/shots/*.jpg`, `public/og-image.jpg`): erstatter vedlikeholdssiden med en ren, mørk landingsside med 4 ferske skjermbilder fra spillet, kontaktlenke til `hello@liminalsimulator.com`, plassholderknapp klar for Steam-siden (`STEAM_URL`), indekserbar metadata og oppdatert `.htaccess` for statiske ressurser (`npm run build:web` → `dist-web/`).
- **Mer å oppdage i betongbyens vinduer og tak + 15× kikkert** (`view3d/binoculars.js`, `world/city-rooms-rare.js`, `world/city-rooms-tex.js`, `world/city-windows-glsl.js`, `world/city-window-event.js`, `world/flight-city-discoveries.js`, `world/flight-city-extras.js`): kikkerten zoomer nå helt til **15×** (med lengre rekkevidde og kortere nedkjøling for vindushendelser når du zoomer inn); 6 levende vindushendelser (lommelykt som sveiper i mørkt rom, skygge som glir forbi, persienne som faller ned, S-O-S morsesignal, TV-flimmer og lys som slukkes); 8 sjeldne spesialrom (Ellis' teltleir med blafrende lykt, den svarte firkanten på veggen, endeløs gul Level 0-korridor, rom opp-ned, rom fullt av ballbinge-baller, glødende rød nødutgangsdør, skikkelse med kikkert og Den Høye); roterende takvifter, blafrende gardiner i åpne vinduer, gule lapper og krittkryss på ruter; samt enslige stoler, blafrende campinglykter og opplyste takluker på nabotak, umulige metalldører høyt på glatte betongvegger og halvdøde 80-/90-talls blokkskilt.
- **Butikkgulv, -vegger og -tak helt frem til glasset i kjøpesenteret** (`world/shopfronts.js`, `world/world-meshes.js`): vindusnisjen bak glassfasadene bruker nå butikkens eget gulv-, vegg- og takmateriale (`shopFloor_*`, `shopWall_*`, `shopCeiling_*`) i stedet for kjøpesenterets gangfliser og gangvegger.
- **Skarpere veggteksturer i lekerommet (`playroom`)** (`textures/playroom.js`, `textures/relief.js`): øvre vegg (`playWall`) oppgradert fra 256 × 256 til 1024 × 512 (2:1-forhold med skarp sol/skyer, fin rullemalt gips og svake skjøter), og polstrede veggputer nederst (`playStripe`) oppgradert til 512 × 512 med skarp fuge, matt vinylstruktur, stiplede sømmer og relieff som matcher gulvmattene.
- **Konsekvente Noclip-stemninger og presise tekster** (`gen/noclip.js`, `gen/moods.js`, `gen/noclip-events.js`, `ui/run-dialogs.js`, `core/lang/*.js`): Uncanny (og Nightmare) beholder nå klyngede døde taklys fra Abandoned også fra nivå 21+, `silhouette`-hendelsen vises kun fra Uncanny (nivå 21+) og ikke lenger i Abandoned, og Nightmare-beskrivelsen nevner nå også den tettere tåken og de mørkere rommene.

### Feilrettinger i Noclip (nivå 22 og 23/25/62)
- **Nivå 22 – Den høye svever ikke lenger i luften** (`gen/story.js`, `gen/noclip-events.js`): `placeTallUnder` og `placeSilhouette` filtrerer nå bort `voidCell(level, i)` (åpen luft uten gulv i bynivåene), slik at *Den høye* alltid står på faktisk betongdekke.
- **Nivå 23, 25 og 62 – ingen usynlig vegg etter opplåst utgangsdør** (`view3d/noclip-moments.js`): `_unlockDoor` oppdaterer nå også `walk.level.meta[d]` og `zone.level.meta[d]` til `DOOR.OPEN` i tillegg til 3D-dørbladet, slik at man faktisk kan gå rett gjennom utgangen etter å ha skannet boardingkortet ved Gate 14 (nivå 25), hentet nøkkel #204 (nivå 23) eller skannet Gate 0-kortet (nivå 62).

### Teksturoppgradering i seks miljøer (512 px vegger, gulv og tak)
- **Sykehuset (`ward`)** (`textures/school.js`, `core/themes-more.js`, `textures/relief.js`): 512 px nedre sykehusvegg (`wardMint`) med støtlist/bumper-rail i bårehøyde, panel-skjøter, sokkel og slitasje (gjelder alle fargevarianter), samt vokset halvblankt sykehusgulv (`wardFloor` med `gloss`) og skarpe sveisefuger.
- **Skolen (`school`)** (`textures/school.js`): 512 px porøse murblokkvegger (`blockWall`/`schoolPaint`) med fasede mørtelfuger og betongporer, samt doblet oppløsning (512 × 768) på metallskapene (`lockers`) med hengsler, skarpe lufteriller og låshasp.
- **Kontoret (`office`)** (`textures/tiles.js`): 512 px 90-talls glassfiberstrie/vinyltapet (`officeWall`) med fin vevstruktur og vertikale skjøter for alle fargevarianter.
- **Biblioteket (`library`)** (`textures/library.js`, `core/themes-library.js`): 512 px gipsvegger med klassiske rammefelt (`libraryWall`) og nytt varmt kassett-tak i valnøttre og kremgips (`libraryCeiling`).
- **Hotellet (`hotel`) & Kjelleren (`basement`)** (`textures/hotel.js`, `textures/basement.js`, `core/themes.js`, `core/themes-more.js`): nytt stukkatur-kassetttak for hotellet (`hotelCeiling`), ny 90-talls strukturert kjellerhimling (`basementCeiling`), og 512 px rullemalt gips med svake gipsplateskjøter på `paintBeige` og `plaster`.
- **Parkeringskjelleren (`garage`)** (`textures/concrete.js`): 512 px nedre betongmaling (`garagePaint`) med synlige forskalingsskjøter, støpehull, støtfangerslitasje og sikkerhetsbånd, samt `concreteFloor` med ekspansjonsfuger, svake dekkspor og hårfine sprekker.

### Autentisk 1985-utseende på kjøpesenteret
- **80-talls neon-balkonger, kuppelringer, messing og atriumbannere** (`world/mall-atrium80s.js`, `textures/mall-banners.js`, `world/railings.js`, `world/world-materials.js`): doble pastellfargede neonlysrør (rosa + sjøgrønn/turkis) og polerte messinglister langs hele 2. etasjes balkongkant, indre turkis neonring under glasskuppelen, polerte messingkrager på atriumsøylene, messingskinne nederst på glassrekkverkene, og 6 hengende 1985-pastellbannere rundt kuppelen.
- **Bakbelyste 1985-butikkskilt, messingkarmer, oppgraderte vegger og 80-talls skilting** (`textures/shop-signs.js`, `textures/signs.js`, `textures/mall.js`, `textures/relief.js`, `core/shopfronts.js`, `core/themes-more.js`): selvlysende akryl-lyskasser med 80-tallstypografi, neonstriper og messingramme på alle 10 butikkprofiler, champagne-messing på butikkvindusrammene, tynn neonkant over butikkfasadene, vertikalt rillet fasadepanel (`mallFascia`), 1985-veggfelt på puss (`mallWall`), polert rosa-travertin med sjøgrønn/messing aksentstripe og glans nederst på veggene (`mallStone`), oppgraderte turkise/rosa 80-talls veggskilt, og terrazzofliser med messinginnlegg.
- **Tre nye ikoniske 1985-rekvisitter** (`world/props-mall80s.js`, `core/object-catalog-built.js`, `gen/mall.js`, `gen/furnish.js`, `gen/scene-beds.js`, `gen/scene-passage.js`, `gen/craft-levels-a.js`, `gen/scene-middle.js`, `gen/noclip-landmarks.js`, `ui/object-info.js`): bakbelyst **Mall directory** («YOU ARE HERE»-senterkart i messing), **80s payphone** (akustisk telefonkiosk i turkis akryl og krom) og 4-sidig **Atrium clock** (messing- og turkissøyleklokke frosset på `03:14`), plassert automatisk i kjøpesenteret, i Noclip-kjøpesenternivåene (8, 19, 31, 48 og 68) og tilgjengelig i editoren.

### Editor-oppgradering (utvalg, symmetri, inspektor og 3D-arbeidsflyt)
- **Utvalg, kopier, lim inn, roter og speil (`Select` `M`, `Ctrl+C`, `Ctrl+V`, `R`, `H`/`V`, `Delete`)** (`core/selection.js`, `editor/render-selection.js`, `ui/object-inspector.js`): marker rektangler på tvers av alle flislag (gulv, lys, høyder, dekke, hjørner, LED, paneler, trapper) og gjenstander, roter 90° eller speil langs X/Z med live gjennomskinnelig forhåndsvisning før utplassering.
- **Symmetrimodus (`Mirror X` / `Mirror Z`) og rette linjer (`Shift` + dra)** (`core/mirror-edit.js`, `editor/tools.js`, `editor/pointer.js`): speil pensel, rektangler, dører, vinduer, LED, paneler og gjenstander (med speilet rotasjon) over midtlinjene, og hold `Shift` mens du maler for å låse til rette horisontale/vertikale linjer.
- **Utvidet «Show floor below» (onion skinning)** (`editor/render-storey.js`, `ui/sidebar.js`): viser også søyler, trapper og stiger fra etasjen under, og kan slås av og på under *Room → Drawing aids*.
- **Nylig brukte objekter, Pipette (`Pick` `I`) og Objektinspektør** (`ui/object-picker.js`, `ui/object-inspector.js`, `core/selection.js`): hurtigliste for sist brukte objekter i objektvelgeren, pipette-verktøy som plukker verktøy og innstillinger fra kartet, og egen inspektør når man klikker et plassert objekt i *Select*-modus (`Rotate 90°`, `Scale 0.5×–2×`, `Pose: Upright/Back/Side`, `Delete`).
- **«Walk from view» (`▶ Here` / `Ctrl+Enter`) og live 3D-markør** (`view3d/hover-cursor.js`, `view3d/viewer.js`, `app/index.html`): start gåmodus direkte fra stedet 3D-kameraet ser på uten å flytte Spawn, samt glødende rutemarkør i 3D-visningen som følger pekeren i 2D-skissen.
- **Rettet tom meny ved Exit fra Noclip** (`ui/modal.js`, `app/app.js`, `styles/start-menu.css`): `.start-screen`-modaler monteres alltid i `#modal-root` i stedet for å kunne havne i en skjult fullskjerm-container under `exitFullscreen()`.

### Arkitektur, ytelse og Steam-robusthet
- **Felles helsesjekk (`npm run verify` / `verify:fast`) og `jsconfig.json`** (`scripts/verify.mjs`, `package.json`): kontrollerer 300-linjersgrensen, ren logikk i `src/core` og `src/gen`, ingen stille `catch {}`, gyldige relative importer, hele Vitest-suiten og produksjonsbygg i én kommando.
- **Krasjhåndtering, feillogg og `.bak`-sikkerhetskopier i Electron** (`desktop/crash-log.mjs`, `desktop/main.mjs`, `desktop/preload.cjs`, `desktop/save-store.mjs`, `src/main.js`, `test/desktop-safety.test.js`): roterende krasjlogg i `userData/logs/liminal.log` for både hovedprosess, GPU-prosess og renderer, gjenopprettingsdialog (*Reload / Quit*) ved `render-process-gone`, og automatisk `.bak`-backup med fallback hvis en lagringsfil skulle bli korrupt.
- **Shader-rydding og robust `ZoneProbe`** (`world/gloss.js`, `world/city-street-glsl.js`, `world/basement-city-surfaces.js`, `world/city-windows-glsl.js`, `view3d/zone-probe.js`): rettet ANGLE/HLSL-advarsler (`X4000` uinitialiserte returvariabler i by-shaderen og `X3595` loop-gradient i `gloss.js`) og sikret `ZoneProbe.capture` med `Number.isFinite`-sjekk og `try/finally`.
- **Raskere oppstart og slankere bunter** (`vite.config.js`, `src/main.js`, `view3d/arcade-play.js`): dynamisk lazy-loading av arkadespillene (`arcade-*.js`) og mobilspilleren (`mobile-player-*.js`), samt oppdeling i egne cachebare domene-bunter (`app`, `gen`, `letters`, `world`, `props`, `three`) slik at hovedbunten krympet fra 1,91 MB til ~612 kB.
- **Optimalisert `hotel_bed.glb` og VRAM-kommando** (`3dmodels/hotel_bed/model.json`, `package.json`): reduserte `hotel_bed.glb` fra 5,45 MB / ~1 mill. trekanter til 405 kB / ~25 000 trekanter (97,5 % færre trekanter, identisk størrelse) og la til `npm run vram:check`.
- **Ryddet dokumentasjon og siste filer over 300 linjer** (`CLAUDE.md`, `docs/architecture.md`, `view3d/noclip-camp.js`, `core/ball-pit-sim.js`, `view3d/explore.js`): flyttet delsystem-referansen ut i `docs/architecture.md` og brakte alle 1 289 kode- og testfiler innenfor filstørrelsesgrensene.

### Menybakgrunn og sømløs overgang inn i spillet
- **Ingen glimt av editoren ved oppstart, spillstart eller retur til hovedmeny** (`app/index.html`, `styles/start-menu.css`, `app/menu-backdrop.js`, `app/app.js`): `#app` holdes skjult mens `body.menu-3d` eller oppstartsadvarselen vises (også før første bilde i Electron), og `body.game-walk` lar 3D-visningen dekke hele vinduet med svart bakgrunn straks et spill starter — også før fullskjerm slår inn eller når man går tilbake til hovedmenyen.
- **Controls-menyen beholder 3D-bakgrunnen** (`ui/dialogs.js`, `app/start-menu.js`, `ui/settings-dialog.js`): `helpDialog` åpnes nå som fullverdig `start-screen start-page` med retro-topp både fra hovedmenyen og via *Settings → View controls …*, uten at editoren vises bak.
- **Fast, romslig størrelse på Settings uten `All`-fane** (`ui/settings-dialog.js`, `styles/settings.css`): fjernet `All`-fanen (starter på `General`) og låste bredde/høyde (`760 × 780 px` opp til `86vh`) så vinduet aldri endrer størrelse ved fanebytte og krever minimalt med scrolling.

### Arkadehallen på nivå 9
- **Samme neoneffekter og arkadeinnredning som nivå 60 og 73** (`gen/scene-early.js`): nivå 9 (*The Arcade Behind the Wall*) har nå hengende glødende neonringer i taket (`neonring`), neonskilt og neonbølger langs veggene (`neonsign`, `neonwave`), opplyste premievegger bak disken (`prizewall`), kulebaner (`skeeball`), airhockeybord (`airhockey`), vekslemaskiner (`tokenmachine`), LED-glød langs alle fire vegger og neondrevet belysning uten skarpt hvitt taklysnett (beholder det låste personalrommet med sangen gjennom veggen).

### Camp-lykta på reflekterende gulv
- **Dempet overeksponert gjenskinn fra campinglykta** (`core/object-catalog-camp.js`, `view3d/noclip-camp.js`, `world/lantern-glow.js`, `world/gloss.js`, `world/floor-reflection.js`): reduserte lyktas bakte toppeffekt (`glow` 3.5 → 1.75, kanalforsterkning 1.45 → 1.1) og krympet halo-spriten så den ikke skjærer ned i gulvet, og la myk HDR-kompresjon på både glans- og speilgulvshaderen så blanke fliser og kjøpesentergulv beholder varm refleksjon uten å brenne ut i bloom.

### 15 taktile interaksjoner i Noclip
- **Nytt system for romspesifikke interaksjoner** (`gen/noclip-moments.js`, `view3d/noclip-moments.js`, `view3d/moment-fx.js`): fysisk utmating av 3D-billetter/boardingkort/kvitteringer (`feedTicket`), volumetriske lyskjegler, varmt punktlys, roterende bilvask-børster og reverserbare samlebånd (`world/objects.js`, `world/vista-motion.js`).
- **7 naturlige fremdriftssteg:** billettautomat + sperreport før T-banen kjører (nivå 3), romnøkkel #204 fra nøkkelskapet bak resepsjonen (23), printe og skanne boardingkort ved Gate 14 (25), slå på rullebanelysene og starte propellen på tomgang før avgang (39), printe og skanne Gate 0-kort (62), slå på bryggelyset/havnelyset før båtturen (78) og hente taubanepass før avgang over kløften (91).
- **8 fysiske romøyeblikk:** starte bilvask-børstene og heve bommen med blank kvittering (4), ringe i hotellbjella og høre svaret fra mørket (16), slå på kinoprojektoren med flimrende lyskjegle på lerretet (28), vippe viadukt-sikringen (34), tenne miniatyrlysene i modellbyen (38), slå inn `$34`-lampen på kassa i møbelbutikk-kopien (48), tenne den skarpe operasjonslampen over operasjonsbordet (53) og stoppe/reversere samlebåndene i pakkehallen (66).

### Menyer, tastaturhjelp og språkinnstillinger
- **Ryddet og fullstendig `Help → Keyboard & controller`** (`ui/dialogs.js`, `view3d/hud-walkbar.js`): delt opp i **Walking**, **Controller** og **Editor** så delte taster ikke kolliderer i én flat liste, og oppdatert med alle manglende taster (`Right-click / Wheel` for kikkert, `T` for telt, `L` for brev, `H` for skjul HUD, `Shift+P` for fotomodus, `Tab` for kart og `V` for kamerabytte i flyet).
- **Språk og kontroller lettere å finne** (`app/start-menu.js`, `styles/start-menu.css`, `ui/settings-dialog.js`, `ui/translate-dom.js`): språkvelger (`EN / DE / FR / ES / PT`) og **Controls**-knapp rett på hovedmenyen, **General / Language** flyttet øverst i Settings, **View controls …**-knapp under *Settings → Controls*, og rettet `#mood-select`-oppslaget ved språkbytte.
- **Ryddigere toppmeny i editoren** (`app/menu-config.js`, `core/lang/*.js`): den lange `View`-menyen er splittet i `View` og `Play`, og alle gjenværende toppmenypunkter er koblet til oversettelsessystemet på alle fire språk.

### Buede gangbroer og balkonger (slutt på sikksakk-broer)
- **Ekte, jevnt buede gangbroer og balkonger** (`core/curved-bridges.js`, `world/curved-bridges.js`): glatt buet dekke med sømløse gulvfliser, buet kantlist, sidekappe og underside, slanke runde støttesøyler, gjærede sammenhengende rekkverksrør langs hele buen, glatt kollisjon uten hakking og støtte på minikartet (`view3d/minimap-draw.js`).
- **Nivå 94 (Minigolfen):** den trappete sikksakk-broen er erstattet av en jevnt buet S-bro på slanke søyler over hele kunstgresset, slik at hele minigolfbanen er åpen og synlig under broen (`gen/overlook-scenes-c.js`).
- **Nivå 70 (Ballsalen):** de tre trappete utstikker-balkongene er erstattet av tre jevnt buede balkonger med trepanel-kappe, varmt balkonglys og sammenhengende buede rekkverk (`gen/overlook-scenes-c.js`).
- **`diagbridge` i `gen/overlook-kit.js`** bruker også ekte buet S-bro i stedet for trappete ruter.
- **Buet bro-verktøy i editoren (`Bridge`, hurtigtast `X`):** dra ut valgfrie buede broer i 2D-skissen med valg av bredde (2–5 m), høyde og støttesøyler (`core/curved-bridge-edit.js`, `editor/render-bridges.js`, `ui/tool-panel.js`). Starter eller ender broen på en hevet plattform/dekke, overtar den høyden og åpner plattformrekkverket automatisk; høyreklikk sletter broen, og både angre/gjør om (`core/history.js`) og lagring/deling (`core/serialize.js`) støttes.

### Ny, omskrevet Noclip-historie (alle 100 brevene, kassettene og slutten)
- **Hele Noclip-historien er skrevet om fra bunnen av** (`gen/letters-text-1.js`, `gen/letters-text-2.js`, `gen/noclip-ending.js`, `gen/surveyor-tapes.js`, `gen/story-more.js`) med en strammere, mer spennende rød tråd gjennom fem akter: Ellis følger etter ekspeditøren inn på lageret og faller inn i en endeløs betongby bygget rundt møbelbutikken.
- **Byen og alle de nye spesialnivåene er vevd inn i historien:** T-banen inn til byen (3), takterrassen (22), boligkorridoren og viadukten (33–34), modellbyen med møbelbutikken i sentrum (38), propellflyturen over tårnene (39), stormbassenget (47), tvillingbassengene (52), operasjonssalen (53), gymsalen (65), pakkehallen (66), ballsalen (70), havet (78), hvalmuseet (83), taubanen (91), minigolfen (94), råbygget (95), den sovende ekspeditøren som drømmer frem lørdagen (97) og toppleiligheten (98) før den grå døren tilbake til lørdagsbutikken (100).
- **Alle fire oversettelsespakkene** (`gen/letters-lang/de.js`, `fr.js`, `es.js`, `pt-br.js`) er oppdatert med den nye historien og slutteksten.
- **Oppdaterte nivånavn i Noclip** (`gen/noclip-names.js`): 26 utdaterte nivånavn er rettet til å passe med den omskrevne historien, betongbyen og de nye håndbygde spesialnivåene (bl.a. *The Train to the City*, *Dust in the Projector*, *The City in Miniature*, *The Storm Pool*, *Two Pools, One Empty*, *The Operating Theatre*, *The Iron Conservatory*, *The Grand Ballroom*, *The Glass Skybridge*, *The Prize Vault*, *Beyond the Breakwater*, *Beneath the Whale*, *The Canyon Cable Car*, *The Turning Mill*, *Out of Blueprint* og *Who Dreamed Saturday*).

### Kinosalen, museet og hotellene
- **Noclip 28, kinosalen:** seterader helt fram til lerretet (før var over halve salen tomt gulv), høyere tak og større lerret, lys langs midtgangen, og teppe og vegger man kan se.
- **Noclip 83 er et museum der alt er tatt bort** (`gen/museum.js`): sokler med støvringer og tomme glass, bildevegger med bleke merker, et elleve meter langt hvalskjelett i taket og én opplyst monter med et brev.
- **Hotellene har vegglamper** langs korridorene (`gen/hotel-dress.js`, også i genererte hoteller). Noclip 23 har fått resepsjon med nøkkelskap, bagasjetraller, sofaer og fontene.
- **Fontenene på 23 og 84 og kiosken på 31 manglet** (de fikk ikke plass der de var satt); nå står de der (`basin` i `gen/craft-kit.js`).
- **Sju nye gjenstander** i objektvelgeren (`core/object-catalog-museum.js`).

### Rettet i grafikken og gangene
- **Svart blink når vinduet endret størrelse eller effektene ble slått på:** sluttpasset leste alltid den samme av kontaktskyggens to bufre. Skyggen var også ett bilde for gammel annethvert bilde (`view3d/ao-pass.js`).
- **De uendelige gangene virker i Level 0 igjen:** teppet gikk ikke opp med tapetet og taket, så gangen ble aldri uendelig (`world/anomalies.js`).
- **Lampeglorien fra nabonivået** klippes ved skjøten som alt annet (`world/lamp-halos.js`), og sprossene i vinduene på skolen og hotellet ligger ikke lenger i samme plan som glasslisten.
- **Rammene rundt butikkvinduene** regnet med en glatt normal de ikke hadde. Det kunne gi ugyldige farger, og svart bilde der skjermkortet ikke skjuler det (`world/shine.js`).
- **Nettlesersjekken** nådde aldri forbi Figure: tre bilder i ett svar lukket forbindelsen. De hentes nå ett om gangen (`scripts/check-figure.mjs`), og ryker forbindelsen, feiler resten med én gang.
- **Testene:** de 17 som hadde feilet lenge, er gått gjennom. Nettlesersjekken går videre etter en feil og lister alle til slutt, i stedet for å stoppe ved den første.

### Sju utsiktsnivåer i Noclip er blitt egne steder
- **47:** en femmeter ut over et basseng i storm, med stupetårn, startpaller og tomme tribuner på andre siden. Fiskebåten er der fortsatt.
- **52:** en bro midt mellom to bassenger: det ene fullt og stille, det andre tomt, med lyset fra bunnen rett opp.
- **53:** en operasjonssal med benker i trinn rundt bordet og den store lampen (den låste døren er som før).
- **65:** en gymsal med tribuner og en rist midt på banen der ballene har samlet seg.
- **66:** en pakkehall: gangbroen svinger seg over tre samlebånd som fortsatt går, med esker gjennom skannere og ut gjennom veggen.
- **70:** en ballsal sett fra tre balkonger: 60 dekkede bord, lysekroner, dansegulv og en scene.
- **94:** innendørs minigolf under en buktende gang; mølla går.
- **14 nye gjenstander** i objektvelgeren (`core/object-catalog-halls.js`, `world/props-halls-a.js`, `-b.js`). Nytt for gjenstander: `glowLow` (lyser som en søyle ned mot gulvet) og `wheel` (en del som går rundt et nav); `vista: { kind: 'belt' }` følger et bånd (`world/vista-motion.js`).
- `buildOverlook` tar en funksjon som `shape`, så nivået tegner gangen sin selv. `scripts/level-shots.mjs` tar bilder fra bestemte steder i et nivå.

### Noclip 19 forsvant når man gikk inn
- **Rettet:** nivået ble stående 52 m unna etter skjøten, så man gikk i løse lufta over byen. Delene i et område fikk ikke vite at det var flyttet når noe spurte om plassen til en av dem i samme bilde (`world/still-matrix.js`). `scripts/check-crossing.mjs <nivå>` går inn i et nivå og sjekker at alt følger med.
- `scripts/check-all-levels.mjs` går gjennom alle 100 nivåene over hver skjøt, sjekker at alt står på plass, og samler to bilder per nivå i ark.

### Noclip samler ikke lenger opp teksturer
- **Rettet:** teksturene til nivåer man har gått fra, ble liggende på skjermkortet hele turen (fra omtrent 150 til 520 på 18 nivåer, 0,6 → 1,5 GB). Nå tas de bort når ingen av områdene rundt bruker dem, noen få om gangen, og lastes opp igjen om man går tilbake (`view3d/zone-textures.js`).
- `scripts/measure-noclip-growth.mjs` måler om en tur samler opp noe.
- **Bildefrekvensen er 60 som standard** for nye spillere (før ubegrenset); lagrede innstillinger er som før.
- **Rettet:** «60 per second» ga 48 bilder i sekundet på en skjerm på 143 Hz. Bildene følger nå en fast plan (`frameDue`).
- **Pause tegner høyst 30 bilder i sekundet**, også med ubegrenset bildefrekvens (`view3d/display.js`), så maskinen får hvile. `scripts/measure-heat.mjs` måler strømgrense, klokke og CPU-ytelse før, under og etter spillet.

### Arkademaskinene kan spilles
- **Ti enkle spill, ett per maskin** (`core/arcade/`): STAR LANES (romskip), NEON RALLY (bilrally), DEEP SIGNAL (ubåt), CIRCUIT RUN (labyrint), LUNAR HAUL (månelanding), PRISM DROP (tre på rad), MOSS RELAY (plattform), IRON COMET (arena), SUNSET SERVE (tennis) og NOVA BUMPER (flipper).
- **E foran en maskin** begynner, WASD/piltastene og mellomrom spiller, Esc eller E går fra den – uten pause. Håndkontroll: spak, A, og B for å gå. Virker i alle rom og moduser (`view3d/arcade-play.js`, `view3d/arcade-screen.js`).
- **Poeng, liv, lyder og rekord** (`audio/arcade-blips.js`; rekorden lagres per spill i `liminal.arcade.v1`). Uten strøm er skjermen svart, og spillet står.

### Flyplassen, skolen, sykehuset, arkaden og de store salene
- **Store saler har vegger og tak:** pilastre, bjelker og ventilasjonskanaler i temaets farger (`gen/hall-trim.js`, `world/props-trim.js`; Noclip 17, 23, 25, 31, 37, 51, 54, 57, 60, 62, 66, 80 og 92).
- **Noclip 37 er en ankomsthall** (`gen/arrivals-hall.js`): rullebånd med glassider, tre bagasjebånd med skjerm, seks gatedører, skranker, skilt i taket og vinduer mot rullebanen. 25, 54 og 62 har skilt, og 25 har ekte flyplasseter.
- **Klasserommene har elevpulter og -stoler**, verdenskart, plakater, barnetegninger og knaggrekker (Noclip 29 og 80, og skolene som genereres). Eksamenssalen på 80 har 48 plasser, vendt mot tavla.
- **Sykehuset har forheng på skinner, panel over sengene, dryppstativ og vaktskranke** (Noclip 53, 66 og 89, og de åpne sengesalene).
- **Arkaden lyser av seg selv** (`gen/arcade-halls.js`): neonringer, neonformer, airhockey, kulebaner, vekslemaskiner og premievegg på Noclip 60 og 73. Neonet farger lyset i rommet etter utgaven (`glowColors`, `glowSources`).
- **Forhallene på Noclip 2 er innredet** som et forlatt kontor (`gen/lobby-dress.js`).
- **26 nye gjenstander** i objektvelgeren (`core/object-catalog-dress.js`).
- **Rettet:** LED-stripene på Noclip 15, 60, 65 og 73 lå på gulvruter og viste ingenting. Arkademaskiner og stoler i ring (31, 55, 73) sto med ryggen mot midten (`face` i `gen/craft-kit.js`). Pultene på 80, skranken på 25 og disken på 92 vendte feil vei.

### Supermarkedet og lyset i de høye salene
- **Noclip 51 er en ekte engrosbutikk** (`gen/market-hall.js`): lange ganger med fulle reoler, kjøl langs den ene langveggen og frysedører langs den andre, pallreoler nesten til taket, frukt og grønt ved inngangen, kampanjetårn av ferskenbokser, seks kasser og skilt i lange stag. Én gang er mørk. Før var det en nesten tom hall med ni hyller.
- **Noclip 99:** lageret har pallreoler, paller, handlevogner og lysende frysedører innerst i stedet for 304 tomme metallreoler. Lampene langs midtgangen er som før.
- **Elleve nye gjenstander med varer** (`core/object-catalog-market.js`, `world/props-market*.js`, gruppen Supermarket i objektvelgeren): reol i seks avdelinger, kjølereol, fryseskap, frukt- og grøntdisk, kampanjetårn, to pallreoler, pall, handlevogn, vognrekke og avdelingsskilt. Etikettene er butikkens eget, oppdiktede merke. De genererte supermarkedene bruker dem også (`gen/furnish-biomes.js`).
- **Gulvet er ikke lenger svart i de høye salene:** lyset i håndbygde saler over 4,4 m bakes fra 3,4 m over gulvet (`gen/craft-kit.js` `HANG`, `level.hang`; Noclip 17, 23, 25, 31, 37, 51, 57, 60, 73, 80, 84 og 92), og fra 4,2 m i det gigantiske lekerommet (27). 17, 23 og 57 har også sterkere lamper.

### Butikkene i kjøpesenteret
- **Ti slags butikker med hvert sitt utseende, tydelig forskjellige fra gangene** (før fire, som lignet på hverandre): parfymeri med rosa teppe og blomstret tapet, leketøy, herreklær med fiskebensparkett og grønne striper, godteri i mint og rødt, platebutikk (*WAX & GROOVE* / *RECORD ROOM*) i varm 70-/80-talls terrakotta, sennepsoker og akustisk valnøttspilepanel, og klokke- og gullsmedbutikk (*AURELIA* / *THE GILDED HOUR*) i midnattsblå og gull med marmorfliser er nye; varehuset har fått petrolblå damask og marmor, kafeen kalkede vegger (`textures/boutique*.js`, `core/shop-interiors.js`, `core/shopfronts.js`).
- **Mye mer i butikkene** (`gen/mall-shops.js`, `core/object-catalog-shops.js`, `world/props-boutique*.js`): opplyste montre med flakonger, vesker, leker, godteri, LP-utstillinger, veggklokker og smykkebyster; vinyl-blakasser og lyttestasjon med platespillere og hodetelefoner (`world/props-boutique-records.js`); glassmonter med klokker/ringesker og gulvstående pendelur (`world/props-boutique-jewel.js`); dresser på stang, utstillingsdukker, varebord, kakedisk og menytavle, skranke i butikkens farger, utstilling i vinduet og plakater. Også de fleste stengte butikkene står innredet bak glasset. Alt kan settes inn fra objektvelgeren (Shop & food).
- **De seks nye belegningene kan males i editoren** (Floor finish: Perfumery, Toy shop, Menswear, Sweet shop, Record shop, Jewellery & watches). Romformatet er uendret (`meta`-feltet i v3–v5 støtter nå opptil 16 butikkstiler, `core/serialize.js`).
- **Noclip 8 og 19:** alle 10 glassbutikkene (5 på nivå 8 og 5 på nivå 19) er nå 10 ulike butikkstiler uten gjentakelser, innredet etter typen og opplyst bak låst glassdør. Elektronikkbutikken på 8 og skredderen på 19 blafrer i lampen.
- **Skilt til veivisning henger ikke lenger bak butikkvinduene**, der sprossene skar av teksten (`world/wayfinding.js`).

### Fikset
- **Maskinvare-stencilportaler mellom alle Noclip-nivåer (`view3d/zone-portal.js`, `view3d/postfx.js`, `view3d/zones.js`, `view3d/look.js`):**
  - La til `stencilBuffer: true` (`DepthStencilFormat` / `UnsignedInt248Type`) på `sceneTarget` i `view3d/postfx.js` og et nytt 4-stegs portalpass (`ZonePortals`): (1) gjeldende nivå tegnes først til farge + dybde, (2) usynlige portalflater i selve dør-/gangåpningene skriver maskeverdier (`1`/`2`) til stencil-bufferet bare der dybdetesten passerer mot gjeldende nivå, (3) nabonivåene tegnes låst til maskinvare-stencil (`EQUAL`), og (4) gjennomsiktige forgrunnsflater (glass, PVC-strimler, svingdører) blandes over på toppen.
  - Sikrer piksel-for-piksel på tvers av alle 100 nivåer at et nabonivå aldri kan synes gjennom noe annet enn selve dør-/gangåpningen (ikke via terrasser, tak, vinduer, gjerder eller flyging over byen), med sømløs overgang de siste 75 cm inne i selve dørhalsen (`inPortalThroat`).
- **Nabonivået (nivå 40) synlig svevende i horisonten under innflyging på nivå 39 (`view3d/zone-clip.js`, `view3d/zones.js`):** i `showNeighbours` ble `underSky` satt til `false` så snart flyet fløy utenfor `0..127`-rutenettet (over byen på vei inn mot rullebanen) eller over taket på hallene, slik at naboene ble vist som om man sto innendørs. Nå regnes både posisjoner utenfor rutenettet (`!inGrid`) og over takhøyden (`y > flight.roof`) som ute under åpen himmel, så nivå 38 og 40 alltid er skjult mens man flyr.
- **Nytt propell-mikrofly på flybanen (Noclip 39, `3dmodels/propeller_plane/model.json`, `models/propeller_plane.glb`, `core/object-catalog.js`, `world/flight-world.js`, `view3d/microlight.js`, `view3d/player-body.js`):**
  - Byttet ut `plane.glb` med den nye åpne mikroflymodellen `propeller_plane.glb` («HM Airplane» av Gajk.Mv, CC-BY-4.0), skalert ned til `0,76` (~6,8 m vingespenn, 4,2 m lengde, 2,1 m høyde) med 1024 px WebP-teksturer og ~38k trekanter.
  - Skilte ut 4-bladspropellen (`Vertuj`) rundt sitt eksakte nav i `world/flight-world.js` så den roterer jevnt etter turtall og gass (tomgang når man sitter i flyet, full fart med gass og en gjennomsiktig bevegelsesuskarphet-skive i høy hastighet).
  - Monterte spillerkroppen synlig i det åpne setet i tredjeperson (skjult i cockpit-visning `V`), med egen pilot-stilling (`piloting` i `view3d/player-body.js`: lett tilbakelent i ryggstøet, føttene fremme på fotstøtten, høyre hånd frem mot stikka) som følger flyets stigning og krengning uten å skli, samt dagslysgulv over byen.
- **Overhaling av signatur-scener på enkeltnivåer (gruppe 2: nivå 4, 5, 7, 26, 28, 38 og 61):**
  - **Bilvasken på nivå 4 (`world/props-carwash.js`):** børstet stål og metallfinish på portal, rør og børstemotorhus, messingdyser, blanke skumstrimler og lakkert bomhus med `EXIT`-varselspanel og krom-ledd.
  - **Serverskapene på nivå 7 (`world/props-shopfront.js`):** perforert metallgitter-front med rack-skinner, børstede 1U-blader med aludeksler, kromhåndtak og `finish: 'steel'`.
  - **Selskapsrommene på nivå 5 (`world/props-party.js`):** blanke lateksballonger med messingbånd på loddet, papphatter med dusk, kopper med sugerør, og gjennomsiktig cellofanvindu i kakeesken med en urørt rosa bursdagskake med lys inni.
  - **Kinosalen på nivå 28 (`world/props-cinema.js`):** burgunder fløyelstekstur på stoler og scenetepper, blanke messinglister og plaketter (`finish: 'brass'`), krom-projektorlinse i maskinrommet og rikere art deco-filmplakater.
  - **Vinterhagen på nivå 61 (`world/props-conservatory.js`):** patinert smijern med lykteribber og spir på hagelyktene, profilerte terrakottapotter med jord og vifteformede blader (i stedet for bokser) samt messing-vannkanne på plantebordet.
  - **Badelandet på nivå 26 (`world/props-waterpark.js`):** fire hvite refleksbånd på redningsbøyen til livredderstolen, og galvanisert stål/lakkert aluminium med indre driverkjegle på høyttalerstangen.
  - **Arkitektmodellen på nivå 38 (`world/props-model-city.js`):** skarpere 256 px vindusfasader med rammer og gjenskinn, kornete asfaltplate, messingkant rundt bordene og trestammer på miniatyrtrærne.
- **Overhaling av nøkkelobjekter som går igjen på mange nivåer (gruppe 1: `world/props-airport.js`, `world/props-rooms.js`, `world/props-subway.js`, `world/props-letters.js`, `world/props.js`):**
  - **Avgangstavler (`fids`, `fidsgate0`):** byttet ut fargede streker med ekte canvas-avgangstavler med klokkeslett, flynummer, reisemål, gate, statusfarger og skannelinjer på runde, børstede stålstolper med metallfinish (`finish: 'steel'`).
  - **Heisdører (`elevator`):** la til digitalt etasjedisplay med tall og pil, tilkallingspanel i børstet stål med lysende knapp, gummilist i midtspalten, terskel med føringsspor og metallglans (`finish: 'steel'`/`chrome`).
  - **Innsjekkingsskranker (`checkin`) og bagasjetraller (`luggagecart`):** nummerert `CHECK-IN 01–06`-front, ekte terminalskjerm med tastatur/skriver, krom-bøyler og digital bagasjevekt (`00.0 KG`) på skranken; kromramme, børstet lasteplate, håndbagasjekurv med `TERMINAL A`-skilt, støtfanger og hjulnav på trallen.
  - **Speil (`mirror`), glassveggkarmer (`glasswall`) og T-bane-sperreporter (`turnstile`):** speil fikk sølvbelagt glassflate med `finish: 'chrome'` (romspeiling) og børstet metallramme med kromklips; glassveggkarmer fikk børstet aluminium og mørke gummilister; sperreporter fikk børstet stålhus, runde krom-armer, kontaktløs kortleser og opplyste pil-/kryss-ikoner.
  - Rettet `counter`-variantnøkkelen i `world/props.js` (`o.v % 8` → `o.v`) så platebutikken og klokke-/gullsmedbutikken får sine egne skrankefarger.
- **Rullegitrene i kjøpesenter-nivåene (`shutter` i `world/props-shopfront.js`, `gen/scene-beds.js`, `gen/scene-passage.js`, Noclip 8 og 19):** trakk sidekarmene, den mørke bakplaten og lamellene helt inn i flukt med bakkanten av skiltkassen (`z = -0,18`) så det ikke blir glippe mot veggen; oppgraderte lamellene til buede, børstede aluminium-/stållameller med `finish: 'steel'` (speilende gjenskinn, bunnlist med gummitetning, kromhåndtak og nøkkellås) samt børstet antracitt-ramme; og satte alle rullegitrene helt stengt (ingen halvåpne med svart åpning).
- **Blinking av nabonivå/by ved skjøter i Noclip (bl.a. nivå 2↔3 og 15↔16, `view3d/zone-sight.js`, `world/sight.js`, `view3d/zone-clip.js`):**
  - La til `inZoneBox` (`0,6 m` nærplan-margin) og `nearSeam` (`10 m` rundt skjøtåpningen) i `view3d/zone-sight.js`, så nærmeste nabonivå aldri skjules av asynkrone GPU-okklusjonsspørringer når man står ved eller nærmer seg døra/trappene (synkron portalkile `_cutTo` gjelder fortsatt).
  - La til 3-rammers hysterese (`MISSES = 3`) i `world/sight.js` så ett enkelt falskt 0-svar aldri får et nabonivå til å blinke bort.
  - I `view3d/zone-clip.js` trekkes `uHole` bare `5 cm` inn mot selve by-naboen (`flight`), mens motsatt side utvides `20 cm` så hullene til naboene overlapper rent over skjøten (fjerner den `10 cm` betongsprekken fra nivå 14 sin by i døråpningen mellom nivå 15 og 16).
- **Gjenopprettet den opprinnelige CCTV-TV-en på nivå 1 i Noclip (`gen/furnish.js`):** da oransje `plasticchair` ble fjernet fra `PLANS.backrooms`, ble innslaget slettet i stedet for å erstattes med `foldingchair`, som forskjøv den deterministiske tilfeldighetsstrømmen og flyttet TV-en på nivå 1 bort fra sin faste plass (`(51, 1)`). Erstattet plassen med `{ id: 'foldingchair', open: true, every: 2500 }` så nivå 1 får tilbake den opprinnelige CCTV-TV-en på riktig sted uten plaststoler.
- **Raskere Ultra og kortere stopp mellom nivåene, uten lavere grafikk (målt i `docs/performance.md`):**
  - Naboområdene i Noclip tegnes bare når de synes (`view3d/zone-sight.js`, `world/sight.js`): en spørring til skjermkortet sier om naboen er bak veggene, og sett gjennom gangen tegnes bare det som ligger i kilen gjennom åpningen. Før ble hver nabo tegnet helt i hvert pass.
  - Speiling og lysbrytning i vannet tegnes bare i utsnittet av bildet der det er vann, og ikke når vannet er skjult (`world/water/visible.js`).
  - Etterbehandlingen har bare ett buffer med kantutjevning (`view3d/postfx.js`), og gløden legges til i sluttpasset (`view3d/bloom-edge.js`, `film-shader.js`, `dof-pass.js`).
  - Lyset i gjenstandene og lyskartene regnes i bakgrunnstråder (`world/bake-remote.js`, `bake-worker.js`; samme tall: `vertex-bake.js`, `lightmap-bake.js`), som teksturene (`textures/remote.js`, `paint-worker.js`) og byen rundt (`world/city-remote.js`, `city-worker.js`, geometrien i `flight-city-geometry.js`).
  - Skyggeleggeren til byen har ett kall til vindusrommene (`cityGlazing`) i stedet for tre innlimte: 18 → under 5 s i D3D mens annet kompileres. Spillet sto stille i opptil 7 s når den trengtes før den var ferdig.
  - `view3d/compile.js`: kroppen, vannet med speiling, startområdet og området bak en kompileres på forhånd, og det som ikke er klart ved skjøten, kommer når det er det. Himmelbildet og modellteksturene lastes opp i striper, i én felles kø (`world/texture-strips.js`).
- **Færre tegnekall i møblerte nivåer, uten lavere grafikk (omtrent halvert på Noclip 5, 34 og 35; målt i `docs/performance.md`):**
  - Gjenstander bygget i kode slås nå sammen som modellene. De manglet indeks og ble derfor aldri samlet (`world/props-geo.js`), og ensfargede deler deler én palett på tvers av modeller (`world/object-parts.js`).
  - Løse gjenstander og dører tegnes samlet så lenge de står stille; den som flyttes, tas ut av samlingen og tegnes for seg (`world/rest-batches.js`). Hva som aldri flyttes: `staysPut` i `core/loose-props.js`.
  - Matrisene til ting som står stille, regnes ikke ut på nytt hver ramme (`world/still-matrix.js`).
  - Portalene mellom områdene løser opp kantutjevningen én gang per bilde i stedet for fem (`view3d/zone-portal.js`).
  - Byen på bynivåene regnes i bakgrunnstråden, som byen rundt de andre nivåene (`view3d/zone-world.js`, `world/flight-world.js`).
  - Kontaktskyggen nederst på gjenstander måles fra gjenstandens egen fot (`aGround` i `world/object-shader.js`), så ting på hevet gulv kan se litt annerledes ut.
- **Gjenstander som alt var slått sammen, ble tegnet en gang til i Noclip** når et område kom til syne (`view3d/zone-show.js`).
- **Skummet på fossene i Noclip 26 ble ikke tegnet** (`world/waterfall-fx.js`): skyggeleggeren kompilerte ikke.
- **Ballbinger i naboområdet ble alltid tegnet med alle detaljer** (`world/balls.js`): avstanden ble regnet i feil koordinater.
- **Skilt fra nivået bak kunne henge i lufta når man begynte ved inngangen til et nivå** (`view3d/zone-show.js`): det ble ikke klippet før alle gjenstandene var lastet.
- **T-banevogna på nivå 3 i Noclip (`3dmodels/subway_movable_train/model.json`, `models/subway_movable_train.glb`, `scripts/models.mjs`, `scripts/model-doors.mjs`, `world/model-load.js`, `world/object-parts.js`, `world/object-slides.js`, `core/object-catalog-metro.js`, `gen/city-metro.js`, `world/metro-route.js`, `world/props-metro.js`, `view3d/metro-ride.js`):**
  - Fjernet `join: true` før forenklingen, la til `lockBorder: true` i `scripts/models.mjs` og senket `simplifyError` til `0.0001` (`simplify: 0.5`) ved bygging av `subway_movable_train.glb`, så frontdøren, vindusutskjæringene i front og sidevinduene ikke lenger forvrenges til skjeve polygoner.
  - Skilte ut de faktiske skyvedørbladene (`SubwayBody_Refl`, `Subway_Roof`, `Rubber`) til egne navngitte noder (`SlideDoor_L_*` / `SlideDoor_R_*`) i `scripts/model-doors.mjs` (med `--join-named false`) i stedet for å klippe dørbladene med en boks etter sammenslåing — fjerner alle svarte, opprevne karm-/terskel-trekanter (`Carbon`, `metal_rough`) i den åpne døråpningen, og lar dørene gli rett inn i sideveggslommen (`DOOR_OUT = 0.005`).
  - Skalerte opp vogna ~18 % (`scale: 0.003867`, `4,01 m` høy, `17,52 m` lang, `3,04 m` bred) og senket sporet 20 cm (`TRACK: 6`), så døråpningene blir ~1,95 m høye (opp fra 1,64 m) og innvendig takhøyde blir ~2,51 m med gulvet fortsatt helt i flukt med perrongen.
  - Byttet ut den gjentatte 3-sekunders `travel`-lyden (som gikk i bølger hvert 2,6 s og hadde en wobblende 1240 Hz-sinustone) med en jevn, kontinuerlig kjørelyd i `audio/metro-sound.js` (dyp tunnelrumling, svakt rullesus, varm lav elektrisk motordur ved akselerasjon/bremsing, og dempede boggidunk over hver skinneskjøt synkronisert med ristingen).
  - Fjernet z-fighting i stasjonsinngangen og ved tunnelmunningen på perrongen ute i byen (`gen/city-metro.js`): vestkledningen på østbygget stopper nå i `ex0` i stedet for å stikke 30 cm inn i den flislagte døråpningen, endeveggene møter vestkledningen uten hjørneoverlapp, og portalrammen ved tunnelmunningen ligger rent foran fasaden (`x1 + 0,03`) uten overlapp mot tunnelvegger, tunneltak eller sidetårn.
- **Mindre hakking mellom nivåene i Noclip (målt med `scripts/measure-noclip-seams.mjs`, nivå 2→6 på Intel-iGPU via ANGLE/D3D11: p99 fra 121–163 ms til ~79 ms, bilder over 70 ms fra 77–180 til 35–51):**
  - Gjenstander som lastes etter at området vises, klippes og kompileres før de tegnes (`world/objects.js` `prepare`, satt av `view3d/zone-show.js`; lagene er av imens), og teksturene deres lastes opp én per bilde, så ingen skyggelegger kompileres synkront midt i et bilde.
  - Store DataTexture-er (lyskartene, varmeteksturene) lastes opp i strimler på 1 MB per bilde (`world/texture-strips.js`, brukt av `world/lightmapper.js`, `world/texture-warm.js` og viewer).
  - Skybakeren deler ett materiale og kompilerer det asynkront (`world/cloud-baker.js`; var en synkron kompilering på ~0,5–0,7 s). Himmelpanoramaet (4096 × 1152) deles mellom alle kuplene i stedet for å lastes opp på nytt per område (`world/sky-dome.js`).
  - Byens skyggelegger (3 s å kompilere i D3D) holdes i live mellom byene (`world/flight-city-mesh.js`), dybdematerialet til bakingen deles (`world/flight-city-light.js`), og byens geometrilister bruker voksende typede tabeller (bygging ~150 → ~75 ms).
  - Byen rundt et område bygges ikke to ganger når neste nivå kommer fra workeren (`view3d/zones.js` `_arrived`/`_settle`).
  - Ballbingens impostormateriale er med fra start (en skjult instans, `world/balls.js` `parts`), så det kompileres før det trengs; støyteksturen skrives byte for byte (`world/soft-texture.js`, ~80 ms spart).
  - `view3d/zone-probe.js`: tom kubetekstur av DataTexture-er (fjerner «WebGLState: Overload resolution failed»).
- **Nettlesersjekkene for Noclip:** venter på lagringen ved skjøten (250 ms forsinket) og stiller seg lenger unna den høye enn `TOO_CLOSE`.
- **Levende taklampespeiling og bølget glass på alle vinduer og butikkfronter (`world/window-glass.js`, `world/shop-glass.js`):** `toGeometry()` (`world/geometry.js`) legger kun `normal`-attributt på glatte rør — derfor ble `normalize(mat3(modelMatrix) * normal)` til `NaN` i `windowGlassMaterial`, `skyWindowMaterial` og `shopGlassMaterial` (nivå 8, nivå 11, kjøpesenter, himmelvinduer m.fl.), mens `landscape-shader.js` (butikken, flyplassen) regnet normalen med `cross(dFdx(vWorld), dFdy(vWorld))` og fungerte. Alle glass-shadere bruker nå `cross(dFdx(vWorld), dFdy(vWorld))` vendt mot kameraet, og `wgLampRefl` stiger `0,6 m` langs glassnormalen `N` ut i rommet.
- **Sømløst gulv under rulletrapper uten synlig rektangel (`world/surfaces.js`, `world/escalators.js`, `world/world-materials.js`, `world/floor-reflection.js`):** flyttet gulvet under rulletrappene inn i det vanlige `floorMesh`-gulvet (i stedet for en egen `escalatorFloor`-mesh uten gulvspeiling/lyskart) og fjernet falsk kantskygge rundt rulletrapp-fotavtrykket i `closes`, slik at gulvet under rulletrappen går helt i ett med resten av hallgulvet.
- **Fjernet smijernsbuer i taket (`conservatoryarch`) overalt (`gen/scene-passage.js`, `gen/conservatory.js`, `gen/craft-levels-b.js`):** tatt bort takbuene fra passasjen (nivå 19), vinterhagen (nivå 61) og de håndbygde drivhus-/jungelnivåene (nivå 57 og 84).
- **Stengte glassbutikker også langs passasjen på nivå 19 (`gen/scene-passage.js`):** bygget inn 5 små stengte butikker med speilende glassvindu, låst glassdør og svakt opplyst interiør (reoler, kassedisk, kasseapparat, utstillingsbord og esker) vekslende med de tette rullegitrene langs nordsiden, på samme måte som nivå 8.
- **Z-fighting og falsk vegg i døråpningen ved Noclip-skjøter som nivå 15 → 14 (`view3d/zone-clip.js`, `view3d/zone-city.js`, `world/city-around.js`, `world/city-shell.js`):** begrenset aktiv by-rendering i `cityAround` til nærmeste nabo (`Math.abs(i - c) <= 1`) så et tidligere nivå 2 soner bak (f.eks. nivå 13 sett fra nivå 15) aldri kan legge kledningen sin rett tvers over skjøten mellom nivå 14 og 15; målte åpningen (`gap`) i nabokledningen på selve gangrutene i stedet for dør-/veggkolonnen så trapperom får full takhøyde (bl.a. nivå 13, 14 og 20); og utelot hele skjøtgangens radspenn (`open`) fra `city-shell` på vest-/østskjøten (bl.a. nivå 18 og 19).
- **Ensartet hvitt stakittgjerde i Meadows (`core/object-catalog-built.js`, `world/props.js`):** byttet 1-meters gjerdebiten (`picketfence`) tilbake fra `wooden_fence.glb` til det bygde hvite stakittgjerdet (`world/props-meadow.js`), slik at hele gjerdet rundt hagene henger sammen i samme stil som 3-meters strekkene (`picketfence3`).
- **Rett og jevn hagesti helt inn til husdørene i Meadows (`world/terrain-floor.js`, `world/outdoor-surfaces.js`, `world/meadow-cover.js`):** inngangsdører (`TILE.DOOR`) regnes nå som fortsettelse av stien i `pathValue` (også i gresskartet `meadow-cover.js`), og halvrutene mot husvegg/-dør deles nå med samme `splitSquare`-bredde som resten av stien i stedet for å hoppe brått ut til en `1 m` bred firkant — fjerner innsnevringen og T-hakket foran husdørene.
- **Trapperekkverk montert rent i trinnene uten nedre stag som skjærer gjennom trappen (`world/railings.js`):** fjernet den skrå nedre listen (`LOW_RAIL`) på trinnede trapper (beholdt på flate gulv, dekker og ramper), la til runde fotrosetter (`FLANGE_R`, `FLANGE_H`) der hver loddrette spile er festet i trappetrinnet, og trakk frittstående endestolper `6 cm` inn på første/siste trinn så fotplaten sitter flatt oppe på trinnet i stedet for å henge utover trappekanten.
- **Fjernet svevende dørglass og gummilister i T-banevognen mellom nivå 9 og 10 (`3dmodels/subway_train_interior/model.json`, `models/subway_train_interior.glb`):** la til `back_door_Rubber` og `Glass_Main_back_door` i `drop`-listen og bygget `subway_train_interior.glb` på nytt, så endeåpningen i T-banevognen er helt fri for delvis usynlige dørglass og svevende vindusrammer.
- **Tette rullegitre og små stengte glassbutikker på nivå 8 (`world/props-shopfront.js`, `gen/scene-beds.js`):** la en tett, mørk bakplate bak alle rullegitre (`shutter`) så man aldri ser gjennom spaltene inn på veggen eller skilt bak, og bygget inn 5 små stengte butikker langs gangen på nivå 8 med mørke glassvinduer, låst glassdør og svakt opplyst interiør (reoler, disk, kasseapparat og utstillingsbord).
- **Fjernet oransje plaststoler (`plasticchair`) fra innendørs rom og kantinebord (`gen/scene-corridor.js`, `gen/craft-levels-b.js`, `gen/furnish-institutions.js`, `gen/furnish-gym.js`, `gen/furnish-cellar.js`, `gen/furnish.js`, m.fl.):** fjernet de overflødige plaststolene inntil kantinebord med integrerte benker på nivå 7 og nivå 92, og erstattet oransje plaststoler med mer passende stoler (`foldingchair`, `woodenchair`, `cafechair`) i skoler, kontorer, garasjer, korridorer og spesialrom — slik at `plasticchair` nå kun genereres ved basseng (Poolrooms) og utendørs gårdsrom (samt i editoren).
- **Skrå veggtekstur langs ramper og bakker (`world/mesher.js`):** langs ramper (`edges.foot`) interpoleres veggens UV-høyde (`vUv.y`) nå skrått langs bakkens helning i stedet for å hoppe i 1-meters trappetrinn, så brystninger, malte fargestriper og gulvlister følger rampen jevnt oppover.
- **Z-fighting på dørvegger ved Noclip-skjøter fra nivåer med by-skall (`world/city-shell.js`):** utelot betongskallet langs vest-/øst-skjøten der gangen på utsiden er gulv (`cells === 2`), så skallet til f.eks. nivå 3 ikke lenger ligger i samme plan som supermarkedets utgangsvegg sett tilbake fra nivå 4.
- **Svarte vindusfirkanter og z-fighting på takkanten over terrasser (`world/city-shell.js`):** gesimsen (`fascias`) og takplaten (`roofs`) langs kanten av terrasser (bl.a. nivå 3 og alle andre terrassenivåer mot byen) bruker nå ren betong (`kind = 2`) i stedet for høyblokkfasade med malte vinduer (`kind = 1`), og `fasciaBottom` er justert fra `top - 0,55` til `top - 0,5` så den flukter med terrasseveggen uten z-fighting.
- **Ryddigere pausemeny med lik størrelse på knapper og komplett kontrolliste (`styles/hud-pause.css`, `view3d/hud-walkbar.js`):** la *Sound and look* og *Extras* i et fast 2-kolonners rutenett med lik bredde og høyde (`36 px`), én linje uten tekstbryting og høyrejusterte status-/hurtigtastmerker, og la til manglende kontroller i *Controls*-listen (`T` Camp / tent, `R` Chalk, `RMB` Binoculars, `H` Hide HUD).
- **Mykere nivåoverganger i Noclip uten hakk (`view3d/zone-probe.js`, `world/lightmapper.js`, `view3d/zones.js`, `view3d/zone-show.js`, `view3d/noclip.js`, `world/water/water.js`):** delte opp sone-refleksjonsproben (`ZoneProbe`) til **1 kube-side per ramme over 6 rammer** (i stedet for 6 fulle scene-tegninger + mipmaps på selve kryssingsrammen), utsatt `lightmapper`-atlasplanlegging ut av synkron `buildWorld()`, skrudde på `setOutdoorView(true)` før `compileAsync` så gress/snø/himmel forhåndskompileres i bakgrunnen, senket nødtvinging ved skjøten fra `18 m` til `3,5 m`, delte opp frigjøring av gamle nivåer til én og én sone `900 ms` etter kryssing, fordelte GPU-opplasting jevnere (`REVEAL = 25 000`), utsatte `localStorage`-lagring `250 ms`, og slo av vannspeiling på forrige bassengnivå.
- **Skjult synlige LED-striper i 3D (`world/build.js`, `core/leds.js`, fjernet `world/led-strips.js`):** fjernet de synlige selvlysende fargestripene øverst på veggen i 3D slik at kun selve lyseffekten fra LED-lysene vises i rommet (plassering og fargevisning i 2D-editoren fungerer som før).
- **Fjernet tilbaketeleportering i Noclip level 71 (`view3d/walkmode.js`):** `noLoops` i Noclip overstyrer nå også `level.endless`, så man går rett over glassbroen på nivå 71 uten å bli teleportert bakover.
- **Svart trekant-feil på flate dører (`3dmodels/door_standard/model.json`, `models/door_standard.glb`):** fjernet `simplify: 0.3` på standarddøra (som slo dørbladet sammen til en vifte av tynne trekanter fra nøkkelhullet) og bygget `models/door_standard.glb` på nytt med ren triangulering — gjelder alle `doorFlatWhite`-, `doorFlatCream`- og `doorVeneer`-dører på tvers av nivåene (både veggdører og vanlige dører).
- **Blinkende bloom-punkter i engen og nabonivå bak skuret i Meadows (`world/meadow-grass.js`, `world/meadow-flowers.js`, `view3d/zone-clip.js`):** begrenset gresstupper og hvite blomster under bloom-terskelen (`0.96` / `0.98`) så tynne strå i vinden ikke blinker, og krevde at spilleren står inne i skurdøra (`into > 0`) før nabonivået vises under åpen himmel.
- **Tette heisdører, interaktiv `E`-styring og merkbar kabinristing i Noclip-heisen (`world/props-seam-a.js`, `view3d/seam-lift.js`, `view3d/seam-pieces.js`, `view3d/explore.js`):** utvidet dørbladene, kabinveggene og karmene slik at man ikke lenger ser gjennom glipper i noen av dørene, lagt til `E – ride elevator` / `E – call elevator`-prompt i stedet for automatisk avgang, og lagt til merkbar risting, start-/stopp-rykk og kort lysblaff under turen.
- **Neste Noclip-nivå vises alltid ferdig gjennom døråpningen før man går inn (`view3d/zones.js`, `view3d/zone-show.js`, `view3d/zone-clip.js`):** starter bakgrunnsgenereringen raskere (`LATER = 80 ms`), tvinger frem bygging og full visning allerede `18 m` før skjøten dersom neste område fortsatt venter på worker/teksturoppvarming, viser arkitekturen uten å vente på alle GLB-gjenstander først, og åpner sikten gjennom skurdørene på utendørs-/flynivåer fra `3,5 m` foran åpningen.
- **Skjuler øvre etasje over åpne terrasser i gåmodus (`view3d/storeys.js`):** i fleretages-bygg i editoren (og andre bygg med flere etasjer) skjules etasjen over når nåværende etasje har åpne terrasse-/himmelruter og spilleren ikke står ved en trapp eller stige opp, så øvre etasjer ikke lenger svever i lufta over terrassen.

### Lagt til
- **`npm run test:browser -- --levels 3,91`:** sjekker bare de valgte bynivåene i Noclip (`scripts/check-noclip-cablecar.mjs`; uten `--only` er det den eneste delsjekken etter grunnsjekkene). Nivå 3 alene tar under et minutt mot 5–10 for alle ti.
- **T-banen inn til byen (Noclip nivå 3, «Level 2»):** før man har sett byen går man på et tog i en stasjon under bakken: dørene står åpne, og når man har stått inne en liten stund, glir de igjen, toget kjører inn i en mørk tunnel (striper av tunnellys forbi vinduene, risting og skinneskjøter, rumling), og etter rundt 40 s i mørket kommer det ut på en stasjon ute i byen, der man ser opp på tårnene; dørene glir opp, og derfra går man videre til neste nivå. Går man av før dørene lukkes, åpnes de igjen. Går man på igjen ved byen, kjører toget tilbake.
  - Nivået: `gen/city-metro.js` (stasjonene, tunnelene, byen rundt munningen, `carriedMetro` for botten og testene), i `LEVELS[3]` i `gen/city-levels.js`. Vognen er R62A-modellen (samme kilde som `subwaycar`, egen utgave i `3dmodels/subway_movable_train/`: plakatbåndet i taket – et foto av ekte plakater – er en tom, lys flate med det nye `plain` i `model.json`/`scripts/models.mjs`, og lysrørene er hvite), med dørbladene mot perrongen skilt ut ved lasting så de glir til siden (`slideDoors` i katalogen, `world/object-slides.js`, `mesh.userData.slide`), skalert 1,25 × så man står oppreist inne (`metrocar` i `core/object-catalog-metro.js`). Sporet ligger 1,2 m under perrongen, så hjulene står på skinnene og gulvet inne er i perronghøyde.
  - Rittet: `view3d/metro-ride.js` (dører, flytting av spilleren med vognen, risting av kameraet, lyder: ny `travel` i `audio/seam-sounds.js`), ren logikk i `world/metro-route.js` (ruteplan, gjerdet inne i vognen og gjennom de åpne dørene, risting). I tunnelen står vognen i et sort skall (`metrosleeve`, `world/props-metro.js`), så også endevinduene viser bare mørke og lysene som glir forbi. Kollisjonen klatrer fra et gulv som bærer en (`walker.carry` → `moveCircle` i `world/collision.js`), ikke fra sporet under. `view3d/noclip-rides.js` holder både taubanen og T-banen.
  - Nivå 3 var supermarkedet med den første utsikten mot byen; supermarkedsplanen «aisles» (`classic`) og kassevignetten på nivå 3 er ute av Noclip.
  - Skinnene går helt inn i tunnelene (lagt for hånd, `seam`), fasaden over munningen står 3 cm foran enden av tunneltaket (flimret), og stasjonsbygget i byen er kledd i betong mot perrongen og i endene (en kledning fra 0 tegnes ellers uten siden mot salen, `world/flight-city-mesh.js`).
  - Tester: `test/metro.test.js`, nettlesersjekk i `scripts/check-noclip-metro.mjs` (via `check-noclip-cablecar.mjs`).
- **Ny skulpturert grotteklippe og GPU-animert foss på nivå 26 (`world/props-waterfall.js`, `world/waterfall-fx.js`, `world/build.js`):** erstattet de svevende, uteksturerte steinkulene og statiske hvite vannstripene med en sammenhengende, lagdelt sandsteinsklippe (`tex.sandstone`) med mørk våt fjellvegg bak vannet, utløpsrenne øverst, sekundær sideavsats og moseputer — kombinert med ekte GPU-animert parabolsk vannslør i to lag + sidekaskade, kokende skum og bølgeringer i kulpen, ballistiske sprutdråper og svevende yr/dis drevet av `uTime`.
- **Avrundede og skrå bassengkanter i hele appen (`core/corners.js`, `core/heights.js`, `world/corners.js`, `world/surfaces.js`, `world/water/geometry.js`, `world/collision.js`, `world/caps.js`, `view3d/walker.js`, `view3d/water-play.js`, `world/floaters.js`, `editor/render-corners.js`, `gen/scene-waterpark.js`, `gen/pool-layouts.js`):** utvidet det eksisterende hjørneverktøyet (`Angled` 45° / `Rounded` bue) til å fungere på alle bassengkanter (`TILE.FLOOR` ↔ `TILE.WATER`, unntatt ballbinger i Playroom) — både innvendige bassenghjørner og utvendige dekk-/øyhjørner — med tilpasset 3D-vannflate, buet bassengkant, sømløs flisbelysning, presis vassing/svømming/flytefysikk (`inWater`) og 2D-editorvisning. Firkantede bassenger forblir firkantede der det passer, mens organiske bassenger (som nivå 26 badelandets lagune, øy og gangbro, samt `lagoon`-planløsningen og genererte Poolrooms) nå får jevne skrå og buede kanter uten trappetrinn.
- **Oppgradert nivå 9 (spillehallen, `gen/scene-early.js`):** hevet takhøyden (`4,4 m`, med `5,4 m` hevet midtfelt og søyler som deler hallen i lune soner), lagt til premie-/billettdisk med popkornmaskin, brusautomater, kloautomater og palmer, kafé-/sittekrok med båser og TV, flipperspill-rekke, fargerik 90-talls neonglød langs veggene (rosa, teal, lilla og blå) og mer detaljert personalrom (sofa, oppslagstavle, klokke, skap og delekasser) rundt kassettspilleren.
- **Nye 3D-skumfliser på gulvet i The Playroom (`textures/playroom.js`, `textures/relief.js`, `world/surface-shader.js`, `world/materials.js`, `core/themes-more.js`):** erstattet puslemattene med store, rene kvadratiske vinyl-skumfliser (`0,8 × 0,8 m`) i fire varme pastellfarger med ekte 3D-dybde i skjøtene via Parallax Occlusion Mapping (`USE_POM`, `3,2 cm` dyp smal skjøt man ser ned i fra skrå vinkel), fin hvit søm langs kanten av hver pute, myke vinylfolder og dempet satengglans.
- **Stengte butikker med speilende glassfronter i kjøpesenteret (`gen/mall-shop-layout.js`, `gen/mall.js`, `gen/mall-shops.js`, `world/shopfronts.js`, `world/shop-glass.js`, `world/world-materials.js`):** de fleste butikkene i kjøpesenteret er nå stengt med sammenhengende mørke børstede aluminiumsrammer (`#3b3e44`), horisontal overlys-tverrpost, låst glassdør med dørhåndtak, kraftigere refleksjoner i glasset (speiler taklamper og korridor) og dempet belysning inne i de stengte butikkene med kassedisk, pappesker, stoler, utstillingsbord og bakre hyllereoler.
- **Mer realistiske arkitekturvinduer med bølget glass, smussmønster og speilte taklamper overalt (`world/window-glass.js`, `world/windows.js`, `world/world-materials.js`, `world/window-landscape.js`, `world/landscape-shader.js`, `world/basement-city.js`, `world/landscape-alpine.js`, `world/alpine-shader.js`):** ga **alle** vinduer i spillet (gjennomsiktige by-/terrasse-/utevinduer, parallakse-utsiktsvinduer, by-utsikten i `basement-city.js`, Pool Days alpevinduer og himmelvinduer som Level 0 / supermarked / bibliotek via `skyWindowMaterial`) nøyaktig samme arkitekturglass-shader (`wgGlass`) med bølget glass-normal, smussmønster, speiling av rommets taklamper (`uLamps`), boksprojisert romspeiling (`ZONE_ENV`) og Fresnel, samt innvendig glasslist og halvblank glans på karmene.
- **Realistisk, brøytbar puddersnø, fotspor og snøfall i The Whiteout (`textures/snow.js`, `textures/relief.js`, `world/snow-blanket.js`, `world/snow-fx.js`, `world/build.js`, `view3d/walkmode.js`):** oppgradert snøteksturen med vindformede skavler (sastrugi), kjølige blå skyggedaler, pudderkorn og høyere relieff (`RELIEF.snow = 0.72`); lagt på et ekte 3D-snødekke (`+26 cm` tykt) med sanntids vertex-forskyvning (`160 × 160` kamerafølgende rutenett) som brøytes ned til en `23 cm` dyp renne med `+9,5 cm` oppskyvde snøkanter og 3D-skyggelagte sider der du går, kombinert med støvelavtrykk i bunnen av sporet, en svak gammel sti langs lyktene mot busskuret og GPU-animert snøfall rundt kameraet.
- **Gjennomsiktig glass i glTF-modeller og bil med synlig interiør i level 63 (`world/model-load.js`, `world/object-material.js`, `world/object-shader.js`, `world/object-parts.js`, `gen/scene-collage.js`, `gen/gate-items.js`):** støtter gjennomsiktig glass (`glass` fra `BLEND`-materialer med `opacity < 0.95` — f.eks. bilruter, vitrineskap, kloautomat og lykter) samt tekstur-alpha for `car_2` (`smallcar`) slik at lakken forblir tett mens rutene viser seter, ratt og dashbord, og byttet til `smallcar` i korridoren på nivå 63.
- **Ekte 3D-møbler i level 74 (`gen/scene-deep.js`, `gen/gate-items.js`):** erstattet de genererte boks-/lakenmøblene (`sheet*`) i det mørke, dampende badet på nivå 74 med ekte GLB-møbler (sofaer, lenestoler, spisegruppe, bokhyller, skrivebord, TV-benk, seng, lamper og planter).
- **Ekte, gjennomsiktige vinduer i utendørs hus og butikker (`core/windows.js`, `world/windows.js`, `world/build.js`, `core/themes-rare-more.js`, `gen/empty-lot.js`, `gen/meadow-houses.js`):** utvidet `through`-vinduer til å gjelde alle utendørs temaer (`outdoorMask`), ga alle utendørs temaer ekte gjennomsiktig glass (`cityGlassMaterial`) og 3D utvendig vinduskarm, oppgraderte butikken på parkeringsplassen (nivå 49) med sammenhengende mørk butikkvindusramme (`merge`, `posts`, `transom`), og fjernet de ugjennomsiktige `litwindow`- og `housewindow`-attrappene i `lot` og `meadow` så man kan se rett inn og ut gjennom vinduene.
- **Mer gjennomført og detaljert møbelbutikk i Noclip-starten (`gen/store-showroom.js`):** utvidet utstillingen med 6 teppesoner (stue med TV, vase og lav skillevegg mot soverommet; soverom med tent bordlampe, vekkerklokke, speil og palme; spisestue med 4 stoler, vase og bokhyller; hjemmekontor med to skrivebord, laptop og skrivebordslampe; klassisk salong ved vinduene flankert av pottetrær; lesekrok mot øst; kasseområde med vanndispenser og søppelbøtte; samt varme vegglamper langs veggene) — gjenspeiles også i møbelbutikken på nivå 48.
- **Utvidet havbasseng, fysiske betongmoloer og lettere havdis i level 78 (`world/sea.js`, `world/sea-breakwater.js`, `world/sea-world.js`, `view3d/sea-boat.js`, `view3d/zones.js`, `core/themes-rare-more.js`):** utvidet det seilbare havet fra kartkanten til et `340 × 200 m` basseng (`SEA_BASIN`: `x ∈ [-110, 230]`, `z ∈ [-140, 58.9]`), fysisk avgrenset av høye betongmoloer med bølgeskjerm, pullerter og to hjørnetårn med rødt/grønt navigasjonslys som kobler seg på kaimuren i sør — helt uten usynlige vegger, uten at seiling forbi skjøtene utløser nivåbytte eller klipping av båten, og med redusert skoddetetthet (`0.03 → 0.0085`) for god sikt mot byen, fyret og moloene.
- **Frodigere gress med vindbølger og værbitt asfalt-gangsti i Meadow (`world/meadow-grass.js`, `textures/meadow.js`):** tettere og fyldigere 3D-gress som rekker lenger ut (`15,5 m`), med rullende vindbølger, varm gjennomlysning i stråtoppene og 3-trinns fargegradient (alle blomstene bevart), samt oppgradert gangstien (`meadowGravel`) til mørk, værbitt park-asfalt med fint steintilslag, moseskjær og fine aldringssprekker.
- **Utilgjengelig «Den høye» i Noclip 1–99, fri gang under rulletrapper og oppgradert rulletrapp-grafikk (`gen/story.js`, `gen/noclip-events.js`, `view3d/tall-one.js`, `core/heights.js`, `world/escalators.js`, `world/escalator-motion.js`, `world/world-materials.js`):**
  - **Den høye (`tallone`):** foretrekker nå alltid utilgjengelige ruter (bak rekkverk, avsatser, lukkede områder) i Noclip 1–99, og forsvinner automatisk før spilleren kommer nærmere enn `7,5 m` på samme gulvnivå (nivå 100 er uendret).
  - **Gå under rulletrapper:** `groundAt` og `headAt` i `core/heights.js` kjenner nå igjen frihøyden under høye rulletrapp-løp, så spilleren kan gå (eller krype) fritt under rulletrapper der det er høyt nok, uten å bli trukket av motoren.
  - **Finere rulletrapper:** gjennomsiktig herdet glassrekkverk (`shopGlassMaterial`), børstet rustfritt stål (`liftSteel`) på sokkel, bærebjelke, kamplater og håndløperskinne, blank svart gummihåndløper, og metalliske trinn med gule sikkerhetslinjer langs både sider og forkant.
- **Detaljerte blomsterkasser / plantebed (`world/planter-curbs.js`, `world/build.js`):** alle hevede `FINISH.LAWN`-plantebed i kjøpesenter, atrium, bygårder og vinterhage får nå automatisk overhengende kappstein i lys sandstein med individuelle fargenyanser, mørk bark-/jordkant på innsiden av kanten og 3D-gresstuster med bakt romlys (samlet i 3 `InstancedMesh`-er).
- **Oppgraderte ballbinger – utseende og fysikk (`world/ball-shaders.js`, `world/balls.js`, `world/ball-layout.js`, `world/props-ball.js`, `world/ball-physics.js`, `core/play-balls.js`):**
  - **Blankere, rundere LDPE-plastballer:** 4× rundere kulegeometri på nært hold (`IcosahedronGeometry(..., 2)`), dyp lomme-skygge mellom ballene, skarp plastglans og Fresnel-kant både i 3D-ballene og fjerne impostorer (sømløs LOD-overgang).
  - **Ekte 3D-fysikk på alle ballbingeballer (`core/ball-pit-sim.js`, `world/balls.js`, `view3d/water-play.js`):** posisjonsbasert kulefysikk (PBD) med 3D-nabonett og soving — sovende baller koster 0 ms, mens ballene rundt beina dine vekkes, dyttes, stabler seg oppå hverandre, ruller over kanten ut på gulvet og spretter mot vegger med lette plastklakk-lyder.
  - **Mer livlig fysikk:** doblet antall løse fysikkballer (`PLAY_BALL_LIMIT = 96`) med mer sprett (`restitution: 0.58`) og lavere friksjon.
- **Melert Berber-løkketeppe i Level 0 (`textures/yellow.js`, `textures/relief.js`, `core/themes.js`):** oppgradert `carpetDamp` fra jevn lavkontrast-støy til tettvevde, forskutte garntuster med 3-tonet melering (lyse havre-flekker, varm mellomtone og mørkebrune tuster), avrundet løkke-høydekart (`RELIEF.carpetDamp = 0.82`) og tettere gjentakelsesskala (`1,4 × 1,4 m` med stokastisk heks-flislegging) så gulvet fanger lyset mykt og taktilt.
- **Generativ ambient-musikk stemt til lysrør-surret, 3D HRTF-lyd, forbedret TAA, skarpere lysprofiler, fysisk heis-følelse og egen *Visual look*-fane i Settings (`core/harmonic-music.js`, `audio/harmonic-synth.js`, `audio/spatial.js`, `audio/engine.js`, `audio/eerie.js`, `view3d/taa-shader.js`, `view3d/taa-pass.js`, `world/lamp-lobe.js`, `view3d/seam-lift.js`, `core/look-deltas.js`, `ui/visual-look-card.js`, `ui/settings-dialog.js`):**
  - **Generativ ambient-musikk (erstatter MP3-sporene, styres med vanlig *Music*-bryter / `N`):** alle 8 tema-familier deler en felles 7-toners G-durskala låst til 100 Hz lysrørsurr (G2 = 100 Hz) og felles 10-sekunders taktklokke, så kryssfade mellom temaer alltid klinger rent og fortsetter sømløst — uten at noen MP3-filer lastes eller pakkes med.
  - **3D HRTF-lyd med bakhode-demping og lydbank (`audio/spatial.js`):** omgivelseslyder plasseres i ekte 3D (HRTF) med lavpass-demping når kilden er bak spillerens hode (~16,5 kHz foran → ~2,8 kHz bak), og drypp/dunk trekkes fra en 6-variant lydbank (`TakeBank`) uten gjentakelser på rad.
  - **Forbedret TAA mot kantflimmer og ghosting (`view3d/taa-shader.js`, `view3d/taa-pass.js`):** bevegelses- og luminans-adaptiv historikk-avvisning kombinert med 5-tap kontrast-adaptiv skarphet (CAS) som holder flisfuger og kanter skarpe uten flimmer.
  - **Skarpere fysiske lysprofiler (`world/lamp-lobe.js`, `world/lighting.js`):** strammere kjegle på innfelte takpaneler og spot-skiver for tydeligere mørk/lys kontrast, samt egen undervannsprofil (`pool`) som demper lys opp gjennom vannflaten.
  - **Mykere fysisk heis-overgang i Noclip (`view3d/seam-lift.js`):** kubisk inn-/ut-easing på heisdørene og subtil start-/stopp-vibrasjon i kabinen under turen.
  - **Egen *Visual look*-fane i Settings (`ui/visual-look-card.js`, `core/look-deltas.js`):** forhåndsvalg (*Default*, *Warm & luminous*, *Quiet & neutral*, *Dreamy & atmospheric*, *High contrast*) og live-slidere for eksponering, tåke, bloom, kontrast, metning, varme, tone, vignett og filmkorn som lagres i innstillingene og kan nullstilles når som helst.
- **Dypere svartnivå, ren No-HUD-modus (`H`) og VHS-linsekurve (`core/grades.js`, `core/themes-more.js`, `view3d/hud.js`, `view3d/viewer-keys.js`, `view3d/film-shader.js`, `styles/hud-fx.css`):**
  - Senket løftede svarttoner (`lift`) ~65 % på tvers av alle temaer og i *Abandoned* for dypere kontrast uten melkete grådis, samt varmet opp møbelbutikkens tidligere rent hvite lysarmatur (`#ffffff` → `#fff8ee`).
  - Lagt til hurtigtast **H** i gåmodus for ren «Found Footage / No-HUD»-visning uten minimap, sikteprikk eller tekst.
  - Lagt til svak vidvinkel-tønneforvrengning (barrel distortion) i VHS-modus for autentisk 90-talls håndkamera-optikk.
- **Prosedyrale teksturer og ARM-kart på alle 7 hovedgrupper av bygde 3D-gjenstander (`world/prop-textures.js`, `world/props-*.js`):**
  - Flyplass (`carousel` gummilameller + børstet stål, `checkin`), kjellerens `boiler` (rustent naglet støpejern + trykkmåler), sykehus (`morguewall` børstet stål med navnekortholder, `ortable`/`gurney` vinyl + stål), badeland/basseng (`rock`/`boulder` sandstein med UV-kart, `lifeguard` tre + vinyl, `startblock` sklisikker topp), trampolinepark (`trampoline` vevd duk med midtkryss + polstret kant), vinterhage (`conservatoryarch`/`gazebo` patinert smijern, `pottingbench` treverk), butikk og arkiv (`shelf`, `counter`, `archiveshelf` pappesker med tape/etikett, `floorvent` metallrist, `elevator` børstet stål).
- **Detaljerte teksturer på T-baneskinnene og perrongkanten (`world/track-textures.js`, `world/props-subway.js`):**
  - Knust pukk med mørkt oljespor, værbitte kreosot-tresviller, festeplater på hver sville, rustent stål i skinnefot/steg, blankt hjulslitt skinnehode med metallisk ARM-kart (fanger lys og refleksjoner nedover tunnelen), isolatorer under strømskinnen, og taktil knoppetekstur på den gule perrongstripen.
- **Utvidet telt- og søvnsystem i Noclip (`core/camp.js`, `view3d/noclip-camp.js`, `view3d/camp-rest.js`, `view3d/camp-spot.js`, `world/live-clocks.js`):**
  - **Frivillig søvn + obligatorisk etter 20 min:** trykk **T** når som helst (når du bærer campingsettet) for å slå opp teltet og sove, samtidig som 20-minutters trøtthet (tunge øyelokk, lavere fart) fortsatt er obligatorisk.
  - **Helt mørkt rundt leiren:** slukker nå også takarmaturer og lyspaneler (`world.setPower`) når gasslykta tennes, så kun lykta lyser i mørket.
  - **Døgnskifte og klokker som flytter seg:** en natt i teltet flytter døgnet ett steg videre (`day → golden → dusk → night → day` på himmel, tåke, vinduer og solstråler) og legger 5–7 timer på veggklokkene; våkner du til natt forblir bare gasslykta tent.
  - **Rolig natt-lyddemping:** romlyden dempes mykt ned mens øynene er lukket og kommer rolig tilbake ved oppvåkning.
- **Levende klokker i alle nivåer (`world/live-clocks.js`, `core/object-catalog.js`, `core/object-catalog-home.js`):** alle veggklokker (`clock`) og vekkerklokker (`alarmclock`) rundt i nivåene går nå på ekte tid med tikkende sekundviser (ikke bare skoleklokken på nivå 29), med prosedyral tallskive som følger rommets bakte lysstyrke.
- **Kvalitetsløft på syntetiserte lyder (`audio/buffers.js`, `audio/synth.js`, `audio/eerie.js`, `audio/city-ambience.js`, `audio/ambient.js`):**
  - Sømløse, klikkfrie lydløkker (`seamlessLoop` med lik-effekt cos/sin-overgang) for brun støy, byvind, ventilasjonsdur og regn.
  - Fysisk riktig stigende Minnaert-vanndråpelyd (`dripBuffer`), frekvensavhengig demping og dekorelerte tidlige refleksjoner i romklangen (`impulseResponse`), båndbegrensede 50 Hz-overtoner i lysrørsknitring (`buzzBuffer`/`buzz`), myk inn-/uttoning på fjern telefon (`phone`), treresonator på knirk (`creak`), og sample-rate-uavhengige filtre (`lpCoeff`) for lik, varm klang på både 44,1, 48 og 96 kHz.
- **Noclip-polering (lyd, fottrinn, kikkert, brev, landemerker og skjøtsjekk):**
  - **5 nye syntetiserte fottrinn-underlag (`audio/footsteps.js`, `core/themes-*.js`):** `snow` (knasende snø på nivå 96), `grass` (gress i Meadow), `sand` (sand på nivå 90), `wood` (treverk) og `metal` (metall), i tillegg til eksisterende teppe/flis/betong/vann.
  - **Kikkert-følelse (`view3d/binoculars.js`, `audio/handling.js`):** diskret mekanisk klikkelyd når kikkerten løftes/senkes og ørsmå, naturlige håndbevegelser på høy zoom (6×–12×).
  - **Tydelig markering på leste Ellis-brev (`view3d/letters.js`):** viser *read again (collected)* i HUD-hintet og *✓ read before* i bunnteksten for brev du allerede har i samlingen.
  - **Rolig landemerke-pusterom (`view3d/noclip.js`, `audio/handling.js`):** dempet 1,8 s vindpust ved ankomst til de mest ikoniske nivåene (12, 39, 75, 78, 79, 88, 96 og 100).
  - **Automatisert skjøtsjekk:** verifisert alle 99 overganger mellom nivå 1–100 (0 blokkerte skjøter, 0 gulv-/takhopp, 0 manglende brev).
- **Kikkert i alle gåmoduser (`view3d/binoculars.js`):** kikkerten (høyreklikk + scroll 2×–12×) er nå tilgjengelig i alle spillmoduser og i editorens gåmodus, ikke bare i Noclip.
- **Valg av nivåstørrelse rett i spillmodusene (`ui/game-dialog.js`, `ui/run-dialogs.js`, `app/actions.js`):** flyttet *Level size* (Small / Medium / Large / Huge) ut fra Settings → General og inn som fire kompakte knapper direkte på startsiden til *Tape hunt*, *Lights out* og *The Descent* (de modusene som bruker nivåstørrelse).
- **Betongbyen som levende 3D-bakgrunn i hovedmenyen (`gen/menu-room.js`, `view3d/menu-scene.js`):** byttet ut den gule Level 0-hallen bak hovedmenyen med en høy betongbalkong i gyllen time med utsikt over tårnene, de opplyste 3D-vinduene, himmelbroen og drivende dis/skyer (komponert mot høyre side så menykortet til venstre står rent).
- **Tekstur og prosedyral struktur på tidligere ensfargede flater (`world/world-materials.js`, `world/surface-shader.js`, `world/materials.js`):**
  - Massive betongbrystninger (`railing.solid`, bl.a. nivå 39, 43 og 88) bruker nå temaets veggtekstur med verdensroms-triplanar projeksjon og relieff (ingen UV-strekk).
  - Veggtopper og takflater (`caps`/`mass`, synlige bl.a. ved flyging over hallene i nivå 39) får nå veggtekstur og by-tåke i stedet for flat gråfarge.
  - Utendørs stakittgjerder (`fence`) får malt treverk-struktur, og alle øvrige `USE_COLOR`-flater (karmer, lister, fasader, rulletrapp-paneler m.m.) får nå `macroTone`, 10 cm mikrodetalj, støv/kantslitasje og skitt.
- **Ytterligere 6 grafikkløft for atmosfære, fuktighet, lys og optikk:**
  - **Våte flater, kapillær vannlinje og høydetåke med solspredning (`world/wet-fog.js`, `world/surface-shader.js`, `world/object-shader.js`):** 25–35 cm mørk, blank fuktkant rett over vannlinjen, prosedyral vanndam-glans på våte gulv, og høydetåke som ligger tykkere lavt over vann/bykløfter med varm solglød mot solen.
  - **Myke lyskjegler / glorier rundt innendørs taklamper (`world/lamp-halos.js`, `world/fixtures.js`):** instansierte, kantmykede volumetriske kjegler under tente lysrør og taklamper som følger blafring, strømbrudd og tåkestyrke (egen bryter: *Lamp halos*).
  - **Kamera-/øye-tilpasning (`view3d/auto-exposure.js`, `view3d/look-ease.js`):** myk 0,5–0,9 s eksponeringstilpasning basert på lysfeltet langs blikket uten GPU-readback (egen bryter: *Auto-exposure*).
  - **Bedre innfelling av 3D-møbler og props (`world/object-shader.js`, `view3d/look.js`):** hemisfærisk gulv-/tak-fargesprett per tema, myk bakkekontakt-AO nær gulvet, boksprojiserte sone-refleksjoner på blanke/metalliske GLB-deler og samsvarende høydetåke.
  - **Dybdeskarphet i Fotomodus og Kikkert (`view3d/dof-pass.js`, `view3d/postfx.js`, `ui/photo-modal.js`, `view3d/binoculars.js`):** 12-punkts Vogel-skive i lineær HDR med autofokus på midtpunktet og egen *Focus blur*-glider i Fotomodus (0 kostnad under vanlig gange).
- **Fullføring av grafikkplanen (`Grafikkplan dreamcore-teknikker i simulatoren.md`) med egne av/på-brytere i Settings:**
  - **10 cm mikrodetalj, oppovervendt støv og konveks kantslitasje (`world/surface-vary.js`, `world/surface-shader.js`):** prosedyral finstruktur som tones inn under 5,5 m, subtilt støv på flater som peker oppover og kantslitasje på utvendige hjørner (styres av *Surface detail*).
  - **Flersprett-AO og temporal akkumulering (`view3d/ao-shader.js`, `view3d/ao-pass.js`, `view3d/film-shader.js`):** Jimenez 2016-polynom som gir fargede kroker i stedet for flat grå skygge, samt IGN + R2-rotasjon per bilde og dybdereprojisert temporal akkumulering med ping-pong-buffere (styres av *Contact shadows*).
  - **Volumetriske solstråler (`view3d/sunbeams-shader.js`, `view3d/sunbeams-pass.js`, `view3d/postfx.js`, `view3d/look.js`):** kvartoppløsnings 24-stegs raymarch mot skjermposisjonen til solen med `cos^6` foroverspredning og bilateral 3×3 telt-oppskalering i sluttpasset (egen bryter: *Volumetric sunbeams*).
  - **Bakte volumetriske skyer (`world/cloud-baker.js`, `world/sky-dome.js`):** renroms Schneider & Vos kumulus-raymarch bakt i 4 striper (uten oppstartsfrys) til et 1024 × 256 panorama med flate skybunner, blomkål-eroderte topper, sølvkant-foroverspredning, klar solskive og sakte vinddrift – faller tilbake til statisk himmel når *Volumetric clouds* er av.
  - **Boksprojiserte sone-refleksjoner (`view3d/zone-probe.js`, `world/gloss.js`, `world/shine.js`, `world/materials.js`):** 128 px `CubeCamera`-probe fanget én gang per sone med Lagarde-boksprojeksjon på blanke fliser og metallrekkverk (egen bryter: *Zone reflections*, av i *Fast*/*Balanced*, på i *High*/*Ultra*).
- **85 unike 3D-romtyper (84 vanlige + sjeldent rom med Den Høye) bak vinduene i betongbyen (`world/city-rooms-data*.js`, `world/city-rooms-tex.js`, `world/city-windows-glsl.js`):**
  - Alle 85 rommene er pakket i én 22 × 85 `DataTexture` (`uRoomTex`) med én felles 6-boksløkke i shaderen (null forgreningstrær, umiddelbar shader-kompilering på Windows/ANGLE). Dekkes over alle vinduer (både rektangulære høyblokker og runde tårn) med boliger, kontorer, institusjoner, verksteder, handel/kultur (radiostudio, bokhandel, apotek, frisør, bakeri, kunstgalleri, hi-fi-rom, badstue, vinkjeller, biljardrom, elektronikkverksted, postrom, rettssal, dansestudio, utstillingsrom, akvarierom), sykehus/industri (sykehusrom, operasjonsrom, røntgen, avhørsrom, sikkerhetssluse, trykkeri, ventilasjonsrom, pumperom, heismaskinrom, batterirom/UPS, kjølerom, snekker-/keramikkverksted, kinomaskinrom, mainframe, kartrom, speilsal, oversvømt rom, tom betonghall) m.m.
  - Lagt til et sjeldent rom (~1,2 % av vinduene) der **Den Høye** står ubevegelig (~2,66 m høy, slank mørk silhuett) vendt mot vinduet i dempet motlys fra en åpen dør bak seg.
- **Betongbyen utvidet med gateplan, landemerker, drivende skyer, lydbilde, vinduhendelser og kikkert i Noclip:**
  - **Nivå 78 — The Crossing med by og kai langs høyre side (`gen/sea.js`, `world/sea-world.js`):** kontinuerlig betongkai langs hele sørsiden (`+z`) av overfarten med tomme busskur, benker og pullerter, og hele den brutalistiske betongbyen som reiser seg rett bak kaien før man går inn på gateplan på nivå 79.
  - **Nivå 79 — Gateplan i betongbyen (`gen/city-street.js`):** detaljert skumringsaveny på `ground = 0` mellom 80–116 m høye betongskiver, overbygde kolonnader, nedsunket torg med mørkt speilbasseng, brutalistisk obelisk, slukkede betonglykter, pullerter, busskur, gresskasser, fotgjengerbro og tre himmelbroer.
  - **Monumentale landemerker i horisonten (`world/flight-city-landmarks.js`):** hyperbolske betong-kjøletårn uten vinduer, tvillingtårn med tunge betongbuer, tom opphøyd viadukt/monorail-bjelke på T-pilarer, og høye radio-/parabolmaster med røde varsellys.
  - **Lavt drivende skydekke / tåkeslør (`world/city-mist.js`):** sakte drivende skyflak mellom tårnene.
  - **Utendørs bylyd (`audio/city-ambience.js`):** hul høydevind, fjern kjøletårn-/ventilasjonsdur (dempet bak vinduer, åpen utendørs) og sjeldne fjerne metallklanger.
  - **Subtile vinduhendelser i naboblokken (`world/city-window-event.js`):** ett enkelt vindu rett overfor kan slukkes idet du ser på det, eller flimre kaldt som en forlatt TV.
  - **Kikkert som standard i Noclip (`view3d/binoculars.js`, `styles/binoculars.css`):** høyreklikk (klikk eller hold) løfter kikkerten og rullehjulet zoomer 2×–12× med tilpasset musefølsomhet.
- **Basketball man kan plukke opp og kaste** (`view3d/ball-carry.js`, `core/hoops.js`): en ny modell («Basket Ball», vvesy,
  CC BY 4.0; `basketball`, `3dmodels/basket_ball/`) med fysikk som lekeballene (`loose`, sprett etter `restitution`). E plukker
  opp den nærmeste ballen, den holdes foran en, og venstre museknapp kaster – hold inne for et hardere kast; E slipper den. Kurvene
  (`hoopstand`, `hoop: true`) har ring, plate og stolpe i fysikken (`hoopShapes`, målt fra modellen), så ballen spretter av
  plata og kan gå ned gjennom ringen – da står det «Swish.». En ball som faller ut over kanten på nivåene i byen, ligger der den
  begynte igjen. Gymsalen på skolen får en ball inntil veggen (ikke på eksamensdagen), og den finnes under Play i objektvelgeren.
  SoftPlay har fått `hold`/`release` (`view3d/softplay.js`), og ballmaterialet lages per sprett (`world/ball-physics.js`).
  Tester: `basketball.test.js`; nettlesersjekken plukker opp og kaster en ball på 56 (`scripts/check-noclip-cablecar.mjs`).
- **Ni nye nivåer i betongbyen i stedet for halvparten av utsiktsnivåene i Noclip (`gen/city-levels.js`):** de ni minst egne
  utsiktsnivåene (33, 38, 44, 56, 75, 77, 91, 93, 95 – gangbro over en sal man ikke kommer ned i) er byttet ut med nivåer med hver
  sin byggeplan, alle i den samme byen; ni utsiktsnivåer står igjen (21, 32, 47, 52, 53, 65, 66, 70, 94).
  - **33 Boligkorridoren** (`gen/city-housing.js`): en lang, lav gang i en boligblokk med dør på dør på begge sider, heiser i en
    hall på tvers – og én dør som står på gløtt, inn til en tom leilighet med balkong mot byen.
  - **38 Modellbyen** (`gen/city-model.js`): en utstillingshall i et nyåpnet, tomt kjøpesenter (`mall:opening`, uten glasskuppel:
    `level.covered`) der den nye bydelen vises som arkitektmodeller på hvite bord – én stor modell midt i salen og fire mindre, med
    ganger imellom. Hvert bord (`citymodel`, `world/props-model-city.js`, 4 × 4 m) er en egen bit av byen i omtrent 1:100: kvartaler
    med fortau, slanke tårn og lave lameller med vindusbånd, gårdsrom med trær, parker, små kjøletårn og gater med midtstriper som
    fortsetter inn i bordet ved siden av. Midt i den store modellen er én tomt tom; tårnet som mangler (`modeltower`) står på
    gulvet ved siden av, og en stol står vendt mot tomta. Lekeromsvarianten «ocean», som lå her, er ikke lenger i Noclip.
  - **44 Undergangen** (`gen/city-underpass.js`): en flislagt fotgjengertunnel under gata med en stengt kiosk; trappene opp til
    gata ender i et låst stålgitter (`stairgate`, `world/props-city.js`), reposene har rekkverk på sidene, og gata har hull over
    trappeløpene (`flight.holes`, `groundRects` i `world/flight-city.js`), så man ser opp trappa til byen.
  - **56 Takbanen** (`gen/city-court.js`): en ballbane med kurver, oppmerking og lysmaster på taket av et tårn, med tre basketballer.
  - **75 Kjøletårnet** (`gen/city-cooling.js`): inne i et av de hyperbolske kjøletårnene – et stillas i ring rundt bassenget,
    damp og et rundt hull mot himmelen; den låste døren og nøkkelen er her. Skallet er ekte geometri i byen
    (`flight.lathes`, `world/flight-city-lathe.js`: et dreid profil med innside og hull der man går inn).
  - **77 Gårdsrommet** (`gen/city-courtyard.js`): en lekeplass på bakken inne i en kvartalsgård med tårnveggene rett opp.
  - **91 Taubanen** (`gen/city-cablecar.js`, `view3d/cable-car.js`): en stasjon i et tårn og en gondol over kløften. Kabinen henger
    ved perrongen bak vernet: E ved kanten tar en inn (man står og kan se seg rundt, `walker.seated`), den går over til den andre
    stasjonen med en i (`walker.carry`: et gulv som beveger seg), og E slipper en ut på perrongen der. Står kabinen ved den andre
    stasjonen, kaller E den hit. Kabinen er modellen «Rusty Cableway wagon» (Sain Zhu, CC BY 4.0; `cablecab`, `3dmodels/cable_car/`,
    glassrutene fjernet så man ser byen, tekstur 2048 fordi man står inne i den); `carriedLevel` gjør løpet gåbart for testene og boten.
  - **93 Lesebroen** (`gen/city-readbridge.js`): en lesesal i en lukket himmelbro mellom to tårn, med reoler, grønne lamper og
    et mørkt parti midt på.
  - **95 Råbygget** (`gen/city-site.js`): en uferdig kontoretasje med bare dekker, søyler og presenninger, en byggekran – og én
    ferdig innredet pult med lampa på.
  - Kjøletårnenes trommel (`addDrum`) er flyttet til `world/flight-city-lathe.js` sammen med skallet. Endringene per nivå som lå
    på 56 og 75 (lysene som følger), er flyttet til 18 og 86 (`gen/noclip-mutations.js`).
  - Tester: `city-levels-new.test.js` (skallet, kabinen og turen, trappene med gitter, modellbyen, låsen på 75) og
    `city-levels.test.js`; nettlesersjekken `scripts/check-noclip-cablecar.mjs` (alle ni tegnes uten feil, turen med taubanen).

### Endret
- **Rekkverkene er runde, blanke rør.** Håndlisten (50 mm), spilene, en ny nedre list og stolpene (med fotplate og kappe) er rør
  med glatte normaler (`world/tubes.js`, `MeshData.smooth()` → attributtet `normal`), og et nytt gjenskinn i flateshaderen speiler
  rommet og armaturene i taket fra det samme lampekartet som glansen i flisene (`world/shine.js`: stål, messing, lakk og lakkert
  tre; temaets `railing.finish`/`barsFinish`). Der vernet svinger rundt et hjørne, møtes listene i hjørnet under én stolpe. Også
  håndlisten på veggen (rør på konsoller) og stigene. Byggede gjenstander kan få samme overflate (`finish` i `parts`,
  `world/props-geo.js`): køsperringene, bagasjetrallene og håndlisten i trapperommene. `toGeometry` er flyttet til
  `world/geometry.js`. `tubes.test.js`.
- **Nytt sluttpass for bildet (grafikkplanen, fase 1).** OutputPass og det gamle FX-passet er erstattet av ett filmpass
  (`view3d/film-shader.js`) som tar scenen fra lineær HDR til skjermen: eksponering, tonekurve, sRGB, fargebehandlingen per
  tema og stemning (samme regning som `core/grades.js`), kromatisk aberrasjon, VHS, vignett og filmkorn. Uten SMAA er alt etter
  bloomen nå ett fullskjermpass i stedet for to; med SMAA deles det i tonekurve → SMAA → resten, som før.
  - **Dithering:** triangulær dithering over ett 8-bitstrinn til slutt, så mørke gradienter, tåke og himmel ikke får bånd.
    Mønsteret står fast per piksel, og kornet følger simuleringstiden, så et bilde på pause er helt stille.
  - **Kornet** og VHS-støyen bruker en heltallshash (PCG) i stedet for `fract(sin(…))`, som gir et gittermønster ved store
    pikselkoordinater på noen skjermkort.
  - **Bloomen** leser null utenfor bildet i stedet for kantpikselen (`view3d/bloom-edge.js`, lapper UnrealBloomPass og feiler
    ved oppstart om three.js endrer skyggeleggeren), så lamper ikke blinker langs skjermkanten.
  - **Tonekurve** (Settings → Atmosphere → Tone curve, `toneCurve`): Neutral er standard og gir samme bilde som før. Film er
    en fargebevarende kurve til A/B-sammenligning (`core/tone-curve.js`): kurven brukes på luminansen, så et svakt, varmt rom
    beholder fargetonen (Neutral gjør det oransjerødt: rødt mot blått går fra 3,3 til 26 i testen), med mykere skulder og en
    mild S-kurve; midtgrått er like lyst i begge. `tone-curve.test.js`.
  - **Faste kamerastillinger:** `scripts/look-shots.mjs` tar de samme bildene av tolv Noclip-steder før og etter en
    grafikkendring (fast tid, uten korn), regner snittforskjellen og lager et kontaktark (`--compare a b`, `--hardware`).
- **Armaturene har form (grafikkplanen, fase 2).** Taklampene lyste like mye i alle retninger, også rett bortover og opp i
  taket de sitter i, så tak og vegger var nesten like lyse som gulvet under lampen. Nå sender hver armatur lyset etter formen
  sin (`world/lamp-lobe.js`, valgt etter temaets `fixture.shape`; `fixture.lobe` overstyrer): en innfelt panelarmatur lyser som
  en flate som vender ned (Lambert), så taket rundt den får bare en liten rest og veggene blir mørkere oppover; skivelampen litt
  mer til siden, plafonden godt til sidene og det bare lysrøret rundt seg. Rett ned gir alle fullt lys, så lysflekken under
  lampen er som før. Lyspanelene i taket (`core/panels.js`) lyser som panelarmaturen. I høye haller, der lyset bakes som en
  søyle (`low`), regnes vinkelen fra den tenkte lampen under søylen og fra selve lampen i taket ved siden av den.
  `lamp-lobe.test.js`.
  - **Myke skyggekanter i lyskartene** (Lighting detail: Detailed): en armatur er en flate, ikke et punkt, så skyggen av en
    veggende eller dørkarm får en halvskygge (`world/soft-shadow.js`). Siktlinjen prøves mot midten og to motsatte hjørner av
    den lysende flaten, og bare der de er uenige også mot de to andre; lyset blir andelen som synes. Lyset i hjørnene (uten
    lyskart) har fortsatt én siktlinje. Lyskartet tar omkring 1,75 ganger så lang tid å regne ut i et rom med
    skyggekastende vegger (i bakgrunnen, bare med Detailed). `soft-shadow.test.js`.
- **Variasjon i flatene (grafikkplanen, fase 3).** Skyggeleggeren for flatene er flyttet til `world/surface-shader.js`, og
  `world/surface-vary.js` legger på (med Surface detail):
  - **Støyfelt i fire skalaer** (ca. 4 m, 1,2 m, 0,4 m og 12 cm) i verdensrom som endrer fargen svakt, og litt mørkere og
    varmere der feltet er lavest (håndtering). Erstatter den gamle summen av noen få sinusbølger, som ga et eggekartong-mønster.
  - **Ujevn glans** på blanke fliser fra det samme feltet.
  - **Brutt gjentakelse** i teksturer helt uten fast struktur (Level 0-teppet, puss, asfalt, maling, snø: `STOCHASTIC`; ikke
    betongen med forskalingsfuger og stagehull, teppefliser eller ribber): et trekantrutenett der hvert hjørne forskyver
    teksturen tilfeldig, blandet mellom de tre nærmeste (Heitz og Neyret 2018, bare forskyvning så retningen står), med
    gradientene fra den uforskjøvne koordinaten så skjøtene ikke får mipmap-linjer. Høydekartet brytes opp likt, så
    relieff og farge følger hverandre.
  - **Glans i streifvinkel på tepper** (luven fanger lyset når man ser langs gulvet).
  `surface-vary.test.js`.
- **Kontaktskygge (grafikkplanen, fase 4; ny innstilling Contact shadows under Lighting & detail, på i alle
  forhåndsvalg unntatt Fast, av med Effects: Reduced).** Myk skygge der gjenstander står på gulvet og der flater møtes,
  regnet fra dybdebufferet hvert bilde (`view3d/ao-pass.js`, `ao-shader.js`): i halv oppløsning, 12 punkter i en skive på
  en halv meter rundt hvert punkt, horisontbasert (cosinus mot normalen fra dybden), dempet med avstanden så forgrunnen ikke
  kaster glorie, og borte etter 30 m. Rotasjonen går i et 4 × 4-gitter som uskarpheten tar nøyaktig, så jevne flater er
  uten støy; sluttpasset skalerer opp med dybden som vekt og ganger skyggen inn i HDR-lyset før eksponeringen. Svak med
  vilje, fordi krokene har bakt skygge fra før. Komponistens buffere har fått dybdetekstur (MSAA løses opp i den).
  `look-shots.mjs` har fått `--ao off` og `--eval`; nettlesersjekken tegner sluttpasset med skyggen med og uten MSAA og
  krever at det ikke gir GL-feil. Tåke per område og at den følger lyset fantes fra før; volumetriske solstråler er ikke
  laget (de trenger et skyggekart for sola, og lysstrålene våre er geometri fra vinduene).
- **Roligere bilde (grafikkplanen, fase 5).**
  - **Spekulær kantutjevning:** speilbildene av lampene i blanke fliser var stiplete fragmenter på avstand. Når flisene
    blir mindre enn noen piksler, tones fugene nå til snittet, og skjevheten per flis blir et bredere, svakere høylys (som
    Toksvig-mips: spredningen i normalene blir ruhet), så speilbildet er en jevn stripe (`world/gloss.js`). Blanke rør og
    rekkverk får ruhet etter hvor mye normalen endrer seg over pikselen (Kaplanyan 2016, Tokuyoshi og Kaplanyan 2021), så
    tynne rør ikke gnistrer (`world/shine.js`).
  - **Moiré-demping:** teksturer med rutenett (takplater, fliser: `GRID` i `world/surface-vary.js`, ellers temaets
    `gloss.grid`) hentes fra en grovere mip når en celle blir mindre enn rundt 5 piksler, fullt ved 3, så rutenettet
    tones til sin jevne tone i stedet for å danne et grovere mønster som kryper (`gridTap`).
  - **TAA (test), nytt valg under Smoothing:** hvert bilde forskyves en brøkdel av en piksel (Halton 2, 3 over 16
    bilder, `core/taa.js`) og blandes inn i en historikk i HDR før bloom og tonekurve (`view3d/taa-pass.js`,
    `taa-shader.js`): historikken hentes der punktet var forrige bilde (dybden og begge kameraene, Catmull-Rom) og
    holdes innenfor en variansboks i YCoCg av de 3 × 3 naboene, så ting som beveger seg av seg selv ikke får spor. Kastes
    ved hopp over 2 m (sløyfene, nye nivåer), ny størrelse og kameraskifte; står alt stille i 16 bilder (pause), fryses
    bildet, så det ikke flimrer. Slår av MSAA. Ikke standard: litt mykere, og ikke vurdert i bevegelse ennå.
  `look-shots.mjs` har fått `--aa` og `--frames`; nettlesersjekken tegner sluttpasset også med TAA.
- **Nettlesersjekken kan kjøres i deler:** `npm run test:browser -- --only graphics,mall` tar grunnsjekkene (oppstart, import,
  lagring, deling, pause) og bare delsjekkene med de navnene (en del av navnet holder, f.eks. `noclip`).

### Rettet
- 44 Undergangen: et halltårn i byen som skulle stå ved siden av gangen, ble en vrengt boks (bunnen over toppen, fordi gata der
  ligger over 0) og fylte tunnelåpningen med brune flater; hallene under bakken får nå ingen tårn (`cityLayout`), og det gjelder
  også 77. Gata dekket trappene opp, sideveggene på reposene var mørke striper, og hallene i endene av tunnelen hadde for lavt tak.
  En test sjekker at ingen av byens bokser er vrengt på noen av nivåene i byen.
- **Nettlesersjekken av The Descent feilet av og til** under full last: den leste høyden der man begynner, før man var satt øverst
  i trappa. Den venter nå litt på plasseringen (`scripts/check-descent-stairs.mjs`).
- **Night Shift falt til om lag 2 bilder/s i vaktrommet:** hver fløy fikk sin egen by rundt seg (`world/city-around.js`), åtte byer på
  1,2 km oppå hverandre med tårn der de andre fløyene står. Gjenstandene i vaktrommet ble aldri ferdig bakt (tidsbudsjettet per bilde
  gikk med), så TV-en på pulten manglet og kamerabildet kom aldri. Fløyene har nå `level.city = false` (`gen/shift.js`); tilbake på
  samme bildefrekvens som før byen kom (nettlesersjekken: 35 bilder/s, alt klart på ti sekunder). Test i `shift.test.js`.
- **Opprydding etter omleggingen av Noclip (håndbygde nivåer, ingen sperrer):**
  - Miniscenene (`gen/noclip-vignettes.js`) havnet midt i de nye brev-scenene og byen – en TV-sirkel i «den samme gangen» (7), et
    klasserom på takparkeringen (22) og på gateplanet (79). Nå bare der de kan stå (`takesVignette`: ikke brev-scenene, byen eller
    mezzaninen; craft-rommene kan ha en). 30 døde oppføringer er tatt ut av planen, og fire er flyttet til vanlige nivåer (11, 24, 28, 61).
  - Nivåmutasjonene (`gen/noclip-mutations.js`) sto for det meste på nivåer som er blitt håndbygde eller mezzaniner, og gjorde ingenting:
    de som har et naturlig nytt hjem er flyttet (monumentalt hotell 16, lavt tak i kjelleren 35, mose i sykehuset 41, stille skole med
    for store pulter 69, gjengrodd kjøpesenter 87), resten er tatt bort.
  - «Bak ryggen»-tingen (`SHIFT_LEVELS`) ble ikke lagt på craft- og bynivåene 23, 51, 73, 85 og 92; nå hoppes bare brev-scenene og nivåer
    som setter sin egen over (`gen/prop-interactions.js`).
  - Prislappen på lampen i møbelbutikken (48) forsvant med sperrene; scenetingen (`gateSpot`) kles nå også uten sperre (`gen/zones.js`).
  - Galleriene (`gen/galleries.js`) ble trukket blant alle nivåene, men bare bygget på de genererte: det sto bare ett igjen. Nå prøver
    alle genererte nivåer som passer (fem gallerier).
- **Byen i horisonten ved flyplassen sto for nær:** horisonten bygger på flyturens by, som nå går 1,2 km ut, mens flyplassen ser byen
  fra 1,1 km – utsiktspunktet havnet inne i byen. Horisonten bruker byen i vanlig størrelse (`CITY.REACH`, `world/skyline.js`).
- **Radiomastene på takene i byen** sto oppi maskinrom og vanntanker; nå bare der midten av taket er ledig, og masten går ned til taket
  (`world/flight-city-landmarks.js`). Varsellysene holdes innenfor den vanlige byen (over 1100 røde lys i flyturens store by, nå om lag 200;
  `world/flight-city.js`).
- **Tåkesløret mellom tårnene** (`world/city-mist.js`) manglet `mvPosition` og kunne ikke klippes som de andre shaderne.
- **Søyleskogen og andre motiver kunne stenge av en del av rommet de sto i** (søylen i den eneste åpningen forbi en krypegang, hotellobbyen):
  `tryChange` (`gen/safe-change.js`) regner nå også gulv inne i rommet som ikke nås lenger.
- **Night Shift:** et punkt i et lite hotellbad fikk ikke kamera (alt minst 4 m unna lå bak døren); i små rom henger kameraet nærmere
  (`SHIFT.CAM_NEAR`, `gen/shift.js`).
- Flyet manglet gruppe og ikon i objektvelgeren (`ui/object-info.js`).
- Testene er fulgt opp etter endringene som var gjort med vilje (ingen sperrer eller lukkede dørblad, færre fysiske hendelser, nivå 79 som
  gateplan, EXIT-skilt bare på genererte nivåer); hele suiten er grønn igjen.
- **Stor z-fighting-opprydding i bybaner, takmaster og dørkarmer:**
  - Automatisk gjennomgang av alle 17 bybaner og flybanen (nivå 39) reduserte koplanare boks-overlapp til **0** ved å fikse overlappende takkapper på tilstøtende haller (`world/flight-city.js`), radiomaster som stakk inn i egen sokkel eller trinntak (`world/flight-city-landmarks.js`), bropilarer/T-søyler/portaler/himmelbro (`gen/city-viaduct.js`), overlappende balkongplater og stillashjørner (`gen/city-gallery.js`, `gen/city-cooling.js`, `gen/city-bridge.js`), betonglykter (`gen/city-street.js`), pergola-bjelker (`gen/city-skywalk.js`), loggia-overligger (`gen/city-housing.js`) og overbygg (`gen/city-model.js`).
  - Fjernet overlapp mellom dørforing og dørstopperlist i alle dørkarmer (`world/doors.js`).
- **Basketball-bæring og kast fikset (`view3d/softplay.js`, `view3d/ball-carry.js`, `view3d/water-play.js`):**
  - `SoftPlay.hold()` vekket ikke en sovende ball i fysikken (`body.wakeUp()` / `allowSleep = false`), så 3D-modellen ble stående frosset på gulvet i stedet for å følge spilleren; i tillegg kjørte `hands.update()` én ramme etter `soft.update()`.
  - Ballen følger nå kameraets både horisontale og vertikale sikt (`yaw` + `pitch`) godt klar av spillerens egen kollisjonskropp (ingen utilsiktet selvkollisjon ved kast), trekkes lett tilbake mens man lader venstre museknapp, og kastet følger sikteretningen (også nedover).
- **Tettet gjennomsiktige fasader og hule etasjer sett fra terrasser (`gen/city-housing.js`, `gen/city-model.js`, `gen/city-readbridge.js`, `world/city-shell.js`):**
  - På nivå 33 (boligkorridoren) var etasjen mellom `y = 0` og `y = 5,8` åpen utenfor korridoren, leiligheten og lobbyen, slik at man fra balkongen så rett ned i det hule tårnet (`towerUnder`) og inn på udekkede grønne yttervegger. La inn tette fasadefyll (`kind = 1`) rundt hele fotavtrykket, loggia-vanger på begge sider av balkongen, plate under balkongen (`slabUnder`) og tette overliggere mellom `LOW` (4,6 m) og overbygget (5,8 m).
  - I `world/city-shell.js` lukkes nå den 0,5 m høye glippen mellom terrasseveggenes topp og betongtakplaten på alle genererte terrassenivåer (`fascias` rundt hver terrasseutskjæring), og 2 cm-sprekken mellom takkappe og overbygg er tettet på nivå 38 og 93.
- **Runde bygninger i betongbyen med ekte 3D-vinduer og fjernet usynlige vegger i byen (`world/basement-city-surfaces.js`, `world/flight-space.js`):**
  - Oppgraderte `cityDrum` fra flate glassbånd til ekte innfelte 3D-vinduer (`cityWindow`) med karmer, rominteriør (gardiner, persienner, skrivebord, lamper), regnstriper under sålbenk og takgesims — samme kvalitet som de rektangulære blokkene.
  - Fikset `corridor(cx, cz)` i `world/flight-space.js` som manglet avgrensning til kartet (`cx >= 0` / `cx < level.w`) og dermed laget to usynlige 11,5 m høye korridorvegger som strakte seg hele veien ut gjennom byen vest og øst for salene.
- **Noclip-opprydding (Fase 1 & 2):**
  - Fjernet patruljerende Den Høye i nivå 34 (`patrol`), fjernet duplikat/overbruk av Den Høye i overlook-banene (L21, L22, L34, L66, L94), endret båtene i L38 og L47 til realistisk bølgestamping (`bob`), og fjernet alle sirkelbaner (`circle`) som klippet gjennom vegger.
  - Fjernet alle tre trappeformede sikksakk-/skråbroer (`zigzag`/`diagbridge` på L17, L73, L84) og slanket `buildOverlook` fra 36 ned til 18 av de sterkeste, mest ulike utsiktshallene.
  - **Ny flymodell på nivå 39 (`models/plane.glb`, `world/flight-world.js`, `core/object-catalog.js`):** erstattet plassholder-mikroflyet med komprimert 3D-modell fra `3dmodels/plane/` (336 KB, med CC-BY-4.0-kreditering til Noah og gjennomsiktig cockpitglass).
  - **Ryddet malplasserte objekter:** fjernet busskur fra takparkeringsplassen (L22) og høybanestasjonen (L34), fjernet utendørs parkeringslykter/bil fra innendørs bagasjehall (L37) og kjellersilo (L75), byttet ut iskremkiosker i engroslager (L51) og skolekantine (L92), og fjernet utendørs steinfontener fra festsalen (L32) og natthotell-kløften (L70).
  - **Ingen krymping i Noclip (`gen/noclip-scale.js`):** tømt `SMALL_LEVELS` så spilleren alltid holder normal høyde (`scale = 1`).
  - **Enklere nivåkort i Noclip (`view3d/noclip.js`, `view3d/hud.js`):** viser kun den stemningsfulle teksten under (uten `LEVEL X – ROMTYPE`-overskriften).
  - **Kinetiske hendelser redusert til 1/3 (`gen/noclip-kinetic.js`):** slanket `KINETIC_PLAN` fra 27 til 9 godt spredte nivåer (L2, L5, L9, L14, L31, L43, L62, L73, L89) og fjernet doble `secondary`-utløsninger.
  - **Polert L22, L34 og L85 (`city-roofdeck.js`, `city-viaduct.js`, `city-skywalk.js`):** lagt til betongbrystninger med siktglugger, hjulstoppere, slukkede betonglykter, takmaskineri, hevet midtrabatt og vaktbod (L22); nedsunkne sporkasser med ekte skinner, sikkerhetskanter, ribbet stasjonstak på T-søyler, kontaktledningsportaler, avgangstavler og himmelbro (L34); samt to-nivås takterrasse med pergola-bjelker, speilbasseng, plantekasser, møterom og sofakrok (L85).
  - **Åpne overganger i Noclip (`noclip-gates.js`, `zone-corridor.js`, `zones.js`):** fjernet alle låste sperredører og lukkede dørblad mellom nivå 1–99 (nivå 100 har fortsatt døren tilbake til butikken).
  - **Skilt og båter (`seam-pieces.js`, `noclip-wayfinding.js`, `overlook-scenes-a/c.js`):** fjernet skilt som hang i løse luften foran døråpninger (`floorsign` i `stairwell`, `coldsign` i `strips`, samt `exitsign` på håndbygde/by-/overlook-baner), fjernet båten på nivå 38 og senket båten på nivå 47 lavere i vannet (`baseY: -0,62`).
  - Erstattet 18 like overlook-baner med 3 nye betongby-nivåer (**L22** takparkeringsplass `city-roofdeck.js`, **L34** høybanestasjon `city-viaduct.js`, **L85** retro-kontor med takterrasse `city-skywalk.js`) og 15 skreddersydde bakkenivå-rom uten bro-over-grop (`noclip-craft.js`, `craft-levels-a/b.js`: intime pustepauser med byvinduer, flerkammer-hotell, gate 14, stengt mattorg, arkadegulv, klostergård, eksamenssal, gjengrodd drivhus m.m.).
- **Nabonivåer og flimrende vegg sett fra vinduer i Noclip (byen rundt):** kledningen rundt naboene hadde hele siden mot rommet åpen under takhøyden (så sideforskyvninger som nivå 6 ved siden av 7 viste nabonivået innenfra og lot øvre vegg henge i lufta), både kledningen og rommets skall ved `x = cut` lå nøyaktig på kanten av shaderens discard-hull (`uHoleLo`/`uHoleHi`), og naboens tårn stakk 4 m inn i rommet og ga z-fighting mot bassengvegger under vann (nivå 11). Kledningen lukkes nå helt fra bunn (`y − 4,05`) til topp unntatt selve skjøtgangen (`gap` i `view3d/zone-city.js`, `world/city-around.js`, `world/flight-city-mesh.js`), tårnene klippes ved skjøten (`span`/`cut`), og discard-hullet trekkes 5 cm inn fra skjøten (`view3d/zone-clip.js`).
- **Knærne på kroppen bøyde seg feil vei** (i speil, gulvspeiling og kamerabilder): fortegnet for låret fram var snudd, så når man
  satt (stolen, leiren, flyet) gikk lårene bakover, på huk pekte knærne bakover, og i gangsteget bøyde kneet seg fram. Nå peker
  lårene fram og leggene bakover (`view3d/player-body.js` POSE). Beina sto heller ikke rett ved rattet på båten (feil leddnavn).
- **Flimring i nesten alle vinduer.** Delene i vinduskarmen gikk inn i hverandre: overliggeren (og bunnstykket i vinduer i flukt
  med veggen) gikk helt ut over sidestykkene, sprossene krysset hverandre, stolpene i butikkvinduene gikk gjennom tverrposten, og
  vinduskarmene til to vinduer side om side overlappet 2 cm. Flatene lå da i samme plan med lyset bakt i hvert sitt hjørne, og
  flimret når man gikk. Nå møtes delene kant i kant (`world/windows.js`), og stolpene i butikkfrontene står oppå bunnlista
  (`world/shopfronts.js`). Skanningen før hoppet over slike par fordi de har samme utseende; `window-frames.test.js` ser etter
  flater oppå hverandre i karmen for vanlige vinduer, sprosser, vinduer i flukt med veggen og butikkvinduer.
- **Flimring (z-fighting) ryddet på alle 100 Noclip-nivåene.** Funnet systematisk med en skanning i nettleseren som samler alle
  trekantene i hvert område, grupperer dem etter plan og ser etter overlapp mellom ulike flater med ulikt utseende (skjulte flater
  inne i vegger, under gulvet og over taket regnes ikke med). Rettet:
  - lyspanelene i taket lå 2 mm under himlingen (`world/panels.js`, polygonOffset);
  - gesimsen og brystningen på tårnfasadene i byen overlappet i hjørnene og mot ekte vegger (`world/props-city.js`);
  - finéren på TV-benken lå rett på skroget: ny `model.json.unfight` skyver det tynneste laget ut (`scripts/model-unfight.mjs`);
    bunnen av bena på innendørsbenken sto i gulvplanet: ny `model.json.sole` fjerner den (`docs/models.md`);
  - skiltflatene på bilvask- og selskapsskiltet, stolpene i køsperringene (to stolper på samme sted), kiosken, sideskinnene i
    svingdøra, messinglisten på projektorbua og de to sceneteppene i overgangen;
  - dørkarmen: overgangene med en scene får ingen karm (`level.noFrame`), og karmen hopper over siden som ville stått inne i en
    vegg på tvers (`world/doors.js`, `doors.test.js`);
  - kanten rundt fontenene, karmene i vinduer i flukt med veggen (nå 3 mm inn i veggen), undersiden av takskjegget på husene i
    landskapet (overlappet gavlen i hjørnene) og forhenget i skurene;
  - de massive brystningene (betongsalene) trekkes 3 mm inn fra kanten og fra veggen de stopper mot (`world/railings.js`);
  - byen: trappetårnet på fasaden sto i samme plan som gangbroen ut fra døren, og takpåbyggene nådde opp i himlingen. Der det
    ikke er plass, står det nå en lav takluke (`rooftop` v = 3, `gen/overlook-city.js`).
  Igjen står lag på rundt 1 mm inne i noen modeller (bokhyllene, iskremdisken) og rulletrappene, som skanningen tar feil av (trinnene
    flyttes i shaderen). Endeflatene der overgangsscenene møter skjøten ligger ved klippeplanet og synes ikke.

### Fjernet
- **Daily level er tatt ut for nå.** Uten en felles poengliste ble «samme nivå for alle» ikke synlig, og modusen lå tett opp
  til kassettjakten. Borte fra hovedmenyen, editorens Play-meny og den gamle forsiden; `gen/daily.js`, `view3d/daily.js`,
  `ui/daily-dialog.js`, `scripts/check-daily.mjs` og testene er slettet, og oversettelsene som bare Daily brukte. `app/#daily`
  gir vanlig oppstart. Rekordene i `liminal.daily.v1` (`daily.json` i programmet) får ligge og flyttes fortsatt med, om den kommer
  tilbake. `formatTime` er flyttet til `core/format-time.js`.

### Lagt til
- **Byen utenfor vinduene.** Et rom med vinduer i ytterveggen er nå én etasje i et tårn i betongbyen fra flyturen (Noclip 39), i
  alle temaer og moduser, også rom fra editoren (`world/city-around.js`, ren, og `world/city-around-world.js`). Byen er den ekte
  geometrien fra flyturen (`createFlightCity`), med egen dis (`CITY_OWN_HAZE` i `world/flight-city-light.js`), egen
  himmelkuppel etter tiden på døgnet og eksponering etter temaet; vinduene er ekte glass (`cityGlassMaterial` i
  `world/world-materials.js`) i stedet for den tegnede utsikten. Tårnet under rommet går ned til gatene uten tak (det ville dekket
  bunnen av bassengene). Unntak: flyplassen (byen i horisonten, se under), butikken (boliggaten), fjellutsikten, byutsiktene som
  allerede er byen (betongsalene, kjelleren, glassbroen) og nivåene i selve byen. Engen (og parkeringsplassen ute) har byen som en
  ruvende ring 130 m utenfor gjerdet, i den samme disen som åsene. `level.city = false` slår den av,
  `level.city = { seed }` flytter rommet til et annet sted i byen. I Noclip står alle områdene i den samme byen, på rad slik de
  henger sammen (`view3d/zone-city.js`, `origin` i `cityLayout`), med et tårn under hver nabo, så husene er de samme på begge
  sider av skjøten. Koster 0–5 ms per bilde på et vanlig skjermkort (fra en terrasse, der byen fyller bildet, opp mot 17 ms).
- **Naboene i byen (Noclip).** Fra vinduene så man inn i nabonivåene gjennom ytterveggene (de tegnes bare innenfra), og husene
  i byen kunne stå midt i et nabonivå som ble laget etter at byen var bygget. Nå kles naboene inn som betongbygg opp til taket,
  åpne mot nivået man står i (`clad` i `world/city-around.js`, `view3d/zone-city.js`), nivåene hentes to områder fram, og
  byen bygges på nytt når en nabo kommer til (`refreshCities`, `world.setCityAround`). Byen står også rundt nivåer som bare har
  en terrasse (`looksOut`; før måtte det være et vindu i ytterveggen, så supermarkedet på nivå 3 hadde ingen by). Byttet av område
  er flyttet til `view3d/zone-shift.js`.
- **Nivåets egen utside i byen.** Fra et vindu så man langs fasaden og inn i andre deler av det samme nivået (en fløy, gangen ut)
  og videre til nivået ved siden av, fordi kanten av nivået ikke hadde noen utside. Nå står det en betongfasade langs kanten av
  kartet og et tak over nivået (`world/city-shell.js`, ren; tegnes med byens fasade). Flatene vender ut, så innenfra synes de
  aldri, heller ikke gjennom vinduene; terrassene og gangen ut av kartet er åpne. Kledningen rundt en nabo er lukket over taket
  på rommet (`box.above`), hullet i byen gjelder bare den delen naboen tegner selv, og kledningen går opp over bakkene, hustakene
  og tingene i et landskap (`zoneRoof`; engen på nivå 12 stakk opp over den sett fra nivå 11). Vinduene ut mot en terrasse har
  lysningen gjennom hele veggen og glasset sett fra terrassen (`through` i `core/windows.js`; før var det gjennomsiktig under
  vinduet på nivå 3). Tester: `test/city-shell.test.js`, `test/terraces.test.js`.
- **Åsen foran byen på engen.** Åsene utenfor engen går over i en ås som reiser seg før byen og faller bratt ned bak
  (`BRINK` i `world/outdoor-ground.js`), så tårnene står bak kammen og ikke i gresset.
- **Gatene i byen.** Byen er brutalistisk og tom: kjørebane med kantstein, midtlinje, stopplinje og fotgjengeroverganger, fortau
  og plasser av store betongheller med litt slitt gress, firkantede lyktestolper av betong med et flatt hode ut over kjørebanen
  (slukket) og trær i betongkasser (`world/city-streets.js`, ren; geometrien i byens egen flate, `world/city-street-mesh.js` og
  `world/city-street-glsl.js`). Første etasje er trukket inn bak søyler under en tung bjelke, med mørkt glass. Byggene står nå
  alltid bak fortauet (`cityLayout` krymper tomtene), og gatene ligger der byggene står også når nivået står et annet sted i byen
  (før gikk gatene rett gjennom husene i rom utenfor flyturen). Om natta er bare et vindu her og der tent (`CITY_DUSK.lit` 0,07
  i stedet for 0,34), og de svake gatelysene er borte. Tester: `test/city-streets.test.js`.
- **Terrasser ut i byen.** Omtrent hvert andre genererte nivå (ikke Level 0, flyplassen og kjelleren) får en terrasse langs
  ytterveggen i nord eller sør (`gen/terraces.js`): de ytterste radene av et rom blir fliser under åpen himmel med vern mot kanten,
  og en ny vegg med vinduer og en åpning skiller den fra rommet. Endringen angres om noe man nådde, blir stengt inne. Rutene under
  åpen himmel (`core/sky-cells.js`) var bare i flyturen; nå er de merket i taket (`OPEN`, over `HEIGHT_MAX`) i alle nivåer:
  veggene står opp til taket på bygget (`openRoof`), dagslyset (`flightDaylight`) og veggtoppene (`world/caps.js`) følger med,
  vernet mot kanten er en regel i `core/railings.js`, og vinduene i veggen mot terrassen vender inn i rommet (`core/windows.js`).
  Tester: `test/terraces.test.js`; bilder fra terrassene i `scripts/check-city-around.mjs`. Tester: `test/city-around.test.js`,
  `scripts/check-city-around.mjs` og `scripts/check-noclip-city.mjs` (bilder i `node_modules/.cache/`).
- **Betongbyen i horisonten.** Byen fra flyturen (Noclip 39) står nå rundt 1,1 km borte bak rullebanen i flyplassens vinduer, og kan
  legges bak andre temaers utsikt med `level.skyline` (`world/skyline.js`, `docs/windows.md`). Omrisset regnes ut fra selve
  `cityLayout`, så muren og de røde varsellysene på takene står der de står når man flyr; den ligger i en fast retning i verden
  (ut fra veggen med flest vinduer om ikke annet er gitt), så bare vinduene som vender dit viser den. Den forandrer seg litt fra
  rom til rom (`seed`: tomter litt høyere/lavere eller borte, sett fra en annen side), har egen dis som ligger tettest i gatene,
  og tente vinduer og blinkende røde lys om kvelden og natta (`world/skyline-glsl.js`, `world/skyline-material.js`).
  Mot byen står bare første rad av temaets bygg i utsikten, så horisonten er åpen der. Tester: `test/skyline.test.js` og
  `scripts/check-skyline.mjs` (bilder i `node_modules/.cache/`).
- **Ekte modeller i stedet for byggede gjenstander** (CC BY 4.0, Sketchfab; kreditert på About-siden):
  - **Dørene** er modeller etter temaet: stålplatedør (parkering, kjeller, sykehus m.fl.), glatt dør i hvitt, krem eller finér,
    speildør i hvitt eller mørkt tre (hotellet) og en hvit ytterdør i landskapet (`core/door-models.js`, `world/door-models.js`).
    Gjelder også dørene til ingensteds, sperredørene og gjenstanden «Door in wall», i alle moduser og i editoren.
  - **Gatelyset** i parkeringshuset og byen (`street_light`; bare stolpen stenger), **busskuret**, **bilene under presenning**
    (tre farger), **stakittgjerdet** i landskapet (gjerdene møtes i hjørnene), **gamle radioen**, **nøkkelen** og
    **hermetikkboksen** (med egen etikett).
  - Nye gjenstander: en **gammel T-banevogn** (står av og til ved perrongen i stedet for den nye), en **avgangstavle** på veggen på
    flyplassen, med tre søyler avganger malt inn (nesten alle forsinket; nederst står det som ikke helt stemmer,
    `scripts/departures-art.mjs`) og en **metalldetektor** (kjelleren).
  - **Overgangene:** vogna man går gjennom fra nivå 9 til 10 er et ekte T-baneinteriør (kortet og smalnet til 6 × 3 m, setene stenger
    som usynlige sperrer, `hidden`; takhøyden i gangen er 3 m), og sikkerhetskontrollen fra 24 til 25 har en ekte
    metalldetektorportal og et røntgenbånd, klippet ut av én flyplasscene.
  - Nye valg i modellbyggingen: `rotate`, `clip`, `squash`, `reshade`, `gray`, `art`, `split` med egne valg og katalogens `tints`
    (`docs/model-options.md`, skilt ut av `docs/models.md`).
    `world/model-load.js` og `world/object-material.js` er skilt ut av `world/objects.js`. `found-models.test.js`.
- **Overganger med en scene i Noclip** (`gen/seam-pieces.js`, plan i `gen/seam-kinds.js` `PIECE_AT`, gjenstandene i
  `core/object-catalog-seam.js` og `world/props-seam-a/b/c.js`, det som beveger seg i `view3d/seam-pieces.js` og `view3d/seam-lift.js`,
  lydene i `audio/seam-sounds.js`). Ti overganger har en fast scene, bygget likt i begge områdene ved skjøten:
  - 9 → 10: gjennom en parkert T-banevogn, med signal når man går inn og lyset fra et tog som passerer ute i tunnelen.
  - 24 → 25: sikkerhetskontroll med røntgenbånd og en metalldetektor som lyser grønt når man går gjennom.
  - 27 → 28: bak et sceneteppe som går fra hverandre, ut på en scene i spotlys. Et spøkelseslys står bak, og én person klapper i salen.
  - 34 → 35: plaststrimler inn til et kjølerom; de dyttes til side og svinger etter.
  - 40 → 41: speil på begge veggene; det siste viser gangen, men ikke deg.
  - 44 → 45: svingdør av glass som går rundt med en.
  - 47 → 48: inn og ut av en fotoautomat som teller ned og tar fire bilder.
  - 50 → 51: forbi en kasse med rullebånd; skanneren piper.
  - 56 → 57: en heiskabin: døra lukkes, den surrer, tallet tikker, det plinger, og døra ut går opp.
  - 63 → 64: under en halvåpen rulleport (krype, C).
  - Trappene mellom nivåene: to rekker er rulletrapper med tomme, opplyste plakatrammer; de andre er trapperom med etasjeskilt
    som teller feil (3, 4, 4, 4, 5) og håndlister.
  - Nye flagg: `shell` i katalogen (kledning uten kollisjon og kontaktskygge), `o.moves` (holdes utenfor samlet tegning, så den kan
    animeres), `glass` i byggede deler (gjennomsiktig, `world/objects.js`), og `mirror`/`noSelf` for speil (`world/mirrors.js`, som nå
    også hopper over speil som er klippet bort i nabo-området). Brevet henger forbi scenen (kolonne 7). Gjenstandene ligger under
    Transitions i objektvelgeren.
  - Testturens hopp (PageDown/PageUp, `jump`) er flyttet fra `view3d/noclip.js` til `view3d/noclip-jump.js`, og testturer viser ikke
    lenger «You still have the camping kit from the store» ved hvert nivå.
- **Campingsettet og leiren i Noclip** (`view3d/noclip-camp.js`, `view3d/camp-rest.js`, ren logikk i `core/camp.js` og
  `gen/camp-site.js`):
  - En ryggsekk med telt, gasslykt og luftmadrass står lent mot firkanten i lageret, så man ikke kommer gjennom
    uten å ta den (E). Mens man bærer den, henger sekken på ryggen til kroppen (`view3d/player-body.js`, festet til brystet), så den synes i speil og gulvspeiling.
  - Man blir trøtt etter 20 minutter i Noclip (tid sittende ved lykta teller mindre): først tunge øyne, så trøtt (saktere,
    øynene glipper) og utslitt (enda saktere, lengre blunk og en påminnelse). F8 hopper til neste trinn for testing.
  - Trøtt kan man slå leir (E, «make camp here») på et ledig gulv nær seg (lykta innen 4 m, helst foran og på samme gulv, i samme rom: aldri bak en dør) som ikke
    stenger noe inne. Et stiplet omriss på gulvet viser hvor leiren kommer (`view3d/camp-ghost.js`), og der den ikke får plass,
    står grunnen nederst på skjermen hele tiden (for trangt, for lavt, for mye i veien, ujevnt gulv, ville stengt veien:
    `campSearch` i `gen/camp-site.js`, `view3d/camp-spot.js`). Leiren: kuppeltelt,
    campinglykt, luftmadrass (med pute) og sekken – modeller fra Sketchfab (CC BY 4.0). Området bygges på nytt med leiren (`replaceZone`, også når
    det bygges igjen senere: `makeZone({ camp })`). Fyrstikken strykes, lykta suser opp, og et øyeblikk etter slukkes alt lys i rommet
    (lampene, også de som blinker, ting som lyser, lyspaneler og LED): bare lykta lyser, varmt hvitt med en glød i glødenettet
    (`world/lantern-glow.js`) og et svakt sus.
  - Ved lykta kan man sette seg (der slukker og tenner E den; slukket kommer lampene tilbake), legge seg på madrassen og sove
    (øynene lukkes, natt, morgen: lykta har gått ut og lampene er tilbake). Leiren pakkes med E på sekken eller teltet og blir
    med videre. Lar man leiren stå og blir trøtt et annet sted, kan man legge seg rett på
    gulvet (E): man sover, men er trøtt igjen etter åtte minutter (`CAMP.ROUGH`). Hvor leiren står og hvor lenge man har vært våken, lagres med turen.
  - Satte man seg eller la seg ned mens man var på huk (C), havnet blikket under gulvet. Sitter man (`walker.seated`: leiren,
    Pool Day, Night Shift), er man nå aldri på huk, og C gjør ingenting før man har reist seg.
  - Nye gjenstander i objektvelgeren under Camping: `campkit` (sekken), `tent`, `camplight`, `campmat` (modeller) og `campillow`
    (bygget) i `core/object-catalog-camp.js`. Bålet, asken og vedstabelen fra før er byttet ut (`RETIRED`).
  - Lyktas lys er en blinkekanal med egen farge: `uWarm`/`uFireColor` i alle flateshaderne (`world/fire-tint.js`), og
    `world.flickerOverride` styrer de slukkede lampene og lykta bare i den verdenen leiren står i (også i tåken,
    `fog-light.js`). Alt som lyser i leirrommet bakes i egen kanal (`level.camp`, `campOff` i `world/lighting.js`).
- **Sju nye håndbygde steder i Noclip** på nivåene som før var helt genererte (4–8, 19 og 26), hvert i sin setting og med
  sperre (`SCENE_LAYOUTS` i `gen/noclip-scenes.js`, `GATE_LEVELS`, nye ting i `gen/gate-items.js`):
  - 4 vaskehallen (`gen/scene-carwash.js`): parkeringshus i to halvplan med ramper og kjørepiler, en bilvask i blått lys med
    børster, spyleportal og en bil halvveis inne, venterom bak glass og betalingsbu; kortautomaten («PROGRAM 4 – COMPLETE»).
  - 5 selskapsrommene (`gen/scene-party.js`): lekeland med seks bursdagsrom dekket på og reservert for «tomorrow», girlandere,
    ballonger, ballbinge og resepsjon; kakeesken i det siste rommet («SEE YOU TOMORROW»).
  - 6 nedtellingen (`gen/scene-countdown.js`): rom som krymper for hvert krittall S-40 → S-35 (nye `CHALK` 24–27; `STORY[5]` er
    borte), til et rom man må bøye seg i, og bak en gløtt dør den største salen, søyler i tåke.
  - 7 den samme gangen (`gen/scene-corridor.js`): fire like ganger (tre brede, åtte lange, to lys, samme klokke) mellom
    kontorlandskap, pauserom, arkiv, serverrom og et rom under oppussing; i den siste står en stol og venter.
  - 8 sengebutikken (`gen/scene-beds.js`): stengt kjøpesenter med rullegitre og gårdsplass under kuppelen, og én åpen
    butikk med rader av senger i sollys; vekkerklokka (hendelsen `dim`) og skoene ved sengen som er sovet i (`STORY[7]` er borte).
  - 19 passasjen (`gen/scene-passage.js`): lang handlegate i gyllent lys med buer, kuppel og fontene, trær, benker og en is-kiosk.
    Lampene følger etter (følgelyset fra `gen/noclip-mutations.js`, satt i scenen siden scenene ikke får mutasjoner), og står man
    stille, blafrer båndet bak en opp og legger seg igjen, som i brevet (`level.lightsBreathe`, ren logikk i `world/follow-breath.js`,
    brukt av `view3d/noclip-sense.js`).
  - 26 badelandet (`gen/scene-waterpark.js`): lagune med strand, øy og bro, en foss, fjellblokker, livredderstol, varme fliser,
    og høyttaleren på en stang i vannet som mikrofonen i livredderbua gjør stille (`hush`).
  - Brevene til 4, 5 og 6 nevner nå vaskehallen, selskapsrommene og rommene som krymper (`gen/letters-text-1.js`).
  - Nye bygde gjenstander (`core/object-catalog-places.js`, gruppen «Car wash, party & water park»): vaskebørste, spyleportal,
    gulvpil, vaskeskilt, bom, ballonger, girlander, festdekking, kakeeske, selskapsskilt, rullegitter med butikkskilt, sengeskilt,
    serverrack, livredderstol, høyttalerstang, mikrofon, fjellblokk (på land og i vann) og foss (`world/props-carwash.js`,
    `props-party.js`, `props-shopfront.js`, `props-waterpark.js`, `props-waterfall.js`). Hjelperne `fit` og `slab` i `gen/scene-kit.js`.
  - Tester: `test/noclip-scenes-places.test.js`.
- **Betongbyen i Noclip 39 og 79** (`gen/overlook-scenes-city.js`, ren byggehjelp i `gen/overlook-city.js`): bybroene går nå gjennom
  en dyp kløft av brutalistiske høyblokker i stedet for mørke vegger helt opp. Tårnene er hevede blokker med fasader på alle sider
  (`towerface`: loggiabalkonger, hullvinduer med gesimser eller mørke brystninger med finner; trappekjerne med glassblokker, inngang
  med baldakin og lampe nederst, tilbaketrukket toppetasje), noen vinduer tent i varme og kalde farger, og tekniske påbygg på takene
  (`rooftop`: maskinrom, vanntank på bein, antennemast, alle med rødt varsellys). Fasader står også på hallens ytterlinje, så kløften
  fortsetter inn i disen. Gangbroer (dekker) går mellom tårnene høyt over gatene, takene har ingen rekkverk (`level.openEdges`), og
  nede i bunnen står biler, gatelys og leskur; på 39 er sørgatene oversvømt med kaier, og ett lavt tak er parkeringsplass.
  Midt på broen fører en trapp opp til en utkikksplattform (39: belvedere med benk og lykt, 79: bastion med et tent skrivebord på
  taket nedenfor). Fasader og tak har betongtekstur med meterskala (`world/props-city.js`, `metreUV`).
  - `core/railings.js`: `openEdges` virker også i rom uten sklier.
  - Tester: `overlook-city.test.js` (plattformen nås, takhøyde nede, fasadene passer, ingen rekkverk på takene, klaring under
    gangbroene); `galleries.test.js` hopper over utsiktsnivåene.
- **Elleve nye nivåer bygget for hånd i Noclip** rundt brevet på nivået, hvert i sitt tema (`gen/scene-coats.js`,
  `scene-early.js`, `scene-middle.js`, `scene-deep.js`, `scene-end.js`; `SCENE_LAYOUTS` i `gen/noclip-scenes.js`):
  - **2 – det samme rommet:** seks rom på rad, dør i dør, med bord, lampe, stol, klokke og plante på samme plass, men som kontor,
    klasserom, stue, bibliotek, legekontor og til slutt en butikk der kassen er sperretingen.
  - **9 – sangen:** arkadehall der en sang går og går; boomboksen bak døren til personalrommet slår den av, og takt etter stopper
    den bak veggene også (hendelsen `hush` i `view3d/noclip-gate.js`, lydsted med `hush`).
  - **29 – klokkene:** skolegang med klasserom der klokkene viser PC-ens tid (`schoolclock`, `live` i katalogen,
    `world/live-clocks.js`; levende klokker holdes utenfor samlet tegning).
  - **30 – isen:** lesesal under vann med en gangbro ut til et bord og en lampe. **45 – vakten:** hotellgang der den høye står mellom
    to dører; radioen i lobbyen. **48 – utstillingen:** butikken fra nivå 100 bak en glassvegg i et stengt kjøpesenter
    (dataene flyttet til `gen/store-showroom.js`). **64 – skuffen:** kjeller med en veggskuff som knirker akkurat riktig.
  - **74 – lakenene:** varmt, mørkt basseng fullt av møbler under laken (`sheet*`, `world/props-scenes.js`). **76 – klokka:**
    T-banestasjon med billettluke, ringeklokke og en fersken-boks; ringer man, svarer en klokke langt borte. **89 – ikke ennå:**
    sykehusgang om natten som ender i den grå døren med skyvestang, som ikke åpner seg. **99 – lampene:** lager om natten med
    tente lamper langs midtgangen.
  - Alle scenenivåene har sperre (40 nivåer nå, `GATE_LEVELS`); nye sperreting for 2, 9, 64, 74, 76 og 89. Scenene får ikke
    mørke, oversvømmelse eller forandringer fra `noclip-ambience.js`. Miniscener og ting bak ryggen som sto der, er flyttet
    (`noclip-vignettes.js`, `prop-interactions.js`, som nå prøver flere ruter), spesialrommene er planlagt på nytt, og
    kontorets `open` står på 85. `placeStory` legger ikke en brev-ting som scenen alt har. Tester: `noclip-scenes-more.test.js`;
    bilder i `check-noclip-scenes.mjs` (`SCENES=29,45` kjører bare de).
- **Batterimåler i The Descent** (`view3d/battery-gauge.js`, `batteryGauge` i `gen/descent.js`, `styles/hud-battery.css`):
  batteriet i lykten står nå alltid nede til venstre mens man går – fem streker, prosent og en ring som lyser når lykten er på.
  Den blir gul under 30 %, rød og blinkende under 15 %, og blinker opp når man finner et batteri. Før sto prosenten bare i
  gålinjen, som bare vises på pause.
- **Trapper ned i The Descent** (`gen/descent-stairs.js`, `view3d/descent-stairs.js`): forsøket kjennes nå som én lang vei nedover.
  - Hvert nivå begynner øverst i en trapp man nettopp har gått ned: den kommer ned fra en mørk sjakt i taket, og blikket er ned
    trappen (`arrivalStair`, nær startpunktet, minst 6 m fra utgangene; får den ikke plass, er starten som før).
  - Utgangene er trappeoppganger ned: en ståldør med en smal betongtrapp bak som forsvinner ned i mørket. Døren
    (`view3d/descent-door.js`) er en malt branndør med smalt vindu med trådglass, skyvestang og sparkeplate, i en stålkarm, og på
    veggen ved siden av henger et skilt med nivået trappen fører til («B2») – på den siden av døren der det er åpent foran veggen. Den er låst til kassettene
    er funnet; med E svinger døren opp, man føres gjennom og et stykke ned trappen mens bildet blir svart, og neste nivå begynner
    øverst i trappen ned fra taket. De vanlige dørene til ingensteds er av i The Descent (`walk.exitsOff`).
  - Trappen bak døren ligger inne i veggen (`level.openBacks` fjerner veggen bak døråpningen i `world/surfaces.js`, `level.ownLeaves`
    lar `world/doors.js` hoppe over bladet). En utgang i en tynn innervegg, der trappen ville stukket inn i rommet bak, flyttes dit
    den får plass (`wellFits`).
  - Nivåene i The Descent har én etasje (`nextLevel` med `floors: false`): sjakten over trappen ville ellers løftet etasjene over.
  - Man er under jorden: ingen vinduer og ingen glasskuppel over atriet (`underground` i `gen/descent.js`).
  - Tester: `descent-stairs.test.js`; nettlesersjekk `scripts/check-descent-stairs.mjs` (starten i trappen, låst dør, E tar deg ned,
    nivå 2 begynner i en ny trapp).
- **Nightmare i Noclip** (`gen/noclip.js` `NOCLIP_NIGHTMARE`, `noclipLook`; `view3d/nightmare.js` `wakeAtWayIn`): et femte valg på
  Noclip-siden. Nivåene er de samme som i Uncanny, men fra nivå 21 – der brevene forteller om strømbruddene og skikkelsen – jakter
  skikkelsen deg når lyset går og i de mørke delene, i stedet for å holde seg unna. Tar den deg, våkner du ved inngangen til nivået
  («YOU WOKE UP»); turen og rekorden er som før. Strømbruddene kommer sjeldnere enn i Nightmare ellers (hvert ett–to minutter, 12–18 s),
  for nivåene er lange. Teksten på siden er oversatt. Nettlesersjekk: `scripts/check-noclip-nightmare.mjs` (nivå 73: skikkelsen tar
  deg i mørket, og du våkner ved inngangen til samme nivå).
- **Fysiske hendelser i Noclip** (`gen/noclip-kinetic.js`, `view3d/noclip-kinetic.js`): på nivå 2–10 og spredt videre (14–94)
  rører løse ting seg av seg selv når man går forbi – en stol som triller bort, en kopp som velter, baller som triller ut mot deg,
  et brak rundt hjørnet, et rykk med et kort strømdypp – og på nivå 2–4 en lyd langt borte tidlig i nivået. Av i stemningen Normal.
  - Tingene legges ut langs veien man går (`gen/noclip-kinetic-place.js`, `o.kinetic`): en passende løs ting står 4–12 ruter foran
    stedet hendelsen utløses, litt til siden for veien (ellers merkes en som alt står der), så alle opplever det samme. Uten dette
    sto tingene for langt unna (10–13 m) eller ikke i nærheten, og på nivå 3, 9, 21 og 23 skjedde ingenting. En ting legges
    bare der den faktisk ses fra veien (`kineticView`, med fri sikt): før havnet de bak en vegg i rommet ved siden av eller der
    veien svingte, så man gikk rett forbi (nivå 55). Braket rundt hjørnet får tingene sine utenfor synet, og det man ser, brukes
    ikke til braket før man har gått forbi. Nivå 23 (en åpen hall uten noe å gjemme et brak bak) får en ting som velter i stedet,
    og nivå 27 er tatt ut (hovedveien går gjennom ballbingen). Lampene på nivå 2 og 21 har en papirkurv og en lesesalsstol i reserve.
  - Det man skal se, velges 3–9 m unna og midt i synsfeltet; først bare de utlagte tingene, og en hvilken som helst passende ting
    om man har gått en annen vei.
  - En stol som kastes i en smal gang, skytes bortover gangen: på tvers smalt den i veggen og ble liggende en halv meter unna.
  - En stol på hjul eller en tralle glir oppreist 1–1,5 m (`world/soft-glide.js`, `SoftPhysics.glide`): med et støt sto den nesten
    stille eller veltet. Støt og glid er flyttet ut av `world/softphysics.js` (`Pushes`).
  - Hendelsene spurte etter fysikken på `walk.soft`, som ikke finnes (den er `walk.play.soft`): ingen ting rørte seg, bare lydene
    spilte. Nettlesersjekken `scripts/check-noclip-kinetic.mjs` går nå gjennom nivå 8 og ser at stolene ruller av seg selv.
- Klargjøring for Steam-utgivelse:
  - **Filbasert lagring for Steam Auto-Cloud** (`desktop/save-store.mjs`, `desktop/preload.cjs`, `desktop/main.mjs`, `src/core/storage.js`):
    rom, utkast, innstillinger, fremgang, Daily, rekorder/prestasjoner/Pool Day, krittspor og Noclip-fotografier lagres nå som egne
    JSON-filer i `saves/` i programmets brukermappe (atomisk skriving `.tmp` → rename). Eksisterende data i `localStorage` flyttes
    automatisk over første gang programmet startes (`migrateLegacyStorage`), og `npm run desktop:check` verifiserer nå også filskriving
    til disk.
  - **Valgfri Steamworks-bro for prestasjoner** (`desktop/steam.mjs`, `src/view3d/achievements.js`): alle 28 prestasjoner sendes via
    `liminalDesktop.unlockAchievement` til hovedprosessen og ettersynkroniseres fra `saves/runs.json` ved oppstart når `steamworks.js`
    er installert; helt stille ellers.
  - Oppdatert Steam-butikktekst, Auto-Cloud-oppsett og komplett tabell over de 28 prestasjonene i `docs/steam-store.md` og `docs/desktop.md`.
- Spillpolering i innstillinger, kontroller og hovedmeny:
  - **Grafikk-forhåndsvalg** (`GRAPHICS_PRESETS` i `core/graphics.js`, øverst i Settings): *Fast*, *Balanced*, *High* og *Ultra* (samt *Custom* ved egne endringer).
  - **Separat musikkvolum** (`settings.musicVolume`, arver eldre `volume` ved første innlasting) ved siden av lydvolumet (`Sound volume`).
  - **Invert Y-axis** (`settings.invertY` i `view3d/walker.js`), **Toggle run** (`settings.toggleRun` i `view3d/input.js`, Shift slår løping av/på) og **Crosshair dot** (`settings.crosshair`: *When aiming at something*, *Always on*, *Off* i `view3d/hud.js`).
  - **Achievements** rett fra hovedmenyen (`src/app/start-menu.js`, med antall låst opp) og View-menyen i editoren (`src/app/menu-config.js`), så både Noclip- og Pool Day-prestasjonene er lette å finne.
  - **Håndkontroll / Steam Deck-støtte** (`core/gamepad.js`, `view3d/gamepad-loop.js`, `view3d/input.js`): full støtte via W3C Gamepad API for gåmodus (venstre/høyre stikke med dødsone og responskurve, L3/LT løping, A hopp, X bruk/dører/gjenstander, B kryping/slipp båt, Y lommelykt, RT kritt/dugg, LB/RB kart/drift/foto, Start pause), Night Shift (skjerm, kameraer og lyd) og alle menyer/modaler (D-pad/stikke, glidebrytere og nedtrekkslister i Settings, A velg, B tilbake). Kontrolleroversikt lagt inn i Help → Keyboard & controller (`ui/dialogs.js`).
  - **Flere språk** (`core/i18n.js`, `core/lang/{de,fr,es,pt-br}.js`, `gen/letters-lang/{index,de,fr,es,pt-br}.js`, `ui/translate-dom.js`, `settings.language`): språkvelger øverst i Settings for **engelsk, tysk, fransk, spansk og brasiliansk portugisisk** (byttes direkte uten omstart; inkluderer hovedmeny, lysfølsomhetsadvarsel, spillmoduser, stemninger, innstillinger, pausemeny/HUD, toppmeny, alle 28 prestasjoner, samt alle 100 brevene til Ellis, blyantsvarene og slutteksten i Noclip; `@fontsource/vt323/latin-ext-400.css` pakkes med for spesialtegn).
- Mer å gjøre og oppdage i Pool Day:
  - Sett deg (E ved en solseng, lenestol eller benk, `view3d/pool-rest.js`): blikket senkes, hint og valg tones bort (`.hud.resting`), og
    klokka går fire ganger så fort mens man sitter (når den går som vanlig). Gå, hopp eller E for å reise seg. `walker.seatDrop` senker
    øynene; man holdes på setet hver ramme, og den som sitter (`walker.seated`: stolen, roret, Night Shift), flyttes ikke av
    kollisjonen – ellers ble man dyttet ut av stolen og tilbake hver ramme, og fottrinnene ble et sus.
  - Dugg på glasset (`view3d/pool-fog.js`): om kvelden og natten, og når det snør, dugger vinduene mot nord og øst i et belte nederst og
    ut mot kantene. Hold R mot ruta (nær nok), så tegner du med fingeren; streken tørker bort duggen, og den dugger sakte igjen (et
    duggmønster minus en maske som blekner). Krittet tegner aldri på vinduer, så R gjør dette der. Står man ved en dugget rute, sier hintet
    «Hold R – draw in the fog» (`PoolFog.prompt`). Duggfjerneren (Defogger) på kontrollbordet tar duggen bort (fort), og den kommer sakte
    tilbake når den slås av; bordet har nå 6 × 2 ruter (`DESK.COLS`), den siste uten skjerm.
  - Peisen brenner ned (`core/pool-fire.js`): en kubbe brenner i fem minutter, så glør den, så er den slukket. Vedkurven ved ovnen
    (`logbasket`, bygget i `world/props-poolday-lounge.js`) legger på en kubbe med E; flere kubber brenner lenger.
  - Seks gjemte ender i egne farger rundt i hallen (`core/pool-hidden.js`): bak palmen, oppå vedovnen, under en benk, bak planten på
    terrassen, ved trappen og på sidebordet. E plukker en opp, og den settes på benken under tavla; tavla viser hvor mange, setningen når
    man går ut forteller om det, og alle seks gir prestasjonen Hide and seek.
  - Lekebåten: ender man dytter inn i sklien eller på båndet med båten tett bak, telles på tavla (`DuckLoop.ferried`, `BOAT.FERRY`).
  - Mer liv ute (`world/alpine-life.js`, tatt inn i `world/alpine-shader.js`, som nordlyset, stjerneskuddet, lykta og bjørnen nå også
    bor i): en skiløper i rød jakke som kommer ned lia nå og da om dagen (`skierAt`), en stolheis langt borte med master og stoler som går
    om dagen, og røyk fra pipene på hyttene, mest om kvelden.
  - Andestua (`gen/pool-gallery.js`, `view3d/pool-gallery.js`): en dør i hallens sørvegg, låst («When every duck is home», og hvor mange
    man har; `WalkMode.doorLock`) til man har alle 96 sortene. Bak den et lunt rom med lavt tak, teppe, lenestol og lampe, og fire hyller
    (`duckshelf`) der hver sort man har, står på sin plass (`gallerySpots`: 4 × 4 × 6). Når den siste kommer, klikker låsen.
    Rommet ligger under hallen i rutenettet (nivået er 34 ruter dypt; hallen er fortsatt `POOL_DAY.H`).
  - Strålen fra vannkanonene kommer ut av tuten den veien tuten peker (ut og litt ned), i stedet for vannrett og oppover fra en tut som
    peker ned (`stream` i `world/pool-jets.js`).
- Peisen i Pool Day: en ny modell («fireplace», korolevalidia, CC BY 4.0; `fireplace` i katalogen, skalert til 1,4 m og dreid fra +x)
  står i peiskroken i stedet for vedovnen, og ilden er i 3D inne i brennkammeret (`world/hearth-fire.js`): tre forkullede kubber på
  rista, glør under, og flammer på fire flater i kryss med en flamme-shader (støy som stiger, hvitgul nederst, rød i tuppene); når den
  glør, er flammene lave. Peisen står også i kjellerstuer (`PLANS`), uten ild. Den gjemte anda Ember sitter nå på peishylla.
- Gjenstander kan vris litt i tillegg til rot (`o.yaw`, radianer; `objectPose`, `tipOrigin`/`tipQuaternion` i `core/object-tip.js`), bare for
  utseendet – fotavtrykket følger rot. Den innerste lenestolen ved peisen i Pool Day er vridd mot peisen. I andestua står hyllene på
  sørveggen lenger ut (14 og 22), så sidebordet, stolen og planten ikke står inni hverandre eller i hyllene (`pool-gallery.test.js`).
- Endene lever i Pool Day:
  - Personligheter (`TRAITS` i `core/pool-ducks.js`, styrt i `world/duck-traits.js` `steer`, koblet i `view3d/pool-life.js`): Midnight
    kommer bare fram om natten (`d.away` om dagen), Lavender Fade gjemmer seg under sklien i det store bassenget (`poolDay.hide`), Cherry
    Stripes svømmer mot strømmen og går aldri inn i sklien eller på båndet, og Sky følger etter den som svømmer. Når de kommer, sier
    beskjeden det.
  - Andemøtet (`meetingAt` i `core/pool-wonders.js`): en sjelden natt (aldri den første) fra litt før tre til morgenen legger endene i
    det øvre bassenget seg i en ring og ser inn mot midten (`ringSlots`), helt stille. Er man der, gir det prestasjonen Three in the
    morning og en egen setning når man går. Feilsøkingen: «[».
  - Andeløp (Race, den siste skjermen på kontrollbordet; `view3d/pool-race.js`, `core/pool-race.js`): første trykk stiller opp fem
    ender (helst fra det øvre bassenget), flere trykk bytter hvem man gjetter på (den snurrer), og etter seks sekunder slippes de i toppen
    av sklien. Den første til båndet vinner; bordet og en beskjed sier hvordan det gikk, og riktig gjetning gir Lucky guess.
- Svar i duggen (`core/pool-fog-trail.js`): det man tegner i duggen, huskes og står svakt igjen neste besøk (et eget lag, `ghost`), og av
  og til står det noe under den siste streken, speilvendt – skrevet fra utsiden av glasset («hi», «hello in there» …).
- Start Pool Day på nytt: Settings (fra pausen, editoren og hovedmenyen) har «Start Pool Day over …» (to klikk), og feilsøkingen har «=».
  Det som huskes, slettes (`withoutPoolDay`, `startPoolDayOver` i `view3d/pool-keep.js`); er man i Pool Day, begynner besøket på nytt
  (`PoolDayRun.startOver`). Prestasjonene står.
- Feilsøking i Pool Day (`view3d/pool-debug.js`): F9 slår den på, og talltastene hopper rett til det sjeldne – 1 bjørnen, 2 skiløperen,
  3 lykta, 4 nordlyset, 5 et stjerneskudd, 6 natt, 7 like før soloppgang (klokka settes dit det skjer: `findTime`), 8 alle endene (døren
  åpnes), 9 alle de gjemte endene, 0 alle øyeblikkene, «-» rett inn i andestua (døren åpnes, man står innenfor). Mens den er på, lagres ingenting fra besøket og ingen prestasjoner tjenes.

### Endret
- Programmet (Electron): `src/main.js` slår ikke lenger over til mobilspilleren på berøringsskjermer/håndholdte PC-er (`!desktop()`), og `view3d/hud.js`, `view3d/walk-session.js` og `view3d/photo.js` behandler heller ikke berøringsskjermer i programmet som mobil/nettbrett (beholder muselås, skjult gålinje og lagring til Pictures).
- Ryddet gjenværende nettlesertekster i dialoger og About (`src/ui/dialogs.js`, `src/app/menu-config.js`, `src/app/actions.js`, `src/ui/daily-dialog.js`, `about/index.html`), la til manglende kreditering for `Lago d'Isola` (Pool Day-utsikten) på About-siden, og la inn veiledning for delte romlenker på `web/index.html`.

### Ytelse
- Lysbakingen med halvvegger (`core/half-walls.js` `halfWallOccludes`): siktlinjen sjekkes først mot veggens omsluttende boks, og
  klippingen lager ingen arrayer. Samme svar (sammenlignet på en million siktlinjer), men flatene i et kontor med 48 halvvegger
  (Noclip nivå 2) bygges på 0,4 s i stedet for 5,1 s – også det første nivået ved start og Continue, som bygges på hovedtråden.
- Posituren (`core/object-pose.js` `poser`): flatene gjenstander står på, slås opp i et rutenett i stedet for å lete gjennom alle
  gjenstandene for hver positur. `objectsAt`/`objectFits` lager en ny `poser` per kall, så det var kvadratisk: et bibliotek med 467
  gjenstander tok 14 s å generere (nå 1,6 s). Posituren er de samme (sammenlignet for alle temaer).
- Løse gjenstander kan stå fast (`o.fixed`, `core/loose-props.js`: `canBeLoose` = kan ha fysikk, `isLooseInstance` = har det nå,
  unntatt når en hendelse skal røre den, `o.kinetic`; `solidObjects` i `gen/zone-paths.js` regner dem som hindringer). De 98
  kontorstolene skjøvet inn på Noclip nivå 14 står nå fast og tegnes samlet: som løse ble de 98 egne nett (7 000 trekanter hver)
  og 98 legemer, og siden sto i over 30 s ved første bilde i nettlesersjekken. De tre stolene hendelsen rører, er fortsatt løse.

### Rettet
- Noclip:
  - Surveyor-kassetten på nivå 35 ble ryddet bort sammen med bordet den sto på (`openPassages`), så prestasjonen Every frequency
    (alle tolv) var umulig. Den legges ut på nytt etter ryddingen (`gen/zones.js`). På nivåer med uendelige ganger (world/anomalies.js)
    legges kassetten og lyset over den utenfor løkken, ellers ble gangen vanlig (`gen/surveyor-tapes.js`).
  - Hvilehjørnet «DAY 19» sto på nivå 82, som er utendørs (der legges ingen spor): flyttet til nivå 79 (`gen/ellis-traces.js`).
  - Overgangsplanen (`gen/seam-kinds.js` `fitsNeighbours`): ved utendørsnivåene (skuret med dør) ingen vann-, kanal-, kryp-, LED- eller
    panelganger og ingen tak over 3,6 m (skuret stakk opp) eller under 2,4 m (man kom ikke ut av skuret på 48 og 96), og inn og ut av mezzaninen ingen krypegang eller vann – gangen ut av
    mezzaninen var blitt en krypekanal. Lyspanel- og LED-gangene skifter farge etter hvor mange slike man har gått gjennom (to etter hverandre kunne bli like).
  - Miniscenene (`gen/noclip-vignettes.js`): med palmen (2,4 m) i midten fikk ingen av delene rundt plass, så fem nivåer fikk bare en
    palme; delene prøves nå én rute lenger ut. Ting som skal stå oppå et bord, droppes når bordet ikke får plass (kruset og
    vekkerklokka sto på gulvet), og der det ikke finnes en fri 3 × 3-flate (søylene i parkeringshuset), holder det at scenens egne
    ruter er frie (piknik-scenen på nivå 39 manglet).
  - EXIT-skiltene (`gen/noclip-wayfinding.js`): takkravet regnes fra skiltet (overkant 2,26 m) i stedet for 2,35 m, så de lave gangene
    på 2,3 m får skilt, og reserveplassen letes lenger inn i rommet.
  - Tingen som dukker opp bak ryggen (stolen eller anda, `view3d/noclip-props.js`) sto som en usynlig hindring i ganglinjen ved
    inngangen til den dukket opp; `objectColliders` (`core/objects.js`) hopper over den så lenge den er skjult.
  - Svevepartiklene (`world/air-particles.js`) ble ikke klippet ved skjøtene (manglet `mvPosition`), så støvet fra nabonivået ble tegnet
    inn i området man sto i.
- «Make it wrong»: en stol som har veltet (`objectTipped`) kom aldri, siden alle stolene nå er løse (fysikk); veltingen tar også løse
  stoler (`movable(level, { loose: true })`, fysikken starter fra den veltede stillingen).
- To varianter hadde samme navn på tittelkortet som en annen: arkadens «After Hours» heter nå «Last Credit», og avdelingens
  «The Old Wing» heter «The Closed Wing» (`gen/variants-more.js`).
- Objektvelgeren: den tørre gummianda (`dryduck`) har gruppe (Home) og ikon (`ui/object-info.js`).
- Tester og nettlesersjekker oppdatert til det som er endret med vilje: ti sjeldne nivåer, søyler med 16 sider, flyplassen har
  varianter, færre sperrer i Noclip (`check-noclip-things.mjs` går til det første nivået med sperre), alle overgangstypene i planen.
  Ny test: alle samleobjektene i Noclip står der de skal (`test/noclip-collectibles.test.js`).

## [0.8.0] – 2026-11-23

### Lagt til
- Fra Pool Day til resten av simulatoren:
  - **Waves** i sidepanelet (Room): ekte dønninger i alt vannet i rommet (Off, Gentle, Strong, Big; `level.waves`, lagres i rommet og
    delingslenken som valgfritt felt). Endene og det andre som flyter, ligger på bølgene og vipper etter dem (`Floaters.wave`), og den
    som svømmer, følger dem (`view3d/water-play.js`). Dempet mot kanten av vann i alle former (`waterFade` i `world/swell.js`). Strand-
    hallen i Poolrooms (`beach`, med bølgesklien) får svake bølger av seg selv.
  - **Lekebåten i alle rom:** står man ved en lekebåt som flyter, gir E roret – kamera bakfra, W/S/A/D, hjulet zoomer, Esc slipper
    (`view3d/rc-boat.js`, `Floaters.steered`/`helm` med `steerBoat`). Kameraet går ikke gjennom vegger.
  - Noclip (`gen/noclip-ambience.js`): på **nivå 52** (brev 52: «the lights are underneath it») er taklampene slukket, og lyset kommer fra
    bassengene – lyskilder under vannflaten i det bakte lyset (`level.poolGlow`, `world/lighting.js`) og vannet selv (`setGlow`). På
    **nivå 40 og 85** viser vinduene fjellene, snøen og hyttene (`level.view = 'alpine'`; dagslys på 40, hyttene tent på 85, `alpineDay`),
    og en lapp på 40 nevner utsikten (`NOTES`, `STORY`).
- To nye modeller i objektvelgeren (Pool & water): **Boat**, en fiskeskøyte («Boat» av Mario Libera, CC BY 4.0; baugen dreid fram,
  `turn`), og **Pier**, en brygge av tre («Old pier (Game ready)» av PT34, CC BY 4.0) som man går ut på (`walk`). Bryggen står med dekket
  like over vannflaten uansett dybde: nytt felt `sink` i katalogen (`core/object-pose.js`: står fast så mange meter under vannflaten).
  Den som svømmer, kommer ikke gjennom gjenstander man går på (bryggen): kroppen regnes i vannflaten, ikke på bunnen (`SWIM_BODY` i
  `core/object-walk.js`) – et stupebrett svømmer man fortsatt under.
- **Lighthouse** i objektvelgeren (Pool & water): et fyr på en klippe («LightHouse» av DoobiDooba, CC BY 4.0; teksturene i 2048 px),
  som står i vannet (`sink`). Lyset i toppen går rundt: to lyskjegler gjennom tåken og et blink når en av dem peker mot deg (`beam` i
  katalogen, `world/lighthouse.js`). Den som svømmer, stopper ved klippen – store gjenstander i vann stenger nå i vannflaten
  (`world/collision.js`, `SWIM_BODY`), og kollisjonen ser etter gjenstander så langt unna som de er store (`objectColliders`).
- Tre snødekte furuer i objektvelgeren (Outdoors): **Snowy pine**, **Tall snowy pine** og **Wide snowy pine** («Snowy Pine Trees Pack | PS1
  Low Poly» av Vova Truestory, CC BY 4.0; én fil delt i tre, `split`, skalert ned fra 10–19 m). De står også i lia utenfor vinduene i
  Pool Day (og fjellutsikten i Noclip): tegnet fra siden én gang med Canvas 2D (`world/alpine-pines.js`) og brukt som loddrette kort i
  utsiktens shader i stedet for kjeglene (`uPines`, `world/alpine-shader.js`; kjeglene til bildet er klart).
- Dønningene (`world/swell.js`) kan være lengre: `swellAt`/`swellSlope` og vannets `uSwellScale` tar en skala (bølgelengden ganger s,
  farten ganger √s, som på dypt vann); `roomScale(level)`.
- Ny modus: **Pool Day** (Play-siden i hovedmenyen, `app/#poolday`). Ikke mye spill: en varm svømmehall i fjellet, alene, med
  glassvegg mot snøen.
  - Hallen er bygget for hånd og lik for alle (`gen/pool-day.js`), i et eget skjult tema (`poolday`, `core/themes-poolday.js`): lys
    naturstein, kalkpuss, tak av tre og varmt lys, solsenger og palmer.
  - Det store bassenget til venstre. Til høyre en terrasse 1,8 m opp med et grunt basseng senket ned i den. Vannflaten i hallen ligger
    alltid i samme høyde, så det øvre bassenget får sin egen vannflate med samme vann (`createUpperWater` i `world/pool-day-parts.js`,
    `world/water/water.js`): bølger, speiling og brytning i sin egen høyde, og ringer der man vasser og der endene lander.
  - Nesten hundre badeender i mange farger går rundt (`world/duck-loop.js`, ren logikk). I bassengene flyter de litt på måfå (hver sin
    vandring og et strømmønster som flytter seg), men det trekker svakt mot sklien og båndet, sterkere nær dem, så en and går inn omtrent
    hvert fjerde sekund. Sklien begynner nede i det øvre bassenget og går ut gjennom et hakk i kanten (`NOTCH`): endene glir inn i
    munningen og flyter i den fylte rennen; ved kanten renner vannet over og synker jevnt ned til en hinne i rennen (`spillDepth`, et bånd
    av samme vann, `spillRibbon` i `world/pool-day-parts.js`), og endene følger det ned. Båndet går ned under vannet i det store bassenget: endene flyter
    inn over det og løftes opp, og faller av i toppen ned i det øvre. Ingen teleportering; de holder seg unna sklien og båndet der det
    stikker opp. Den som vasser eller svømmer, skyver dem unna. Tegnet som instanser (`world/ducks.js`): den gule kroppen i teksturen
    får andas farge, og lyset hentes fra lysfeltet der anda er.
  - Båndet er en gjenstand (`duckbelt`, `world/props-poolday.js`) med skovler som går; vernet på terrassekanten har en åpning der
    det går over (`level.openEdges` i `core/railings.js`).
  - Sklien kan man ta selv: gå inn i toppen fra det øvre bassenget. Den er åpen i starten, uten balje og håndtak (`inlet` på sklien,
    `world/slides.js`), så vannet og endene renner rett inn. Endene som kommer ut i bunnen, faller i en bue ned i vannet.
  - Kontrollbordet ved hjørnet av det store bassenget (`controldesk`, `view3d/control-desk.js`, `view3d/pool-controls.js`): åtte
    små skjermer på en skrå plate; man ser på en og trykker E (strålen fra øyet velger skjermen, og den får en oransje ramme).
    - Waves: Off, Gentle, Strong, Big (se under).
    - Jets: bobler fra dyser i bunnen av det øvre bassenget, og vannkanoner på vestkanten av det store – svanehalser i stål fra
      flisene, ut over vannet – med en stråle fra tuten som faller i bue ned i vannet, lager ringer og skyver endene (`world/pool-jets.js`).
    - Flow: Belt off (båndet står, og endene samler seg i det store bassenget), Slow, Normal, Fast (`DuckLoop.flow`/`beltSpeed`).
    - Ducks: man begynner med én; hvert trykk slipper én til ned i det øvre bassenget (`DuckLoop.add`, høyst 96), og av og til er den
      gyllen (bare én).
    - Hall lights: Full, Dim, Low, Very low, Off – taklyset er bakt i blinkegruppe 0 (`level.lampGroup`, `world/lighting.js`) og
      holdes med `flicker.pin`, som dagslyset. Omgivelseslyset følger lampene dit (bare `LAMP_AMBIENT_KEEP` = 15 % blir igjen), så med
      taklyset av er det bassengene, vinduene og hyttene som lyser; armaturene er da slukket (`world/fixtures.js`: akkurat 0). Pool lights: Off, White, Turquoise, Violet – lys under vann (`uGlow`/`setGlow` i vannet) og
      runde lamper i bassengveggene.
    - Snow: None, Light, Heavy, Storm – fnugg i fire lag utenfor glasset som faller og driver med vinden, og dis som visker ut
      fjellene i storm (`setAlpineSnow`, `world/alpine-shader.js`).
    - Time: Running, Hold, Fast ×12, Faster ×60 og Fastest ×240 (en hel dag på ca. 8 sekunder), med klokka på skjermen.
    - Fire: Out, Embers, Burning – vedovnen i peiskroken: flammer i dørvinduet og glør i askeluka (`world/stove-fire.js`), gløden ut i
      rommet i blinkegruppe 1 (`level.fireGroup`; `fire` på `fireglow`, `world/lighting.js`) som flakker, og knitring
      (`fire` i `audio/placed-sources.js`/`placed-buffers.js`, av når ovnen er slukket).
    - Boat: lekebåten (`toyboat`, «Toy Boat» av Pablo88, CC BY 4.0) settes ut i det store bassenget, og man styrer den sett bakfra
      (`view3d/toy-boat.js`): W/S gass og bakk, A/D svinger, musa snur kameraet rundt båten, hjulet zoomer inn og ut, og Esc slipper
      roret – uten pause (`view3d/boat-escape.js`: i fullskjerm får spillet Esc selv med Keyboard Lock, så musa blir; ellers regnes tapet av
      musa like etter ikke som pause, og et klikk gir den tilbake). Båten følger rundgangen som endene (`DuckLoop.launchBoat`/`helm`, `steerBoat` i `world/duck-motion.js`): kjører man den
      inn i munningen på sklien eller over enden av båndet, tas den med. Bordet har nå ti skjermer (5 × 2).
    - Lekebåten står også i katalogen (gruppen for bassenget i editoren) og flyter av og til i Poolrooms og lekerommet. Dagen går nå i ring: etter natten kommer morgengry og dag igjen
      (`core/day-arc.js` `CYCLE`, `dayClock`); utpå natta slukker de fleste hyttene.
  - Bølgene (Waves på kontrollbordet): dønningene (`world/swell.js`, ren logikk) løfter selve vannflaten i
    vannets vertex-shader (`uSwell`, `setSwell` i `world/water/water.js`), opptil 32 cm på Big – mye mer enn de små bølgene i
    innstillingene, som bare er lyset i flaten. De går fra glassveggen mot solsengene, dempes mot kanten, bygger seg opp og legger seg
    jevnt, og skvulper mykt mot kanten (et mørkt sus uten anslag, `lapBuffer`/`waveLap`; ikke plasket fra et hopp). Endene flyter på dem og driver med dem (`DuckLoop.lift`/`drift`), og den som svømmer, følger
    bølgen (`walker.waveLift`, `eyeHeight`).
  - Solsengene står mot bassengene, og glasset går helt opp under taket også over hallgulvet.
  - Bakveggene er lune: ribbepanel i lys eik nederst på veggene med en smal hylle på toppen (`wall2` i temaet, `spaSlats` i
    `textures/spa.js`), vegglamper hver fjerde meter over panelet (`sconce`: lyskilder i det bakte lyset, og en varm kjegle opp og ned på
    veggen, `wallWashes`), benker med høye planter imellom langs sørveggen, og en peiskrok i hjørnet i sørvest – vedovnen med en svak glød
    (`fireglow`), to lenestoler, et teppe (`rug`) og et sidebord med en tent lampe (`gen/pool-day.js` `lounge`,
    `world/props-poolday-lounge.js`).
  - Utsikten (`level.view = 'alpine'`, `world/landscape-alpine.js`, `world/alpine-shader.js`): en snøbakke som stiger fra glasset,
    granholt (to kjegler per tre) og hytter med saltak i lia, og over ryggen fjellene, skogen og himmelen i panoramaet «Lago d'Isola»
    (Andreas Mischok, Poly Haven, CC0; `src/assets/sky/alpine-view.webp`).
  - Dagen går (`core/day-arc.js`): den begynner midt på dagen og går over ca. et kvarter i gyllen time, skumring og natt. Panoramaet
    farges, skumrings- og natthimmelen med stjerner legges over himmelen i bildet, og hyttene tenner lys én etter én. Dagslyset
    gjennom vinduene bakes i blinkegruppe 3 (`level.dayGroup`, `world/lighting.js`) og holdes med `FlickerController.pin`, så det
    dempes uten ny baking; solflekkene og lysstrålene blekner.
  - Stemningen er Normal: ingen strømbrudd, skikkelse eller endringer bak ryggen.
  - Hallen husker deg (`view3d/pool-keep.js`, `core/pool-keep.js`, lagret i rekordene som `poolDay`): klokka går videre der den slapp,
    og valgene på kontrollbordet og endene som er ute, står som sist (spolingen av klokka huskes ikke). Første gang står det
    «Nobody else is coming …», siden «The water is still warm.»
  - Andesamlingen (`core/pool-ducks.js`): 96 sorter – tolv farger i åtte mønstre (ensfarget, striper, prikker, todelt, belte, flekker,
    ruter, toning; regnet i andas shader, `world/ducks.js`), uten den vanlige gule, og den gylne. Man har to fra start, og det kommer en ny
    hvert minutt man er i hallen (ekte tid: å spole klokka gir dem ikke fortere); den slippes ned i det øvre bassenget, og tavla teller ned
    til neste. Rekkefølgen er stokket per spiller (`kindOrder`, frøet huskes), med den gylne aldri blant de første 40. Endene i bassengene
    er samlingen (and nr. i er sort nr. i, `kindFor`), så fulle bassenger er 96 forskjellige ender. Man kan ikke lage ender selv lenger:
    Ducks på kontrollbordet viser bare hvor mange man har og tiden til neste (det gjorde den gylne til noe man kunne trykke fram).
  - Tavla på østveggen over benken (`world/pool-board.js`): en bokstavtavle i filt med nedtellingen til neste and, ender ned sklien (`DuckLoop.slid`), egne turer i
    sklien, soloppganger, timer i hallen, sortene man har og øyeblikkene man har funnet, og et hint om et man ikke har.
  - Øyeblikkene (`core/pool-moments.js`): åtte skjulte kombinasjoner av kontrollbordet, tiden og hvor man er (Snowed in, Night swim,
    Rush hour, Violet hour, Still, Rough seas, Night crossing, Hot tub). Holder man en i fire sekunder, kommer navnet på skjermen og
    den huskes.
  - Om natten (`core/pool-wonders.js`, tegnet av `view3d/pool-wonders.js`): nordlys noen klare netter (aldri den første), stjerneskudd nå
    og da, og noen netter går noen med en lykt over snøbakken (`uAurora`/`uMeteor`/`uLantern` i `world/alpine-shader.js`,
    `setAlpineWonders`). Damp stiger fra det øvre bassenget når det er kaldt ute: kveld, natt og snø (`world/pool-steam.js`). Alt følger
    klokka og et frø per natt.
  - Bjørnen: noen dager rusler en bjørn forbi i lia utenfor glasset mot nord, 20–30 m ute, én gang i jevn fart («Bear Walk»,
    LostBoyz2078, CC BY 4.0; `3dmodels/bear_animated_walk`, kreditert på About-siden via `core/landscape-credits.js`). Utsikten er ikke
    ekte 3D, så bjørnen er et kort i `world/alpine-shader.js` som furuene: modellen tegnes fra siden med gåanimasjonen inn i en liten
    tekstur hver ramme mens den går (`world/alpine-bear.js`; pelsen på ryggen skåret ut med `alphaTest`), speilet når den går andre
    veien, og bare i glasset mot nord. Når og hvor: `bearAt` i `core/pool-wonders.js`. Ser man på den et par sekunder, telles det
    (`sawBear`), setningen når man går ut blir «A bear walked past. You saw it.», og prestasjonen A visitor.
  - Lyden i Pool Day: ikke noe lysrørsurr, og bare rolige småting fra temaet (drypp og et sluk som gurgler; ikke plask og banking i
    rørene). Det man ser, høres der det er (`level.soundSpots` i `gen/pool-day.js`, løkkene i `audio/pool-buffers.js`, via
    `audio/placed-sources.js`): et svakt skvulp og sus fra begge bassengene (sterkere med bølger, svakere om natten), brus fra boblene,
    vannkanonene som treffer vannet, en lav motor og skovler fra båndet, og vind mot glasset når det snør. Endene sier et lite «blopp»
    når de lander i vannet (`duckPlop`), og bølgene skvulper mykt mot kanten i stedet for plasket fra et hopp.
  - Når man går ut: én setning om det viktigste som skjedde («You stayed until the sun came up.», «You went home with a new duck:
    Lagoon.») og tallene (`poolDayLine`, `runSummaryDialog`).
  - Prestasjoner: First light, A thousand ducks, Shiny, The whole flock og Just right (`core/achievements.js`).
  - Tester: `pool-day.test.js`, `pool-keep.test.js`; nettlesersjekken `scripts/check-poolday.mjs` (utsikten og endene uten shaderfeil, dag til natt, ut igjen).
- Kritt i gåmodus: hold R og se rundt, så tegner du selv på veggen foran deg (`world/chalk-marks.js`,
  `view3d/chalk-marks.js`).
  - Streken følger en liten prikk midt i blikket, fra kne til strak arm og innen en armlengde, men ikke på vinduer eller dører.
  - Hver veggflate får sin egen tavle (et lerret én rute bredt). Streken går videre over på naboflaten, og brytes når man ser
    bort.
  - Tavlene har lyset fra stedet, og lommelykten lyser dem opp.
  - Tegningene henger i verdenen man går i. I en gang som gjentar seg, ser man sin egen tegning foran seg igjen.
  - Står i hurtigtastene, på Noclip-siden og på The Descent-siden.
  - I Noclip ligger krittbiten på gulvet ved firkanten i lageret (`chalkstick`, `gen/noclip.js`). E tar den, og et hint sier at man
    holder R. Før det tegner R ingenting; de andre modusene har alltid kritt (`view3d/noclip-chalk.js`).
  - Det man tegner i Noclip, lagres per nivå (`core/chalk-trail.js`, i `liminal.chalk.v1`, i hele centimeter og med tak per nivå og
    totalt: de eldste turene går først). Neste tur henger tegningene der igjen, bleknet. En tur man fortsetter, beholder krittet;
    testturer lagrer ingenting.
  - Av og til har noen svart under en gammel tegning: Surveyoren med rødt kritt i store bokstaver, eller den runde håndskriften med
    blyant. Svaret er fast for turen (`replyFor`).
- Noclip: allerede på det første nivået står en TV som viser deg selv, filmet fra et overvåkningskamera på veggen (nivå 1 i
  `CCTV.LEVELS`, `gen/cctv.js`), i den lave enden av salen på veien mot utgangen.
- Nytt tema: **The Library** (`library`, `core/themes-library.js`, `gen/library.js`).
  - Gammelt, mønstret teppe i varm terrakotta med gyldne ornamenter og varm gips (`textures/library.js`), takplater med lyspaneler
    og varmt, disig lys.
  - Tre planløsninger (`gen/library-layouts.js`, møblert i `gen/furnish-library.js`):
    - Salene: hyllerader på tvers av en bred midtgang og brede åpninger videre til neste sal, med lesesaler og kontorer langs siden.
    - Lesesalene langs en gang: lange lesebord med bankierlamper og stoler.
    - Magasinet: tette rader og lavere tak.
  - Hyllereolene midt i salene er en tosidig plassholder bygget av enkle former (`librarystack`, `world/props-library.js`), med
    bokrygger malt på lerret.
  - Seks modeller (CC BY 4.0, `core/object-catalog-library.js`, gruppen «Library»): gotisk lenestol, bokskap med stige, et langt
    skap med glassdører, lesebord, stol og bankierlampe. «Library Stairs» er CC BY-SA og holdt utenfor (`disabled`).
  - Høyst `SHELVING.BUDGET` reoler per nivå, så store nivåer holder seg under `MAX_OBJECTS` og bygges raskt.
  - I utforskingen som de andre temaene, og i Noclip på nivå 21 (salene), 30 (lesesalene) og 93 (magasinet).
    - Det står der to kontornivåer og et hotellnivå var. Rundgangen regnes med det som sto der (`LIBRARY_LEVELS`), så alle andre
      nivåer beholder planløsningene sine.
    - Tingen er bankierlampen på 30 («pull the chain») og en stol på 93.
- Vedovn (`woodstove`, b0ho, CC BY 4.0) og innebenk (`indoorbench`, «Modern Bench 1», Elasta Kristya, CC BY 4.0) i
  `core/object-catalog-interiors.js`. Innebenken erstatter parkbenken på tribunen og i dusjrommene i Poolrooms og i garderobene
  på skolen/sykehuset. Vedovnen står mot veggen (`backWall`, røret bak) i kjellerstuene, i noen sovesaler i tilfluktsrommet, av og
  til i fyrrommet og i stua i husene i landskapet. Ovnen er forenklet fra 138 000 til 11 000 trekanter og lysnet med den nye
  `model.json colors` (farge per materiale uten tekstur); den var nesten svart i kilden og ble en silhuett med bakt lys.
- Flere ting fra brevene i Noclip (`gen/story-more.js`, `world/props-letters.js`, `view3d/noclip-notes.js`):
  - 8: skoene noen satte pent, under brevet. 66: pennen fra butikken ved E-66.
  - 10, 23, 43: lapper fra andre på gulvet (to fremmede hender og én i Ellis' egen), som leses med E («read the note»).
  - 41: sengeposten (planløsningen `nightingale`, byttet plass med den vanlige på 53) med en utklippstavle på hver seng, blanke
    – den siste sier «ELLIS – waiting» og er nivåets ting (sperren: «read the clipboard»).
  - 35: kjelleren med boder (planløsningen `storage`, byttet plass med den vanlige på 50, og spesialrommene på de to byttet
    også: det lave taket får ikke plass blant bodene); hver bod har en pappeske med et navn
    på maskeringstape (24 navn, aldri Ellis eller June), og den innerste har en tom lapp.
  - 48: lampen har prislappen på seg («read the price tag»; `dress` i `gen/gate-items.js`).
  - 62: én avgangstavle sier BOARDING – gate 0 blant DELAYED. 65: et lite rom med en rist i gulvet som puster inn (ny plassert
    lyd `breath`). 26: en høyttaler i taket ved bassenget som sier navnet, fra `speech/ellis.mp3` når den finnes (ellers stille).
  - 33 og 76: blyantsvar på eldre brev når man leser dem igjen (Surveyorens på 31, de runde på 32 og 16; `gen/letter-replies.js`).
- Hjelp når man står fast i Noclip (`world/gate-hint.js`): leter man lenge, blir lyden fra nivåets ting stille og trinnvis
  tydeligere (etter 1,5 min, full etter 5: oftere, sterkere, hørbar lenger unna), og etter 4 min kommer ett hint i teksten.
- Roboten som går gjennom Noclip (`test/noclip-bot.js`, `noclip-bot-1…4.test.js`): på alle 100 nivåene fra inngangen til
  tingen og ut, med spillets egen gange og kollisjon (`view3d/walker.js`); den åpner dører, kryper, går rundt det rutenettet
  ikke ser og henter nøkkelen til en låst dør. Den fant feilene under Rettet.
- Lyden glir over mellom områdene: et nytt tema mens lyden går, toner det gamle lydbildet ut (2,2 s) og det nye inn (1,6 s) i
  stedet for et kutt (`audio/engine.js`, egen utgang `out` per lydbilde).
- Sprettlyset og den strammere gløden fra Level 0 også i kontoret (og stram glød), hotellet og kjøpesenteret (`theme.bounce`).
- Advarsel om lysfølsomhet (blinkende lys, flimmer, brå mørke): i programmet en mørk, rolig skjerm ved hver oppstart før
  hovedmenyen (en tast, et klikk eller 15 sekunder går videre), og når som helst under Help → Photosensitivity warning og på
  About-siden – samme tekst alle steder (`ui/photosensitivity.js`). Nettlesersjekken (`check-start-menu.mjs`) og programmets
  selvsjekk går forbi den.
- Noclip: fem steder fra brevene er egne nivåer, bygget for hånd (`gen/noclip-scenes.js`, felles hjelp i `gen/scene-kit.js`):
  - 14 «The Warm Chair» (`scene-office.js`): et stort, helt ordnet kontorlandskap i dagslys med 99 like pulter og stolene skjøvet
    inn – én er dratt ut og snudd, og den er varm.
  - 54 «The Typewriter» (`scene-checkin.js`): en høy, tom innsjekkingshall med skranker, køsperrer, avgangstavler og seter; på én
    plass står en gammel kontorpult med en skrivemaskin, og arket er det første brevet, ord for ord.
  - 58 «Knock If You're Ellis» (`scene-surveyor.js`): et lavt parkeringshus med pilarer og biler under presenning; S-3 og S-2 på
    pilarene leder til en vanlig dør i en betongkasse med krittet ved siden av. Man banker; ingen svarer.
  - 59 «The Lamp Was On»: et jorde i ettermiddagslys med én grussti og ett bitte lite hus – inne er det plass til én som ligger, og
    lampen står på (og er på igjen når man ser seg tilbake). Lampen er det eneste lyset i huset: den tente bordlampen
    (`tablelamplit`, samme modell) har lyset inne i skjermen (`glowAt`), og skjermen lyser selv – `glowFrom` i katalogen skiller ut
    trekantene over en høyde i modellen som en egen del uten bakt lys (`world/object-glow.js`), for modeller med bare ett materiale.
  - 63 «Pieces of the Others» (`scene-collage.js`): en hotellgang i bassengfliser med dører og en bil parkert inntil veggen, og en
    bassenghall med en altfor stor skoleklokke over vannet, flyplasseter, skolepulter og en sykehusseng.

  Scenegjenstanden er nivåets sperreting (`gateSpot`, brukt av `placeGate`); nye tekster i `gen/gate-items.js` (faksen med arket
  flyttet fra 14 til 95). Scenene får ingen «Make it wrong», galleri eller spesialrom (14, 58 ut av `SPECIAL_PLAN`). Krittet til
  døren er nå CHALK 11, med S-3/S-2 som 16 og 17. Lagunen, som rundgangen ga 63, står på 26 (grotten, som ønsker seg den; der får
  ingen spesialrom plass, så 26 har ikke lenger tv-rommet). Tester: `noclip-scenes.test.js`; nettlesersjekk med bilder:
  `check-noclip-scenes.mjs`. Ting fra brevene som venter, står i `docs/arbeidslogg-noclip-scener.md`.

### Endret
- Beskjedene midt på skjermen i gåmodus (Noclip, Pool Day, prestasjoner …), hintene nederst og toastene i editoren er større
  (`.hud-message`, `.hud-hint` i `styles/hud.css`, `.toast`): 18–24 px i stedet for 13, og lange beskjeder bryter linjen i stedet for å kuttes.
- Man går gjennom bladene og greinene på plantene: bare potten stenger (`pot` i katalogen, `core/object-pot.js`, brukt av
  `objectColliders`). Pottene er målt fra modellene (størrelse og hvor midten ligger, som andeler av gjenstanden, dreid med den), og
  stenger minst 0,5 m opp, så man ikke går opp på dem. En veltet plante stenger som før.
- Modellene ser bedre ut: teksturene er WebP i kvalitet 90 (verktøyets standard var 80) og 1024 px for alt som er større enn
  0,6 m. 41 kilder var satt ned til 512 px, og tilhengerpakken (kjøleskapet, komfyren, lenestolen …) til 256, bare for å få små filer
  til nettet. Nå teller videominnet og ikke filstørrelsen, siden spillet bare er et program: 1024 px er standard, 2048 for store ting
  man ser nært (fyret), 512 for små (`TEXTURE` i `scripts/models.mjs`, som nå komprimerer teksturene selv). Testene sjekker
  teksturstørrelse og trekanter i stedet for kB (`test/model-budget.js`). Normal- og okklusjonskart tas ut av modellene: spillet bruker
  dem ikke (lyset bakes). Alle modellene er bygget på nytt.
- Level 0 ser mer ut som ekte Level 0-bilder (målt på skjermen mot dem):
  - Lys som spretter fra teppet (`theme.bounce`, `world/bounce.js`): under hver lampe en svak lyskilde i gulvet som bare lyser
    oppover (Lambert), i lampens farge × teppets, med samme tilstand og blinkegruppe og uten armatur (`object`, `up`, `tint` i
    `world/lighting.js`). Taket var mørkt brunt; nå lyst (nivå 1: RGB 108 → 125 mot 135 på bildet), gulvet uendret. Bakingen tar
    omtrent 30 % lenger (dobbelt så mange lyskilder; `docs/performance.md`).
  - Tapetet er blekere og grønngult i stedet for mettet oransjegull (skjerm: 165 125 3 → 157 141 39, mot 128 117 30 og 155 155 91
    på bildene), med et fint trykk i striper i stedet for vinkeltegnene, og tre baner per tekstur med svak skjøt og litt ulik nyanse
    (`WALL`, `tone` i `textures/yellow.js`). Himlingen er gulnet som før, men ikke oransje (`CEILING`).
  - Lyspanelene er skarpe, overeksponerte firkanter med stram, svak glød i stedet for store, uklare flekker (`bloom` 0,22 og ny
    `bloomRadius` 0,12 i temaet; `view3d/look.js`, `view3d/postfx.js`; de andre temaene som før).
- Teppet i Level 0 er klarere gult og jevnere i stedet for sennep/oker og flekkete: det varme lyset og fargebehandlingen gjorde det
  nesten rent oker (målt på skjermen: RGB 142 110 19, fargetone 44°, metning 0,87, mot 149 134 41, 52°, 0,72 på et ekte Level 0-bilde).
  Teppefargen dempes, dras litt fra oransje mot grønngult og lysnes (`carpetTone`, `CARPET` i `textures/yellow.js`), også variantene
  i `textures/looks.js`; mindre dotter og flekker i teksturen, og halvt så sterkt relieff (`RELIEF.carpetDamp` 0,45). På skjermen nå
  142 125 43 (50°, 0,69).
- Noclip går gjennom et døgn: vinduene viser dag i starten, så gyllen time, skumring og natt mot slutten, i små steg fra nivå til
  nivå (`gen/noclip-sky.js`, `level.skyBlend` blandet i `skyOf`). Landskapet følger med, men blir aldri mørkere enn skumring;
  de sjeldne nivåene har sin egen himmel.
- To nye spesialrom med feil skala: et rom med kjempemøbler – stoler nesten opp i taket og et kafébord du går under – og et dukkehus,
  en hel stue i miniatyr midt på gulvet. I Noclip på nivå 45, 75 og 99 (kjempemøbler) og 57 og 81 (dukkehus); ellers sjeldne som
  de andre spesialrommene. Gjenstander kan nå ha en størrelse (`o.scale`, og `o.legs` for bord man går under) som gjelder
  plasseringen, flatene, kollisjonen, 3D og lagringen (`core/object-scale.js`, `gen/special-rooms-scale.js`).
- Feil proporsjoner: dører som ikke går opp og har feil størrelse – altfor høye i de høye rommene (Noclip 17, 47, 69) og bitte små
  nede ved gulvet (22, 38, 54, 85) (`gen/noclip-doors.js`, gjenstanden `walldoor`) – og spesialrommet `perspective`: en gang som
  smalner til én rute og får lavere tak mot døren i enden, så den ser lengre ut enn den er (Noclip 23; ellers sjelden).
- «Coming next» i What's new (about/index.html) har døgnet, bildene, feil skala og færre labyrinter / krypeganger som går gjennom.
- Bilder i Noclip: på noen nivåer tar spillet stille et lite bilde av det du ser, og over tjue nivåer senere henger det innrammet på
  en vegg – rommet du var i, sett derfra du sto, falmet som et gammelt fotografi (`gen/noclip-photos.js`,
  `view3d/noclip-photos.js`, gjenstanden `photo` med PHOTO i object-shader.js). Bildene huskes når du fortsetter turen; uten
  bilde henger det et blekt, nesten hvitt fotografi der.
- Feil skala i Noclip: på fire nivåer (28, 51, 80 og 92) er man liten – omtrent halvparten så stor, så stolene, båsveggene og
  bokhyllene tårner seg opp. Man krymper i gangen inn og vokser igjen i gangen ut, går saktere med små, lette skritt, og kan gå
  oppreist gjennom krypeganger (`gen/noclip-scale.js`, `walker.size`/`scale`, `canStand` med kroppshøyden).
- Labyrintene er nesten borte: de trange, svingete gangene (Level 0-labyrinten og kløftene, den myke labyrinten i lekerommet,
  kanalene i Poolrooms og personalgangene i hotellet) trekkes en tidel så ofte som før (`maze: true`, `MAZE` i
  `gen/layouts.js`, også når to planløsninger står side om side), og The Yellow Maze og The Soft Tunnels er sjeldne varianter.
  Lekerommets ballhav og klatretårn kan nå stå side om side, så ikke nesten alle parene der er labyrinten.
- Noclip har ingen labyrinter lenger: nivå 15 (mørkt rom), 26 (vanlig basseng), 33 (søyler), 45 (lobby), 55 (vanlig lekerom)
  og 93 (romfløy) har fått noe annet (`withoutMazes` i `gen/noclip-levels.js`); de andre nivåene er som før. Spesialrommet på
  nivå 26 er TV-rommet (viftene fikk ikke plass). Ny test: `test/mazes.test.js`.
- Krypegangene er aldri blindganger lenger: de kommer alltid ut på den andre siden av blokken (`gen/crawlways.js`: bare blokker
  med en åpning på to motsatte sider, `farSide`). Før endte to av tre i en liten utvidelse man bare måtte snu i; utvidelsene og
  kassetten som gjerne lå der (`crawlNooks`), er borte. Tett bygde nivåer (hotell, kjeller) får færre krypeganger. Nivåene i
  Noclip med krypeganger er derfor litt endret.
- Badene i hotellet får ikke lenger planter eller klokker fra den vanlige møbleringen (`gen/furnish.js`), og salen med bakke ned
  i Level 0 er høy også i de lave variantene (minst 2,7 m over toppen av bakken, `HALL_HEAD`).
- De faste nivåene med TV-ene som viser deg selv (`CCTV.LEVELS`) får alltid en TV med plass til kameraet (`placeTv` i
  `gen/cctv.js`); på nivå 44 kom den før bare med møbleringen.

### Fjernet
- Den rutete lenestolen (`armchair`, «Arm Chair», 3dDan) er tatt ut av simulatoren.
  - Generatorene bruker andre lenestoler: `tubchair`, `plaidarmchair`, `classicarmchair` og `libraryarmchair`.
  - Lagrede rom og lenker med den får `tubchair` (`RETIRED` i `core/objects.js`).
  - Kilden er slått av (`disabled`), og `models/arm_chair.glb` er slettet.
- Flipperspillet står ikke lenger i Level 0 (`PLANS.backrooms`). Det er fortsatt i kjelleren, lekerommet og butikkene i
  kjøpesenteret.
- Simulatoren er ikke lenger på nett.
  - `npm run deploy` laster opp en vedlikeholdsside (`web/index.html`) i forsidens stil: «Closed for maintenance», med en kort
    tekst i liminal stil og korridoren med sperrebånd.
  - `web/.htaccess` sender alle andre adresser dit: simulatoren, About-siden og gamle delingslenker.
  - Tilbakemeldings-API-et (`api/feedback.php`) blir liggende, siden programmet sender tilbakemeldinger dit.
  - `--purge` sletter de gamle simulatorfilene på serveren (app/, about/, assets/).
  - `dist/` er uendret og brukes av programmet.

### Rettet
- De runde skliene så uendelig tynne ut der de sluttet: enden (og en åpen start, `inlet`) får nå en kant som lukker godstykkelsen på
  5 cm, rundt hele røret der det er lukket (`endCap` i `world/slide-shell.js`). Bølgesklien hadde det fra før.
- Gikk man ut av opplæringen i editoren før man hadde tegnet gulv, startet ingen av spillene (Noclip, Pool Day, Daily …): de gikk først
  inn i rommet i editoren, og det hadde ikke gulv. Spillene trenger nå ikke gulv der – de bytter rommet med en gang (`app.walk({ game })`,
  `walk.enter({ anywhere })`). Kom 3D-grafikken ikke i gang (WebGL), sier meldingen det i stedet for at rommet mangler gulv
  (`startedGame` i `app/actions.js`).
- Ute i et landskap i Noclip (dynene, snøfeltet, landskapet) kunne et område to nivåer bak stå i disen langt borte: bare naboen
  skjules utenfor skuret. Nå synes bare naboen, og bare fra skuret (`showNeighbours` i `view3d/zone-clip.js`).
- Overvåkningskameraet i Noclip kunne henge bak en høy gjenstand og filme den i stedet for deg. På nivå 1 filmet det siden av
  en gatekiosk, med samme tapet som veggen. Siktlinjen ser bare vegger i rutenettet, så gjenstander som rekker over linjen ned til
  deg teller nå også (`objectInWay` i `gen/cctv.js`). Du ses i bildet, foran TV-en.
- Gjenstander utendørs var trege å plassere: `terrainSpan` (`core/terrain.js`) prøvde bakken hver halve meter under hele
  fotavtrykket. På flat bakke (alle gulvrutene under og rundt like høye) gir den nå svaret direkte, likt som før; landskapet i Noclip
  bygges raskere.
- Roboten i Noclip-testene går rundt når den ikke kommer nær nok til tingen (et lavt gjerde imellom), i stedet for å melde feil.
- Rette streker i gulvet ved utvendige vegghjørner: ruten på skrå av hjørnet hadde bare punkter hver halvmeter, så skyggen ble en
  trekant med en skjøt mot naborutene. Den får nå de samme ekstra punktrekkene som rutene langs veggen (`world/surfaces.js`
  horizontal), bare der diagonalen alene stenger (+25 % hjørnepunkter og +14 % byggetid i et utvalg Noclip-nivåer).
- Loddrette bånd på veggene langs en rampe (bakken ned på nivå 1): skyggen nederst på veggen sto på foten av ruten, så den tok et
  trinn per rute. Nå følger den den skrå flaten (`edges.foot` i `world/mesher.js` wall, `rampFoot` i `world/stairs.js`).
- Harde, loddrette kanter i Level 0-tapetet: hver tapetbane hadde sin egen nyanse; nå bare den tynne skjøten (`textures/yellow.js`).
- Nivåets ting i Noclip kunne ikke nås på flere nivåer (funnet av roboten): bak en potteplante og en pult (7), i et hotellrom
  der døråpningen var sperret av møbler (16), i en kontorcelle bak møbler (61, 78, 95), og oppe på et platå 5 m over gulvet (69).
  Nå sørger `reachThing` (`gen/passage.js`) for at tingen nås innen rekkevidde og med fri sikt (de færrest mulige møblene tas
  bort), og `placeGate` velger bare steder man kommer til fots (med høydene). Det tingen «står på» er bare det den står oppå.
- Aulaen på nivå 69: 92 % av gulvet var et platå 5 m oppe uten vei opp (gangen inn var gravd som en tunnel under det).
  `makeZone` lager nytt når under 60 % av gulvet nås til fots (`footShare`, `gen/zone-paths.js`), og velger blant forsøkene
  det som når mest; 69 har vanlig størrelse (`OWN_SIZE`), så aulaen ikke blir et enormt platå.
- Møbler stengte deler av genererte nivåer, særlig i Noclip: en potteplante i en smal gang, en rad med kafestoler på tvers av
  flyplasshallen, køyesenger i tilfluktsrommet. Før ble bare veien fra inngangen til gangen ut sikret, og det som ble satt inn
  etterpå (telefonen, radioen, sperren) ble ikke sjekket. Nå finner `gen/passage.js` hver del man når til fots uten
  gjenstandene, men ikke med dem (minst fire ruter), og tar bort de færrest mulige gjenstandene langs korteste vei inn – med det
  som stod oppå. Det skjer i alle genererte nivåer (`generateLevel`), etter gangene i Noclip (`addSeams`) og en gang til etter
  tingene i området, som da får stå (`keep`). Før var 27 av de 100 nivåene i Noclip delvis stengt (opptil 414 ruter bak to
  planter på isolatet); nå ingen, med høyst 12 gjenstander borte i et nivå (oftest 1–5). Står noe i selve startruten, tas også
  det bort.
- Krypegangene oppe i salen med bakke ned (Noclip nivå 1) hadde et lyst, flatt «gulv» uten tekstur og en grå flate på tvers i
  enden: veggtoppene over og rundt gangen (`world/caps.js`, for oversikten) lå på rommets vanlige takhøyde (2,9 m), som her var
  0,1 m over det hevede gulvet – inne i gangen. Toppen ligger nå aldri under taket i gangen (`crawlTop`), heller ikke i veggen
  ved siden av (den skinte gjennom fugen langs gulvet). Ny test: `caps-crawl.test.js`.
- Lyset på gulvet byttet brått mens man gikk inn i et nytt område i Noclip (med Lighting detail: Detailed): lyskartet ble ferdig
  og byttet inn i ett bilde. Nå glir det inn over lyset i hjørnene på 2,5 sekunder (`FADE` i `world/lightmapper.js`, `uLmMix`);
  lyskartmaterialene regner derfor fortsatt ut lyset i hjørnene (`vLight`). Nettlesersjekken (`check-lightmaps.mjs`) måler at
  byttet ikke gir et sprang, og venter til lyskartet er helt inne.
  Idrettsgulvet og gresset fikk heller ikke lyskart (et tegn manglet i mønsteret over flatene).
- Speilingen av lampene i det blanke gulvet i kjøpesenteret glitret og hoppet fra flis til flis når man gikk: hver flis lå for
  skjevt for et polert gulv. Hvor skjev en blank flis er, settes nå per flate (`gloss.tilt`, standard som før, `world/gloss.js`
  `TILT`); kjøpesenteret har nesten plane fliser, så lampene speiler seg rolig.
- Store, skarpe lyse kiler gled over gulvet i kjøpesenteret når man gikk (særlig mot utgangen på Noclip nivå 3): speilgulvet
  slo opp speilbildet med verdenskoordinater i reflektorens `textureMatrix`, som tar punkter i speilflatens egne (dreide og
  flyttede) koordinater. Hver piksel hentet derfor speilbildet fra et helt annet sted. Matrisen ganges nå med den inverse
  plasseringen (`world/floor-reflection.js`), så lampene og møblene speiler seg der de skal.
- Lysstrålene fra vinduene, de parkerte bilene, utsikten i vinduene, glasstaket og fontenesprutet ble ikke klippet til sitt
  område i Noclip (shaderne manglet `mvPosition`), så de kunne tegnes inn i naboområdet. `world/clip.js` setter også klippe-
  koden på egen linje, så shadere skrevet på én linje kompilerer. Ny test (`clip-shaders.test.js`) sjekker alle verdensshaderne.

## [0.7.0] – 2026-11-16

### Lagt til
- Varianter for kjøpesenteret og skolen (`gen/variants.js`), med mer enn farger: kjøpesenteret får Golden Hour (gyllent lys gjennom
  kuppelen), After Hours (natt, de fleste butikkene stengt, halve lyset av), The Dead Mall (tomme, stengte butikker, døde og blinkende
  lysrør, tung luft), Neon Nights (mørkt, fargede lysstriper langs veggene) og Grand Opening (alt åpent, lyst og fullt). Skolen får
  Night School, Summer Break (sol, klar luft, nesten tomt), Exam Day (gymsalen full av pultrader), The Old Wing (grønn maling, lavt
  tak, døde lysrør) og A Grey Day (overskyet). Nye knotter i variantene: `closed` (andelen stengte butikker, `gen/mall-shop-layout.js`),
  `neon` (`paintNeon` i `gen/apply-traits.js`), `exam` (`gen/furnish-institutions.js`) og `hang` (lyset i gymsalen bakes lavere, så
  gulvet ikke blir mørkt). Ny himmel: Overcast (`SKIES` i `core/windows.js`, også i sidepanelet). I Noclip har hvert kjøpesenter og
  hver skole sin variant (de første er vanlige; det døde kjøpesenteret er nivå 48, der brevet om møbelbutikken i et dødt senter
  henger). Test: `mall-school-variants.test.js`.
- Idrettsgulv i gymsalen: nytt belegg «Sports floor» (`FINISH.COURT` i `core/finishes.js`, også i Floor finish-verktøyet) med lyst
  lønnetre i smale staver og svak lakkglans (`textures/court.js`, egen gulvflate i `world/surfaces.js`, med i lyskartet),
  lagt foran tribunen i gymsalen (`gen/school-layouts.js`). Midt på ligger baneoppmerkingen (ny gjenstand `courtlines`,
  `world/props-court.js`): basketballbane i full størrelse når salen har plass (ellers skalert ned), malte felt under kurvene og
  volleyballbane i rødt, i tre fargesett. Den måler idrettsgulvet rundt seg (`core/court.js`), så den passer salen uten lagrede mål;
  står den på vanlig gulv, fyller den det åpne gulvet. Gjenstander der alle delene er `overhang`, sentreres ikke lenger
  (`world/objects.js center`). Test: `court.test.js`.
- Basketkurv på stolpe og resultattavle i gymsalen (CC BY 4.0: «Basketball Hoop» av Thomas Weeden og «School Score Board Sign» av
  Fezy, i `core/object-catalog-props.js`, kreditert på About-siden). Kurvene står med ringen 3,05 m over gulvet rett over kurvene
  i baneoppmerkingen (`basketSpots` i `core/court.js`, `rim` i katalogen og `off` innenfor ruten); er banen for liten til felt,
  brukes de gamle veggkurvene. Også på eksamensdagen (Noclip nivå 56) blir kurvene og tavla stående, med pultradene rundt. Tavla henger på langveggen uten tribune, ellers på en endevegg, så nær midten som veggen er hel.
  Gymsalens møblering er flyttet til `gen/furnish-gym.js`. Nytt i katalogen: `keepWall` (ingen vinduer bak gjenstanden, `gen/windows.js`;
  `rand()` trekkes som før, så andre vinduer er uendret). Nytt i modellsteget: `model.json.glow` (materialer som bare lyser får
  lysfargen som grunnfarge – sifrene på tavla ble ellers svarte). Test: `court.test.js`, `prop-models.test.js` (tåler nå `turn`).
- Nytt gulvbelegg «Grass» (`FINISH.LAWN`, også i Floor finish-verktøyet): landskapets gress som gulv. Belegg med eget gulv
  (`floor` i `core/finishes.js`: idrettsgulvet og gresset) får hver sin flate og sitt materiale (`finishFloor_<verdi>`), i stedet
  for én kode per belegg.
- Landskapet: himmelen «Overcast» er nå overskyet også i gåmodus – bare dis i stedet for blå himmel med skyer (`white` i
  `world/sky-dome.js`), og litt dempet lys.
- Arkitektur: kjøpesenterets kuppel, fontener med kant og glassrekkverk følger temaflagget `atrium` (`hasAtrium` i `core/themes.js`)
  i stedet for temanavnet, speilgulvet følger `mirror` på gulvflaten; `roofPitch` i et utendørs tema gir flatere tak på husene;
  `glowAt` i katalogen gir lys fra et lykthode (uten TV-sus, `view3d/walkmode.js`); `daylight.own` lar et utendørs tema bake
  tiden på døgnet selv (`world/build.js setTime`); dørene i kanten av de åpne nivåene er felles (`gen/edge-exits.js`).
- Rettet i utendørsområdene i Noclip: blokken rundt en krypegang ved inngangen kunne stå som høye murtårn over skuret (massiv vegg
  uten rom rundt seg fikk feltets «takhøyde», nå veggene ved siden av: `world/caps.js`), og bakken utenfor kartet fikk en lang, mørk
  stripe der skuret står (lyset ble hentet i kanten med gangene, nå inne i feltet: `world/outdoor-ground.js`). Stemningen legger heller
  ikke lenger krypeganger ute i et utendørsfelt (`gen/moods.js`): en krypegang er en massiv blokk rundt gangen, og ute på plassen sto
  den som et høyt, frittstående tårn uten tak. Test: `outdoor-seams.test.js`.
- Lydene til tingene i Noclip er gått over (`gen/gate-items.js`): resepsjonsklokken plinger i stedet for å ringe som en skoleklokke
  (ett pling, to, eller et forsiktig), kassen slår inn med klokke og skuff, skrivemaskinen har vognklokke, kortregisteret blas i,
  brusautomaten slipper en boks, håndkontrollen piper, TV-en suser (ikke en pasientmonitor), og vekkerklokken på nivå 1 ringer som en
  vekkerklokke, ikke som en telefon. Nye syntetiserte lyder i `audio/gate-sounds.js`. Tingen selv kan lage en lyd der den står før det
  som skjer (`strike`: man hører sin egen klokke før svaret langt borte). Brevene rasler når man tar dem ned og legger dem bort,
  radioen klikker når man slår den av og på (`audio/handling.js`), og låste dører gir lyd når man prøver dem. Test: `gate-sounds.test.js`.
- Noclip: telefonen har stemme. Når man svarer, hører man i røret det teksten sier – en stemme som spør «…June?», en som snakker med
  noen andre langt borte, en som teller sakte, pust, en summetone, dine egne fottrinn, en trillevogn og høyttalerklokken – og to nye
  samtaler (`audio/phone-calls.js`, `audio/phone-voice.js`: formantsyntese, smalt som i et telefonrør; `playPhone` kan vente).
- Noclip: TV-er som viser deg selv. På seks nivåer (og etter tingen ved sperren på 50 og 92) viser TV-ene rommet fra et
  overvåkningskamera høyt oppe som dreier etter deg, med deg i bildet (`gen/cctv.js`, `view3d/noclip-cctv.js`; nytt `event: 'feed'`).
- Rettet `docs/models.md`, der en redigering med `$` i erstatningsteksten hadde satt inn hele dokumentet to ganger.
- Mezzaninen, et nytt Level 0-nivå i Noclip (nivå 97, `gen/mezzanine.js`): man kommer inn på en smal gang høyt oppe langs
  veggene i en stor, tom gul sal med høyt tak, og går hele veien rundt der oppe – vernet holder en der, og det er ingen vei ned.
  Nede står en seng der ekspeditøren fra butikken ligger og hviler (`tip` og `lift` på madrassen; ny `still`: animasjonen spilles
  ikke, `world/objects.js`; ny `inBed`: han står ikke «i» senga, `core/objects.js objectFits`), en stol midt i salen vendt mot senga,
  og den høye som vakt ved hodeenden (borte når man har sett ham og ser bort). Brev 97 er skrevet om: Ellis hører butikken, men ingen
  ved kassene – ekspeditøren lente seg også, for lenge siden, og hviler før han går tilbake (derfor er kassene tomme i slutten). Gangene inn og ut ligger oppe på
  mezzaninen (`zoneBase`, `raiseSeams`), og høydeforskjellen legges i områdenes `lift`. Salen er utenfor rekkevidde for det som
  plasseres der man går (`level.below` i `reachableCells`), og stemningens endringer holdes utenfor nivået. Klar luft, og lyset i salen
  bakes fra 3,2 m over gulvet (ny `level.hang` i `world/lighting.js`; ellers 8 m, og gulvet nede ble mørkt). Test: `mezzanine.test.js`.
- Noclip begynner i Level 0 med bakken: det første nivået etter butikken er salen der gulvet skråner ned i hele bredden
  (planløsningen `slope`, før holdt utenfor Noclip). Man kommer inn oppe, ser ut over salen, går ned bakken og ut døren i bunnen
  til labyrinten nede, der gangen videre er. Den høye enden ligger alltid i vest (`traits.slope` i `gen/level0-layouts.js`, satt av
  `gen/zones.js zoneLevel`), og østenden får plass til gangen ut, så den ligger på gulvet nede og ingenting graves gjennom reposet.
  Nivået er fast i planen (`FIXED_LAYOUTS` i `gen/noclip-levels.js`); de andre Level 0-nivåene har samme planløsninger som før.
- Trampoliner i lekerommet: fire størrelser (`trampoline`, `trampolinesmall`, `trampolinelong`, `trampolinebig`; `world/props-play.js`,
  i objektvelgeren under Play). Duken gir etter når man går på den, et hopp går rundt to meter, man spretter videre av seg selv, og
  med hopp holdt inne blir hvert sprett høyere – opp til ca. 3,6 m (`TRAMPOLINE` i `view3d/walker.js`, `walk.bounce` i
  `core/object-walk.js`). Ny planløsning, trampolineparken (`gen/trampolines.js`): en høy hall med et felt av trampoliner tett i tett,
  lange baner inn mot en binge, store trampoliner og en rekke små. To varianter: The Trampoline Park (lys) og The Glow Park (mørk, der
  dukene og stripene lyser selv). I Noclip er de nivå 77 og 46, i stedet for After Closing og The Birthday Party (som ikke lenger er
  i Noclip); The Last Pickup er flyttet til nivå 55, og spesialrommene på 55 og 77 er tatt ut. Små trampoliner står også spredt i
  vanlige lekerom, og lekeballene kommer nå også i lekerom med planlagte rom. Test: `trampolines.test.js`.
- Seks nye lekeromsvarianter (`gen/variants.js`): The Candy Room (rosa, mint og lilla), The Blue Room (blått og turkis, høyt, kjølig dis),
  The Jungle Gym (grønt, tårn og søyler), The White Room (nesten uten farge, lyst og tomt), The Birthday Party (skiftende lys, lavt og
  stappfullt) og The Last Pickup (skumring i vinduene, halvparten av lysene av). Fire nye utseender for lekerommet – Candy, Ocean, Jungle
  og Mono (`core/looks.js`, palettene i `textures/looks.js`) – som også kan velges i editoren. I Noclip står fem av dem på nivå 20, 38, 55, 84
  og 94, i stedet for Level 0-nivåer (`gen/noclip-plan.js`, lagt inn for hånd); Level 0-nivåene etter dem har fått andre
  planløsninger (rundgangen). Test: `playroom-variants.test.js`.
- En kropp man går i (`view3d/player-body.js`; «Michael – LOD Man character» av Egunoff, CC BY 4.0, Mixamo-skjelett, bare det mest
  detaljerte nivået: `model.json dropMeshes`): den synes i speilene, gulvspeilingen og kamerabildene i Night Shift, ikke fra ens egne øyne.
  Modellen har ingen animasjoner, så leddene beveges i koden: gangsteg etter farten (bein og knær, armer og albuer i motfase), rolig pust,
  på huk når man kryper og sittende i stolen i Night Shift (`walker.seatYaw`: kroppen vender mot pulten mens hodet snus). Lyset fra
  lysfeltet der man står. Lastes først når man går. Krediteres på About-siden (`core/player-credit.js`).
  Med lommelykten på løftes høyrearmen fram dit man ser, med en lykt (enkle former) i den knyttede hånden, rettet langs blikket – så den
  synes i speilet. Strålen kommer fortsatt fra øyet; `withFlash(material, albedo, near)` lar den ikke lyse opp kroppen nærmest øyet.
- Night Shift, en ny spillmodus (More ways to play, Game-menyen, `app/#shift`): du sitter i et glassbur av et vaktrom midt i en stor hall,
  med åtte fløyer rundt i hvert sitt tema (kontor, skole, basseng, hotell, sykehus, lekerom, parkeringshus, Level 0). Space løfter skjermen
  med kamerabildene (← →), L spiller en lyd der for å lokke skyggen bort (den svevende, sorte skikkelsen fra Uncanny og Nightmare,
  `view3d/monster.js` via `view3d/shift-figure.js` – ikke den høye, som i Noclip er en stille vokter).
  Den tåler ikke å bli sett på lenge (`gen/shift-gaze.js`): med blikket på den bygger det seg opp forstyrrelse – på kameraet blir
  bildet urolig (linjer forskyves, striper med sne: `uFeedOn` under 1 i `world/object-shader.js`, `setSignal` i `world/objects.js`),
  gjennom glasset blafrer lysrørene i hallen – og så drar den mens man ser på: svever bortover mot neste punkt, gjennom vegger om det
  trengs, eller bort fra kameraet om neste punkt er i en annen fløy (`Stalker.leave`, `view3d/shift-drift.js`). Man kan holde den, men
  ikke for alltid (`stare` i `NIGHTS`: 20 s natt 1, 9 s natt 7). Ved døren, der den ikke har noe sted å dra, faller bildet ut (NO
  SIGNAL) eller lyset går i 1,6 s i stedet, og da er den usett; blikket holder den der, men får den ikke bort lenger – det gjør lyden. TV-en suser ikke (`walk.staticLevel`), bare kort når bildet faller ut, og teksten på skjermen står
  inne i selve bildet (glasset målt på nytt, `SHIFT_TV.glass`). Test: `shift-gaze.test.js`. Den beveger seg bare når ingen ser den – kameraet på skjermen eller
  du gjennom glasset – og står den usett i døråpningen lenge nok, er natten over. Sju netter (natt n har n + 1 fløyer åpne), 00:00–06:00 på
  åtte minutter, likt for alle; fremgangen lagres (`loadRuns().shift`). Bygget og grafen: `gen/shift.js`, `gen/shift-graph.js`; den høye:
  `gen/shift-ai.js`; i gåmodus: `view3d/shift-run.js`, `shift-screen.js`, `shift-figure.js`; sidene: `ui/shift-dialog.js`.
  TV-en på pulten viser kameraet man har valgt (i stedet for sne-støy: `setFeed` i `world/objects.js`, `uFeed` i `world/object-shader.js`,
  tegnet 8 ganger i sekundet i et lite mål), og ser man på den, ser man på kameraet; ← → og L virker også med skjermen nede. Hørte den lyden, kommer fjerne fottrinn fra den
  kanten litt etter (`SHIFT_STEPS`); ellers ingenting.
  Man sitter fast i stolen og kan bare snu seg (`walker.seated` i `view3d/walker.js`), og Space zoomer inn til TV-en til rammen fyller
  bildet, i stedet for å bytte til kameraet (`view3d/shift-monitor.js`); navnet, REC og tiden står på glasset.
  Vaktrommet er møblert som et vaktrom: pulter på hver side med terminal, telefon, kaffekopp, papirer, skrivemaskin og bordlampe,
  arkivskap og skuffeseksjon, vannkjøler og en ekstra stol (`hubLevel` i `gen/shift.js`; `shift.test.js` sjekker at alt får plass).
- Natt i landskapet på nivå 12 i Noclip: lampen som åpner veien videre (sperren, `event: 'night'`) slår av dagen – over fem sekunder går
  himmelen over i mørkeblått med stjerner og en måne der solen sto (så skyggene stemmer), og månelyset (`NIGHT_LIGHT` i
  `world/sky-dome.js`) ganges inn i det bakte lyset, gresset og tåken (`world.setNight`, `view3d/viewer.js`, `view3d/zones.js`,
  `view3d/fog-light.js`). Natten står resten av turen.
- Himmelen i sidepanelet gjelder også landskapet (`SKY_TIMES` i `world/sky-dome.js`, `world.setTime` i `world/build.js`): Golden hour
  (varm himmel med en glød rundt solen, varmt lys), Dusk (oransje og rosa mot horisonten, mørk lilla oppover, de første stjernene, dempet
  lilla lys) og Night (stjerner, måne og månelys). Lyset ganges inn i lysfargen og tåken i gåmodus; oversikten er lys som før, så man ser
  hva man tegner (`view3d/viewer.js`). Disen i himmelkuppelen følger tåkens faktiske farge, så åsene og himmelen møtes (`view3d/fog-light.js`).
- Faksen på nivå 14 mater ut et hvitt A4-ark i små rykk når man trykker start (`view3d/gate-page.js`, `event: 'page'`), som blir liggende i brettet.
- Varianter for lekerommet (`gen/variants.js`): The Quiet Nursery (lavt, lyst og tomt), After Closing (falmet, dunkelt, døde lysrør),
  The Glow Room (neon og lilla eller kaldt lys), The Giant Playground (6–8,5 m under taket, ballhav og tårn) og The Soft Tunnels (lavt og
  trangt) i tillegg til den vanlige. De seks lekeromsnivåene i Noclip har hver sin (`gen/noclip-plan.js`, satt for hånd – planskriptet
  gir dem neste gang det kjøres); før var de like bortsett fra tapetet.
- Speilene over vaskene speiler rommet i gåmodus (`world/mirrors.js`): det nærmeste speilet man ser forsiden av, innen 7 m, får en
  speiling (Reflector, 448 × 620) rett foran glasset; de andre er matt glass som før. Den tegnes før hovedbildet som gulvspeilet i
  kjøpesenteret, bare når speilet er i bildet, uten vann og møbler lenger unna enn 14 m, og er av med Effects: Reduced og i oversikten.
  Man ser ikke seg selv – det er ingen kropp å se.
- Sperren mellom nivåene i Noclip: på nivå 1–99 er døren ut av nivået låst (en lukket dør helt i vestenden av gangen ut; med trapp opp,
  vann eller en dør i gangen er det døråpningen ved skjøten, i landskapet døren i skuret) til man har funnet nivåets ting og brukt den
  med E. Hundre faste ting (`gen/gate-items.js`, 99 nivåer): en vekkerklokke som ringer, en bjelle, en radio mellom to stasjoner, en
  skrivemaskin, en sikringsboks … – hver med sitt eget verb og sin egen reaksjon: en egen tekst, en lyd, eller noe som skjer (lyset dupper
  eller går, tingen snur seg eller er borte, lyden kommer igjen bak en eller langt borte). Tingen står i den lengste halvdelen av veien
  fra inngangen, oppå et bord eller en pult om det går (`gen/noclip-gates.js`), og lager en svak lyd av og til fra der den står, hørbar
  lenger unna i store nivåer (`audio/gate.js`). Når den er brukt, går låsen opp med et dunk fra døren, og døren glir opp
  (`view3d/noclip-gate.js`). Døren er aldri låst fra den andre siden, og et nivå man har åpnet, er åpent resten av turen.
- 47 nye gjenstander fra modellpakkene (CC BY 4.0, delt med `model.json split`; `core/object-catalog-packs.js`, `object-catalog-home.js`):
  kafébord og kafestoler, flyplasseter, hyllereoler og et varebord til butikkene, en iskiosk (i kjøpesentergatene og ved stien i
  landskapet), gatelykter, baderinger, sykehusting (respirator, datavogn, benk, resepsjonsdisk, brannskap, mopp og bøtte), hotellting
  (bjelle, bagasjetralle, koffert, bordlampe, sidebord, lenestol), kontorting (oppslagstavle, skrivemaskin, kortregister, kaffetrakter,
  perm, papirbunke, EXIT-skilt, faks) og ting fra et hjem (sikringsboks, vekkerklokke, kjele, komfyr, kjøleskap, søppelspann,
  søppelsekk, klessnor, vase, figur, rutete lenestol, klappstol, lampe). Spredt i temaene der de passer (`PLANS` og rommene etter funksjon).
- Ekspeditøren i butikken i Noclip snakker: E foran disken gir en innspilt replikk («Come back on a Saturday. It's nicer on
  Saturdays.»), fra der han står og med teksten som undertekst, én gang per tur og ikke i lørdagsbutikken (`view3d/noclip-cashier.js`).
  Innspilte replikker ligger i `speech/` og lastes av `audio/speech.js` (`docs/audio.md`).
- Head bob i Settings (Full / Reduced / Off, `settings.headBob`, `HEAD_BOB` i `view3d/walker.js`): hvor mye blikket går opp og ned og fra
  side til side når man går – mindre eller ingen for dem som blir uvel av det. Drømmegangens demping kommer i tillegg.
- Navn første gang et rom lagres (`nameDialog` i `ui/dialogs.js`, fra `save` i `app/actions.js`): forslaget er rommets navn, markert, og
  Enter lagrer; Cancel lagrer ikke. Så blir ikke My rooms full av «New room». Opplæringens siste steg sier det samme.
- Opplæring i editoren, «Your first room» (`core/tutorial.js` med stegene og sjekkene, `ui/tutorial.js` med kortet, `styles/tutorial.css`):
  åtte korte steg i et tomt rom på 24 × 16 m – gulv, et rom til med Rectangle, en døråpning mellom dem, et basseng, lys, 3D-visningen,
  en gåtur og lagring. Hvert steg går videre av seg selv når rommet (eller det man har gjort) viser at det er gjort, regnet fra da
  steget begynte; knappen eller stedet steget gjelder, er markert. Skip step og End tutorial når som helst, og kortet skjules i
  gåmodus. Til slutt forslag til verktøy å prøve (etasjer, sklier, gjenstander, vinduer). Startes fra Help → Editor tutorial og fra
  Tutorial på Create-siden i hovedmenyen, og tilbys én gang første gang man går inn i editoren derfra (`settings.tutorial`).
  Nettlesersjekk: `scripts/check-tutorial.mjs`.
- Bølgesklien: en bred (2,4 m), rett sklie med høye sider og tre bølger som vokser mot bunnen, som familiesklene i badeland. Valget
  Open/Tube/Wave i skliverktøyet i editoren (`slideShape`), lagres som `wave: true` (eldre programmer leser den som en vanlig renne).
  Banen, kollisjonen, innstigningen (hvor som helst på tvers) og rekkverksåpningene bruker bredden (`WAVE`, `half`, `rise` i
  `core/slides.js`); 3D i `world/slide-wave.js`. Genereres fra en plattform i strandbassenget. Tester: `slide-wave.test.js`.
- Mer variasjon i Poolrooms (ikke i Noclip, der nivåene er faste):
  - Tre nye planløsninger (`gen/pool-halls.js`): konkurransehallen (langt basseng med baner, banetau, startpaller, stupegrop og tribune),
    badehuset (garderober, dusjrom, boblebad, badstuer og fotbad i gangene) og strandbassenget (dybden øker i trinn fra 0,3 til 3 m,
    øyer og bølgesklien). Planløsninger kan holde motiver unna (`noMotifs`: ingen søyler midt i banene).
  - To nye varianter: The Lido (dagslys gjennom vinduene) og The Steam Baths (varm, tett damp og få lys), og to nye flisfarger
    (Lilac og Butter).
  - Nye gjenstander av former (`world/props-pool.js`): banetau (står fast i vannet: nytt flagg `inWater`, lengden i `o.v`), startpall og
    dusj. Dusjrommene møbleres i `gen/furnish-baths.js`.
  - Noclip er uendret: rundgangen i Poolrooms er låst til de fem gamle planløsningene (`noclipLayouts`), og variantene har
    `noclip: false`; fingeravtrykk av alle hundre nivåene er likt før og etter. Tester: `pool-halls.test.js`, og `noclip-variety.test.js`
    sjekker at de nye ikke er med.
- Mer variasjon gjennom de hundre nivåene i Noclip:
  - Rytme i størrelse og tetthet (`gen/noclip-rhythm.js`): noen nivåer er ett rom man krysser på ti sekunder, noen er enorme haller,
    noen nesten tomme og noen stappfulle – aldri to like på rad, og en pustepause etter de største.
  - To nye overganger mellom nivåene: en lukket dør man må åpne, og en krypegang over skjøten man må krype gjennom (`gen/seam-kinds.js`).
  - Den høye står der brevene nevner ham (brev 22, 45, 67 og 84), langt borte eller bak en, og er borte når man har sett ham og ser bort
    («It doesn't walk while you're watching it», `view3d/tall-one.js`).
  - Telefoner som ringer når man nærmer seg (E svarer: bare sus og noe langt borte), og låste dører med nøkkelen et annet sted i nivået,
    aldri på veien videre (`gen/noclip-things.js`, `view3d/noclip-things.js`, `audio/phone.js`). Ny gjenstand: nøkkel.
  - Hvert nivå har sitt eget navn på tittelkortet, hentet fra brevet som henger ved inngangen («The Second Bell», «Gate 0», «You Were
    Never Lost») – før var det variantens navn, bare 28 ulike på hundre nivåer (`gen/noclip-names.js`).
  - Tre nye prestasjoner: It only arrives, Somebody's calling og The spare key. «It looks tired» sier nå at den høye står ved døren.
  - Spesialrommene er planlagt på nytt. Nettlesersjekk `check-noclip-things.mjs`, tester `noclip-variety-more.test.js`.
  - Hendelser i nivåene (`gen/noclip-events.js`, `view3d/noclip-events.js`): 47 av de hundre nivåene har et lite øyeblikk, fast for
    alle – en radio som spiller en gammel vals et sted i nivået (høres gjennom veggene før man finner den; E slår den av og på), én lyd
    langt borte fra et fast sted når man er halvveis (en heisklokke, en høyttaler, en dør som går igjen …), lyset som dupper og stotrer
    et par sekunder og kommer tilbake, eller fottrinn som gjentas like etter, svakere. Lyset og ekkoet bare når nivåets stemning er
    Liminal/Abandoned eller verre (valget på Noclip-siden gjelder). Ny gjenstand: gammel radio (`radio`, av enkle former), med egen
    syntetisert lyd (`audio/radio.js`, lages i bakgrunnen) som lydkilde i rommet (`audio/placed-sources.js`).
  - Gallerier (`gen/galleries.js`): i 13 nivåer har et stort rom en etasje til – et galleri langs den lengste veggen med trapp opp,
    rekkverk og søyler under kanten, og høyere tak rundt. Man ser ned på der man nettopp gikk.
  - Tre nye overganger mellom nivåene (`gen/seam-kinds.js`, bygget i `gen/zone-corridor.js`): en gang som står under vann fram til
    døråpningen (man vasser gjennom), en mørk gang med en farget LED-stripe under taket, og en gang der hele taket er et lyspanel.
    De står der rundgangen før hadde en vanlig gang, så de andre overgangene er der de var.
  - Gangbyggingen er flyttet fra `gen/zones.js` til `gen/zone-corridor.js` (uendrede nivåer). Fontener lages ikke lenger i vann inntil
    en døråpning (`core/fountain-jets.js`). Tester: `noclip-events.test.js`, `galleries.test.js`, `seam-kinds-new.test.js`;
    nettlesersjekk `check-noclip-variety.mjs` (bilder i `node_modules/.cache/noclip-gallery*.jpg`, `noclip-seam-*.jpg`).
- 20 nye lyder i rykk og napp, syntetisert som de andre (`audio/eerie-rooms.js`, `audio/eerie-places.js`): drypp, plask, banking i rørene,
  tasting, nålskriver, heisklokke, en dør som går igjen, lysrør som tenner, handlevogn, en høyttalerstemme ingen forstår, rasling i
  ventilasjonen, veggklokke, ball som spretter, pipeleketøy, huske, bildør, nøkler, transformator, vind og fugler. De er spredt jevnt:
  tre nye i hvert tema, og hver lyd i ett til tre temaer (`sound.eerie`; tabellen i `docs/audio.md`). Ny hjelper `resonator` i
  `audio/buffers.js`. Test: `eerie.test.js`.
- 14 nye gjenstander fra sju modeller (CC BY 4.0, `core/object-catalog-props.js`): flipperspill, kofferter, to pappkasser,
  rullestol, kantinebord med benker, kritt-tavle, og fra en kontorpakke vannkjøler, høyt skap, skuffeseksjon, krakk, bordtelefon og en
  liten kaktus. Alle er i objektvelgeren og møblert inn der de passer: flipperspill i spillehallene i kjøpesenteret, lekerommet,
  kjelleren og (sjelden) Level 0; kofferter på flyplassen og hotellet; kasser i kjelleren, parkeringshuset og kontorets rom; rullestoler
  på sykehuset; langbord i skolens kantine og kritt-tavle i noen klasserom; vannkjølere, skap og skuffer på kontoret, sykehuset, skolen,
  kjøpesenteret og flyplassen; telefon og kaktus på pultene. Pakkene deles i modellsteget (`split` med nøyaktige nodenavn: `Object_3# Endringslogg

Alle merkbare endringer i prosjektet føres her.
Formatet følger [Keep a Changelog](https://keepachangelog.com/no/1.1.0/), og prosjektet
bruker [semantisk versjonering](https://semver.org/lang/no/).

).
  Test: `prop-models.test.js` (kreditering, filstørrelse og at målene i katalogen stemmer med modellene).

- Gress og blomster i The Meadow (`world/meadow-grass.js`, `world/meadow-flowers.js`, felles GLSL i `world/meadow-glsl.js`): i gåmodus står
  rundt 115 000 gresstrå og blomster rundt en, som instanser i en rute som gjentar seg rundt kameraet (de står fast i verden), med vind.
  Stråene bøyer seg, vokser i tuer og er mørke nederst; blomstene er prestekrager og lilla engkarse i tepper, smørblomster spredt overalt
  og rosa kløver og blåklokker i sjeldnere flekker, med kronbladene skåret ut i shaderen. Høyden, hvor det er gress (ikke på stien, i
  husene eller i vannet) og lyset hentes fra to små kart (`world/meadow-cover.js`, ren logikk) som lages med flatene – i bakgrunnstråden i
  Noclip, så det ikke hakker (`packMeshes` slipper typede arrayer gjennom). Flekkene (`world/meadow-patches.js`) deles med bakken
  (`meadow: true` på gulvet, `USE_MEADOW` i `world/materials.js`): langt unna er blomstene flekker i bakken, og gressteksturen blandes med
  seg selv dreid så den ikke gjentar seg synlig. Effects: Reduced gir færre strå (`grassDensity` i `core/graphics.js`). Tester:
  `meadow-cover.test.js`; nettlesersjekken ser at gresset bare vises i gåmodus.

### Endret
- Nattbordet, kopimaskinen, bokhylla og veggreolen er modeller i stedet for enkle former (samme id, så lagrede rom får dem), og
  kafébordene er kafébord med to til fire stoler rundt (`cafeSet` i `gen/furnish-sets.js`; den bygde «Café table» finnes fortsatt i
  objektvelgeren). Butikkene får hyllereoler to og to, flyplassen flyplasseter ved gatene, sykehusets venterom resepsjonsdisk og benker,
  soverommene bordlampe og vekkerklokke på nattbordet, kjøkkenene kjøleskap, komfyr og kaffetrakter, tørkerommene klessnorer.
- Noclip bruker alle variantene og planløsningene i Poolrooms: The Lido på nivå 18 (konkurransehallen) og The Steam Baths på 74
  (badehuset), og det grunne bassenget på 86 er strandbassenget (`LAYOUT_ORDER.pool` i `gen/noclip-levels.js` har alle åtte, og
  `noclip: false` er borte fra variantene). Nivåene settes inn med `REPLACE` i `scripts/plan-noclip-levels.mjs`, så resten av de
  hundre nivåene er som før; spesialrommene er planlagt på nytt. Brev 18, 67, 71, 74 og 90 er skrevet om så de nevner stedet de henger.
  Områdene som bygges for seg (betongsalene, landskapet), er flyttet til `gen/zone-own.js`. Tester: `noclip-levels.test.js`,
  `noclip-variety.test.js`, `pool-halls.test.js`.
- The Meadow ser ut som et ekte landskap:
  - Bare himmel over horisonten: byen, trærne og åsene nederst i himmelbildet viskes ut i disen (`SKY.cut` i `world/daylight.js`,
    `world/sky-dome.js`), og tåken har himmelens farge ved horisonten (`#aab4c4`).
  - Runde åser i stedet for kjegler: terrenget går glatt (Catmull-Rom) gjennom rutehjørnene (`terrainAt`, ny `terrainNormal` i
    `core/terrain.js`, normal per hjørne i `world/terrain-floor.js`), og generatoren (`gen/meadow.js`) lager brede, lave hauger og en lang
    bølge, senker alt så den bratteste skråningen er 0,22 m per rute (`ROUND`, så `limitSlope` ikke kapper toppene), lar bakken gli mykt
    ned mot hagene (`SHOULDER`) og glatter etterpå. Husveggene går 5 cm lenger ned, så den glatte bakken aldri slipper under dem.
  - Bølgende åser utenfor gjerdet (`groundHeight` i `world/outdoor-ground.js`): flat inntil feltet (og forbi skurene i Noclip), så lave
    hauger og høyere åser lenger ut som forsvinner i disen. Rutenettet er tettere, med normal per hjørne.
  - Frodigere gresstekstur (`textures/meadow.js`).
- Kartet i Noclip (`view3d/minimap.js`, tegningen i den nye `view3d/minimap-draw.js`): det store kartet (M, og nå også Tab) dekker nesten hele
  skjermen i stedet for en sirkel på 560 px, og man går og ser seg rundt som vanlig med det oppe – kartet følger med. Før sto man stille og
  gåtastene flyttet kartet. Nå flytter musa kartet mens høyre museknapp holdes nede (`WalkInput.secondary`), og kartet glir tilbake når man går.
  Øverst nivået med navnet og hvor langt man er kommet, nederst en forklaring (pil, brev, vann, skjøt) og tastene; vann vises i blått.
  Hvert område tegnes som et bilde med én piksel per rute, bygget på nytt bare når noe nytt er sett, så det store kartet er billig også
  helt utzoomet (1,5–18 px per meter). På berøringsskjerm lar det store kartet spaken og knappene være fri.
- Ingen dører ut og ingen kassetter når man går i sitt eget rom: utforsker man kartet sitt, havner man ikke plutselig et annet sted.
  Rom som lages i editoren (New room, Generate/Random, en etasje på nytt) får dørene til ingensteds gjort om til vegg
  (`closeExits` i `gen/exits.js`), og i rom som har dem likevel (eksempler, eldre rom, dører man setter inn selv) fører de ingen steder:
  ingen tekst, E gjør ingenting, og drømmegangen går ikke mot dem (`homeWalk` i `view3d/explore.js`, `walk.exitsOff`, `exits` i
  `Autopilot`). Kassetter legges bare ut på genererte nivåer i spillmodusene. Hintet om døren til ingensteds er borte. Spillmodusene er
  som før. Tester: `close-exits.test.js`, `autopilot.test.js`; `check-mixed-floors.mjs` sjekker at et eget rom er uten kassetter.
- Heisene er retro inni: børstet stål i paneler på en halv meter med fuger, håndlister i messing på tre vegger (med braketter), karm,
  knappepaneler, plate til etasjelampene og en ramme rundt taklyset i messing, og et gummigulv med knotter (`textures/lift.js`). Stålet og
  messingen speiler lyspanelet i taket og rommet rundt uten ekstra tegnepass – speilbildet flytter seg når man går, er trukket ut langs
  børstingen og slukner med lyset (`world/metal.js`, `metal` i `surfaceMaterial`, `uMetalLamps` fra `world/lift-doors.js`). Før var det
  ensfargede grå plater. Nytt materiale `liftTrim`; panelene har UV i meter.
- Testturen i Noclip kan startes i programmet: Ctrl+G på Noclip-siden åpner testsiden med nivået i et tallfelt (Enter starter). Før gikk det
  bare med `app/#noclip=57`, som man ikke kan skrive i programmet. Testturen lagrer fortsatt ingenting, og PageDown/PageUp går videre
  (`noclipTestPage` i `ui/run-dialogs.js`, `hotkey` i `startPage`). `check-noclip.mjs` går dit med Ctrl+G.
- Stemningene i Noclip gjør det tekstene sier, og tekstene sier det de gjør:
  - Hvert trinn legger noe til. Abandoned beholder rommene som ikke stemmer fra Liminal (før forsvant «Make it wrong» fra nivå 13), og
    Liminal har ingen strømbrudd: der er det rommene som er feil, og strømmen går aldri (`noclipChanges` og `noclipBlackouts` i
    `gen/noclip.js`, valgfri `wrong` i `moodLevel`).
  - Nye tekster på Noclip-siden (`ui/run-dialogs.js`) som sier hva stemningen legger til, og fra hvilket nivå. Før lovet Normal
    «Lights on all the way in» og Liminal «the lights stay on», men nivåene har egne døende lys og mørke rom uansett stemning.
  - Stemningen kan ikke endres underveis i en tur (`lockMood` i `view3d/mood.js`): X gjør ingenting, og velgeren på pause og X i
    hjelpen er skjult. Før kunne man bytte, men bare til neste skjøt. `check-noclip.mjs` sjekker det.
- Gangen inn i neste område i Noclip legges inn først, og kommer man nærmere enn 10 m fra skjøten før naboen er helt inne, legges resten
  inn med en gang (`hurry` i `view3d/zone-show.js`). Før kunne man se et grått tomrom i skjøten (bakgrunnen og tåken) og gå gjennom
  det, f.eks. fra nivå 25 (flyplassen) inn i lagunen på nivå 26: områdene ble lagt inn litt om gangen i tilfeldig rekkefølge.
- Ny slutt på Noclip: døren på nivå 100 står nå i gangen ut, og bak den kommer man rett inn i butikken – gjennom lagerveggen der
  firkanten var, uten svart skjerm. Butikken er et eget område i verdenen (`gen/end-store.js`, indeks `LAST_LEVEL`) og har forandret
  seg: lørdag ettermiddag, men tom – ingen bak kassen, ingen firkant og ingen biler på plassen utenfor (`level.deserted`,
  `world/parking.js`). Døren går igjen bak deg, og man kommer ikke tilbake (`noReturn`). Brev 99 sier det allerede («If the store is
  empty, wait by the lamps»): står man stille ved lampen på disken i fire sekunder, er historien slutt (`ENDING.WAIT`). Sluttsiden er
  skrevet om; brevene er de samme. Kartet kaller området «THE STORE», og det er ingen strømbrudd der. Tester: `end-store.test.js`,
  nettlesersjekken `check-noclip-ending.mjs`.
- Den høye ved døren på nivå 100 er en ekte modell: en skannet figur på 2,4 m (`scale` 1,135) (`long_man_standing`, CC BY 4.0, alban), malt helt svart
  i modellsteget (nytt valg `color` i `model.json`, `scripts/models.mjs`) – en silhuett uten ansikt, som i brevene. Den står inntil døren
  med ryggen mot veggen; modellen har ikke skjelett, så den kan ikke sitte. Brev 94 sier nå at den står. Den gamle sittende figuren av
  enkle former er fjernet (`world/props-story.js`).
- Overgangen mellom nivåene i Noclip går gjennom en dør: alle gangene (unntatt krypegangen) har en døråpning – eller buen eller den
  lukkede døren, etter typen – rett vest for skjøten, og østsiden av karmen er grensen der temaet skifter. Før skiftet temaet midt i
  gangen, rett fra gult tapet til kontor. Døråpningen står i midtre rad (også i de smale gangene) og på toppen av trappen der gangen går
  opp eller ned (`SEAM.DOOR`, `seamDoorX` og `doorway` i `gen/zones.js`). Begge områdene klippes 1 cm øst for skjøten, så bare det
  vestre tegner karmen (`view3d/zone-clip.js`); døråpningen sto før to ruter unna skjøten for ikke å flimre. Det smale lyset i den
  smale gangen er flyttet en rute østover, ut av døråpningen. Test: `seam-kinds.test.js`.
- Ikke noe blink lenger når man krysser til et nytt tema i Noclip: eksponeringen, tåketettheten, fargebehandlingen og bloomen byttet til
  det nye temaets i ett bilde, for hele bildet. Nå glir de over på drøyt et sekund (`view3d/look-ease.js`, `viewer.lookEase`); ellers
  settes de som før med en gang. Test: `look-ease.test.js`.
- Krittpilen på nivå 4 (brev 4: «I'm going the way the arrow points») henger nå på en vegg der den peker videre innover, mot neste skjøt;
  før fikk den tilfeldig retning (`gen/story.js`). Test: `story.test.js`.

### Ytelse
- Noclip: spørsmålene «er det noe å bruke her?» (brev, telefon, nøkkel, radio, ekspeditør, sperren) regnet ut gjenstandens stilling på
  nytt hver ramme – og `objectPose` alene går gjennom alle gjenstandene i området. De deler nå `view3d/pose-cache.js` (`posed`).
- Night Shift: kamerabildet på TV-en tegnes ikke mens man ser en annen vei (hele anlegget ble tegnet 8 ganger i sekundet uansett).
- Speilene og gulvspeilingen slår opp kroppen én gang i stedet for å lete gjennom scenen hvert bilde; ingen nye vektorer per speil.

### Rettet
- Kartet i Noclip avdekket ingenting når man sto på hevet gulv (oppe på bakken i Level 0, et galleri): det så fra 1,5 m over null,
  under gulvet man sto på. Nå ser det fra øyehøyde over gulvet man står på, til øyehøyde der man ser (`world/discover.js reveal`).
  Den høye som forsvinner (`view3d/tall-one.js`) regner sikten på samme måte.
- Ekspeditøren i butikken i Noclip svarte ikke på E når man hadde fullført spillet før: nye turer begynner da i lørdagsbutikken, og der
  var han gjort taus (`view3d/noclip-cashier.js`). Nå sier han replikken sin der også.
- Speilene over vaskene speilet ikke i etasjene over bakken eller i flyttede Noclip-områder: speilflaten ligger i rommets gruppe, men
  fikk gruppens plass lagt til én gang ekstra (`world/mirrors.js`), så den havnet et annet sted og speilet sto matt.
- Lyset som dupper når en ting i sperren brukes (Noclip): gikk man over i neste område mens det pågikk, ble strømbrudd-lyden hengende
  (`view3d/noclip-gate.js _enter`).
- Lydene fra telefonen, sperren og Night Shift (`audio/phone.js playPhone`) kobler fra hele kjeden når de er ferdige, ikke bare kilden.
- Gjenstander i landskapet svevde over skråninger (iskiosken især): de sto på bakken midt under seg. Nå står de på det laveste punktet
  under hele fotavtrykket (`terrainSpan` i `core/terrain.js`, `core/object-pose.js`; gjerdene følger fortsatt terrenget på midten), og
  iskiosken settes bare der bakken under den varierer med høyst 35 cm. Iskiosken er 30 % større (3,7 × 4,1 m, 4 m høy).
- Veggklokkene hadde ingen visere: klokkeglasset (gjennomsiktig i kilden) ble tegnet tett foran dem, siden gjenstandene tegnes uten
  gjennomsiktighet. Glasset fjernes nå i modellsteget (`model.json dropMaterials`, `scripts/models.mjs`).
- Butikkfasader under et høyere tak (matsalen i kjøpesenteret, Noclip nivå 8): veggen over fasaden manglet fra taket i butikken og
  opp til hallens tak, og over åpne innganger sto en sjakt uten sider – man så rett gjennom veggen. `world/surfaces.js` bygger nå
  veggen over fasaden (opp fra taket i butikken bak, `shopDoors`) både mot hallen og i sidene av inngangene.
- Bakken utenfor landskapet (`world/outdoor-ground.js`) stakk opp gjennom gulvet i nivået etter i Noclip (gress i Level 13): den
  vises nå bare når man står i landskapet selv (`view3d/zone-clip.js`). Nettlesersjekk i `check-meadow.mjs`.
- Banetauene i konkurransebassenget fløt nesten to meter over vannet: posituren la bunnen av tauet i vannflaten. Gjenstander med
  `inWater` står nå på bassengbunnen (`core/object-pose.js`), så flottørene ligger i vannflaten.
- Nettlesersjekken av «This floor only» (`scripts/check-mixed-floors.mjs`) feilet av og til: et tilfeldig frø som ikke lar seg binde
  til etasjen under, gir riktig nok en melding og et urørt rom. Sjekken prøver da et nytt frø (opptil fire ganger), og feilmeldingen
  viser frøene, temaene og meldingen om etasjen står urørt av en annen grunn.
- Når skikkelsen tok en i Uncanny utenfor Noclip, krasjet spillet (`this.noclip is not a function`): metoden som sender en videre
  (`Explorer.noclip`) ble skygget av feltet med Noclip-turen. Den heter nå `noclipAway` (`view3d/explore.js`).
- Tastaturhjelpen i editoren (?, `helpDialog` i `ui/dialogs.js`) var utdatert: Esc pauser (ikke tilbake til editoren), E brukes også på
  stiger, heiser og ting man finner, 1–8 velger etasje i heisen, stemningen står fast i Noclip, og programmet viser F11 og Ctrl+Q.
- Veggen bak hullet til en stige manglet i etasjen over (man så rett gjennom den): hullet er vegg for kollisjonen, og vegg mot vegg
  får ingen flate. Hullruten tegner nå selv veggene mot naboveggene (`holeWalls` i `world/holes.js`). Veggskiltene (`world/wayfinding.js`)
  hengte seg også på hullet, så de svevde foran stigen; hull hoppes nå over.
- Et kort blink mellom nivåene i Noclip: kameraet var allerede satt etter gåeren når skjøten ble krysset og alt ble flyttet til origo,
  så ett bilde ble tegnet fra et sted like langt unna som flyttingen (ofte inni en vegg). Kameraet og lommelykten flyttes nå med i
  samme bilde (`view3d/zones.js` `_cross`).
- Z-fighting på søyler i bassenger i bygg med flere etasjer: en søyle i etasjen under gikk opp til sitt eget tak og dermed inn i
  bassenget over, der den lå oppå søylen i vannet (eller stakk opp av bunnen som en stump der det bare var vann). Taket over søylene
  senkes nå til undersiden av bassenget som resten av rutene under det (`poolsOver(…, { pillars: true })` i `core/stairwells.js`);
  høyden mellom etasjene regnes som før. Test i `storeys.test.js`.
- Store deler av noen nivåer i Noclip var murt inne og kunne ikke nås: gangene inn og ut gjør de ytterste åtte kolonnene til vegg, og der
  hadde enkelte planløsninger koblingene sine – åpningene mellom hallene i Level 0 (nivå 13), gangen på tvers i kjellerlageret (nivå 50),
  sykehuset på nivå 53 med Liminal (der også den låste døren manglet), og flere. På det verste nådde man under en femtedel av nivået. Nå
  graves det man nådde i rånivået, fram igjen (`reconnect`/`openArea` i `gen/zone-paths.js`, fra `addSeams`); nivåer der ingenting var
  stengt inne, er uendret. Nye tester: `noclip-moods.test.js` bygger alle nivåene med hver stemning man kan velge og sjekker at brevet,
  tingene fra brevet, den høye, telefonen og den låste døren med nøkkelen er på plass, at man kommer gjennom, og (som
  `noclip-levels.test.js` for standardstemningen) at minst 85 % av gulvet nås.
- Strømbruddene i Noclip med Liminal eller Abandoned valgt kom bare når man fortsatte en tur fra nivå 21 eller dypere, ikke når man gikk dit:
  de ble satt opp ved stemningsskiftet (nivå 6 eller 13), før de skulle begynne. Nå settes de opp på nytt når man krysser til et nivå der
  de begynner eller slutter, men aldri midt i et strømbrudd (`view3d/explore.js`).
- Gulvspeilingen i kjøpesenteret i etasjene over bakkeplan: speilet ble satt i etasjens lokale høyde og slått opp med lokale koordinater,
  så det sto en hel etasje for lavt, og speilbildene av bord og stoler gled mye fortere enn man gikk, som mørke skygger over gulvet. Nå
  står speilet i verden og gulvhøyden slås opp lokalt (`world/floor-reflection.js`), og retningen mot kameraet i glansen bruker
  verdenskoordinater (`world/gloss.js`). `check-mall-browser.mjs` sjekker gulvhøyden i et flyttet rom.
- Klokker, tavler, servanter og annet som henger på veggen (og kiosker som må stå mot den) havnet av og til halvveis foran et vindu, en
  dør eller en åpning: vinduene og hjørnene legges inn etter møbleringen. Nå må det være vanlig vegg bak hele bredden (`objectFits`), og
  det som ikke lenger har det etter vinduene, hjørnene eller glassvegg-motivet, tas bort (`stillBacked` i `core/objects.js`). Vinduet
  på husene i landskapet er selv et vindu (`window: true`) og henger der det skal.
- Gjenstander som sto inntil der gangene inn og ut av et område i Noclip ble gravd, ble stående halvveis i veggen; nå tas alt som ikke
  lenger får plass, bort (før bare det som hang på veggen).
- Gjennom en åpen skurdør i landskapet i Noclip så man tvers gjennom skuret og ut i landskapet (nabonivået er skjult ute i feltet, ellers
  stod det der, sett utenfra). Mens det er skjult, har skuret nå en mørk ende der skjøten er (`view3d/shed-curtain.js`); inne i skuret
  er den borte, og nabonivået synes. På dørstokken vises ikke lenger et tverrsnitt av nabonivået (gresset synes rundt det), og «inne i
  skuret» betyr mellom veggene: rett utenfor skurveggen sto nabonivået før midt i landskapet. Nettlesersjekken `check-meadow.mjs` sjekker
  endeveggen.
- Krittet på gulvet i Noclip (brev 51: «Ellis. You're leaving a trail …») flimret og forsvant delvis: gjenstander settes med bunnen på
  gulvet, så de 3 millimeterne krittet skulle ligge over det, forsvant, og det lå i samme plan som gulvet. Kritt og annet som ligger flatt på
  en flate (`decal` i `world/props-story.js`) tegnes nå foran den med polygonforskyvning (`world/objects.js`), også krittet på veggene.
- Flimring i overgangen mellom vindusfeltet og inngangen til en butikk i kjøpesenteret: avslutningen av vinduet lå i samme plan
  som sideflaten på fasaden og den ytterste sprossen. Mot en åpen inngang ligger den nå 2 mm ut i inngangen, og listen over en
  dør stopper 2 mm før kantene (`world/shopfronts.js`). `mall-details.test.js` sjekker alle dører og innganger.

## [0.6.0] – 2026-11-08

### Lagt til
- Mer variasjon i de hundre nivåene i Noclip. Temaene og variantene planlegges av `scripts/plan-noclip-levels.mjs` (skriver
  `gen/noclip-plan.js`):
  - Alle temaene får et fast antall, jevnt fordelt: Level 0 22, kontoret 11, bassengene 9, hotellet 8, kjøpesenteret og skolen 7,
    sykehuset, parkeringshuset, kjelleren, lekerommet og flyplassen 6, landskapet 4.
  - Minst fem nivåer mellom to av samme tema (tre for Level 0).
  - Alle de 18 variantene brukes, og hvert tema har nok nivåer til at alle planløsningene kommer.
  - Bare brevene som er bundet til et sted, låser temaet (første basseng, hotell, flyplass, skole, kjeller og sykehus,
    møbelbutikken, The Deep End, gate 0, barnetegningen, de hundre brevene, det grunne bassenget). Sju brev som nevnte et sted, er
    skrevet om så de passer stedet de nå henger (3, 26, 36, 39, 45, 54, 80).
  - Landskapet ligger på nivå 12, 36, 59 og 82. Spesialrommene er planlagt på nytt, og Noclip-testene sjekker alle variantene og
    avstanden.
- Nytt tema: **The Meadow** (`meadow`, `core/themes-outdoor.js`), det første under åpen himmel. Et stort felt (88 × 72 m som
  Medium) med åser, en grussti som bukter seg tvers over, og 3–6 hvite trehus langs stien, hvert med hage, stakittgjerde, grind og
  grussti fra døra (`gen/meadow.js`, `gen/meadow-houses.js`). Husene har saltak, vinduer, lamper og møbler (stue og soverom), og
  gjerdet går langs kanten av feltet. Eget løp i `generateLevel`: ingen spesialrom, motiver, krypeganger eller dører til ingensteds.
  Temaet er i temalisten og New room, men ikke blant nivåene i utforskingen, Daily eller de blandede etasjene (`ROAM_THEMES`), og
  et landskap har alltid én etasje.
- Landskapet i Noclip, på nivå 12, 36, 59 og 82 (`meadowZone` i `gen/zones.js`): feltet ligger innenfor gangene (`level.edge`), og hver
  gang ender i et lite hvitt skur med en dør ut mot feltet (`shedFront`) – gangen er inne, med tak (`level.open`: det som er ute,
  regnes fra feltet). Kanten utenfor gjerdet er usynlig (`ghostWalls` i `core/houses.js`), og bakken går videre forbi skjøtene
  (klippes ikke, vises bare i området man er i). Ute i feltet skjules nabonivåene; de vises bare inne i skuret og rett foran døra,
  og da bare tverrsnittet av gangen (fem klippeplan per område i `view3d/zones.js`). Spesialrommene er planlagt på nytt.
- Under åpen himmel (`isOutdoor`, temaer med `outdoor`):
  - Terreng: gulvhøyden er høyden midt i ruten, og bakken går jevnt mellom rutene (`core/terrain.js`; `groundAt`, gjenstandene og
    flatene følger den). Åser tegnes med Raise-penselen; ingen rekkverk eller loddrette kanter mellom terrengruter.
  - Husene finnes av seg selv (`core/houses.js`): det som ikke henger sammen med kanten uten å gå gjennom vegger og dører, er inne
    i et hus. Det får tak, tapet, tregulv og lamper; utvendig er veggene hvit kledning helt opp til takfoten, med saltak og
    gavler (`world/house-roofs.js`). Ingen nye lag i romformatet. Vinduer i en husvegg vender inn i huset.
  - Ingen tak ute, og lamper ute blir ikke til armaturer. Ytterveggen er usynlig: bakken fortsetter (`world/outdoor-ground.js`)
    til himmelkuppelen tar over (`world/sky-dome.js`, øvre del av HDRI-panoramaet Kloofendal 48d Partly Cloudy, Greg Zaal,
    Poly Haven, CC0, i `src/assets/sky/`). Dagslys bakes inn med sol fra samme retning som i bildet, himmellys og skygger fra
    husene og åsene (`world/daylight.js`). Ingen strømbrudd ute.
  - Stien (belegget) får skrå kanter i stedet for trapper (`world/terrain-floor.js`, marching squares mellom rutenes midtpunkter).
  - I oversikten vises husene uten tak, og uten himmel og bakken utenfor, så man ser inn i dem mens man tegner.
- Nye gjenstander i gruppen Outdoors: Picket fence (én meter) og Picket fence (3 m), som står på kanten bak ruten (ny katalogegenskap
  `edge`: hører til sin rad av ruter langs bredden), og House window (vinduet utenfra). Spilene vender ut fra hagen.
- Gjerdet langs kanten av landskapet er en del av landskapet (`world/outdoor-fence.js`, langs den usynlige kanten), ikke gjenstander:
  et landskap holder seg under `MAX_OBJECTS`, så benkene og alt annet blir med når det lagres og deles (før ble de siste kuttet),
  og et landskap man tegner selv får også gjerde. Hagene gjerdes med biter på 3 m der det går.
- Stien får myke kanter: hver rute får en verdi ut fra naboene, og kanten mellom grus og gress legges der den er ½
  (`pathValue` i `world/terrain-floor.js`). Kontaktskyggene under gjenstander i skråninger følger bakken i stedet for å bli
  stukket gjennom av den.
- Noclip har nøyaktig hundre nivåer, alltid de samme og i samme rekkefølge (`gen/noclip-levels.js`): tema og variant per nivå
  etter historien (det første bassenget på nivå 11, hotellet med bjella på 16, flyplassen på 25, skolen på 29, kjelleren på 35,
  sykehuset på 41, parkeringshuset på 45, The Deep End på 52 …), aldri samme tema to ganger på rad, og alle bassengvariantene.
  Hvert nivå lages fra sitt eget frø; et nivå som blir feil, får et annet i `SEEDS` (nivå 1 og 49 har det). Brev nr. n henger
  alltid på nivå n, med tingene det snakker om; et brev man har tatt, henger ikke der resten av turen (en ny tur henger alle der igjen), men nivået er ellers det
  samme. Størrelsesvalget gjelder ikke i Noclip. Continue lagrer bare nivået og avstanden (eldre lagringer fortsetter på samme
  nivå). `noclip-levels.test.js` lager alle hundre og sjekker tema, brev, ting, at alt passer og at man kommer gjennom til fots.
- På nivå 100 ender gangen i en dør (`endDoor` i `gen/zones.js`), med den høye sittende ved siden av. Gjennom den (E) er man
  tilbake i butikken – men den har forandret seg: lørdag ettermiddag, firkanten på lagerveggen er borte, og leselampen står på
  disken; ekspeditøren venter («tell him Ellis says hello»). Sluttsiden sier hvor mange av de hundre brevene man fant. Før kom
  slutten bare med alle hundre brevene og tilbake gjennom firkanten på nivå 1. Brevene som nevnte firkanten ved kanten (88, 89,
  91, 94, 98, 99, 100), handler nå om døren; brev 32 («one level on») og 48 (møbelbutikken i et dødt senter) passer rekkefølgen.
  Prestasjonen It looks tired kommer på nivå 100. Noclip-siden og forsiden sier hundre nivåer.
- Trapper mellom nivåene i Noclip (`LIFT_RUNS`, `seamLift` i `gen/seam-kinds.js`): noen overganger går opp eller ned 1,8 m
  (tre trinn à 0,6 m, tre ruter brede, tak som i et trapperom), i rekker – opp over nivå 13–16, ned over 22–23, opp over
  30–34 osv. – så man klatrer over flere nivåer og går ned igjen. Hvert nivå er fortsatt én flat etasje (like lett å tegne);
  trappen står i gangen på den laveste siden av skjøten (ingen gulv under 0), og med trapp ned i gangen inn henger lappen på
  den flate ruten ved skjøten. `makeZone` gir `lift`; `view3d/zones.js` legger naboområdene i riktig høyde (`zone.y`) og
  flytter alt, også `walker.floorY`, når man krysser skjøten, så området man er i, alltid står i origo.
- Level 0 er mindre labyrintaktig: ny planløsning `rooms` (`gen/level0-layouts.js`) – store, firkantede rom (7–16 m) delt av
  rette, gjennomgående vegger med brede åpninger, og av og til to rom i ett. Den er nå den vanligste i Level 0 (vekt 4,
  det gamle med spredte veggstykker 2), og i Noclip den første og annenhver gang (`LAYOUT_ORDER`), med labyrinten sjelden
  og sist; nivå 7 er ikke lenger The Yellow Maze. Nivå 1 har fått nytt frø (store rom, 52 × 49).
- Film grain i innstillingene (Off, Light, Normal, Strong; `GRAIN`/`grainAmount` i `core/graphics.js`). Eldre av/på leses
  som Normal/Off.
- Rettet: når man kom inn i Level 0 (og når man fortsatte en tur eller hoppet til et nivå), sto halvveggene og de andre
  gjenstandene usynlige til de var bakt, men stengte likevel veien. Skjermen holdes nå svart med «Loading …» til de er på
  plass (`_loadIn` i `view3d/noclip.js`).
- Gatekjøkkenkiosken er bygget inn i veggen (`world/props-kiosk.js`): sidene og fronten over åpningen er i temaets egen vegg
  (tapetet fra `core/looks.js`, UV-er i meter som halvveggen) helt opp til taket (2,2–4 m, høyden er med i `propKey`), med en
  flislagt kant rundt åpningen og det opplyste skiltet på veggen over (eller hengende i åpningen under lave tak). Den
  frittstående kremhvite boksen med stripet markise er borte. Ny regel: kiosken står bare mot en hel vegg like bred som den
  selv – ikke midt på gulvet, mot et vindu eller en vegg som slutter (`backWall` i katalogen, `wallBehind` i `objectFits`);
  derfor ingen kiosker midt i kjellerens handlegate lenger. `kiosk.test.js`.
- Kiosken er mer nøktern og brukt, mindre tegneserie: dempede farger, lysskilt med ujevnt lys bak plasten (mørke ender, døde
  fluer i bunnen, av og til ett dødt rør), disk i slitt laminat med skjøter, skrubbmerker og sparkeplate, benkeplate i matt stål,
  aluminiumskant og hjørnebeskyttere i stål, gulnede småfliser inne med lyset fra taket malt inn, lysrør, avtrekkshette,
  flisgulv med gummimatte, falmet menytavle der én rute kan ha sluknet, glissent kjøleskap med dugg, og ingen ketchup og
  sennep på disken. Rullegitter: oppe halvparten av gangene, ellers halvveis nede (med «Back in 10 min» på disken) eller
  nede på disken (med «Closed»); tilstanden er siste felt i `propKey` (fast for samme rute, `KIOSK_STATES`). Teksturene og
  slitasjen ligger i `props-kiosk-art.js` og den nye `props-kiosk-wear.js`. Rettet: flisene inne var 70 cm store fordi
  gjenstandsshaderen ikke bruker `texture.repeat` – antall fliser tegnes nå i teksturen (`scaleUv` for gitteret).
- Varierte overganger mellom nivåene i Noclip (`gen/seam-kinds.js`): gangen mellom to nivåer var alltid 3 brede, 8 lange med
  to lys. De første sju overgangene er fortsatt slik (brev 7), men deretter går de på rundgang: en døråpning eller bue der det
  ene stedet slutter, smal og lav, høy som en sjakt, lavt tak, og fra nivå 13 blinkende lys og helt mørke ganger. Begge nivåene
  bygger den samme gangen (`addSeams(level, rand, { inn, out })`, `makeZone` gir `seams: { inn, out }`); døråpningen står to
  ruter vest for skjøten, så flatene ikke flimrer. Brev 37 nevner at gangene har begynt å forandre seg. `seam-kinds.test.js`.
- Butikken i Noclip vises først når møblene er på plass: svart med «Loading the store …» midt på skjermen (etter et halvt
  sekund, høyst 30 s; `view3d/objects-ready.js`), og bakingen av gjenstandene får 45 ms per bilde i stedet for 6 mens
  skjermen er svart (`boostBudget` i `world/frame-budget.js`). Arbeid for verdener som er kastet (områder man gikk fra),
  fjernes fra køen i stedet for å bli gjort ferdig foran det nye (`inBudget(run, alive)`). Gjelder også tilbake fra områdene.
- Rettet: med Lighting detail: Detailed var gjenstandene i neste Noclip-område ofte ikke klare ved skjøten, så de dukket opp
  én og én etter at man kom inn (målt: alle 94 manglet på nivå 14 etter 9 s løping). Lyskartet til området sto først i det
  felles tidsbudsjettet og kunne ta 10–20 s. Nå går gjenstandene foran (`inBudget(..., { wait: true })` for lyskartene i
  `world/frame-budget.js`), og neste område er klart 1–4 s etter at man kom inn, som med vanlig lys. Kommer man likevel fram
  før det er klart (treg maskin), bakes resten med det store budsjettet til de er på plass (`boostBudget` telles nå).
- Hintet i butikken kommer på hver ny tur (ikke bare første gang), stort og i 10 sekunder, når butikken er klar.
- Styrt variasjon og rolig start i Noclips hundre nivåer (`gen/noclip-levels.js`):
  - Planløsningene går på rundgang per tema, så alle brukes (skolen får gymsal og auditorium, garasjen oversvømt plan og
    krypt, flyplassen innsjekking …) og samme tema aldri får samme planløsning to ganger på rad; varianter med sin egen
    (The Deep End, The Tiled Cathedral, The Cubicle Maze) får den. Før kunne kjøpesenteret få samme planløsning fire av seks ganger.
  - Spesialrommene er fordelt på forhånd (`gen/noclip-specials.js`, laget av `scripts/plan-noclip-specials.mjs`): alle 20
    typene, høyst fire ganger hver og aldri tett på hverandre. Før kom TV-rommet på 14 nivåer og fem typer aldri.
  - Rolig start: Normal stemning på nivå 1–5, Liminal 6–12, Abandoned 13–20 og Uncanny fra 21 (før Uncanny fra nivå 6);
    ingen motiver til og med nivå 5, høyst ett til og med 10, og ingen spesialrom før nivå 11. De første nivåene er vanlige
    gule rom og vanlige kontorer (ballbassenget på nivå 6 er byttet ut).
  - `generateLevel` tar `special` (ingen, eller en liste å prøve), planløsningsvalget tar `{ prefer }` (bare når den får plass),
    og motivene `traits.maxMotifs`. `noclip-variety.test.js` sjekker alt dette, også at hvert planlagt spesialrom får plass.
  - Rettet: ting på veggen (en klokke) kunne henge i lufta når gangene inn og ut av et område gravde bort veggen bak, eller
    når feil og motiver endret rommet etterpå; de tas nå ned.
- For testing: `app/#noclip=57` gir en testtur rett til nivå 57 (1–100), med PageDown/PageUp til neste/forrige nivå. Testturer
  lagrer ingenting (Continue, rekorder, prestasjoner, brev, slutten). Fra konsollen: `liminal.viewer.explorer.noclip.jump(57)`.
  På testturer henger alle brevene der, også de man har tatt før (på vanlige turer er et tatt brev borte fra veggen for godt).
- Hintene første gang i Noclip er store og lette å lese (`hud.flash(..., { big: true })`) og står lenger (minst 5–10 s hver).
  Det første ble før erstattet etter 2,5 s av utforskingens lille hint om dører til ingensteds (fra rommet i editoren); det
  kommer ikke lenger i Noclip.
- Noclip er hovedspillet. I programmet går **Play** rett til Noclip-siden, **Daily level** står ved siden av, og Tape hunt,
  The Descent, Spot the wrong og Lights out er samlet under **More ways to play** (`app/start-menu.js`); editorens meny har
  «Noclip …» øverst. Forsiden på nettet leder med «▶ Play» (app/#noclip) og «Build your own», og Noclip er det store kortet
  øverst under Play, med Daily level ved siden av og de andre under «More ways to play». Bak hovedmenyen henger firkanten på
  veggen innerst i Level 0-gangen, under lyset som prøver (`gen/menu-room.js`, brev 88).
- Tingene brevene snakker om, i verden (`gen/story.js`, `core/object-catalog-story.js`, `world/props-story.js`): i området der
  brevet henger, ligger det det nevner – Surveyorens krittmerker med tallene og beskjedene fra brevene (hvitt, senere rødt, ett på
  gulvet), Ellis' egne E-merker, den lille firkanten i ankelhøyde, stolreiret med teppet og den tomme ferskenboksen (og boksen igjen
  to ganger til), bjella fra resepsjonen på et lite bord, kjøkkenskuffen i veggen, barnetegningen («she found the way out. it was
  on the outside.»), de hundre brevene i rader på gulvet (i et tømt rom når det ikke er plass), firkanten ved kanten, den høye som
  sitter ved den, og den blanke kvitteringen under brev 96. Krittet tegnes på et lerret med håndskrift (uten nettfonter). Det som
  henger, henges på veggene nærmest inngangen (vegg bak hele bredden, aldri vest for skjøten); det som står, står like innenfor og
  aldri slik at veien stenges. `flat` i katalogen: ingen kontaktskygge.
- Prestasjoner (`core/achievements.js`, `view3d/achievements.js`, `ui/achievements-dialog.js`): 16 stykker – gjennom veggen, brevene
  (1, 10, 50, alle), slutten, Level 10/25/50, en kilometer inn, tilbake til butikken fra Level 10, Level 10 uten lommelykt, The
  Tiled Cathedral, alle Poolrooms-variantene, ferskenboksen og den høye (de som avslører historien, er skjult til de er tjent).
  Lagres i `loadRuns().achievements` med fakta i `facts` (variantene man har sett, hvor dypt man gikk tilbake fra, hvor langt uten
  lommelykt), med id-er klare for Steam. En kort melding når en tjenes; «Achievements (n/16)» på Noclip-siden.
- Første tur i Noclip (`gen/noclip-intro.js`, `view3d/noclip-intro.js`): hint i butikken ett om gangen – gå og se deg rundt,
  lommelykten, E, og hvor lageret er – som står til man har gjort det (eller en stund har gått). Bare første gang
  (`loadRuns().noclip.intro`, satt når de er ferdige eller man går gjennom firkanten); går man ut før, kommer de igjen.
- Skikkelsen i Noclip er sky (`MonsterAI.beShy`, `MONSTER.SHY`, `docs/figure.md`): et sjeldent glimt – første gang etter 2–4
  minutter, så 4–8 minutter mellom – stille 16–28 m unna, og borte når man går nærmere (aldri nærmere enn 12 m), når lyset går
  eller etter noen sekunder. Den kommer aldri mot en og jakter ikke under strømbrudd; klokka går videre mellom områdene.
  Før viste den seg hvert halve til hele minutt fra nivå 6, listet seg og kom etter en i mørket.
- Skikkelsen er høyere: 2,4 m i stedet for 2,05 (`FIGURE.height`), men bøyer seg under lave tak (`figureHeight`) så hodet
  aldri går gjennom taket.
- Rettet: å gå gjennom døren på nivå 100 etter Continue krasjet (listen over områder har hull når man fortsetter langt inne).
  Veisjekken i Noclip (`walkReach`) regner ikke lenger lave ting (under 15 cm, `stepOver` i `core/objects.js`) som hindringer,
  som kollisjonen; de hundre brevene på gulvet stengte ellers veien på nivå 81. `check-noclip.mjs` venter på lyskartet fra
  Node-siden (Level 0 kan ta rundt et halvt minutt i SwiftShader).
- Rettet: tingene fra brevene kunne stenge en åpning (teppet og ferskenboksen i en smal passasje på nivå 15). Gjenstander
  på gulvet som er lavere enn 15 cm, går man nå over (`STEP_OVER` i `core/objects.js`), og det som står på gulvet i Noclip
  (`gen/story.js`, `inPassage`), også stolreiret, settes aldri i en smal gang eller åpning eller inntil en dør, der rutenettet
  sier at veien er åpen, men kroppen ikke kommer forbi. `check-nightmare.mjs` tar nå en kassett i etasjen man står i (den
  feilet av og til når kassetten lå i etasjen over).
- Teppe i møbelbutikken: beige teppe under stua, soverommet og sofagruppen ved vinduene (`finish` = 1 i `storeLevel`, temaet
  `store` har `tiles` med teppe, lav list og teppetrinn); gangene, kassen og lageret har fortsatt butikkgulv.
- En slutt på Noclip (`gen/noclip-ending.js`, `view3d/noclip-ending.js`): har man alle hundre brevene og går tilbake gjennom
  firkanten, slik brev 100 ber om, er butikken lørdag ettermiddag – gyllent lys i vinduene, varmt og lysere (brev 98) – og
  ekspeditøren bak kassen er «den som smiler uten grunn» (brev 99). «E – tell him Ellis says hello» ved disken avslutter turen med
  en sluttside («Ellis says hello», `noclipEndingDialog`), og det lagres som fullført (`loadRuns().noclip.finished`). Etterpå sier
  Noclip-siden det, og butikken er lørdag også når man begynner der. Nettlesersjekken `check-noclip-ending.mjs` går hele veien.
- Navn på nivåene i tittelkortet: variantene har engelske navn (`name` i `gen/variants.js`, `levelName`), så man ser hva man har
  kommet til – «LEVEL 7 · The Tiled Cathedral», «The Damp Rooms», «The Office, 1984». Klassiske varianter og temaer uten varianter
  beholder temaets navn. Gjelder de uendelige nivåene, Daily level og Noclip, der tittelkortet nå vises over bildet første gang man
  kommer så dypt på turen (ingen svart overgang). `generateLevel` setter `level.variant` (lagres ikke).
- Oppsummering når man går ut av en tur – Noclip, kassettjakten og Lights out (`view3d/run-summary.js`, `runSummaryDialog` i
  `ui/run-dialogs.js`): dypeste nivå (Noclip: og hvor langt inn), meter gått på alle nivåene, tid uten pauser, kassetter eller nye
  brev, og om det var lengst eller dypest noensinne. Ikke for korte titter (under 20 s) eller turer som aldri kom videre; Spot the
  wrong, The Descent og Daily level har egne resultatsider (`stats.skip()`). Viewer sender den med `onModeChange(mode, summary)`.
- Brevene kan leses igjen: «Letters (n)» på Noclip-siden åpner en side med numrene man har funnet (hullene viser at det mangler noen,
  men ikke hvor mange det er) og arket med Previous/Next (`ui/letters-dialog.js`, `styles/letters-reader.css`). `startPage` har fått
  `links` for knapper til en annen side.
- Brevene i Noclip henger nå som lapper Ellis har stiftet opp, én ved inngangen til hvert område (`pinLetter` i `gen/letters.js`):
  på veggen i gangen man kommer inn gjennom, like etter skjøten, i øyehøyde, så man går rett forbi og når den fra midt i gangen
  («E – take the letter», `REACH` 1,9 m). Det første henger rett ved firkanten man kom gjennom. Før lå de på gulvet 4–12 m inn i
  bare hvert tredje område – et flatt ark var en tynn strek på noen meters avstand, og de var nesten umulige å finne. Lappen er et
  litt skjevt hengt ark med en stift (`world/props-rooms.js`, `mount: 'wall'`, `lift` 1,3 m).
- Motiver i genererte nivåer (`gen/motifs.js`): hvert nivå får ett til tre strukturelle innslag fra temaets utvalg – en søyleskog,
  søyler i vannet (Poolrooms), et lavt parti der taket kommer ned mot hodet, et skyhøyt parti på 4,5–7,5 m, en lang gang tvers
  gjennom bygget, en glassvegg eller buer i døråpningene (den hevede plattformen med rampe er tatt ut igjen). Variantene og personligheten gjør noen mer
  sannsynlige (salene i Level 0 får søyler og høye partier, grotten lave partier, katedralen søyler i vannet, kontoret i dagslys
  glassvegger). Level 0 får aldri vinduer, kjøpesenteret ingen motiver. Hver endring angres hvis den stenger noe inne eller noe ikke
  får plass (`gen/safe-change.js`, trukket ut av spesialrommene og delt med dem), og motivene bygger rundt møblene: ingen søyler der
  noe står eller en sklie går, og den lange gangen graver aldri i vegger møbler står inntil. Koster rundt 10 % av genereringstiden.
  Standard testgrense i Vitest er hevet til 20 s, fordi mange tester genererer hele nivåer.
- Varianter og personlighet i genererte nivåer (`gen/variants.js`, `gen/apply-traits.js`): samme tema kan bli noe ganske annet
  fra nivå til nivå. Hvert nivå trekker en håndlaget variant (utseende, takhøyde, lysstyrke, tåke, lysfarge, himmel, lys som er
  borte, døde eller blinker, planløsninger, møblering og størrelse) og en personlighet oppå (skala 0,7–1,5, tetthet, lys, tåke,
  åpent eller trangt). Level 0 (alltid gul): klassisk, lavt og fuktig, saler på 4,5–7 m, trang labyrint, halvmørkt og blekt og
  hardt. Poolrooms: hvite fliser, pastell, natt, en lav terrakottagrotte, en katedral på 6–9 m og dypt og mørkt. Kontoret:
  klassisk, åpent landskap i dagslys, cellekontorer, 80-tallet, natt og utrevet til betongen. Alle temaer får personligheten, og
  planløsningene er merket åpne eller trange. Nye utseender: tre gule tapeter (Olive, Amber, Lemon), tre flisfarger (Navy,
  Terracotta, Mint) og to kontorer (Retro, Bare concrete); de legges sist, så lagrede rom er uendret. Romformatet er uendret –
  alt blir vanlige egenskaper i rommet – og eksemplene er som før. `furnish` tar `density`, `buildLayout` vekter planløsningene
  med variantens ønsker.
- Nye gjenstander (CC BY 4.0, kreditert på About-siden): en oppblåsbar smultring som flyter i Poolrooms (`donut`, som
  flamingoen) og tre planter – en høy, slank plante (`slimplant`: kontor, flyplass, sykehus), en bladrik plante (`leafyplant`:
  hotell, Mall, Poolrooms) og en pothos på trestativ (`pothos`: kontor, hotell, kjellerens stuer). Plantene står også blant
  plantene i rommene etter funksjon og spesialrommene, med myk kontaktskygge, og alle fire finnes i objektvelgeren.
- Realistisk vann (Settings → Water: Realistic, `core/water.js` `WATER_QUALITY`/`waterPatch`, lagret som `waterRealism`
  oppå Detailed): bølger av gradientstøy i fire lag i stedet for mest sinusbølger, så mønsteret aldri gjentar seg; bunnen
  forskyves med helningen ganger dybden under flaten (Snells lov), med litt fargespredning; speilingen tas i tre prøver langs
  helningen og blir mykere og mer urolig; lommelykten gir gjenskinn i vannflaten; og kaustikkene blir tettere, skarpere og
  får fargekanter, på bassengveggene langs veggen i stedet for loddrette striper. Alt styres av én delt uniform
  (`world/water/realism.js`, `REAL_WATER`), så valget gjelder alle etasjer og Noclip-områder uten ombygging. Målt på GPU i
  1920 × 1080: Normal 11 ms, Detailed 16–18 ms, Realistic ca. 16 ms per bilde – full oppløsning i speilbildet koster, ikke
  støyen.
- Settings i pausemenyen: «⚙ Settings» under Sound and look åpner den samme dialogen som View → Settings mens man spiller
  (`view3d/pause-settings.js`). Endringene brukes og lagres med en gang; Esc og Done lukker bare dialogen, så pausen står.
  I fullskjerm legges dialoger inni fullskjermelementet (`ui/modal.js`), ellers ville de vært usynlige. På mobil pauser
  knappen spillet. Hurtigtastene i gåmodus virker ikke mens fokus er i dialogen.
- Brev i Noclip: hundre korte, litt mystiske brev på engelsk ligger igjen på gulvet i områdene – hvite ark med håndskrevne linjer.
  E plukker et opp og viser det midt på skjermen; E igjen (eller noen skritt unna) legger det bort. De er én historie (Ellis, som
  gled gjennom den samme lagerveggen, skriver til June) og kommer i rekkefølge, også over mange forsøk; et brev man gikk forbi,
  kommer igjen senere. De er sjeldne (omtrent hvert tredje område), men det første ligger alltid i det første området. Telleren
  («12 letters», uten totalen – at det er hundre, kommer fram i brevene) står på arket og i HUD-linjen, og det som er plukket opp, lagres med en gang (`loadRuns().noclip.letters`).
  `gen/letters.js` (ren logikk), `gen/letters-text-1.js`/`-2.js`, `view3d/letters.js`, gjenstanden `letter` (`pickup`: tegnes ikke
  samlet), `styles/hud-letter.css`. Tester: `letters.test.js`; nettlesersjekken plukker opp og leser det første brevet.
- Continue i Noclip: turen lagres ved hver skjøt og når man går ut, og Noclip-siden får «Continue – level n» som hovedknapp
  (og «New run» ved siden av). Man fortsetter i gangen inn til området man var i – samme frø, så alt er likt, også områdene før
  når man går tilbake – med avstanden innover talt videre. Går man tilbake til butikken, er det ingen tur å fortsette.
  `noclipResume`/`withResume` (`gen/noclip.js`), `Zones.begin(explorer, resume)`; `startPage` kan ha en knapp til (`other`).
  Tester: `noclip.test.js`; nettlesersjekken fortsetter en tur og går tilbake til Level 0.
- Brevene i Noclip ligger like innenfor, 4–12 m fra der man kommer inn i et nytt område (rett etter at man er kommet inn i et nytt
  tema), og nær veien videre, i stedet for hvor som helst – i store nivåer havnet de ofte i avkroker ingen gikk forbi.
- Kartet i Noclip viser hvor dypt man er: stiplede streker ved skjøtene, «LEVEL n» over hvert område på det store kartet, og nederst
  nivået, meter innover og det dypeste i forsøket. Rullehjulet zoomer det store kartet (ca. 280–35 m på tvers), og brev man har sett,
  vises som små hvite ark.
- Poolrooms har fått fargevalget «Pink & cyan»: cyan fliser over og under, og et rosa bånd (0,75–1,125 m over gulvet) rundt alle vegger og søyler.
  Båndet ligger i den nedre delen av veggen (`split` i `core/looks.js`, `poolTilesBand` i `textures/tiles.js`), så det står i samme høyde overalt.
  Velges i romfanen, og nye Poolrooms-nivåer får det av og til.
- Nytt tema, flyplassterminalen («The Terminal», `airport`): mønstret teppe, lyse veggpaneler, himling av metallspiler og glassvegger mot en mørk
  rullebane (oftest natt). Utsikten er en egen bakketype (6 i `world/landscape-surfaces.js`): forplass med taksebane og blå kantlys, gress,
  rullebanen med hvite linjer og kantlys som gløder om natta, og bare lave hangarer i horisonten (`core/window-views.js`; gatene ligger en etasje opp). Tre planløsninger (`gen/airport-layouts.js`): en lang gang med
  gater, kafé, taxfree og toaletter langs sidene, en høy innsjekkingshall med søyler, og en bagasjehall – alene eller to side om side. Møblert etter
  rommene (`gen/furnish-airport.js`): seterader mot vinduene, skranker med kø-sperrer, bagasjebånd, avgangstavler og traller – fem nye gjenstander av
  enkle former (`world/props-airport.js`). Gule oversiktsskilt («Gates 1–24 →»), lyd med flyplasspling. Med i de uendelige nivåene, blandede bygg og
  editoren. Tester: `airport.test.js`.
- Spesialrom (`gen/specials.js`, `gen/special-rooms.js`, `docs/specials.md`): omtrent to av tre genererte nivåer får ett av 20 uventede rom – oversvømt
  gulv, et basseng midt i rommet, stoler i rader mot veggen, venterom med TV, helt mørkt, kjempehøyt tak, lavt tak, TV-er i ring, klokker over hele
  veggene, potteplanter, brusautomater, søyleskog, én seng midt i rommet, trapp inn i veggen, LED-lys, lysende tak, stolhauger, hyllelabyrint,
  sovesal og altfor mange takvifter. Endringen angres om noe stenges inne. Tester: `specials.test.js`.
- Ryddigere pausemeny (`view3d/hud-walkbar.js`, `styles/hud-pause.css`): «Paused» med nivå, kassetter og meter øverst, stor Resume, stemningen
  som like brede valg med en linje om hva den valgte gjør, «Sound and look» med av/på-brytere som viser On/Off, «Extras» (Photo og Drift med
  tasten), en oversikt over tastene (skjules på lave skjermer) og Exit for seg selv nederst. Utenom pause (berøring) er raden som før.
- Heiser i bygg med flere etasjer (`core/elevators.js`, `docs/storeys.md`): verktøyet Elevator (Y) legger en sjakt på 4 × 4 m gjennom hele
  bygget med vogn og dobbel dør; den stopper i etasjene med gulv foran dørene og er massiv i de andre. I gåmodus kaller E ved dørene heisen
  (knappen lyser, pling når den kommer), inne går E til neste etasje og tallene velger. Dørene glir inn i veggen og stopper for den som står i
  døråpningen; turen knirker og durer, vognen rister og lyset blafrer (`view3d/lifts.js`, `audio/lift.js`). Metallpaneler, karm, knappepaneler
  og etasjelamper (`world/lifts.js`, `world/lift-doors.js`). Heisen er lik innvendig i alle etasjer: helt kledd i egne materialer, eget lyspanel
  i taket i stedet for temaets armatur, og lyset uten temaets farge. Genererte bygg med to eller flere etasjer (nye nivåer, New room,
  Generate/Random) får av og til en heis i tillegg til trappen eller stigen, helst inne i veggene og med flest mulig stopp, uten å røre
  forbindelsene eller stenge noe inne (`gen/elevators.js`, tester: `elevator-gen.test.js`). Lagres i rommet som `elevators` uten ny formatversjon. Tester: `elevators.test.js`,
  nettlesersjekk `check-elevator.mjs`.
- Ny planløsning i Level 0, `halls` (`gen/level0-layouts.js`): lange, tomme haller etter hverandre med én rad lysrør langs midten, mørke vinduer inn til nabohallen,
  ventiler i gulvet og en klynge trestoler innerst (`gen/furnish-halls.js`), blekt tapet, sterkere lys og mindre dis. To nye gjenstander av enkle former: mørkt vindu
  og gulvventil (`world/props-rooms.js`; ventilen er så lav at man går over den). Planløsningene kan legge egne lys etter de vanlige (`ctx.lights`).
  Hallene får ikke halvvegger. Tester: `level0-halls.test.js`.
- Ny planløsning i Level 0, `slope`: en stor sal der gulvet skråner jevnt ned 2–3,5 m i hele bredden, med en dør i bunnen og labyrinter oppe og nede. Man starter
  oppe med åpningen til salen rett foran seg (`autoSpawn` tar et ønsket startsted, `level.start`); av og til står det rader av stoler nede, vendt mot veggen.
  Alt oppe heves etter at delene er bundet sammen, så planløsningen står alltid alene, og den brukes ikke i Noclip (gangene der går på gulvhøyde 0). Halvvegger settes ikke lenger mot hevet gulv eller der taket er
  ulikt på sidene. Tester: `level0-slope.test.js`.
- Ny spillmodus, Noclip (første trinn, `docs/game-modes.md`): man starter i en vanlig møbelbutikk (`gen/noclip.js`, skjult tema `store`), går inn på lageret og
  lener seg mot en firkant tegnet på veggen (`noclipmark`) – og glir gjennom til Level 0. Derfra går det innover gjennom dørene, uten kassetter, og stemningen blir
  verre med dybden (Liminal → Abandoned → Uncanny; skikkelsen tar deg ikke). Innenfor er det ingen dører: områdene (Level 0, så andre temaer) ligger
  etter hverandre med en gang imellom, og midt i gangen glir det ene over i det neste uten svart skjerm (`gen/zones.js`, `view3d/zones.js`, klipping i
  `world/clip.js`, `storeys.adopt`). Man kan gå tilbake, og på det første nivået er det en firkant tilbake til butikken. Neste område lages i bakgrunnen
  (`view3d/zone-worker.js`). HUD-en viser nivå og meter; rekord: dypeste nivå og lengste avstand. Et lite kart nede til høyre viser det man har sett
  (`view3d/minimap.js`, `world/discover.js`), sammenhengende over skjøtene; M (et trykk på berøringsskjerm) gjør det stort. I Noclip er M kartet, ellers lyden.
  Ekspeditøren bak kassen er en animert CC BY-modell («ANIMATED OLDER MAN WITH BEARD WEARING SHORT» av 360SMS): animerte gjenstander
  (`animate` i katalogen, `world/animated-objects.js`) beholder skjelettet og spiller animasjonen. Nytt valg `pose` i `model.json` baker heller én stilling
  inn (`scripts/model-pose.mjs`). Hvert område har alltid en vei fra inngangen til gangen ut til fots – uten å krype, gjennom møbler eller over kanter som er for høye
  (`gen/zone-paths.js`: `walkReach` tar hensyn til høyder; graves langs korteste vei, med gulvhøyden jevnt fra den ene enden til den andre). I Play-menyen og som `app/#noclip`. `nextLevel` kan få et bestemt tema; Explorer har modusene i `runs`. Tester: `noclip.test.js`, `check-noclip.mjs`.
- Ramper: gulv som skråner jevnt opp og ned. Rampeverktøyet (G, under Stairs) legges som en trapp, men med glatt flate og skrå sider (`core/ramps.js`,
  `world/stairs.js`); det lagres som trappens ubrukte «ned uten rulletrapp»-kombinasjon (`RAMP`), så romformatet er det samme.
  Ingen håndlist langs veggen på ramper. Genererte nivåer får ingen ramper (puklene og de hevede flatene i Level 0 er tatt ut igjen,
  `gen/ramps.js` er borte); `ramps.test.js` sjekker det.
- Rom uten lamper er mørke: omgivelseslyset (temaets `ambient`) følger nå lampene og faller til 12 % der ingen lampe når fram (`AMBIENT` i `world/lighting.js`), så
  lommelykten trengs. Tåken lyste av seg selv i mørket og under strømbrudd; den følger nå lyset der man står og strømmen (`view3d/fog-light.js`). Opplyste rom er
  som før, bare med mørkere hjørner langt fra lampene. 3D-oversikten i editoren legger omgivelseslyset tilbake (`world/fill.js`), så et rom man tegner uten lamper
  fortsatt synes. I Nightmare teller mørke deler i lyse temaer (Poolrooms, kjøpesenter, lekerom, kjeller) nå også som mørke for skikkelsen.
- Hint om lommelykten: står man 2,5 s i mørket med lykten av, kommer «It’s dark. Press F for your flashlight.» (på mobil: Tap Light), høyst tre ganger og aldri
  etter at lykten er brukt (`world/flash-hint.js`, `flash-hint.test.js`).

- Toalettet, vasken, køyesengen og vaskemaskinen er ekte modeller (CC BY 4.0: «toilet» av motaman, «Simple Sink» av Andrew.Mischenko, «Bunk Bed» av
  Aarón Galindo Chavero, «Washing Machine (new)» av nikita.bulgakov) i stedet for enkle former, med samme id, så lagrede rom får dem. Køyesenger står nå
  også av og til i kjellerens soverom. Vaskemaskinen er forenklet fra 290 000 til 12 300 trekanter (`drop` av skjulte deler). Den første
  vaskemaskinmodellen (`washing_machine`) har Sketchfab Standard-lisens og er slått av. Vasken henger på veggen med rørene inn i veggen, og et eget speil (`mirror`) henger over vaskene på bad, toaletter og garderober.
  Krediteringen står på About-siden. Nytt valg `matte` i `model.json` (`scripts/models.mjs`).
- Kjøpesenteret og kjelleren har fått planløsninger i trekningen med de gamle oppsettene (`docs/layouts.md`). Kjøpesenteret: matsal med kafeer og bord under
  glasstak (`foodcourt`), døde handlegater der de fleste butikkene er stengt (`promenade`, høyst 16 innredede butikker) og bakganger med lager og personalrom
  (`service`), i `gen/mall-layouts.js`; atriet er fortsatt det vanligste. Kjelleren: boder (`storage`), fyrrom (`boiler`), tilfluktsrom med sovesaler (`shelter`)
  og fellesvaskeri (`laundry`), i `gen/basement-layouts.js`. Ny byggekloss `corridorRows` (`gen/floorplan.js`), møblering i `gen/furnish-cellar.js`, og to
  gjenstander av enkle former: fyrkjel og køyeseng (`world/props-cellar.js`). Tester: `cellar-layouts.test.js`, bilder i `check-layouts.mjs`.
- Ti nye endringer i «Make it wrong» (`gen/wrong-more.js`): en gjenstand har flyttet seg, er blitt to eller har veltet, et vindu er murt igjen, en søyle mangler i
  rekken, et hull i veggen, et gulv som er 10–15 cm for høyt, to lys der det skulle vært ett, flisene på et bad er borte og en dør uten dørblad. Spot the wrong
  bruker de fleste av dem. Ingen av dem kan sperre en gang eller stenge noe inne (`wrong-more.test.js`).

- Hovedmenyen i programmet er ny: et Level 0 i 3D bak menyen (`gen/menu-room.js`, `view3d/menu-scene.js`), med blinkende lysrør, et kamera som
  glir sakte innover hallen og følger musa litt, og VHS-utseende. Tittelen blafrer med lyset (`--menu-light`). Menyen er samlet til Play, Create,
  Settings, About & credits og Quit, med spillene og romvalgene på undersider. Mus og piltaster har samme markør, Esc og pil venstre går en
  side tilbake, og forklaringen står på én linje under valgene. Spillsidene og innstillingene ligger som et ark foran samme rom.
  Scenen har eget lerret og egen grafikkontekst (`app/menu-backdrop.js`), tegner 30 bilder i sekundet, hviler editorens visning (`viewer.resting`)
  og slipper alt når menyen lukkes. Uten WebGL eller ved tapt kontekst står den gule tapeten. `prefers-reduced-motion` gir stille lys og kamera.
  Fra et spill kommer man tilbake til spillene, ikke til toppen. Tester: `menu-room.test.js`, nettlesersjekken `check-menu-backdrop.mjs`.
- To nye spillmoduser (`docs/game-modes.md`). Spot the wrong (`gen/spot.js`, `view3d/spot.js`): samme gang igjen og igjen; er noe feil, snur du, ellers går du videre.
  Åtte riktige på rad for å komme ut, ett feil svar og du starter på null, og spillet forteller hva du overså. The Descent (`gen/descent.js`, `view3d/descent.js`): ett liv, stadig
  verre nivåer, begrenset batteri i lykten, batterier å finne, og fra nivå 4 kan skikkelsen avslutte forsøket. Begge har egne sider før og etter (`ui/run-dialogs.js`) og lagrer
  rekorder (`loadRuns`). `quietMood` setter stemningen uten å røre spillerens valg. Tester: `spot.test.js`, `descent.test.js`, nettlesersjekken `check-modes.mjs`.
- Skolen, sykehuset, parkeringskjelleren og Level 0 har fått egne planløsninger, i trekning med de gamle oppsettene (`gen/school-layouts.js`,
  `gen/ward-layouts.js`, `gen/garage-layouts.js`, `gen/level0-layouts.js`, møbler i `gen/furnish-institutions.js`). Skole: klasseromsfløy, gymsal
  med tribune, aula med stigende rader, bibliotek og kantine. Sykehus: åpne sengesaler, operasjonsfløy bak glass, isolat og likhus. Parkering:
  biler under presenning, oversvømt plan og lav krypt. Level 0: labyrint, søylehall, høye kløfter og lave rom; de vanlige gule rommene er fortsatt det
  vanligste, og tapetet er oftest det samme. Nye gjenstander av enkle former: bokhylle, basketkurv, operasjonsbord og -lampe, likskuffer,
  båre og tildekket bil. Nye utseender under Style i alle fire temaene. Tester: `institution-layouts.test.js`.
- Poolrooms og lekerommet har fått ekstreme planløsninger (`gen/pool-layouts.js`, `gen/play-layouts.js`), i trekning med de gamle oppsettene.
  Poolrooms: katedral med 9–14 m takhøyde og søyler på 3 m, vannpark med fire høye sklier, avgrunn med smale gangbroer over 3 m dypt vann (svarte
  fliser, dempet lys, ingen badeting), og lave, oversvømte kanaler. Lekerommet: ballhav med øyer (høyst 1800 ruter), lav labyrint med krypehull,
  klatretårn med sklier fra opptil 6 m og mørkt rom med bare LED-striper. Begge temaene har fått utseender under Style: fliser i Seafoam, Blush, Sand og
  Black, og Pastel, Faded og Neon i lekerommet. `addPoolSlide` kan bygge høye plattformer. Tester: `extreme-layouts.test.js`.
- Hotell og kontor bygges nå på åtte ulike måter (`gen/layouts.js`, `gen/hotel-layouts.js`, `gen/office-layouts.js`, byggeklosser i
  `gen/floorplan.js`). Hotell: romfløy med like, speilvendte rom (bad, entré, soverom med seng og nattbord), lobby med søyler og resepsjon,
  konferansefløy med ballsal, og trange personalganger med vaskerom og lager. Kontor: åpent landskap med båser av halvvegger
  (`gen/cubicles.js`), cellekontorer rundt en kjerne med heis, toaletter og kopirom, konferanseetasje med glassvegger, og mørkt arkiv med
  hyllerader. Store bygg får ofte to planløsninger side om side. Rommene møbleres etter funksjonen (`gen/furnish-rooms.js`, `level.plan`).
  Nye gjenstander: dobbeltseng (Victorian Bed, BATRIC_18, CC BY 4.0, skalert og forenklet), nattbord, toalett, vask med speil,
  vaskemaskin, kopimaskin, arkivhylle, heisdører og glassvegg (`glasswall`: stopper deg, men ikke lyset; `world/glass-walls.js`).
  Hver bygning får egen tapet og teppefarge (`core/looks.js`, `textures/looks.js`, `level.look`), med velgeren Style i romfanen.
  Eksemplene er uendret. Se `docs/layouts.md`. Tester: `layouts.test.js`, nettlesersjekken `check-layouts.mjs`.
- Lommelykt: F (Light-knappen på mobil) slår den av og på i gåmodus, med et lite klikk. En stråle med hard kjerne og svak ring, ca.
  15 m lang, som henger litt etter blikket. Den sitter ved øyet, så den trenger verken skygger eller baking, og den
  legges på etter det bakte lyset, så den virker også under strømbrudd og i Lights out (`world/flashlight.js`, `view3d/flashlight.js`;
  felles uniformer for alle etasjene). Flater, gjenstander, baller, vann, kassetter og sikringsskap lyser opp. Av ved utgang fra
  gåmodus. Se `docs/flashlight.md`. Tester: `flashlight.test.js`, nettlesersjekken `check-flashlight.mjs`.
- Krype og krypeganger: C (Crawl-knappen på mobil) tar deg ned på alle fire, og du kommer gjennom lave, mørke ganger
  (ny rutetype `TILE.CRAWL`, 0,9 m høy, romformat v5; v1–v4 leses som før). Du kommer ikke inn oppreist, får hint ved åpningen, og reiser
  deg ikke før det er plass (`core/crawl.js`). Genererte nivåer får ganger gjennom egne, massive blokker (`gen/crawlways.js`): snarveier
  eller blindganger med en liten utvidelse, der det ofte ligger en kassett. Sterkere stemninger gir flere. Blokkene stenger
  aldri noe man når uten å krype. Skikkelsen kommer ikke inn: den går til åpningen, blir stående en stund og forsvinner.
  Drømmegangen bruker dem ikke, og eksemplene har ingen. Editoren har fått verktøyet Crawlway (V). Se `docs/crawlways.md`.
  Tester: `crawl.test.js`, `crawlways.test.js`, `crawl-figure.test.js` og nettlesersjekken `check-crawl.mjs`.
- Velg antall etasjer når du lager et rom: New room har fått Floors (1–8) og valget «A different theme on each floor»
  (`gen/new-building.js`). Randomly generated gir et ferdig bygg med trapp eller stige mellom etasjene, One big room
  haller med forbindelse, og Empty tomme etasjer. I rom på minst 4096 ruter er grensen 3 etasjer, unntatt Empty.
  Generate og 🎲 Random lager nå hele bygget, med valget Floors: Random (1–3), 1–3 etasjer eller «This floor only» (som før:
  bare etasjen som tegnes). Samme frø gir samme bygg, og alt kan angres med Ctrl+Z. Tester: `new-building.test.js` og `check-mixed-floors.mjs`.
- Mer variasjon i nye nivåer: opptil tre etasjer, oftest med hvert sitt tema (`gen/mixed-floors.js`: 1 etasje 55 %,
  2 etasjer 30 %, 3 etasjer 15 %; høyst 2 i rom på minst 4096 ruter; Mall står utenfor). I temaene som kan ha det, er en tredjedel av
  byggene fortsatt nesten like etasjer. Etasjene bindes sammen med trapp eller stige etter høyden: trappen blir
  lengre i høye etasjer (ca. 0,65 m per rute), og over 4,5 m blir det stige. Hver forbindelse må ligge der man kan
  gå, og må ikke stenge noe av (`reachableCells` har fått `blocked`), så alle etasjene kan nås. Størrelsen varierer også
  fra nivå til nivå, 0,75–1,3 ganger og litt mer avlangt, innenfor Small–Huge for temaet (`variedDims`). Daily
  level er som før. Tester: `mixed-floors.test.js`, nettlesersjekken `check-mixed-floors.mjs` (går opp et ekte bygg og skriver byggetiden).
- Lights out (Game mode, ny modus ved siden av «Find the tapes»): på hvert nivå er strømmen borte og dørene til
  ingensteds låst; 2–4 sikringsskap på veggene (`gen/fuses.js`: ved gulv man kan gå til, langt fra start og fra
  hverandre) slår lyset på igjen, litt mer for hvert. E ved et skap: klunk, lyset blinker seg tilbake (`view3d/
  lights-out.js`); skapene (`view3d/fuses.js`) har en lampe som lyser rødt i mørket og grønt når de er på, og
  summer når man er nær. Erstatter strømbruddene; i Nightmare jakter monsteret mens det er mørkt. Game mode-
  dialogen er flyttet til `ui/game-dialog.js` og har valg av modus. `WalkMode.interact` er en ny krok for ting
  man bruker med E. Tester: `fuses.test.js`, nettlesersjekken `check-lights-out.mjs`.
- Daily level: ett nytt nivå hver dag, likt for alle med samme dato (`gen/daily.js`: frø fra datoen gir tema,
  rom, «feil» og kassettenes plass; fast stemning Liminal og fast størrelse). Finn alle kassettene og gå
  gjennom døren – klokken går når man ikke har pause (`view3d/daily.js`; drømmegangen teller ikke). Resultatet
  viser tid, beste tid i dag, dager på rad og en tekst å dele (`ui/daily-dialog.js`); rekordene lagres lokalt
  (`loadDaily`/`saveDaily`). Start fra forsiden (`app/#daily`), Game mode-dialogen, View-menyen og
  startmenyen i programmet. `Explorer.arrive` er felles for nye nivåer. Tester: `daily.test.js`,
  nettlesersjekken `check-daily.mjs`.
- Stiger mellom etasjer (`core/ladders.js`): verktøyet Ladder (A, type i Stairs-familien) setter en stige på en
  gulvrute under etasjen over (`meta`: `LADDER` + retningen man går av og på, lagres med rommet). Stigen står mot
  motsatt kant av hullet (helst med ryggen mot en vegg), og man klatrer på siden mot utgangen, vendt mot stigen –
  så man blir på sin side både opp og ned. Nytt klikk snur den, høyreklikk fjerner. `applyLadders` (fra
  `walkLevels`) lager et rundt hull uten rekkverk der oppe (vegg for kollisjonen; `seams.hole`: gulvet rundt
  hullet og taket over det tegnes av etasjen over) og åpner ruten under (`seams.hatch`: himling rundt hullet
  og rund sjakt gjennom etasjeskillet, `world/holes.js`; lånt lys). 3D (`world/ladders.js`): vanger og trinn
  med håndtak over gulvet der oppe. Gåing (`view3d/climb.js`): E ved foten, eller ved hullet ovenfra fra alle
  sider (bak stigen flyttes man rundt til klatresiden); W/S klatrer, av automatisk øverst (bakover ut på
  kanten) og nederst. Veggtoppene i etasjen under går aldri over undersiden av etasjeskillet (`capMax`,
  `world/caps.js`), så en vegg ved siden av stigen eller trapperommet stikker ikke opp i etasjen over. Skissen viser stigen og
  hullet med pil (`editor/render-ladders.js`). Tester: `ladders.test.js`, nettlesersjekken `check-ladders.mjs`.
- Eget tema per etasje: temaet er ikke lenger felles for bygget (`SHARED`), men hører til etasjen
  (`OWN`, flyttes med ved kjeller/fjerning). Theme-velgeren i Room-fanen gjelder etasjen som tegnes
  («Theme · floor 2»); nye etasjer får rommets tema, kopier sitt eget. Lagres per etasje bare når det er et
  annet enn rommets; eldre filer bruker rommets. Generering og «Fill with lights» bruker etasjens tema.

### Endret

- Generate/Random i editoren gjelder etasjen man tegner i når bygget har flere etasjer: valget Floors står da på «This floor
  only» (til man velger noe annet i den etasjen), og hjelpeteksten sier hvilken etasje. Etasjen lages på nytt i sitt tema og bindes
  til etasjene under og over med trapp eller stige, som da bygget ble laget (`gen/regen-floor.js`, `connect` i
  `gen/mixed-floors.js`); den gamle trappen eller stigen dit tas bort, og hele bygget angres samlet. Før ble den bare byttet ut, uten
  forbindelser, og med valget Random (1–3) ble hele bygget laget på nytt og man havnet i etasje 1.
- Verktøyene mellom etasjene har egen knapp, **Up a floor** (Stairs up, Ladder, Elevator), ved siden av Stairs (Stairs, Ramp,
  Escalator). Heisen lå før bakerst blant seks trappetyper og var vanskelig å finne.
- Kartet i Noclip lagres med turen: fortsetter man (Continue), er det man har sett i alle områdene der fortsatt (`resume.maps`,
  `packSeen`/`unpackSeen` i `world/discover.js`; `Zones.seen` holder kartet også for områder som er kastet). New run begynner med
  tomt kart.
- Kjøpesenteret: taket over atriet er vanlig himling med en rund glasskuppel i midten, i stedet for mønetaket i glass over hele
  atriet (`core/mall-roof.js`, `world/mall-roof.js`). Kuppelen er så stor som atriet gir plass til (radius 1,5–7 m), med ribber,
  ringer, en mørk kranslist som skjuler kanten av himlingen (`domeCeiling`) og en rosa lysring. Dagslyset faller midt under kuppelen;
  taklampene ellers i atriet beholdes. Nettlesersjekk: `check-mall-dome.mjs` (erstatter `check-roof-ends.mjs`).
- Det store kartet i Noclip kan flyttes: med kartet oppe flytter gåtastene (Shift: raskere) og musa kartet i stedet for deg, mellomrom
  går tilbake dit du står, og rullehjulet zoomer som før. På berøringsskjerm drar én finger kartet og to fingre zoomer. Er du utenfor
  kartet, står pilen i kanten (`view3d/minimap.js`; `WalkMode.steer` lar kartet ta tastene og musa – da står du stille).
- New run i Noclip: brevene kommer tilbake på veggene, så de kan leses i rekkefølge igjen (`Letters.taken` holder bare brevene tatt
  på denne turen; samlingen beholdes).
- Takene på husene i landskapet har mindre, rolig mose i stedet for et tydelig grønt mønster som gjentok seg (`textures/meadow.js`).
- Noclip-nabonivåene ses ikke lenger fra landskapet: inne i skuret vises nabonivået helt, og bakken i landskapet skjules da;
  på dørstokken bare tverrsnittet av gangen (`inShed` i `view3d/zone-clip.js`). (Normal, Liminal, Abandoned, Uncanny): turen begynner fortsatt vanlig ved butikken og blir
  verre innover, men aldri verre enn valget (`noclipMood(depth, cap)`, `NOCLIP_MOOD_CHOICES` i `gen/noclip.js`; `Zones.cap`).
  Standard er Uncanny, som før. Valget huskes (`settings.noclipMood`) og gjelder også Continue. Ikke Nightmare: i Noclip tar
  skikkelsen deg aldri. `moodCards` i `ui/game-dialog.js` tar hvilke stemninger og egne forklaringer.
- Mer variasjon og mindre mørke de første nivåene i Noclip. Nivå 1–10 er nå Level 0, kjøpesenter, kontor, parkeringshus, Level 0
  (lyst), lekerom, cellekontorer, Level 0, kjøpesenter (food court) og kontor i dagslys – før var annethvert nivå Level 0, og 8–10
  var kontor om natta, «The Dying Lights» og arkivet, med 55–67 % av gulvet helt mørkt. Senteret og parkeringshuset kan komme før
  brev 26 og 45 (brevene sier ikke at det er første gang). Mørket kommer gradvis, uansett stemning (`noclipLights`,
  `noclipBlackouts` og `NOCLIP_DARK` i `gen/noclip.js`): ingen strømbrudd før nivå 21, der brevet forteller om det første
  (Liminal ga før strømbrudd fra nivå 6), ingen helt mørke deler før nivå 16 (Level 0 fikk en mørk fjerdedel av gulvet allerede på
  nivå 7), og de døde lysene i Abandoned øker fra halvparten på nivå 13 til fullt på 21. `moodLevel` tar `{ dark, broken }`.
  «The Dying Lights» får ikke lenger kløftene eller høye partier (`gen/variants.js`): de svake lampene 6–7 m oppe nådde ikke
  gulvet, og nivå 19 var 97 % kullsvart. Planløsningene og spesialrommene etter nivå 10 har flyttet seg i rundgangen;
  `plan-noclip-specials.mjs` bruker nå samme type høyst fire ganger (42 spesialrom, før 46).
- Skygge i kroker: gulv, tak og vegger mørkner tydeligere der de møter hverandre og i innvendige hjørner (42 % mørkere
  inntil veggen mot 24 % før), og skyggen er tett og myk i stedet for et bredt bånd: den regnes fra avstanden til kanten
  (`world/edge-shade.js`, borte etter 0,5 m), og flatene får en ekstra punktrekke 0,18 m inn fra kanter som stenger –
  gulv og tak i rutene langs veggen, veggene ved gulvet og taket og en smal kolonne ved loddrette hjørner. Formede hjørner
  og runde søyler bruker det samme. Like store verdier fra begge sider av en rutegrense, så det blir ingen skjøt.
- Kontaktskyggene under gjenstandene er tydeligere (opptil 62 % mot 42 %), og flere møbler med bein får skygge under
  beina (trestoler, salongbord, spisegruppe, solseng, sykehussenger, båre, operasjonsbord, tralle).
- Fargebehandling per tema og stemning (`core/grades.js`, i etterbehandlingens sluttpass): Level 0 sykt gult, Poolrooms
  kaldt cyan i skyggene, hotellet varmt og ravfarget, sykehuset kaldt og blekt, lekerommet mettet osv. Stemningen tar fargene
  bort og strammer kontrasten mot Nightmare (forlatt: melkete skygger). Erstatter den rosa tonen i kjøpesenteret. AgX-
  tonemapping ble prøvd og forkastet: den bleket det gule i Level 0.
- Struktur i flatene: fugene mellom flisene, luven i teppet, rutenettet i himlingen, pussen og betongen har relieff.
  Et høydekart lages av selve teksturen (`textures/relief.js`: lysstyrken jevnet ut og strukket, men svake mønstre forblir
  svake), med styrke per tekstur i `RELIEF` (0 for skilt, dører og glatt maling; variantene slås opp på navnet). I
  skyggeleggeren (`world/relief.js`) vipper det normalen: relieffet lyses ovenfra og litt fra øyet, fordypningene er litt
  mørkere og toppene litt lysere (i snitt like lyst som før), og lommelykten bruker den vippede normalen (`flashlightN`).
  Glattes ut på avstand. Av med grafikkinnstillingen Effects: Reduced. Høydekartene forvarmes med teksturene i Noclip.
- Slitasje og skitt (`grime` i `gen/moods.js`, `world/grime.js`): bare i Uncanny (0,6) og litt mer i Nightmare (0,85) –
  ellers er flatene som før. Falmede, gulnede farger, ujevnt skitt og flekker på gulvet, skitt og skrubbmerker nederst på
  veggene, renner nedover og fuktflekker, og vannskjolder med mørk kant i taket. Ikke i Noclip uansett stemning: der er
  områdene rene til og med nivå 25, og deretter er omtrent hvert tredje skittent (`noclipGrime`, fast for frøet og nivået;
  hver verden har sin egen verdi, `world.setGrime`, så et område er like skittent når man krysser skjøten). Prosedyrelt i
  skyggeleggeren på nivåets koordinater. Bare i gåmodus (editoren er ren) og bare på teksturerte flater.
- Lyskart (grafikkinnstillingen Lighting detail: Detailed, standard er fortsatt Standard): lyset på de store flatene
  (gulv, tak, vegger, bassengbunn, fliser og butikkenes flater) regnes i et rutenett av punkter ca. hver 25. cm i stedet
  for bare i hjørnene, så skyggekanter fra vegger og søyler og lyset rundt lampene blir skarpere. Hver firkant får sitt
  rektangel i et atlas (`world/lightmap.js`: hyllepakking, kantpunktene på selve kanten så naboflater møtes uten skjøt,
  lyset som kvadratrot i 8 biter, rgb + fire blinkegrupper i to teksturer); skyggen i krokene følger fortsatt hjørnene
  (`MeshData.ao`, gjennom oppdelingen og bakgrunnstråden) og ganges inn. Verdenen bygges som før; lyskartet regnes etterpå
  i det felles tidsbudsjettet per bilde (`world/lightmapper.js`) og byttes inn når det er ferdig – 0,2–3 s i nivåer opp til
  128 × 128, uten lengre bilder enn før (skyggeleggerne kompileres i bakgrunnen mot etterbehandlingens buffer). Gjelder
  alle verdenene (etasjer, Noclip-områder, også klippet ved skjøtene); av igjen setter de vanlige materialene tilbake, og en
  utregning som pågår, avbrytes. Strøm, blinking, lysfarge, lommelykt og glans virker som før. Kaustikkene er flyttet til
  `world/caustics.js`. Målinger: `docs/performance.md`. Tester: `lightmap.test.js`, `lightmapper.test.js`,
  nettlesersjekken `check-lightmaps.mjs` og lyskart i `check-noclip.mjs`.
- Grafikkmenyen har nye valg (`core/graphics.js`, lagret i innstillingene): Smoothing (Auto følger Effects, Off, MSAA ×4,
  MSAA ×4 + SMAA – SMAA etter tonemappingen og før filmkornet, tar flimmer i fuger og glans), Texture sharpness
  (anisotropi 4/8/16, oppdaterer teksturene med en gang, `setAnisotropy`), og av/på for Light shafts, Surface detail (av
  også med Reduced), Colour grading og Wear and dirt. Gamle innstillinger uten valgene får dem på.
- Lysstråler fra vinduene (`world/light-shafts.js`, `world/shaft-mesh.js`): solen gjennom glasset som svakt lys i lufta, fra
  åpningen ned til solflekken på gulvet (flekkens hjørner er åpningens flyttet langs solstrålen, så strålen går aldri
  gjennom en vegg). Additive, myke sider med støv som driver, borte nær øynene og i tåka; tydeligst i gyllent lys. Bare i
  gåmodus; strømbrudd demper dem ikke.
- Lageret i butikken i Noclip er lunere: samme vegger og gulv som butikken i stedet for betong, og i stedet for hyllene står det
  fullt av møbler som venter på å komme ut – senger og sofaer langs bakveggen, bokhyller og pulter langs veggen mot butikken,
  og en rekke med bord, stoler, lenestoler og nattbord på midten, med gang fra døren til firkanten (`gen/noclip.js`).
- Utsikt fra butikken i Noclip: gjennom butikkvinduene ser man et fortau, en parkeringsplass med parkerte biler i tre rader og
  lyktestolper, en vei med stiplet midtlinje og en boliggate på andre siden – malte hus med saltak og takstein, hager med
  innkjørsler og trær, og to rekker til bak i disen. Før var det bare diffus himmel. Utsikten er en ny profil (`store` i
  `core/window-views.js`, bakketype 7) i den vanlige landskapsshaderen; bakken, stolpene og husfargene ligger i
  `world/landscape-store.js`, og faste farger følger dagslyset (`uLight`). Om natta lyser stolpene på asfalten. Bilene er ekte
  modeller som står utenfor veggen (`world/parking.js` velger plassene, `world/parked-cars.js` tegner dem som instanser med
  utsiktens lys og dis og en skygge under); glasset i butikken skriver dybden til det utsikten treffer, så de dekkes riktig av
  hus, stolper, vegger og karm. Tester: `window-views.test.js`, `parking.test.js`; nettlesersjekk med bilder fra den ekte
  butikken: `scripts/check-store-view.mjs`.
- Butikkvinduene i Noclip er roligere: dagslyset inn og solflekkene er dempet (`window.daylight` 0,4 – 30 m glass gjorde gulvet
  hvitt), glasset har smale stolper hver 2,4 m og en tverrpost (`posts`, `transom` i `world/windows.js`), mørk karm og er litt lavere.
- Nye modeller (CC BY 4.0, `core/object-catalog-store.js`): to biler («Dirty car» av 3D Error 404 og «Small price car» av Oliv1e)
  og et klassisk møbelsett i skinn og tre (sofa, lenestol og salongbord, «Sofa - Classic furniture set.» av chris_models, delt i tre
  med `split`). Bilene står utenfor butikken og på en av tre opptatte plasser i parkeringshuset (resten tildekket); settet står
  i en utstilling i butikken, i halvparten av sittegruppene i hotellets lobby (lenestolene vendt mot bordet) og i noen salonger.
  Alle fem i objektvelgeren (Furniture, Parking) og i nettlesersjekken av importerte modeller.
- Tynnere vegger i Level 0: innerveggene er nesten alltid én rute (1 m) i stedet for klumper på 2–4 m. Veggstykkene stopper før de
  legger seg inntil en annen vegg på langs eller langs ytterveggen (`thinWall`/`thickens` i `gen/util.js`), blokkene på opptil 3 × 3 i det
  vanlige oppsettet er blitt enkeltsøyler, og lommer som stenges inne får en åpning (`joinRegions`) i stedet for å fylles med vegg. Kløftene
  (`canyon`) har gangene tettere (vegger på 1 m i stedet for 2 m). Målt over seks nivåer: vegger på 1 m mellom to gulvflater gikk fra 58 til
  88 % i det vanlige oppsettet og fra 26 til 94 % i kløftene. Blokken rundt krypegangene er massiv som før. Eksempelet «Level 0» og nye
  nivåer fra samme frø ser derfor annerledes ut; lagrede og delte rom er uendret. Test: `thin-walls.test.js`.
- Prosjektregel (CLAUDE.md): filer skal helst være under 250 linjer, med 300 som tak og opptil 400 bare når en deling ville gjort koden
  vanskeligere å følge (med begrunnelse i toppkommentaren). Del etter ansvar, ikke press kode sammen.
- Kilden til vaskemaskinen med Sketchfab Standard-lisens (`3dmodels/washing_machine`, ikke i bruk) holdes utenfor git som de andre slike
  kildene: bare `model.json` følger med (`.gitignore`).
- Monsteret i Nightmare er litt svakere (`gen/moods.js`): det vet ikke lenger alltid hvor du er, men går etter sporet (`world/monster-trail.js`: ser deg innenfor 7 m med
  fri sikt, ellers en oppdatering hvert 6. sekund), så det kan ristes av rundt et hjørne. Lavere fart (2 → 1,7 m/s), kortere utfall i fart (4 → 3,6 m/s), lengre pause (3 → 4,5 s), det dukker opp lenger unna
  (12–22 m) og strømbruddene er kortere (16–28 s). Målt med en simulert spiller i `world/`-logikken. The Descent bruker de samme tallene i Nightmare-dypet.
- Settings har fått Music On/Off, så musikken kan slås av fra hovedmenyen. HUD-en og musikknappen følger innstillingen.

- Butikkfronter ble lest som stiger når etasjen over hadde gulv på samme sted (de deler bit i `meta`); `isLadder` skiller dem nå.
- «Make it wrong» holder startpunktet fritt: før kunne en søyle havne akkurat der man starter. Bygg som ikke får bundet en etasje til den under, prøver inntil fire ulike etasjer før de blir lavere (`linkFloors`).
- Plasseringen av kassetter og sikringsskap, og ryddingen foran dører, regner ut gjenstandene én gang i stedet for per rute.
- Nightmare: etter at du våkner, holder skikkelsen seg borte i 8 sekunder. Før kunne jakten starte med en gang hvis startområdet var mørkt.
- Settings fra hovedmenyen er en side i hele vinduet, så editoren ikke er innom; Done og Esc går tilbake til hovedmenyen. Fra View-menyen er den som før.
- Spøkelset er byttet ut med en sort skikkelse: en høy, tynn og diffus silhuett uten munn, tegnet i en shader (`view3d/figure-material.js`, `core/figure.js`)
  med røykaktig kant, bein som løser seg opp mot gulvet og svake øyne bare i mørket. Den er sort nær deg og glir inn i tåken på avstand. Den er også den som står
  utenfor vinduene (`view3d/figure-snapshot.js`). Modellen, kildefilene (ca. 97 MB) og krediteringen er fjernet.
  Ny oppførsel (`world/monster-ai.js`): i lyset lister den seg til et sted man ikke ser, og er rask bort når man kommer nær; i mørket lister den seg
  på avstand (1,3 m/s, Nightmare 2) og gjør raske utfall innenfor 6 m med fri sikt (3,4 m/s, Nightmare 4), to sekunder av gangen. Se `docs/figure.md`.
- Spillene starter uten omveier: Tape hunt, Lights out og Daily level har egne sider i hele vinduet, i samme stil som hovedmenyen (`startPage` i
  `ui/game-dialog.js`), så editoren ikke er innom. Modusen velges ikke på nytt, verken fra hovedmenyen, forsiden eller View-menyen: siden har bare stemningen
  og Start game (Daily: dato, beste tid og Start). Daily-knappen i Game mode-dialogen er borte. Fra hovedmenyen går Back, Esc og å gå ut av spillet
  tilbake til hovedmenyen (`app.afterGame`), og Daily-resultatet vises på samme slags side. Klikk ved siden av knappene lukker ikke sidene.
- Level 0 er gulere: tapetet er mer mettet (`#d8c47e` → `#d9bd5e`), og himlingen er gulnet i stedet for nesten hvit (`#e3dfcf` → `#dec97c`). `ceilingTiles` har fått `base` og `grid`, så temaene som deler himlingen, er uendret.
- Stemningen (`moodLevel`) gjelder nå alle etasjene: ødelagte lys, «Make it wrong» og mørke deler også i øvre etasjer, aldri
  der man kommer inn. `makeWrong` tar `keep`: rutene der trapper og stiger går av og på (`linkCells`), er urørt. Dype bassenger bare i etasje 0.
- Etasjer med bare stige får også kassett: `storeyEntry` (`core/stairwells.js`) finner veien inn via stiger, ikke bare trapper.
- Kassettjakten heter «Tape hunt», på linje med «Lights out» og «Daily level» (startmenyen i programmet,
  View-menyen, forsiden, Game mode-dialogen og mobilen). Før het den «Game mode», som også er navnet på
  dialogen der man velger modus og stemning, så det så ut som Lights out og Daily level var noe annet.
- Forsiden: to tydelige valg i toppen («▶ Open the simulator» og «📼 Play a game») i stedet for fire knapper, og
  en ny seksjon «Play» med de tre spillmodusene som mørke VHS-kort – Game mode (`app/#play`), Lights out (ny
  lenke `app/#lights`) og Daily level (`app/#daily`, med dagens dato og beste tid i dag fra `loadDaily`).
  «Play» i menyen øverst. Den tomme reklameplassen tok 122 px (`display: flex` overstyrte `hidden`); nå ingen.
  Mobil: eksemplene to i bredden med bare bilde og navn (6500 → 4200 px), knappene i full bredde
  (`styles/landing-play.css`).
- Nettlesersjekken for spøkelset i Nightmare venter til det usynlige oppvarmingsbildet faktisk er tegnet
  (høyst 3 s) i stedet for to skjermoppdateringer – den feilet av og til på en presset maskin.
- Lydnivåene for TV-sus og lysrørsurr er flyttet fra `walkmode.js` til `view3d/walk-sounds.js`.
- Programmet (Electron) har minst mulig nettstedspreg: lenker til forsiden (logoen og «Home» på About)
  går til simulatoren (`insteadOfFrontPage` i `desktop/files.mjs`), og About-siden viser «← Back to Liminal»
  i stedet for nettstedsmenyen og bunnteksten, med tekster for programmet («on this computer», bildene i
  Pictures) i stedet for nettleseren (`data-app`/`data-web`, `src/about.js`). Sjekk: `check-start-menu.mjs`.
- Lekerommet: de to hoppeslottene «Bounce house» og «Bounce house with slide» er fjernet (katalog, møblering,
  objektvelger, GLB-er og `split` i `3dmodels/bounce_house_three_models/model.json`). Senere også hinderløypa fra samme
  kildemodell (`bouncecourse`, `models/bounce_course.glb`); kilden er `disabled`, så `npm run models --all` lager den ikke igjen.
  Rom som hadde dem, åpnes uten dem.
- Ryddigere editor (runde 1 og 2 av grensesnittet), uten at noe er fjernet:
  - Nære verktøy deler én knapp med typen i en rad under (`TOOL_FAMILIES` i `ui/tool-info.js`):
    Light (på, blinkende, ødelagt), Stairs (vanlig, opp en etasje, rulletrapp) og Door (åpning, dør).
    Knappen husker typen og viser dens hurtigtast; alle hurtigtaster og verktøy-id-er er som før.
    24 → 19 knapper.
  - Sidepanelet har fanene Tools og Room (rom, lys og stemning, generering, nøkkeltall, tegnehjelp),
    så rominnstillingene nås uten å bla forbi verktøyene. Fanen huskes.
  - Romnavnet i toppfeltet er en knapp som åpner Room-fanen med navnet i fokus.
  - 3D-panelet har én rad: Mood, Light og ♪ står i hodet (ikke lenger oppå bildet). «New levels» er flyttet
    til Settings (Exploring). Suggestions er et ikon. På smale skjermer krymper romnavnet, og 3D-hodet
    skjuler tittel og etiketter før knappene.
- Oppstart (runde 3): med et utkast fra forrige gang er «Continue “navn”» hovedknappen (Enter fortsetter),
  «Create room» ved siden av; uten utkast som før. Dialogen har snarveier til Examples … og My rooms ….
- Pause (runde 4): alle fem stemningene som valg på egen rad (utenom pause, på berøringsskjerm, fortsatt
  én knapp som går rundt, og X). Sound, Music og VHS viser av/på med ikon og farge og har `aria-pressed`.
  Hjelpen («Click anywhere …») står nederst i panelet i stedet for som egen boble; beskjeder står under panelet.
- Pussing (runde 5): byggetid og antall vertekser står under Key figures i stedet for i statuslinjen
  (`Sidebar.syncBuild`); verktøytips på 2D / 2D + 3D / 3D; fokusmarkering også på sammenleggbare
  overskrifter og lenker; «LED strip»; litt luft mellom forklaringer og feltene under dem.
- Mye lettere fysikk i store nivåer (stolhauger i Level 0, baller i Poolrooms, klosser i Playroom): 9 → 2,0 ms,
  17 → 4,1 ms og ~15 → 9,8 ms (1,5 ms når klossene har falt til ro) per bilde i Huge-nivåer. Egen broadphase
  som bare søker fra det som beveger seg, mot faste vegger i et rutenett rundt seg
  (`world/mover-broadphase.js`; cannons SAPBroadphase sjekket alle par av faste vegg-/gulvbokser), og en
  kollisjonsmatrise som bare lagrer par som berører hverandre (før over en million plasser, nullstilt hvert
  steg). Samme kontakter og oppførsel. Målinger i `docs/performance.md`.
- Raskere 2D-editor når bare 2D-skissen vises (View → 2D plan only): 3D bygges ikke på nytt mens man
  tegner, og 3D-bildet tegnes ikke. Når 3D vises igjen, eller man går i rommet, bygges det én gang med
  alle endringene (`App._show3D`, `viewer.hidden`). En ombygging kan ta et halvt sekund i store rom
  som Mall. Nettlesersjekk: `check-hidden-3d.mjs`.
- Startpunktet i et bygg med flere etasjer: de andre etasjene viser det svakt med «Start · floor N», så det
  ikke ser borte ut når det står i en annen etasje (før vistes det bare i startetasjen). Spawn-verktøyet
  forklarer at man starter i etasjen der startpunktet settes. Nettlesersjekk: `check-spawn-storey.mjs`.

### Rettet
- Halvveggene flimret nederst i endene: gulvlisten lå i samme plan som endeflaten (`END_INSET` i `world/props-half-wall.js`).
- Flimring over dørene i butikkfasadene i kjøpesenteret: veggen over døra og fasadeskiltet lå oppå hverandre. Fasaden går nå ned
  til toppen av døra, og veggen over bygges ikke (`world/shopfronts.js`, `world/surfaces.js`). Fasaden over døra har heller ingen
  sider: de lå i samme plan som avslutningen av vindusfeltet ved siden av og flimret innenfor døra (`mall-details.test.js`).
- Flimring på skuret ved inngangen og utgangen i landskapet i Noclip: veggtoppene (`world/caps.js`) hadde sideflater i samme plan
  som kledningen. Utendørs får veggtoppene ingen sidekant mot det åpne feltet, og høyden regnes bare fra rommene inne (de stakk
  før opp over et lavt skurtak).
- Dørkarmer og vinduer stakk opp gjennom taket på husene i landskapet: takfoten ligger nå alltid over døra med karm (`ROOF.LINTEL`
  i `core/houses.js`), og hus på en hevet tomt får taket målt fra gulvet inne (`gen/meadow-houses.js`).
- Gress inne i neste rom når man så ut av landskapet i Noclip: bakken utenfor feltet ble ikke klippet bort (se Endret).
- Mørke, uskarpe striper på gulvet i kjøpesenteret som gled over flisene når man gikk: speilingen i gulvet
  (`world/floor-reflection.js`) tok med glasstaket, og den lyse himmelen gjorde takbjelkene til mørke bånd. Glasstaket
  (`mallRoofGlass`, `mallRoofFrame`, `mallRoofGlow`) er nå utenfor speilingen; søyler, butikker og lamper speiles som før.
- Stemningen en spillmodus setter (Noclip: Uncanny fra nivå 21, Spot the wrong, The Descent), ble lagret som spillerens valg når
  man endret en annen innstilling underveis (f.eks. musikken), og gjaldt da i editoren og Game mode etterpå. `quietMood` husker
  nå spillerens eget valg (`setQuietMood` i `core/storage.js`), og `saveSettings` lagrer det; velger man stemning selv underveis
  (`setMood`, `setChosenMood`), er det det som lagres.
- Heisen i genererte bygg kunne legges inntil en dør eller bue, som da åpnet seg rett mot sjaktveggen (og ruten i åpningen ble
  utilgjengelig). `addElevator` hopper nå over plasser med en dør inntil sjakten.
- Firkanten tilbake til butikken i Noclip kunne settes der den ikke fikk plass (søyler eller gjenstander i naboruten), og manglet
  helt i saler der hele gulvet er hevet. `markWall` sjekker nå at den passer, og godtar hevet gulv når man står på samme høyde.
- Plasket når man hopper eller sklir uti vannet var voldsomt. Nå: et svakt blågrønt slør som kommer mykt inn (klart i midten,
  styrken etter farten, høyst 0,34 i stedet for 0,9), hodet glir ned og opp igjen i stedet for å rykke ned opptil 1,1 m på én
  ramme (`dipTarget` i `view3d/walker.js`), og lyden (`splashBuffer`) starter mykt, har mindre diskant og ender i noen små
  bobler, med lavere og utflatet nivå (`splashGain`).
- Innsiden av sklierøret glitret som krystall med Realistic-vann: kaustikkene fra bassengbunnen ble lagt på hver fasett med
  fargekanter. Over vannflaten er det nå bare en svak glitring fra vannhinnen; under vann følger nettet veggen sammenhengende,
  også rundt runde søyler.
- Nettlesersjekken låste den ekte musepekeren til et usynlig vindu øverst til venstre på skjermen (pointer lock i hodeløs
  Chrome bruker Windows' ClipCursor). `scripts/browser-driver.mjs` gir nå muselåsen uten å røre pekeren, med de samme hendelsene.
- Flisene i Poolrooms var ruglete: strukturen lages av lysstyrken i teksturen, og den svake støyen i fargen ble små humper
  over hele flisen. Glaserte fliser (`poolTiles` og variantene, `GLAZED` i `textures/relief.js`) får nå flat flisflate i
  høydekartet; fugene er like dype som før.
- Ødelagte lysarmaturer og rammene rundt alle armaturene lyste svakt av seg selv, så de syntes i helt mørke rom og under
  strømbrudd. Nå får ødelagte armaturer og rammene deres lyset fra taket der de sitter (`world/fixtures.js`, `deadLight`;
  oversiktslyset i 3D-oversikten), rammene rundt lampene slukner med strømmen og blinker med lampen, og lommelykten lyser opp
  både glasset og rammene (`withFlash` virker nå også for instansierte mesher).
- Noclip kunne stenge en inne (omtrent hvert 40. område): veisjekken (`gen/zone-paths.js`) regnet med at man kunne gå inn i en
  trapp fra siden der trinnet var lavt, men der står rekkverket; møbler ved siden av gangene kunne rekke inn i dem; og i
  skolens auditorium steg gulvet helt opp til gangen ut uten at det gikk an å grave en vei. Nå teller rekkverk (trapper går man
  bare inn i forfra eller bakfra), alt som rekker inn i gangene fjernes, og kommer man fortsatt ikke gjennom, lages området på
  nytt (`makeZone`). 0 av 480 områder uten vei (før 11). Tester: `zone-paths.test.js`, `noclip-zones.test.js`.
- Stolhaugene i Level 0 kunne stikke inn i en vegg ved siden av: den ekstra stolen står forskjøvet og ble bare sjekket i ruten midt
  under seg. Nå sjekkes hele boksen til hver stol (`gen/chair-piles.js`).
- Hakk i overgangen mellom områdene i Noclip (målt på ekte GPU: før opptil 1,2 s og serier av bilder på 100 ms, nå byttet på 3–5 ms og de
  fleste overganger uten bilder over 50 ms). Bakgrunnstråden lager også flatene med bakt lys, ferdig delt i biter (`world/world-meshes.js`,
  `buildWorld` med `prebuilt`); teksturene males og lastes opp litt om gangen (`world/texture-warm.js`); gjenstandene bakes i et felles
  tidsbudsjett per bilde (`world/frame-budget.js`, også i vanlige rom); skyggeleggerne kompileres i bakgrunnen mot etterbehandlingens buffer
  (mot skjermen ble feil variant kompilert), og området legges inn litt om gangen (`view3d/zone-show.js`). Romklangen gjenbrukes og lages på
  forhånd (`audio/space.js`), og de skumle lydene lages i en bakgrunnstråd (`audio/eerie-worker.js`, `audio/eerie-pool.js`) – de tok opptil
  100 ms hver gang en spilte, også utenfor Noclip.
- Yuccaen var helt hvit: modellen har fargene i hjørnene (`COLOR_0`), som spillet ikke bruker. Modellverktøyet har fått `vertexColors: k`
  (`scripts/model-colors.mjs`): trekantene samles i k fargegrupper med hvert sitt ensfargede materiale, etter forenklingen. Yuccaen er bygget på
  nytt med 7 farger (16 000 trekanter, 107 kB, som før).
- To trykk på Esc avsluttet spillet: det andre trykket (på pausemenyen) gikk rett tilbake til editoren eller hovedmenyen. Nå lukker Esc
  pausemenyen og fortsetter når nettleseren gir musa tilbake (ellers står pausen, og et klikk fortsetter); bare Exit går ut
  (`viewer._escape`, `walk.relock`). Pausemenyen sier «Exit to leave» i stedet for «Esc again to exit». Nettlesersjekken trykker Esc to ganger.
- Brede ramper hadde mørke striper: mellom banene ble det en loddrett kile i øvre halvdel av hver rute (naboens høyde ble målt bare midt på kanten), og
  rampens for- og bakkant fikk millimeterhøye flater (`world/stairs.js`, `world/surfaces.js`). Gulvlisten langs en rampe gikk i trinn per rute (sagtenner);
  nå følger veggen foten av rampen.
- «Make it wrong»: en søyle som mangler i rekken, beholdt søylens metabiter (diameteren) på gulvruten, og store søyler ble da en falsk stige
  (`pillarGone` i `gen/wrong-more.js`).
- Stemningens «Make it wrong» var treg (opptil et halvt sekund per nivå i Nightmare): flere endringer spurte etter gjenstander rute for rute, og hvert
  spørsmål gikk gjennom alle gjenstandene. Rutene gjenstandene dekker regnes nå ut én gang (`footprintCells` i `gen/wrong.js`, `gen/wrong-more.js`): 30–80 ganger raskere.
- Klipping i Noclip (`world/clip.js`) satte inn kode uten linjeskift etter, så shadere som fortsatte på samme linje (ballbingene) ikke kompilerte.
- Stolhaugene i Level 0 kunne legges inn under et kafébord: de sjekket bare midten av rutene, men stolene ligger forskjøvet og bordet når inn i
  naborutene. Nå sjekkes boksene (`gen/chair-piles.js`, `chair-piles.test.js`).

- Modeller med bare fargede materialer kunne bli mørke: paletten fra `gltf-transform optimize` fikk en metall/ruhet-tekstur, og den røde kanalen ble lest som
  skygge. Den stående tavla har sett mørkegrå ut og er nå hvit (`matte` i `3dmodels/whiteboard_standing/model.json`).
- En stige utenfor kjøpesenteret kunne bli borte når gulvet ved siden av fikk fliser på bare den ene siden (et bad, eller «Make it wrong» i Nightmare): den ble
  lest som en butikkfront. `isLadder` ser bare etter butikkfronter i kjøpesenteret. Funnet av `mixed-floors.test.js` med de nye kjellerne.

- Musikken kunne ikke slås av: bryteren gikk av, men musikken spilte videre. Tonen brukte skjermbilder, og første bilde kunne ha et tidsstempel før tastetrykket, så volumet ble negativt,
  nettleseren kastet en feil, og tonen stoppet før musikken ble satt på pause. Musikken ble da også liggende på fullt volum uten inntoning. Tonen går nå på klokke, er ferdig også i skjult vindu, og `fadeStep` går aldri baklengs.

- Lights out: sikringsskap legges ikke lenger ved en stige eller et hull, der E går til klatring og skapet ikke kunne slås på (3 av 2851 nivåer etter at nivåene fikk stiger).
- Nettlesersjekken feiler ikke lenger fordi Windows nekter å slette den midlertidige profilen etter en vellykket kjøring.
- Hovedmenyen i programmet lukkes ikke lenger av et klikk ved siden av menypunktene (da havnet man i editoren): `openModal` har fått `persistent`. Esc og Continue lukker den som før.

## [0.5.0] – 2026-10-28

### Endret
- Ingen hengende lamper i svært høye rom (over 8 m): armaturen sitter i taket, og lyset bakes som en
  søyle fra taket ned til 8 m over gulvet (`low` i `collectLights`), så gulvet er like godt opplyst som
  før og veggene høyt oppe får lys. Ledningene i `world/fixtures.js` er fjernet.
- Fonten VT323 pakkes med (`@fontsource/vt323`) i stedet for å hentes fra Google Fonts – også på
  nettsiden. Personvernteksten på About-siden er oppdatert: ingen tredjepart kontaktes for fonter.
- En dør til ingensteds fører alltid videre til et nytt sted, i alle stemninger: avvikene «samme rom
  igjen» (neste nivå var en kopi av rommet man gikk fra, og man kom ut av samme dør) og «dør
  tilbake» (døren førte inn i det samme rommet gjennom en annen dør) er fjernet. Neste nivå har alltid
  et annet tema enn det forrige. `nextLevel` tar ikke lenger rommet man kom fra; stemningenes
  `anomalies` har bare `loops` og `corridor`.

### Lagt til
- Sklier ned fra etasjen over: dra Slide-verktøyet fra gulvet i en øvre etasje ned til et basseng i etasjen
  under (vist blått i skissen). Sklien lagres der nede med `drop` (romformatet), starter i høyde med gulvet
  over og går gjennom en sjakt i etasjeskillet (`core/slide-drops.js`; åpning og sjakt deles med
  trapperommene i `core/storey-seams.js`). Man går inn i toppen i etasjen over, bytter etasje og sklir ned i
  bassenget (`Storeys.dropAt`). Angres for begge etasjene; viskelæret virker fra begge.
- En kopi av en etasje (⧉, `copyStorey`) tar ikke med sklier ned fra etasjen over (de hører til den), og
  trapper opp blir gulv i kopien (som i genererte bygg): kopien legges rett over, så trappen ville stått i
  sjakten til trappen den er kopiert fra. To trapperom oppå hverandre ga løse grå flater i etasjeskillet;
  `stairwells` hopper nå over en trapp opp som står i sjakten eller på reposet til trapperommet nedenfra
  (også i rom lagret før denne rettelsen).
  Drar man en sklie mot et basseng som har et basseng rett over seg, forklarer et hint at man må male
  gulv over det for å skli ned dit.
- Veggene rundt trapperom og skliesjakter i etasjen over er 10 cm tykke i stedet for uendelig tynne
  (`world/shaft-walls.js`, sjaktrutene merkes i `seams.shaft`): flatene flyttes ut i rommet, får endeflater
  og lukkede hjørner, og inngangen fra reposet / toppen av sklien er en bue i en like tykk vegg opp til
  taket (`buildArch` tar nå `depth`, buen regnes av `archCurve`). Kollisjonen er uendret.
- Flisene og tapeten langs trapper går i ett i stedet for å hoppe på hvert trinn: veggen i en trapperute
  regner teksturhøyden fra foten av trappen, mens gulvlisten fortsatt følger trinnene
  (`stairWallSpans` i `world/stairs.js`). Temaer med brystning (`wall2`) er som før.
- En sklie som går over et basseng i etasjen man tegner i, er alltid en vanlig sklie i den etasjen, også
  med basseng rett under; en sklie ned som er lagret før bassenget der oppe ble malt, lager ingen sjakt
  gjennom det. Merkelappen sier «→ pool on the floor below» for sklier ned.
- Ingen gjenstander i trapper og sjakter: en ny trapp rydder gjenstandene som står i den, og trapperom,
  sjakter og sklitopper fjerner gjenstander etter hele fotavtrykket (`clearObjects`, `footprintCells` i
  `core/object-pose.js`) – også genererte bygg velger trappeplass etter fotavtrykk (et tre stod i en trapp).
- Etasjer (resten av fase 3): bassenger henger ned som en kasse i rommet under (taket senkes der,
  2,1 m fri høyde), så etasjene blir lavere (`storeyGap`, `poolsOver`). Startpunktet kan stå i hvilken
  som helst etasje (`room.spawnStorey`, lagres og angres). «Add floor below» (Edit) lager en kjeller, og den
  nederste etasjen kan fjernes. Lys fra etasjen over faller ned i trapperommet; reposet har vern mot fall
  (bare kollisjon). Kassetter også i de andre etasjene, monsteret kommer etter opp og ned trappen når det
  jager en, og «Hendelser bak ryggen» virker i bygg med flere etasjer. Fikset: man ble sendt tilbake til
  etasje 1 når gåingen startet i en annen etasje (`Storeys.leave` ved utgang i stedet for i applyLook).
  Tester: `storey-walk.test.js`, utvidet `storeys.test.js`/`stairwells.test.js` og `check-stairwells.mjs`.
- Etasjer (fase 2 og 3): man kan gå mellom etasjene. Nytt verktøy **Stairs up** (U, i Heights) legger en
  trapp som går opp til etasjen over; ruten forbi toppen (↑) er reposet der man kommer ut. I etasjen
  over blir løpet en sjakt (vegg, skravert i skissen med ↓ på reposet). Trappen stiger nøyaktig til
  etasjehøyden, trapperommet er åpent opp til taket over, og man bytter etasje midt på reposet – sømløst,
  i samme høyde (`core/stairwells.js`: `walkLevels` lager etasjene slik de bygges og gås i, med `seams` for
  flatene som ikke skal bygges der etasjene møtes, `world/seams.js`; `storeyAt` velger etasje). I gåmodus
  vises etasjen man står i og naboene; bare den man står i har speiling i vannet. Strømbrudd gjelder hele
  bygget, monsteret holder seg i etasjen sin (tegnes i riktig høyde), «Hendelser bak ryggen» står over i
  bygg med flere etasjer, og man starter (og våkner) i etasje 1. `view3d/storeys.js` (`Storeys`) eier nå
  alle etasjeverdenene, også etasje 0, og bytter `viewer.world`/`walk.level`; `walk.base` løfter kameraet.
- Kjøpesenter med etasjer: glasstaket over atriet hører til toppen av bygget, så bare øverste etasje får det
  (`level.covered` i `walkLevels`). Galleriet på dekker rundt atriet er uendret (en mesanin i én etasje).
- Nytt eksempel **The Hotel Floors**: fire nesten like hotelletasjer med trapper mellom dem. Genererte
  nivåer i hotell, kontor, skole, sykehus og kjeller får av og til 2–3 etasjer (20 %). `gen/floors.js`
  (`stackFloors`): kopier av etasje 0 med «Make it wrong» (subtle), trapperom bare der sjakten ikke stenger
  noe av. Tester: `stairwells.test.js`, `floors.test.js`, `check-stairwells.mjs` (går opp og ned i
  produksjonsbygget). Trapp opp er meta-bit 16 (`STAIR_THROUGH`).
- Etasjer (fase 1): et rom kan ha opptil 8 etasjer. Velgeren over 2D-skissen (▼ Floor 2 / 3 ▲, + ny
  etasje øverst, ⧉ kopi rett over, ✕ fjern), Edit-menyen og Page Up/Down. Etasjen under vises blekt med
  stiplet kant. Takhøyde, vanndybde, frø, nøkkeltall, lys, «Make it wrong» og generering gjelder etasjen
  man tegner i; størrelse og tema hele bygget. Angre husker etasjen og viser den. 3D-oversikten viser
  etasjene opp til den man tegner i og løfter kameraet dit; tomme områder i øvre etasjer er usynlige.
  Etasjehøyden regnes ut (høyeste tak under + plate + dypeste basseng), så bassenger aldri krasjer med
  etasjen under. Man går foreløpig bare i etasje 1 (øvre etasjer skjules i gåmodus). Romformat v4
  (`storeys`); v1–v3 leses som før. `core/storeys.js`, `core/serialize-storeys.js`, `view3d/storeys.js`,
  `ui/storey-bar.js`, `app/storey-actions.js`, `editor/render-storey.js`; historikken tar etasjenummer
  eller `'all'`. Verktøytilstanden er skilt ut i `editor/tool-state.js`, appens verktøysettere i
  `app/tool-methods.js` og gåtastene i `view3d/viewer-keys.js` (filgrensen). Tester:
  `storeys.test.js`, `check-storeys.mjs` i nettlesersjekken. Se `docs/storeys.md`.
- To nye planter (CC BY 4.0, kreditert i katalogen og på About-siden): **Yucca** (1,7 m,
  `potted_plant_03`) og **Palm plant** (1,3 m, `potted_plant_04`) i `object-catalog-mall.js`, gruppen Plants
  i objektvelgeren og runde kontaktskygger. Glissent møblert: yucca på kontoret, i hotellet og på sykehuset,
  palmeplanten i hotellet, bassenget og kjøpesenteret. Lavpolygonpalmen `potted_tree_02` ble tatt ut igjen
  (så ikke bra nok ut): `model.json.disabled`, ingen GLB eller katalogoppføring.
- `model.json.join` i `npm run models`: slår sammen delene før forenklingen. Yuccaen var kuttet i 27 biter
  på 65k hjørner med låste kanter, så `simplify` stoppet på 94k trekanter; med `join` ble 2,67 mill.
  trekanter (100 MB) til 16k (96 kB).
- To nye lysverktøy i Lights-gruppen. **LED Strip** (N) legger en farget remse under taket på
  veggruter, mot hvert gulv, vann eller trapp ved siden av (ikke døråpninger eller skrå hjørner). Det er
  åtte farger, og Fill i et rom legger stripen langs alle veggene rundt rommet. **Ceiling panel** (P) gjør
  taket i en rute til et lysende panel: White, Warm eller Dim; Fill dekker rommet. Begge baker farget lys
  inn i rommet (svakt per meter/rute, så et helt felt ikke brenner ut bildet), slukner ved strømbrudd,
  og panelene følger lysfargen. Nye lag `leds` og `panels` i `LAYERS` (lagres i romformat v3,
  angres, kopieres og følger størrelsesendring); `setTile` fjerner dem når ruten ikke lenger kan ha dem.
  Ren logikk i `core/leds.js` (`ledFaces`, `ledLights`, `ledFillCells`) og `core/panels.js`
  (`panelCells`, `panelLights`), delt av 2D, 3D (`world/led-strips.js`, `world/panels.js`, FrontSide så
  dukkehuset virker) og lysbakingen. Tester: `leds-panels.test.js`, serialisering og lagring; visuell
  sjekk `scripts/check-leds.mjs`.
- Liminal Simulator som program (Electron) for Windows og Linux/Steam Deck – første steg mot Steam.
  `desktop/main.mjs` serverer bygget under `app://liminal/` (egen opprinnelse, så lagring virker),
  starter i simulatoren, åpner lenker ut i nettleseren, sender tilbakemeldinger videre til nettstedet
  med riktig `Origin`, F11 for fullskjerm og det kraftige skjermkortet på bærbare. Ingen reklameplass
  i programmet. `npm run desktop`, `desktop:check` (selvsjekk: 3D, WebGL, lagring, font, modeller og
  at nettstedet godtar tilbakemeldinger) og `desktop:dist` (`release/win-unpacked`,
  `release/linux-unpacked`). `scripts/desktop.mjs` fjerner `ELECTRON_RUN_AS_NODE`. Se `docs/desktop.md`.
- Startmeny i programmet (i stedet for «New room» ved oppstart): Game mode, Continue, New room,
  Examples, My rooms, Settings, About & credits og Quit, i forsidens stil og med fokus i menyen.
  Logoen og File → Main menu åpner den igjen; File → Quit og Ctrl+Q avslutter. Egne sider åpnet
  med `target=_blank` (About fra dialogen) vises i samme vindu i stedet for å bli stoppet. Ikonet er
  korridoren fra forsiden. Nettsiden er uendret (`scripts/check-start-menu.mjs` prøver begge);
  `openModal` har fått `className`.
- Exe-en blokkeres ikke lenger av Smart App Control i Windows 11 (usignerte, ukjente filer): den er
  nå Electrons egen exe, helt urørt (`win.signAndEditExecutable: false`, `asar: false`), som Windows
  kjenner igjen. Exe-filen har dermed Electrons ikon og navn; vinduet har vårt. Datamappen er satt
  fast til `%APPDATA%/Liminal Simulator`. Se `docs/desktop.md`.
- Delte lenker fra programmet pekte til `app://liminal/…`, som ikke virker for andre – nå til
  nettsiden (`core/share-link.js`, `WEB_APP`). Nytt i programmet: File → «Open shared link …» åpner en
  innlimt lenke (`app/shared-link.js`, spør først om ulagret arbeid). Tester: `share-link.test.js` og
  i `check-start-menu.mjs`.
- Steam-bilder: `npm run steam:capsules -- <bredt bilde> [høyt bilde]` lager alle kapslene, biblioteks-
  helten og logoen i Steams størrelser av egne skjermbilder (`scripts/steam-assets.mjs`,
  `steam-capsules.mjs`). Bildene går til Chrome via en lokal server og helten hentes ut i biter: CDP-
  meldinger på flere MB kutter forbindelsen («Browser connection closed»). Fotomodusen (P) i programmet har ikke vannmerke og lagrer rett i
  `Pictures/Liminal Simulator` (andre nedlastinger spør som før).
- Programmet starter i fullskjerm. F11 eller View → Fullscreen bytter, og valget huskes
  (`desktop/window-state.mjs`, `window.json` i brukermappen). Vinduet blir i fullskjerm når man går ut
  av gåmodus; `desktop:check -- --fullscreen` prøver det synlig.
- Game mode: knappen «📼 Game mode» på forsiden (`app/#play`) åpner et stemningsvalg i simulatoren
  og går så rett inn på Level 1 i den uendelige utforskingen – kassettjakt og låste dører – i
  fullskjerm. Rommet i editoren er hjem når man går ut, og endres ikke. Også i menyen (View → Game
  mode …) og på telefonen (egen knapp under stemningsvalget, med fokus fra forsiden). Svart med en
  gang (`hud.fade(on, instant)`), så editorrommet ikke vises før Level 1. `view3d/game-mode.js`,
  `gameModeDialog`, nettlesersjekken `scripts/check-game-mode.mjs`.
- Buede døråpninger i genererte Level 0-rom: noen av de smale åpningene mellom veggstykkene blir buer,
  og noen få slås gjennom rette vegger (gir bare flere veier). Halvsirkel opp til 2,5 m, flatere under
  lavere tak. Ny meta-bit for åpninger uten dørblad (`DOOR_ARCH`), `ceilingAt` gir toppen av buen,
  `world/arches.js` bygger undersiden og veggfeltene i veggmaterialet. Undersiden får lyset fra
  veggfeltene ved begge kanter (ingen mørk søm eller flekk), tekstur fra et rent tapetfelt (ikke
  gulvlisten), og det skjulte flate taket i åpningen bygges ikke (flimret mot toppen av buen).
  Bare i genererte rom (`vary`), ikke i eksemplene. Buer holder to ruter avstand til dører.
- Trestol (Wooden Chair av Manuel López, CC BY 4.0) med fysikk som plaststolen: i Level 0 og i
  kjellerrommene, og i Level 0 også i hauger – to stoler på siden og én på ryggen oppå beina deres,
  noen ganger med en stående og en veltet ved siden av. Haugene er prøvd i fysikken i alle fire
  retninger: toppstolen blir liggende. `object-catalog-chairs.js`, `gen/chair-piles.js`.
- Veltede gjenstander: `o.tip` (på ryggen eller siden), `o.lift` og `o.off` (flyttet innenfor ruten)
  lagres i rommet og brukes likt av posituren, 3D og fysikken (`core/object-tip.js`).
- Stoppskilt i Level 0 (sjeldent) og i parkeringshuset: bygget av enkle former med egen grafikk
  (`world/props-stop-sign.js`), siden kildemodellen har Sketchfab Standard-lisens.

### Rettet
- Bratte trapper opp til et galleri (f.eks. i Mall, 1,4–2,1 m stigning per rute): føttene hang
  opptil 0,5 m etter bakken på grunn av kamerautjevningen, så ved toppen valgte spillet etasjen
  *under* dekket (`DECK_SNAP`) – man falt gjennom galleriet og satt fast ved trappen. Nå henger
  føttene høyst 0,12 m etter på vei opp (`MAX_LAG` i `view3d/walker.js`). Test: trapper med 2–8 ruter
  og bredde 1–3 opp til et dekke i 4,2 m (`climb.test.js`).
- Romformatet klemte `meta` ned til 15 ved lagring og deling – nå 31 (to hex-tegn), så buene
  overlever. Eldre rom leses som før.
- `faceQuad` bestemte omløpet fra trekant 0-1-2 også når den var utartet (to like hjørner), så en
  firkant som spisser seg til kunne vende feil vei og bli borte. Nå brukes 0-2-3 når 0-1-2 er flat.
- Hakket i det monsteret dukker opp (målt på ekte GPU): brølet ble syntetisert i hovedtråden (~70 ms
  0,6–1,8 s etter at jakten begynte), hjertebank/pust ble laget første gang (~15 ms), og spøkelsets
  shader og 16 formmål (~3 MB) ble lastet opp i det første bildet det var med. Nå lages Nightmare-lydene
  i små biter i bakgrunnen (`audio/bank.js` `SoundBank`, 8192 prøver per runde, ny variant etter hver
  bruk), resonatorene regner koeffisienter hver 16. prøve, og spøkelset tegnes usynlig én gang under
  overgangen til nivået (`Monster3D.warm`: `colorWrite` av, `compileAsync`). Spøkelset utenfor
  vinduet tar sitt første stillbilde på samme måte når nivået lastes, ikke når det skal vises.
  Brølet: 71 → 0,5 ms; oppdateringen ved spawn: 28 → 1,6 ms.

## [0.4.0] – 2026-10-24

### Endret
- Nightmare er mye verre: strømbruddene kommer etter 10–20 s, deretter hvert 25.–50. sekund, og
  varer 20–35 s (før 20–40 s, 45–90 s og 12–18 s). Tre mørke deler per nivå i stedet for to, tettere
  tåke, mørkere bilde og flere døde (25 %) og blinkende lys.
- Monsteret i Nightmare jakter også i de mørke delene av nivået, ikke bare under strømbrudd
  (`view3d/nightmare.js` `Darkness`: bakt lys i øyehøyde under 0,05, med hysterese til 0,09).
  Det dukker opp 8–16 ruter unna langs gangveien og løper i 2,9 m/s – raskere enn man går, men
  løping (3,1 m/s) redder deg fortsatt. Stemningens `chase` i `gen/moods.js` styrer dette.
- Tatt i Nightmare: ingen noclip videre (det var en belønning). Man våkner i starten av nivået
  («YOU WOKE UP»), og kassettene man fant der, er spredt på nytt og trekkes fra den lagrede
  fremgangen (`TapeHunt.lost`). Uncanny er som før.
- Et brøl i Nightmare 0,6–1,8 s etter at monsteret begynner å jakte (når lyset går, eller i en mørk
  del): fra den siden det står, svakere og mørkere jo lenger unna – en advarsel om å løpe. Høyst
  hvert 20. sekund. `roarAt` i `audio/scary.js`, `heardFrom` i `world/monster-ai.js` (deles med pusten).
- Egne skumle lyder i Nightmare, blandet halvt om halvt med temaets: et skrik langt borte, noe tungt
  som slepes, tunge skritt som kommer nærmere og stopper, klor mot en vegg og knurring
  (`audio/eerie-night.js`, stemningens `sounds`, valgt med `pickEerie`).

### Rettet
- Forsiden: teksten og korridoren i toppen står samlet midt på siden i stedet for at teksten ligger
  helt til venstre (`justify-content: center`, tekstspalten like bred som ingressen, 600 px).

### Tester
- `test/nightmare.test.js` (strømbrudd mot Uncanny, jaktens fart og avstand, mørkets hysterese),
  `test/eerie-night.test.js` (lydene, blandingen, brølets og skrittenes form, retningen) og
  nettlesersjekken `scripts/check-nightmare.mjs` (brøl når jakten begynner; tatt → tilbake ved start,
  kassettene spredt igjen).

## [0.3.0] – 2026-10-24

### Lagt til
- Et mål i den uendelige utforskingen: på genererte nivåer er dørene til ingensteds låst til alle
  VHS-kassettene på nivået er funnet («The door is locked · 📼 1/3»). Kassettene summer – båndsus
  og en lav brumtone, sterkere og panorert mot den nærmeste – og en låst dør rister. Rommet fra
  editoren og drømmegangen er åpne som før, og noclip slipper alltid gjennom. Kassettene legges bare
  der man kan gå fra start (`reachableCells`); kan ingen av de gjenværende nås lenger (rommet har
  endret seg bak ryggen på en), åpnes døren likevel. `view3d/tape-hunt.js`, `audio/tape-hum.js`.
- Fremgangen huskes i nettleseren: dypeste nivå og kassetter funnet i alt (`liminal.progress.v1`),
  vist som «Deepest 12» i gålinjen når man er grunnere enn sitt dypeste.
- Mørke deler av genererte nivåer (`gen/darkness.js`): en fløy av rom bak dører der alle
  lysrørene er døde, eller et område i en åpen hall der lyset dør ut med blinkende rør i kanten –
  omtrent 18 % av gulvet, aldri der man starter. Følger stemningen (`dark` i `gen/moods.js`):
  aldri i Normal eller i rommet fra editoren, halvparten av nivåene i Liminal, alltid og to
  steder i Nightmare. Genererte Level 0-nivåer får det alltid (unntatt i Normal), og litt større
  (`dark` i temaet).

### Endret
- Raskere 3D i store og møblerte rom, uten synlig forskjell (målt på GPU, frø 7):
  - Fjerne ballgrupper i ballbingene tegnes som impostorer: en firkant mot kameraet med en rund,
    belyst kule i fragmentshaderen, 2 i stedet for 80 trekanter per ball (`world/ball-shaders.js`).
    Playroom i gåmodus: 1,19 mill. → 0,41 mill. trekanter.
  - Faste gjenstander med samme materiale slås sammen per 16 × 16 m (`world/object-batches.js`),
    også kontaktskyggene; `items` beholdes med delte, skjulte deler. Gulvspeilingen i Mall tegner
    ikke kontaktskygger eller møbler lenger unna enn 12 m.
  - Færre deler per modell (`world/object-parts.js`): deler med likt materiale slås sammen,
    teksturer med ellers likt utseende samles i et atlas per modell (`world/object-atlas.js`,
    med utstrakte kanter mot mipmap-blødning) og rene fargedeler på en palett-tekstur. HiFi-
    anlegget går fra 42 til 2 tegnekall, kiosken fra 24 til 8. Gjenstander med skjermstøy og
    arkadekassene holdes utenfor. Mall i gåmodus: 1420 → 646 tegnekall.
  - Tunge modeller er forenklet i modellrørledningen (`simplify`): kafésett 41k → 8k trekanter,
    kassaapparat 32k → 5k, kontorstol, kaféstol, PC, flamingo, takvifte og laptop. Mall i gåmodus:
    3,6 → 1,8 mill. trekanter; Office 199k → 119k.
  - Lysbakingen av gjenstander (`objectSample`) regner siktlinjer én gang per 5 cm-punkt og deler
    dem mellom alle normalene der og begge sidene av tosidige flater (i snitt 7 prøver per punkt i
    Mall), og 5 cm-punkter med normal på 0,25-gitteret får tallnøkkel i lysbufferen. Bufferne
    frigjøres når gjenstandene er bakt. Siktlinjene starter 2 cm mot hvert lys, så flater på
    halvvegger ikke skygger for seg selv; toppen av halvveggene i Level 0 får nå lys ovenfra.
    Mall (A/B under like forhold, bufrede modeller): 3,0 → 1,2 s.
  - Musikken er kodet om til VBR ~120 kbps: 35 → 16 MB.
- Siktlinjene (`cellHeights`, `lineOfSight`) er flyttet fra `world/lighting.js` til
  `world/sightline.js` (eksporteres fortsatt også fra lighting.js).

- I Uncanny og Nightmare står spøkelset – den samme modellen som monsteret, som et stillbilde –
  av og til helt stille utenfor ett av vinduene, et stykke ute i utsikten (alle
  temaer med vindusutsikt). Det dukker opp mens man ser en annen vei, og er borte etter et glimt
  (1,5–3,5 s sett mot det) eller etter 25 s om man aldri snur seg
  (`view3d/window-ghost.js`, `view3d/ghost-snapshot.js`, `world/window-ghost.js`,
  `world/window-ghost-view.js`).

### Fikset
- Gulvet (og taket) i skrå og avrundede hjørner fikk en egen trekantet gradient i teppet: ruten
  var en grov vifte med mørkere kant også mot nabogulvet. Den deles nå opp som vanlige gulvruter
  og skygges med de samme reglene, så den glir over i naborutene uten skjøt; inn mot den formede
  veggen mørkner den som mot en vanlig vegg (`world/corners.js`, test i `corners.test.js`).
- Søyler i Poolrooms-vann fikk en firkantet sjakt rundt seg under vannet: nabovannet regnet
  søyleruten som et gulv nede på bunnen og bygde kantvegger fra bunnen til vannflaten, synlige som
  løse flislagte plater rundt tynne søyler (`surfaceHeight` bruker nå `waterCell`).
- Brede søyler i vann går ned til den dypeste bunnen under fotavtrykket (`pillarBottom`), også i
  fysikken, i stedet for å sveve over dypere trinn ved siden av søyleruten (f.eks. stupegropen).

## [0.2.0] – 2026-10-24

### Lagt til
- «Floor finish» (T) lar brukeren male Theme default, Tiles, Department store,
  Electronics, Arcade og Café manuelt med pensel, rektangel eller fyll. Arkadeteppet
  og butikkbeleggene får tilhørende vegg- og takflater i alle temaer, uten krav om
  generert butikk eller glassfront. Gjenstander plasseres separat.
  Beleggene har egne farger i skissen og riktige fottrinn. Eksisterende butikkfasader
  og automatisk avledede interiører beholdes ved lokal overmaling. Lagres i det
  eksisterende finish-laget (verdier 2–5), med støtte for deling, kopiering og angre.
- Level 0 får noen brede åpninger med 1,1 meter høye, tynne skillevegger,
  gult tapet, gulvlist og brun topplist. Hele endepilarer og en 30 cm overligger
  rammer inn åpningene. Eget genereringsfrø, begrenset tetthet og to meter åpent
  gulv på begge sider bevarer rommenes gangforbindelser. Bare nye genereringer
  endres; eksisterende rom beholdes.
- «Half wall» finnes også i objektvelgeren og følger temaets veggtekstur.
  Partisjonene lagres som vanlige objekter uten nytt romformat. Samme fotavtrykk
  brukes i gange, navigasjon, startpunkt og fysikk; siktlinjer og bakt lys passerer
  over topplisten, men stoppes av selve veggen. Hjørneforming beskytter endepilarene.
  Tester dekker begge sider, rotasjon, opphøyet underlag, lagring/deling, angre,
  lys, kollisjon og sammenhengende genererte rom; nettlesersjekken tegner begge sider.
- Den nye CC BY-modellen Office Table fra Konstantin Koretskyi er optimalisert
  til ca. 66 kB og lagt i møbelvelgeren, Mall-utstillinger og kontor-/skoleoppsett.
  PC-utstillinger bruker nå dype bord i stedet for grunne TV-benker. Alle fem PC-er
  krever at hele fotavtrykket får plass på støtteflaten; grunne pulter erstattes
  med bord ved generering når det er plass. TV-oppsett beholder TV-benken.
- Poolrooms har runde søyler med jevn belysning og sammenhengende flislegging.
  Søyleverktøyet får diameter 0,5/1/2/3 m; romslige bassenghaller får også større,
  mer glissent plasserte søyler automatisk. Gange, løse gjenstander, veifinning,
  startpunkt og møbelplassering følger faktisk fotavtrykk. Diameteren lagres i
  eksisterende søylemetadata og følger deling, eksport, størrelsesendring og angre.
- Egen telefonspiller: romvelger, eksempler, delte rom og lokalt lagrede rom åpnes
  direkte i gåmodus med ett trykk. Telefoner oppretter ingen editor eller automatisk
  utkastlagring. Skjermknapper for fire bevegelsesretninger, løping, hopping, dørbruk
  og pause; høyre side sveipes for å se rundt. Flerberøring, pointer capture,
  avbrutte trykk og inputnullstilling ved pause hindrer fastlåst bevegelse. Touch
  ber ikke lenger om pointer lock. Større nettbrett og musevinduer beholder editoren.
  Stående/liggende visning, valg av stemning og grafikkinnstillinger, pause ved
  bakgrunnsfane, delte rom/dørbruk og bevaring av utkast testes i nettleseren.
- Den svarte figuren er erstattet med «Ghost from Room 226» av fatalityferi (CC BY
  4.0). Originalen beholdes; spillfilen har 16 interpolerte stoffposer og en sømløs
  tosekunders klipp, forenklet geometri og Meshopt-komprimering (ca. 746 kB mot
  100,8 MB kildebuffer). Opprinnelig stoffbevegelse kombineres med rolig sveving,
  svak vugging og vending mot spilleren. Normalisering måles på de faktiske
  animerte vertexene, så ubrukt basepose ikke gjør spøkelset for lite. Selvlysende
  stoff med foldskygger vises i mørket og følger tåke/dybde. Lastes bare i stemninger
  som bruker monsteret; eksisterende AI, fangstregler og pause beholdes. About har
  lenket kreditering, og tester dekker lasting, animasjon, sveving, pause og dispose.
- To nye Mall-oppsett: Cross Court med et sammenhengende, syv meter bredt tverrtorg
  mellom returarkadene, og Terraces med vekselvis to meter inntrukne butikkfronter.
  Ett Mall-eksempel velger mellom alle tre med nytt frø ved åpning. Tilfeldige
  store Mall-rom velger deterministisk mellom tre oppsett etter frø; små rom
  beholder gallerioppsettet. Tidligere variantlenker åpner fortsatt samme faste rom.
  En tre meter bred ferdselsstripe gjennom gjennomgående tverrtorg holdes møbelfri.
  Geometri, butikkmaterialer, dekker, fontener og rulletrapper bruker eksisterende romlag.
- Formtilpassede kontaktskygger for brede sokler, runde potter og møbelbein. Et delt
  64 × 192-atlas erstatter den store ellipsen; skyggene klippes til samme gulvhøyde,
  utenfor vegger/vann og til bord-/benkflater. Vegg-/takmonterte gjenstander utelates.
  Bevegelige gjenstander beholder skygger som følger fysikken. Ingen ekstra renderpass.
- Stedbundet fontenesus, motorlyd fra rulletrapper og korte originale arkadetoner.
  Avstand i tre dimensjoner, hoderetning, vegger, dører og dekker styrer styrke,
  panorering og lavpassfiltrering. Stillhetsperioder og strømbrudd demper også disse
  kildene. Maksimalt tre avspillingsstemmer, seks sikttester fire ganger i sekundet;
  kildene gjenbrukes og stoppes ved temabytte. Mute/pause bruker eksisterende lydmotor.
  Nye enhets-, GPU- og OfflineAudioContext-kontroller dekker oppsett, skyggeflater,
  panelbaksider, lydretning, hindringer, stille perioder, avstand, strøm og mute/pause.
- Butikkinteriør følger Malls fire lagrede fasadeprofiler: arkade med mørkt romteppe,
  egne planeter/stjernemotiver, mørke veggpaneler og blå/lilla bånd; elektronikk med
  kjølige tekniske fliser og sporpaneler; varebutikk med store kremfliser og trepanel;
  kafé med varme rutefliser og burgunderrød flisbrystning. Separate gulv-, vegg- og
  himlingsmaterialer brukes i begge etasjer. Materialene velges via en avgrenset
  flomfylling fra butikkfrontene, uten nye romlag eller formatendring, også i gamle rom.
  Gallerier, terskler og returarkader beholder Mall-materialene. Ingen overlagte gulv;
  gulvspeilingen skjuler også de nye gulvgruppene. Fottrinn følger teppe/fliser.
- Ni importerte retroobjekter: hi-fi-anlegg, Walkman, fire separate PC-er, VHS-spiller,
  fylt VHS-reol og minikjøleskap. Alle har CC BY 4.0-kreditering og optimaliserte GLB-er.
  Elektronikkbutikkene får hi-fi, PC-/TV-utstillinger og båndspillere på disker; VHS-
  reoler brukes også i varebutikker. PC-ene varierer pultoppsettene i kontorer og skoler,
  små båndspillere brukes sparsomt på andre pulter, og minikjøleskap i kaféer, kontor,
  hotell og kjeller. VHS-kilden som ble erstattet var NC-SA; bare den nye CC BY-modellen
  brukes. PC-pakken deles med grupper av nodeprefikser, med tastatur/mus beholdt.
  Originale skjermbilder, album-/kassettkunst og merker er erstattet med egne motiver.
- VHS-reolen har 210 fysiske coverbokser på fem nivåer og begge sider, med tolv
  originale fiktive filmtitler og geometriske cover: blant andre MIDNIGHT WING,
  SECOND FLOOR, LAST ATRIUM og DEAD CHANNEL. `scripts/vhs-art.mjs` bygger geometri
  og delt atlas ved modellbygging. Hi-fi/VHS-spilleren forenkles til ca. 20 600/16 000
  trekanter; alle nye modeller holdes under 600 kB hver. Tester kontrollerer katalog,
  lisensmetadata, fotavtrykk/støtte, romfil/deling, butikkavgrensning og materialer;
  nettleseren laster modellene i fire retninger og kontrollerer butikkmaterialer i GPU.
- Soft-klossene har avrundede polstrede kanter, formtilpasset vinyltekstur med fine
  korn, innfelte sømmer, trådsting og en liten vaskelapp. De åtte eksisterende fargene
  deler ett deterministisk teksturatlas per form, med sømmer målt i meter. Myk,
  synsvinkelavhengig glans følger rommets bakte lys, strøm og fargetone, også når
  klossene flyttes/velter. Normaler beholdes gjennom lysbakingen. Hver kloss er
  fortsatt én renderdel; avrundede bokser har 216 delte vertexer / 300 trekanter.
- Tre nye soft-former: rampe, rund sylinderpute og lav totrinnskloss. De finnes i
  objektvelgeren og genererte lekerom. Fysikken bruker skrå konveks rampe, sylinder
  og sammensatte trinn i stedet for omsluttende bokser. Alle kan dyttes og beholder
  samme fargevarianter og romformat som klossene. Tester dekker formmål, normaler,
  fysikk etter hvile, profil/rotasjon, automatisk møblering og lagring/deling.
- Malls fontener har tykkere sammenhengende vannkjerner under de animerte dråpene,
  med kraftigere midtstråle, åtte vannbuer, strømmende høylys og større dråper.
  Samme sikre baner og pauserbare tid beholdes. Alle kjernene samles i én mesh / ett
  ekstra renderkall for hele rommet; geometri/materialer frigjøres ved ombygging.
  GPU-sjekken kontrollerer synlig økt strålestyrke, animasjon og pause, samt soft-
  klossenes materiale, delte teksturer og geometri i Full/Reduced.
- To importerte butikkreoler: bred kosmetikkreol og smal apotekreol, tilgjengelige i
  objektvelgeren og automatisk langs bakveggen i Malls hyllereolbutikker. Mål og retning
  følger faktisk GLB-geometri; fotavtrykket holdes inne i butikken og uten overlapp.
  Kildenes CC BY 4.0-kreditering beholdes med endringsmerknad. Originale plakater,
  produktpakninger og skilt erstatter kildefotoer og varemerker; apotekets logogeometri
  fjernes ved bygging. Begge optimaliseres med Meshopt og 512 px WebP-teksturer;
  gjentatte hylledeler bakes til eksplisitt geometri som objektlasteren støtter.
  Plastpalmen fjernes fra katalog, objektvelger, automatisk møblering og modellpakken;
  `model.json.disabled` markerer modellen som utelatt, også for `npm run models -- --all`.
  Pottepalmen beholdes i Poolrooms og Mall. Tester dekker plassering, små/stengte butikker,
  lagring/deling og fjerningen. GPU-sjekken inkluderer begge nye modeller i fire retninger.
- Mall får et møneformet glasstak over atriet, med skrå glassfelt, mørke sprosser og
  rosa lyslister langs kantene. Det flate taket fjernes bare over åpningen; glassgavler
  tetter endene. Himmelfarge og bakt dagslys følger rommets tid på døgnet. Taklys som
  ellers ville svevd under glasset utelates; lys under broer og gallerier beholdes.
  Taket leses fra faktisk romgeometri, så eldre Mall-rom også får glasstak der det passer.
- Fontenesprut midt i Malls dekorbassenger: høy midtstråle, åtte lavere vannbuer og
  animerte ringer ved nedslaget. Én dysegruppe velges per sammenhengende vannflate,
  også i ujevne bassenger; sentrum og nedslag holdes i vannet innenfor steinkanten,
  og høyden begrenses av tak/dekke. Små vannflekker utelates. GPU-partikler deler rommets
  simuleringstid, lys og strømstyrke; pause fryser sprut/ringer uten ekstra fysikk.
- Større genererte Mall-rom har brede tverrplasser og sidearkader bak butikkene, med
  90-graders svinger og sammenhengende rundløyper i begge etasjer. Galleriene, atriet,
  fontenene og rulletrappenes klare tilførselsareal beholdes. Retur- og endegangene
  holdes fri for automatisk møblering, og butikkarealet tilpasses den nye planløsningen.
  Små Mall-rom beholder enklere plan. Alle former lagres i de eksisterende rutelagene.
  Tester kontrollerer skrå takflater uten dobbelt himling, lagring, dagslys, fontene-
  baner/nedslag og faktiske gåturer rundt begge etasjene. Produksjonssjekken tester
  lys/mørke, synlig/animerte vannsprut, pause og GPU-piksler. Ingen nye renderpass.
- Ti egne arkadedesign med ulike spillmotiver, farger, sidekunst, toppskilt, skjermbilder
  og kontrollpaneler: STAR LANES, NEON RALLY, DEEP SIGNAL, CIRCUIT RUN, LUNAR HAUL,
  PRISM DROP, MOSS RELAY, IRON COMET, SUNSET SERVE og NOVA BUMPER. Eksisterende og nye
  maskiner velger stabilt etter plasseringen; naborader får variasjon, og eksplisitt
  objektvariant `v` bevares gjennom lagring/deling. Samme GLB-geometri brukes for alle;
  tjue komprimerte WebP-teksturer lastes ved behov og deles mellom like varianter.
  `node scripts/arcade-art.mjs` bygger UV-tilpasset grafikk fra egne geometriske motiver
  og pikselskrift. Kilde-/lisensfilene og modellgeometrien er beholdt.
  Arkadene senkes nå 30,5 cm (tidligere 12 cm), slik at delen under kabinettet skjules.
  Kataloghøyden er rettet til hele modellens utstrekning, så synlig topp og kollisjon
  stemmer med geometrien. Tester dekker variantfordeling, rotasjon, romfil/deling,
  teksturbudsjett og hevede gulv. GPU-sjekken laster alle ti fra produksjonsbygget,
  kontrollerer materialdeling, UV-retning og kabinettets bunn/topp og tar forhåndsbilde.
- Mall har blanke 30 cm kremfliser med støvrosa innslag og teal romber, glassvern på
  galleriene og svak rosa fargegradering. Full Effects speiler faktiske rulletrapper,
  møbler og butikkfronter i gulvet med ett renderpass i halv oppløsning for etasjen
  kameraet er i; Reduced beholder armaturglans. Passet skjuler gulv og vann for å
  unngå rekursjon, følger bildestørrelsen og frigjør GPU-ressurser ved ombygging.
  HDR-prøver avgrenses og ugyldige fargeverdier stoppes før bloom (hindrer svart bilde på NVIDIA).
- Genererte Mall-butikker har glassfelt, metallrammer, åpne innganger på to meter,
  rosa fasciabånd og åtte fiktive skiltidentiteter i to etasjer. Fire butikkprofiler
  gir hyllereoler, elektronikk, arkade eller kafébord; stengte butikker beholder dørblad.
  Glass forblir vegg for kollisjon og vises blågrønt i 2D. Eksisterende meta-biter
  lagrer fasaden og identiteten i v3-formatet; kopiering/deling/angre trenger ingen nye lag.
  Enkeltfelt etter redigering bygges fortsatt; hjørnevariasjon beskytter butikkfrontene.
- Mall-benk, pottepalme, potteplante og pottetre er optimalisert og lagt i objektvelgeren,
  med mål kontrollert mot synlig geometri i fire rotasjoner og lenket CC BY-kreditering.
  Mall får sitteplasser og grønt, Poolrooms får også pottepalmer, og kontor/hotell/sykehus
  får sparsomme potteplanter. Innganger og rulletrappenes tilførselsareal holdes fri.
  `potted_plant_01` har Sketchfab Standard-lisens og holdes utenfor katalog/bygg med
  `model.json.disabled`, i tråd med prosjektets valg av CC0/CC BY.
  VHS-overlegg og fotostempel har PLAY ▶ og SP i tillegg til dato/klokke.
  Tester dekker fasader, kollisjon, serialisering, temabruk, modellbudsjett og plassering;
  GPU-sjekken verifiserer faktiske piksler med bloom/speiling i begge etasjer og Reduced.
- Tolv nye, komprimerte interiørmodeller: lenestol, kaffekopp, skrivebordslampe, moderne
  kontorpult, klasseromsskap, mobil/veggmontert tavle, sykehusseng, ventestoler,
  skjermbrett, medisinskap og tralle. Tilgjengelige i objektvelgerens grupper og sparsommelig
  møblert inn i kontor, skole, sykehus, hotell, kjeller og kjøpesenter der de passer.
  Pasientoppsett samler seng med valgfritt skjermbrett/tralle; kopper og lamper står på pulter.
  Kildene (104,5 MB) er redusert til 2,71 MB med WebP, Meshopt og geometriforenkling,
  under 22 000 trekanter per modell. Credits viser tittel, skaper, kilde, CC BY 4.0 og endringer.
  Skolepulten (CC BY-SA) og bokhyllen (Sketchfab Standard) er utsatt etter brukerens ønske;
  `model.json.disabled` holder dem utenfor bygg også med `--all`. Modellbyggeren støtter
  valg av mappenavn. Se `docs/models.md` for oversikt og kontroll av dimensjoner/retning.
  Vegg-/takobjekter beholder monteringshøyden over møbler; genererte hjørner respekterer hele
  fotavtrykket til brede, tynne veggtavler. Produksjonssjekken laster alle modellene i fire
  retninger, sammenligner synlig geometri med kollisjonsboksene og sjekker krediteringslenkene.
  Tosidige modelldeler får eget bakt lys/blinkekanaler for bakflaten, valgt med
  `gl_FrontFacing`, slik at sengetøy og skjermbrett ikke får mørke trekantfelt. Ensidige
  deler beholder samme lysdata som før; GPU-sjekken sammenligner lyst sengetøy med en
  referanse uten lys for å fange svarte felt.
- Eget Escalator-verktøy under Heights (E): tegn rulletrapper manuelt fra nedre til
  øvre repos, velg motorretning Up/Down og bredde via Brush size. Bruker eksisterende
  trappe-/rulletrappgeometri og høyder; grønne forhåndspiler/status viser retningen.
  Høyre-drag fjerner, angre/gjør om og lagring/deling bevarer løpet. Vanlig Stairs
  og automatisk Mall-generering beholdes. Ingen nye shaders eller romformatendring.
  Rene tester og produksjonssjekk med ekte verktøyknapper/pekerdrag; se `docs/escalators.md`.
- Plask når fysikkgjenstander som plaststoler dyttes eller faller i vann: lyd og doble
  ringer ved treffpunktet, med styrke etter masse/fart og lyddemping etter avstand.
  Kontakt følger stolens deler og rotasjon; nedsenking og kontakt med bassengbunnen
  gjentar ikke plasket. Virker ved 0 % bakgrunnsbølger og beholder ringer med lyden av.
  Pause/reset støttes uten endring av romdata. Ballbinger gir ikke vannplask.
  Se `docs/object-splashes.md` for implementasjon, fysikktester og nettlesersjekk.
- Utsikt med egen horisont i Office, Mall, Garage, School, Ward, Hotel og Basement:
  byhorisont, tom parkering, skolegård, grønne gårdsrom eller rolig bebyggelse etter tema.
  Egen geometri, avstand, grunnfarge og bakkemønster per profil, med svakt opplyste
  fasadevinduer om natten der det passer. Playrooms uttrykk beholdes; Level 0 får ikke
  et påtvunget uteområde. Første Poolrooms-forslag: en lys, disig bassenggård med brede
  kanter, lav hvit arkitektur og en svak horisont. Ni analytiske boksoppslag per glasspiksel,
  uten nye renderpass. Eksisterende vinduer bruker utsikten direkte; romformat og plassering
  er uendret. GPU-kontroll verifiserer avstand og parallakse for alle profiler; se `docs/windows.md`.
- Liminal utsikt i Playrooms vinduer: tomt gressområde, betongstriper og lave bygg med
  avstandsdis, fra omtrent 40 m utenfor veggen. Analytisk 3D-perspektiv/parallakse følger
  kameraet og er sammenhengende mellom nabovinduer. Følger tiden på døgnet uten ekstra
  scene, eksteriørmodeller eller renderpass. GPU-kontroll måler treffavstand og bekrefter
  kameraforflytning. Se `docs/windows.md` for implementasjon og avgrensninger.
- Løse lekeballer i Playroom: tilfeldig plassert på gulv og på toppen av ballbingene, opptil
  48 automatisk per rom. Ekte kulefysikk gir rulling, sprett og kollisjon med spilleren,
  vegger, møbler og andre baller. De kan sparkes ut av bingene. Play ball kan også settes
  inn manuelt fra objektvelgeren; farge/plassering følger lagring, deling og angre.
  Resten av bingen beholder effektiv instansiert geometri, men får kontinuerlige hauger
  og mindre synlige rader. Pause/reset bevarer romdata. Statisk veggfysikk samles i færre
  bokser med uendret volum, og møbleringen reserverer plass til ballene innenfor objektgrensen.
  Se `docs/play-balls.md` for hybridens avgrensning, kontroller og CPU-måling.
- Rulletrapper i nye Mall-rom og eksempelet: vest opp, øst ned, med bevegelige metalltrinn,
  gule trinnkanter, lyse sidepaneler og avrundede svarte håndløpere. Stillestående spillere
  fraktes mellom atriet og galleriet uten fottrinn; pause fryser bevegelsen. Grønne 2D-piler
  viser kjøreretningen. Flagg lagres i eksisterende metadata; gamle trapper beholdes.
  Mall får også større grålilla steinfliser, rosa perforert himling og varmere lys, inspirert
  av eldre kjøpesentre. Se `docs/escalators.md` for implementasjon og renderkontroll.
- «Water waves»-slider i View → Settings (0–200 %). 0 gir stille bakgrunn, 100 % beholder
  temaets styrke, og høyere verdier gir kraftigere bakgrunnsbølger. Plaskringer er uavhengige. Endringen brukes
  direkte uten å bygge rommet på nytt og huskes på enheten, også ved bytte av rom og vannkvalitet.
- Mer særpreg i Mall, Playroom og School: messing-/tealinnlegg og glans i kjøpesentergulvet,
  polstrede veggbånd og falmede veggmalerier i lekerommet, samt grønne brystninger, slitt
  linoleum og skap med dybde og nummer på skolen. Sparsomme temaskilt deler én mesh og ett
  teksturatlas per rom, og plasseres aldri på vinduer eller formede hjørner.
- Repeterbar CPU-måling (`node scripts/measure-world.mjs`) og renderkontroll med skjermbilder
  (`node scripts/check-scenes.mjs`). Se `docs/performance.md` for målinger og avgrensninger.
- Offentlig «What's new» på About-siden, lenket fra forsiden og simulatorens About-dialog.
  Viser bare store nyheter, med upubliserte høydepunkter under «Coming next». CLAUDE.md
  beskriver skillet mellom den offentlige oversikten og den detaljerte interne endringsloggen.
- Suggestions-knapp på forsiden, About og i simulatoren (og under Help). Dialog for forslag,
  feil og kommentarer sender til hello@liminalsimulator.com, med valgfri svaradresse. Adressen
  er også synlig på siden. PHP-endepunktet har honeypot, servervalidering og sendebegrensning
  per IP og totalt. Ingen romdata sendes med. PHP- og nettlesertester sender ingen ekte e-post.
- New room åpnes ved vanlig oppstart av simulatoren. «Continue current room» beholder rommet
  fra forrige økt; delte rom og eksempellenker åpnes direkte uten oppstartsdialog.
- Innstillinger (View → Settings …): format i fullskjerm (skjermens, 16:9, 21:9 eller 16:10 – et
  smalere format tegnes midt på skjermen med svarte felt, så brede skjermer som 32:9 slipper å regne ut
  dobbelt så mange piksler), oppløsning (100/75/50 %), vann (enkelt/normalt/detaljert), effekter
  (full eller redusert: uten glød og kantutjevning) og bildefrekvens (ubegrenset/60/30). I tillegg
  musfølsomhet, synsfelt og volum, som før ikke kunne endres. Alt brukes med en gang og lagres
  (`ui/settings-dialog.js`, `view3d/display.js`).
- Skrå og avrundede hjørner: det nye verktøyet Corner (Q) skjærer et hjørne på skrå (45°) eller
  runder det av – både innvendige hjørner i et rom (gulvruten får en veggkile) og utvendige hjørner der
  en vegg stikker ut (veggruten åpnes). Velg Angled eller Rounded, klikk nær hjørnet; høyreklikk
  fjerner. Genererte rom får dem også (ikke eksemplene): litt skrått i Level 0, på kontoret og i
  garasjen, avrundet i Poolrooms, lekerommet og kjøpesenteret. Nytt lag `corners` (lagres og deles);
  geometri, kollisjon, lys, veggtopper og 2D-skissen følger formen (`core/corners.js`,
  `world/corners.js`, `gen/corners.js`, `editor/render-corners.js`).
- Mer levende vann: ringer i vannet der du vasser eller svømmer (oftere og større når du går), og
  store, doble ringer når du plasker uti fra stupebrettet, en kant eller en sklie. Ringene speiler
  lyset og forvrenger bunnen som i ekte vann (`world/ripples.js`, alltid på – det koster lite).
- Ny kaustikk på bassengbunnen: et levende nett av lys (kantene mellom bevegelige celler, to lag).
- «Toggle detailed water» (View-menyen, av som standard): speiling og lysbrytning i full oppløsning
  (ellers halv) og flere små bølger som glitrer. Tyngre for svake maskiner.
- Høyere tak og platåer: takhøyden kan nå være opptil 20 m (før 8 m), hevede gulv (platåer) opptil
  10 m (før 4 m) og dekker opptil 10 m (før 5,5 m) – høye sklietårn og store haller. I rom over
  8 m henger lampene i en ledning 8 m over gulvet (eller platået) under, så gulvet er like godt
  opplyst; lavere rom ser ut som før (`HANG` i `world/lighting.js`).
- Ny objektvelger for objektverktøyet: søkefelt, gjenstandene i grupper (Furniture, Electronics,
  Pool & water, Play, Shop & food) med ikon, og en linje om den valgte gjenstanden – størrelse og hva
  den kan (flyter, henger i taket, kan gå ut på …). Erstatter de 39 tekstknappene
  (`ui/object-picker.js`, `ui/object-info.js`; en test passer på at nye modeller får gruppe og ikon).
- Stupebrett («Diving Board» av danielisthebosss, CC BY 4.0, kreditert på About-siden). I Poolrooms
  får omtrent halvparten av de store bassengene et brett – noen ganger to – med foten på kanten og
  brettet ut over vannet, og dypt vann (2,8 m) der man lander (ikke i eksemplene, som har faste
  dybder). Man kan gå ut på brettet og hoppe: mellomrom hopper (høyere fra brettet), og går man
  utfor tuppen, faller man i vannet med et plask (`gen/diving.js`, `core/object-walk.js`).
- Hopp og fall i gåmodus: mellomrom hopper overalt (ikke fra bunnen av bassenget), og går man utfor
  en kant (over 0,5 m), faller man med tyngdekraft i stedet for å gli ned.
- Pause i gåmodus: Esc slipper musa og legger menyen midt på skjermen (dempet bakgrunn, store
  knapper og «▶ Resume» øverst), så Drift, Photo, VHS, Mood, Sound, Music og Exit alltid kan nås.
  Et klikk eller Resume fortsetter i fullskjerm; Esc én gang til går tilbake til editoren. I
  Chrome/Edge holder Keyboard Lock fullskjermen ved et kort trykk på Esc (hold for å gå ut); i
  Firefox/Safari forsvinner fullskjermen, men man blir stående på pause i panelet.
- Monsteret går: bena har kne og lange, tynne føtter som går i takt med farten, kroppen vugger litt
  i skrittet, og står det stille, flytter det vekten fra fot til fot (`view3d/monster.js`).
- Lysfarger: rommet kan få en egen lysfarge (Atmosphere → Light colour: Warm, Cold blue, Lilac,
  Pink, Sickly green, Teal, Red – eller Shifting, som glir rolig fra farge til farge, 20 s hver og
  14 s overgang). Fargen lagres med rommet og følger med lenken. Velgeren i 3D-vinduet følger
  rommets farge («Room's light») eller overstyrer den. Fargen legges over det bakte lyset i
  shaderne (`uTint`), med samme lysstyrke som temaets lamper, så den kan endres uten ny baking
  (`core/tints.js`). Av og til (1 av 4) får et nytt uendelig nivå en egen lysfarge.
- Musikk: ♪-knappen over 3D-panelet (og «♪ Music» / N i gåmodus) slår musikk av og på. Sangene i
  `music/` (fire stykker, laget med Mureka) spilles etter hverandre i loop fra en tilfeldig sang,
  med myk inn- og uttoning, og følger volumet. Nye sanger legges bare i `music/` – tittelen hentes
  fra filnavnet (`audio/music.js`, `audio/playlist.js`). Kreditert på About-siden.
- Størrelse på de uendelige nivåene: en velger over 3D-panelet (Small / Medium / Large / Huge
  levels) bestemmer hvor store rommene bak dørene til ingensteds blir (0,6–2,2 × dagens størrelse),
  og hvor lange korridornivåene er. Lagres med innstillingene og gjelder fra neste nivå
  (`gen/sizes.js`).
- Lekeplass i lekerommet: et lekestativ med krone, sklier og husker («Playground set» av
  Rasputnik00) og tre hoppeslott fra «Bounce House» av Jeremy E. Grayson – et klassisk hoppeslott,
  et kombislott med klatrevegg og sklie, og en ca. 10 m lang hinderløype. Alle CC BY 4.0 og
  kreditert på About-siden, og møblert inn i lekerommet.
- `npm run models`: `"split"` i `model.json` deler en fil med flere modeller i hver sin .glb.
- To nye modeller: en solseng (fluktstol med stripet stoff, «deck chair» av MaX3Dd) og en
  plastpalme («Palm Tree Fiberglass» av Bensonnix), begge CC BY 4.0 og kreditert på About-siden.
  Solsengene står to og to langs bassengkanten i Poolrooms (i stedet for plaststolene, av og til),
  og palmene står langs veggene i Poolrooms og i atriet i kjøpesenteret.
- `npm run models`: `"simplify"` i `model.json` forenkler tunge modeller (palmen: 145 000 → ca.
  17 000 trekanter, 1 MB → 246 kB).
- Rommet reagerer på deg (Liminal og sterkere): når du ikke ser etter, endrer det seg litt bak
  ryggen din – en dør du gikk gjennom er blitt vegg (aldri den eneste veien tilbake), et lys du
  gikk under har sluknet, en stol har snudd seg mot deg, en dør som stod åpen er lukket. Og av og
  til, når du stopper etter å ha gått en stund, går noen et par skritt til. Oftere jo sterkere
  stemningen er (`shifts` i `gen/moods.js`; logikken i `world/shifts.js`, verdenen bygges på nytt
  fra en kopi i `view3d/shifts.js`). Ikke mens du har dyttet på klosser og stoler, sklir eller er
  i en uendelig gang.
- Frø for genererte rom: samme frø og tema gir alltid samme rom. Sidepanelet har et frøfelt med
  «Generate» (fra frøet) og «🎲 Random» (nytt frø), «New room» → «Randomly generated» har et
  frøfelt, og frøet vises etter generering. Frøet lagres med rommet (fil, lenke, angre). Nye
  tilfeldige frø er 1–99999, så de er lette å skrive av og dele.
- Variasjon i genererte rom (`gen/variety.js`): takhøyden varierer litt fra nivå til nivå
  innenfor temaet, noen bassenghaller i Poolrooms får høyt tak (4,8–6,8 m), og bassengene får ulik
  dybde – grunne plaskebassenger, vanlige, med grunn og dyp ende (bunnen går i trinn) og en sjelden
  gang et dypt et. I Uncanny og Nightmare er flere bassenger mørke og dype. Eksemplene er som før.
- Dører og gjenstander i veien for hverandre (`gen/door-space.js`): dørblad som ville slått inn
  foran en annen åpning snus (eller mister dørbladet), møbleringen holder rutene foran dørene fri,
  og det som likevel står i veien fjernes – med det som stod oppå.
- Plaststolene har fysikk i gåmodus: de dyttes bortover, velter og kan havne i bassenget
  (`loose` i katalogen: masse, tyngdepunkt og en enkel form av bokser). Fysikken har nå ekte
  gulvhøyder (bassengbunn, opphøyde gulv), og skyggen følger med når noe flyttes.
- Blanke fliser: lampene i taket speiler seg i flisgulv og -vegger (Poolrooms og flislagte rom),
  med matte fuger og fliser som ligger litt skjevt, så speilbildet brytes opp flis for flis. Det
  slukner med lampene ved strømbrudd og blinker med dem. Billig: ingen ekstra tegnepass, bare et
  lite kart over armaturene som shaderen slår opp i (`world/gloss.js`, `world/lamp-map.js`).
- Realistisk vann: speiling av rommet (Reflector), lysbrytning av bassengbunnen
  (Refractor), dybdeavhengig farge og absorpsjon, Fresnel og rolige bølger. Egne
  vannparametere per tema.
- «Toggle water reflections» i View-menyen for svakere maskiner (faller tilbake til enkel,
  gjennomsiktig vannflate).
- 3D-oversikten rammer inn rommet automatisk når det første gulvet tegnes.
- Takhøyde per sone: verktøyet «Ceiling» (C) maler egen takhøyde (2,2–8 m) på deler av
  rommet. Overgangen mellom soner får en vegg, og armaturene henger under sonens tak.
- Vanndybde: «Water depth» for hele rommet i Room-panelet, og verktøyet «Depth» (D) for
  egne dybder (0,3–3 m) i deler av bassenget. Bunnen får trinn, vannfargen følger dybden
  og kaustikkene blir svakere i dypt vann.
- Svømming: der vannet er dypere enn ca. 1,4 m flyter man i overflaten og beveger seg
  saktere.
- Skissen viser sonene med farge, stiplede grenser og etiketter (↕ høyde / dybde). Ruten
  under pekeren viser takhøyde og dybde, og nøkkeltallene viser tak- og dybdespenn.
- Nytt tema «The Basement»: rent beige teppe med støvsugerstriper, matt beige maling, hvite
  gulvlister og karmer, varme takplafonder (ny armaturform «dome») og egen generator med
  stue, små rom, bærestolper, boder og en trapp. Nytt eksempel «The Basement».
- Dører: verktøyet «Door» (O) setter et dørblad i en døråpning – lukket, på gløtt eller
  åpent – eller lager en «dør til ingensteds» i en vegg med rom bare på én side. Klikk
  igjen for å snu døren; høyreklikk fjerner bladet. Dørene får karm, foring og håndtak
  etter temaet, boder på gulvnivå kan få egne (lamell)dører, og skissen viser dørblad med
  slagbue.
- Lukkede dører stenger for spilleren og for det bakte lyset.
- Generatorene setter inn dører: kontoret får dører i åpningene, hotellet lukkede dører
  mellom gangene og den uendelige gangen lukkede dører i nisjene.
- Gulvhøyde: verktøyet «Raise» (H) hever gulvet (0–4 m) for plattformer og reposer.
  Taket holdes alltid minst 2,1 m over gulvet.
- Trapper: verktøyet «Stairs» (S) – dra fra bunn til topp. Trappen stiger til et høyere
  gulv i enden, ellers 0,6 m per rute opp i en trappesjakt (trapp til ingensteds). En
  døråpning på toppen får trappens høyde. Penselstørrelsen gir bredden.
- Man går ikke rett opp på kanter høyere enn 0,45 m (bare via trapper), men kommer alltid
  opp av bassenget.
- Rekkverk: åpne sider av trapper og kanter med mer enn 0,45 m fall får håndlist med spiler
  og stolper der rekkverket slutter; trappesider mot vegg får håndlist på veggen. Vernet
  stopper spilleren. Farger per tema (eik og hvite spiler i kjelleren, gult i garasjen).
- Fliser: verktøyet «Tiles» (T) gir gulv og nedre del av veggene (1,4 m) fliser, for bad og
  vaskerom. Skissen viser flisfuger. Kjelleren får et flislagt bad.
- Vannsklier: verktøyet «Slide» (L) – dra fra et hevet gulv (minst 1 m) ned til vannet, med
  så mange svinger du vil. Banen glattes til myke kurver, høyden faller jevnt til litt over
  vannflaten, og hver sklie er en åpen renne eller et lukket rør. Rennen glitrer som en
  vannfilm, krenger i svingene og står på støtteben; taket løftes der den trenger plass,
  og vernet på plattformen får en åpning. Sklier som ikke virker vises røde i skissen med
  forklaring. Høyreklikk fjerner en sklie.
- Skliing: gå inn i toppen av en sklie, så tar den over – farten kommer av helningen,
  kameraet sitter i rennen og krenger i svingene, og du hører vannsus. Nede blir det plask,
  et kort dukk under vannflaten, og du svømmer videre.
- Poolrooms-generatoren lager plattform med trapp og en vannsklie i det største bassenget
  (også i eksempelet «The Poolrooms»). Plattformen er 1,2, 1,8 eller 2,4 m høy, og hele
  bassengrommet får tak 2,5 m over plattformen (minst temaets takhøyde).
- Sklier har farge: blå, rød, grønn eller hvit (velges i verktøyet; tilfeldig i generatoren).
- Dører kan åpnes og lukkes mens man går: stå foran en dør med rom bak og trykk E (teksten
  «E – open the door» vises). Døren svinger opp og slår igjen med et dunk. Selve
  rommet endres ikke – dørene står som i editoren neste gang.
- Skumle lyder i rykk og napp (med lyd på): banking, knirk, fjerne skritt, hvisking,
  elektrisk surr, metallstønn, en telefon langt unna, gurgling og drønn – ulike lyder per
  tema, fra tilfeldige retninger og avstander, av og til flere tett etter hverandre.
- Nytt tema «The Playroom» (lekerom): puslematter i rødt, blått, gult og grønt, hvite vegger
  med fargeblokker, og ballbinger i stedet for bassenger – tusenvis av baller i rødt, grønt,
  gult og blått (én instansiert mesh med bakt lys). Myke trinn på mattene, raslende baller
  når man vasser eller lander fra sklien, og spilledåse blant de skumle lydene. Egen
  generator med lekesaler, ballbinger, dører og en sklie ned i den største bingen. Nytt
  eksempel «The Playroom». Temaer kan fylle bassengene med baller (`pit: 'balls'`,
  `pitColors`), og skissen viser ballbingene som konfetti.
- Dørkarmene har fått en stopperlist som dørbladet lukker seg mot.
- Dekker (andre etasje): verktøyet «Deck» (K) gir gulv- og søyleruter et dekke i 2,4–5,5 m
  høyde, så man kan gå både under og oppå – en mesanin eller et galleri. Ruter uten dekke
  blir et åpent atrium man ser ned i. Platen får gulv oppå, himling under og kantlist mot
  atriet; kanten får vern i dekkets høyde, og trapper kan gå opp til dekket. Et lys i en
  rute med dekke gir én armatur i hver etasje, og platen stenger lyset mellom etasjene.
  Skissen viser dekker med skravur, tykk kant og etiketten «▤ deck». Går man utfor kanten
  der det ikke er vern, faller man ned i etasjen under.
- Nytt tema «The Mall» (kjøpesenter): blanke terrazzofliser, steinpanel nederst på veggene,
  høyt atrium, egne skumle lyder (heismusikk langt borte og en høyttalerklokke) og stor
  romklang. Generatoren lager butikker i to etasjer langs langsidene (noen stengt med dør),
  gallerier rundt atriet med søyler, en bro over atriet, fontener, trapper opp i hver ende
  og nødutganger. Nytt eksempel «The Mall».
- Gjenstander (ferdige 3D-modeller): verktøyet «Object» (J) setter en gjenstand i en
  gulvrute. Den vender ryggen mot en vegg ved siden av og står inntil den; klikk igjen for å
  snu den en kvart omdreining, høyreklikk fjerner den. Modellene får rommets bakte lys og en
  myk kontaktskygge, stopper spilleren og vises i skissen med forsiden markert. Første
  modell: et CRT-TV (Television 02 fra Poly Haven, CC0).
- Flere gjenstander: boombox, laptop, skrivebord (2 m bredt, går over flere ruter) og
  badeand – alle fra Poly Haven (CC0). Små gjenstander settes oppå skrivebordet (klikk en
  rute bordet dekker), og trekkes inn så de står helt på bordplaten. Gjenstander går ikke
  inn i vegger eller i hverandre; finnes det ingen retning der en får plass, settes den ikke
  inn. Viskelæret tar den øverste gjenstanden først.
- Badeender flyter i vannet og har enkel fysikk i gåmodus: de duver, dyttes når man vasser
  eller svømmer inn i dem, glir videre med vannmotstand, snurrer, spretter av bassengkanten
  og av hverandre, og skyves utover når man plasker ned fra en sklie. De er tilbake på
  plass når man går ut av gåmodus.
- Ballbingene får kjølvann: ballene rundt deg dyttes til side og hoper seg opp når du
  vasser (eller lander fra sklien), og glir sakte tilbake. Bunnen av bingene viser mørkere
  baller lenger ned, så glippene ser dype ut.
- Modellrutine: kildemodeller (glTF) legges i `3dmodels/<navn>/`, og `npm run models` lager
  én komprimert `models/<navn>.glb` per modell (WebP-teksturer på maks 1024 px, meshopt-
  geometri) – TV-et gikk fra 1,24 MB til 151 kB. Modellene lastes først når et rom bruker dem.
- Monsteret er skumlere: altfor høyt og tynt, med oppdratte skuldre, armer med albuer som henger
  rett ned til knærne og ender i lange fingre (før stakk de ut som en V), en tynn hals og et avlangt
  hode på skakke. Det puster, armene svaier, hodet rykker brått til siden innimellom, og det lener
  seg fram når det jakter. Smilet er bredere og øynene ulike.
- Stemningsskala for gåmodus: Normal → Abandoned → Liminal → Uncanny → Nightmare (velger over
  3D-visningen, knapp i gålinjen, tasten X; huskes). Én innstilling styrer tåke og lysstyrke,
  andelen ødelagte og blinkende lys, «Make it wrong» (genererte nivåer fra Liminal, ditt eget rom
  fra Uncanny), romlige avvik, korridornivåer, strømbrudd, hvor ofte de skumle lydene kommer og
  monsteret (Uncanny: viser seg, tar deg aldri; Nightmare: jakter). Liminal er standard og
  tilsvarer det som var før. Endringer i ditt eget rom gjøres på en kopi i gåmodus – rommet i
  editoren er urørt når du går ut. Erstatter Scary-knappen (Scary → Nightmare, Scary · mild →
  Uncanny, også for lagrede innstillinger).
- Romlige avvik i gåmodus:
  - Ganger som er lengre innenfra enn utenfra: i en rett gang der vegger, dører, lys og gjenstander
    gjentar seg i et fast mønster, flyttes man sømløst tilbake når man krysser midten – alt ser likt
    ut, men enden kommer aldri nærmere. Etter én eller to runder slipper gangen taket. Flyttingen går opp i
    både mønsteret og teksturene (teppe, tapet), så ingenting hopper. Virker i «The Endless
    Corridor» og i ganger man tegner selv med jevnt fordelte lys.
  - De uendelige nivåene får av og til et korridornivå: en lang gang i hotell-, kontor-, skole-,
    sykehus-, kjeller- eller Level 0-stil med dører og lys i fast takt og utgangen helt i enden.
  - En dør til ingensteds fører av og til (25 %) tilbake inn i det samme rommet, ut av en annen dør –
    uten tittel og uten forklaring.
  - Av og til er neste nivå det samme rommet igjen, med noen små endringer («Make it wrong»,
    subtilt) – og man kommer ut av den samme døren man nettopp gikk inn i.
  - Kassetter legges ikke i uendelige ganger.
- TV-benk («Brunn Design KAALM Lowboard Sand» av Brunn Design, CC BY 4.0, kreditert): TV-en i
  kjellerstua står på en benk, med konsollen ved siden av og sofaen foran; hotellet, sykehuset og
  kjelleren får også TV på benk. En gjenstand som er dypere enn flaten den står på, holder ryggen
  mot veggen og stikker ut foran (før ble den sentrert og havnet i veggen), og flaten den står på
  finnes der gjenstanden står, ikke midt i ruten.
- `model.json` kan ha `textureSize` (f.eks. 512) for modeller med store teksturer.
- Fysikken for lekeklossene lastes mer robust: Vite forhåndsbunter cannon-es, og innlastingen prøves
  på nytt om den feiler (ellers kunne klossene bli stående stille hvis dev-serveren startet før
  biblioteket var installert).
- Plaststol og flamingo-badering fra Sketchfab (CC BY 4.0, kreditert): Poolrooms får plaststoler
  langs bassengkanten med ansiktet mot vannet, én eller to sammen, og flamingoer som flyter og
  dyttes rundt i gåmodus akkurat som endene (flytende gjenstander har nå hver sin størrelse).
  Lekerommet, garasjen og Level 0 får en og annen plaststol.
- Åtte nye modeller fra Sketchfab, alle kreditert med lenker på About-siden (CC BY 4.0):
  arkademaskin, kasseapparat, diner-stol, diner-bordsett, kontorstol, treskrivebord, retro-PC og
  brusautomat. (En kopi av en kjent arkademaskin med varemerket navn og en reol med CC BY-SA ble
  tatt ut igjen.) Bruk:
  - kontoret: skrivebord med kontorstol foran (av og til skjev) og PC, laptop m.m. oppå
  - skolen, kjelleren og hotellet: treskrivebord med stol
  - kjøpesenteret: ny butikktype «spillehall» med arkademaskiner og brusautomat; kasseapparat på
    alle skrankene; dinersett og kafébord i food court; brusautomater i gangene
  - sykehuset og hotellet: ventestoler på rad mot veggen
  - lekerommet: et hjørne med arkademaskiner; Level 0: en ensom arkademaskin eller stol
  - brusautomater i gangene på skolen, sykehuset, kontoret, hotellet, bassengene og garasjen
- `npm run models` forbehandler modellene: gamle spec/gloss-materialer gjøres om til metal/rough,
  fargeteksturer som ligger i emissive-plassen (bakt lys, unlit) flyttes til fargeplassen, og en
  valgfri `model.json` (`drop`) fjerner deler modellen kom med (f.eks. bordplaten under PC-en).
  Bare endrede modeller bygges (`--all` bygger alle).
- Modeller uten normaler (unlit) får dem regnet ut ved lasting.
- Sofa («Old Reliable Couch» av Jace B., Sketchfab, CC BY 4.0 – kreditert med lenker på About-siden):
  kjellerstua får en sofa som vender mot TV-en (med konsoll og kontrollere), og hotellet, kontoret
  og sykehuset en og annen sofa mot veggen. Katalogen har nå `turn` (dreie modellfilen så forsiden
  vender riktig) og `attribution` (kreditering som lisensen krever).
- Nye gjenstander fra Poly Haven (CC0): takvifte (henger under taket og snurrer sakte), veggklokke
  (henger på veggen), spillkonsoll, spillkontrollere og kassettspiller. Kjelleren får TV med konsoll
  og kontrollere på gulvet, takvifter og klokke; hotellet takvifter, klokker og en og annen
  kassettspiller; skolen og sykehuset klokker i rommene; lekerommet TV med konsoll; kontoret og
  Level 0 en klokke her og der. Kassettspiller og konsoll kan også ligge på skrivebord.
- Myke lekeklosser i lekerommet, som på en lekeplass innendørs: kuber, plattformer, søyler, bjelker
  og vegger i skumgummi, trukket med stoff i lyse farger. Genererte lekerom får små byggverk –
  portaler (to søyler med en bjelke over), tårn, plattformer med en kube oppå, trapper. I gåmodus
  har de ekte fysikk (cannon-es, lastes bare når rommet har klosser): de dyttes når man går inn i
  dem, velter, ramler ned og spretter litt, med et dumpt dunk når de lander. Høye klosser stopper
  en, lave kan man gå over. Alt står der det stod når man går ut av gåmodus. Klossene finnes også
  i Object-verktøyet, og en ny kloss på en annen legges oppå (stables).
- Butikker i kjøpesenteret: større (7–11 m brede, dypere), med blågrått teppe og mørk fotlist, og
  ryddig innredning etter butikktypen – rader med tomme, tosidige hyllereoler, tomme veggreoler
  langs bakveggen, TV-er på rad i en elektronikkbutikk, en skranke med kasseapparat ved inngangen,
  eller helt tomt. Kiosker, kafébord og boombox holdes ute i gangene og atriet. Nye gjenstander
  (også i Object-verktøyet): «Shop shelf», «Wall shelf» og «Shop counter».
- Gatekjøkken: en kiosk (3 × 1,5 m) med opplyst skilt med oppdiktet navn (Burger Stop, Pizza
  Plaza, Noodle Bar, Hot Dog Hut, Fries & Co – «Cafeteria» på skolen, «Kiosk» på sykehuset), rød
  eller farget disk med en enkel burgerlogo, og et hvitt, flislagt bakrom med kjøleskap, maskiner
  og menytavle som lyser av seg selv. Og et kafébord med tre stoler i burgunder. Begge bygges av
  enkle former (`world/props.js`), ikke modellfiler, og finnes i Object-verktøyet. Level 0 får
  av og til en kiosk med et bord foran, kjøpesenteret en food court med kiosker og bord i atriet,
  skolen en kantine, sykehuset en kiosk, og kontoret og hotellet et og annet kafébord.
- Store gjenstander står med ryggen inntil veggen også når de er dypere enn én rute.
- Hverdagstemaer: «The School» – lange korridorer med metallskap langs veggene, flekket
  linoleum, malte murblokker, klasserom med kateter og dører som står åpne, vinduer i
  klasserommene og en skoleklokke som ringer et sted langt borte – og «The Ward» – en lang,
  blank sykehusgang med mintgrønne vegger og håndlist, pasientrom med for det meste lukkede
  dører, små flislagte bad, kaldt hvitt lys og en pasientmonitor som piper. Nye eksempler «The
  School» (gyllen time) og «The Ward» (skumring). Felles generator for korridorbygg
  (`gen/building.js`): bånd med rom på begge sider av korridorene, tverrkorridorer i endene.
- «Make it wrong» (Atmosphere i sidepanelet): gjør 5–20 små endringer som hver for seg er
  nesten umerkelige, men som til sammen gjør at noe føles galt – taket litt for høyt eller lavt i
  en del av rommet, et lys som mangler, flimrer eller står litt utenfor mønsteret, en dør på gløtt
  eller lukket, en dør til ingensteds, en TV med skjermen mot veggen, en gjenstand der den ikke
  hører hjemme, en trapp som går opp i taket, en søyle som ikke bærer noe, et flislagt felt midt
  på teppet, et vindu for mye, litt tettere luft og litt svakere lys. Styrke: Subtle (5–8), Wrong
  (9–14) eller Very wrong (15–20). Stedene markeres med ringer i skissen i noen sekunder; Ctrl+Z
  angrer alt på én gang.
- Lyd som følger rommet: romklangen måles der du står (avstand til veggene i 16 retninger og
  takhøyden) og glir mellom en kort og en lang klang – store haller og atrier klinger lenge, smale
  ganger og små rom er nesten tørre, og fottrinn og andre lyder endrer seg når du går fra rom til
  rom. Bakgrunnslyder over tid: ventilasjonen slår seg av og på med et klunk, dempet musikk spiller
  fra et rom et sted (mer dempet med vegger imellom, fra riktig side), regn mot taket (tydeligere og
  lysere ved vinduene), og innimellom kommer lange perioder med nesten total stillhet.
- Drømmegange («Drift» i gålinjen, G, eller 🌙 Drift over 3D-visningen): kameraet glir sakte og
  av seg selv gjennom rommet – lange etapper mot steder det ikke har vært, rundt vegger og utenom
  bassenger, med myke svinger og lite hodebevegelse – og går etter noen etapper gjennom en dør til
  ingensteds videre til neste nivå. Gålinjen tones ned; en gåtast tar over styringen.
- Vinduer og dagslys: verktøyet «Window» (W) setter vinduer i vegger som vender mot et rom (hvit
  karm, glass med sprosser og en himmel så lys at den «brenner ut»). Lyset kommer inn i rommet i
  himmelens farge, og sola kaster lange solflekker med sprosseskygge på gulvet. Tiden på døgnet
  velges under Room («Window light»: Day, Golden hour, Dusk, Night). Kontoret, bassengrommene og
  lekerommet får vinduer i ytterveggen og en tilfeldig tid på døgnet; «The Office at 3 AM» er natt.
- Scary mode («Scary» i gålinjen eller X; huskes): tettere tåke og mørkere bilde, strømbrudd
  oftere og lenger (12–18 s), og de skumle lydene kommer tettere. Et monster – en høy, kullsvart
  skikkelse med lysende øyne og et bredt smil – står i lyset langt borte og forsvinner når du
  nærmer deg. Når lyset går, kommer det etter deg: det finner veien rundt vegger, men ikke
  gjennom lukkede dører, og går raskere enn du går, men saktere enn du løper. Hjertebank og
  pust fra den siden det er. Tar det deg, rives bildet opp i videostøy og du våkner på et nytt
  nivå («YOU NOCLIPPED»). About-siden advarer om flimring og mørke.
- Scary mode uten jumpscares: Scary-knappen (og X) veksler av → Scary → Scary · mild → av. I
  den milde varianten er monsteret der, men det tar deg aldri – det trekker seg unna i mørket når
  det kommer nærmere enn 3 m – og hjertebanken er svakere.
- Genererte rom (eksemplene og de uendelige nivåene) får gjenstander som passer til temaet:
  skrivebord med laptop, TV eller boombox på kontoret, et TV i kjellerstua, badeender i
  bassengene og ballbingene, en rad med TV-er i en butikk i kjøpesenteret – og bare en og
  annen forlatt TV eller boombox i Level 0, hotellet og garasjen. Gjenstandene står mot
  veggen, aldri foran dører eller trapper eller ved startpunktet (`gen/furnish.js`).
- Uendelige nivåer: i gåmodus fører en dør til ingensteds (E – go through the door) videre
  til et nytt, generert nivå med et annet tema – svart overgang og tittelen «LEVEL 1 – The
  Mall» i VHS-skrift. Nivåene finnes bare i gåmodus; går man ut, er man tilbake i rommet fra
  editoren. Genererte rom (også eksemplene) får 2–3 utganger i ytterveggen.
- VHS-kassetter å lete etter i gåmodus: 1–5 per rom, spredt rundt (også oppe på dekker).
  Man plukker dem opp ved å gå bort til dem; gålinjen viser «LEVEL 2 · 📼 3/5».
- Strømbrudd: av og til flimrer alle lysene, går ut i noen sekunder med et dunk og en
  synkende tone, og kommer tilbake. Bare TV-ene lyser i mørket.
- TV-er viser sne-støy som lyser (sakte rullende bånd og linjer), kaster et svakt lys rundt
  seg og suser når man kommer nær.
- Fotomodus: trykk P i gåmodus (eller «📷 Photo» i gålinjen / 📷 over 3D-visningen) for å
  ta et bilde med VHS-filteret, «▶ PLAY», dato, romnavn og et lite vannmerke. Bildet lagres
  som PNG – på mobil kan det deles direkte. Hvitt blink og lukkerlyd.
- Forhåndsvisning av lenker: forsiden, simulatoren og About-siden har tittel, beskrivelse og
  et forhåndsbilde (`public/og-image.jpg`, tatt med fotomodus i kjøpesenteret) for
  Messenger, Discord, Facebook og lignende. Delte rom får det samme generelle bildet.
- About & credits-side (`about/`): hva siden er, hvordan rom lagres (bare i nettleseren),
  kreditering av modeller (fra katalogen), three.js og fonten VT323. Lenket fra forsiden og
  fra Help → About Liminal.
- Publisering med `npm run deploy`: kjører testene, bygger og laster opp `dist/` over SFTP
  (ressurser først, sidene sist). Tilkoblingen ligger i `.env.deploy` utenfor git; `--clean`
  fjerner gamle byggfiler i `assets/` på serveren, `--dry-run` viser hva som lastes opp.
- Prosjektet ligger i git.
- `.htaccess` i bygget sender besøk over http:// videre til https:// (Apache/one.com).
- Forside (`index.html`): presentasjon med en VHS-korridor, kort for hvert eksempel med ekte
  planbilde og «Walk it»-lenke, «How it works» og plass til et reklamebanner (`#ad-slot`,
  skjules når den er tom). Lenken `app/#example=<id>` åpner et eksempel direkte.

### Endret
- Telefonspilleren styres med en flytende analog joystick under venstre tommel (vises der
  tommelen settes ned, med dødsone og gradvis fart) i stedet for fire pilknapper; høyre halvdel
  sveiper blikket med omtrent 2,5 × høyere følsomhet, så en skjermbredde snur nesten en halv runde.
  Run er en av/på-knapp, Run/Jump/Use er større, og bare ett kort hint vises ved start.
- Mer naturlig vindusutsikt: skråtak på lave bygg, inntrukne toppetasjer i Office,
  sparsom avrundet vegetasjon i Playroom/School/Ward/Basement, myke skyer og mer
  variasjon i bakke, fasader og lys. Poolrooms beholder ren, lav arkitektur uten
  trær/vindusruter. Avstand, kameraforflytning og sammenheng mellom glass beholdes.
  Detaljer beregnes bare for nærmeste treff og ubrukte deler kompileres bort per
  tema; mipfiltrert 16 KiB-støykilde erstatter kostbar løpende støy og frigjøres ved
  materialdisponering. Ingen nye renderpass. GPU-kontroll dekker ni temaer ved fire
  tider på døgnet, fire veggretninger og åtte prøver av nye former. Se `docs/windows.md`.
- Roligere lyd ved gange i vann: langsommere anslag, dobbel lavpassfiltrering, færre
  og svakere bobleklikk, lavere nivå og egen lydutgang med mindre romklang. Lydprøve
  `audio-water.wav` og tester ved fire samplingsfrekvenser; plask fra hopp/landing beholdes.
- Mykere fotsteg på alle underlag, særlig teppe og skummatter: avrundet, lengre anslag,
  dempet bassdunk, lavere topp-/avspillingsnivå og egen lydutgang med mindre romklang
  for teppe/skum. Filterfrekvensene følger samplingsfrekvensen, og bufferne fader til
  null ved slutt. Fliser, betong, vann og ballbinger beholder ulike lydkarakterer.
- Gummiklosser får en egen, dempet kompresjonslyd med kort hale i stedet for bygningens
  tunge dunk. Fysikken sender materialtype til lydlaget; styrken følger fallet, og
  tette kontaktmeldinger fra én velting begrenses til ett gummistøt per 120 ms.
  Stoler/baller og bakgrunnsdunk beholder sine lyder. Offline Web Audio-kontroll med
  WAV-prøver og tester ved fire samplingsfrekvenser; se `docs/audio.md`.
- Poolrooms får færre, større automatiske vindusfelt: 3–5 m brede, 45 cm brystning og
  opptil 3 m overkant, begrenset av takhøyden. Like nabovinduer deler én sammenhengende
  glassflate uten stolper; karmer/lysning ligger i flukt med veggen, uten utstikkende
  vindusbrett. Editor, åpninger og brede solflekker følger feltene. Eksisterende flagg,
  håndmalte vinduer og romformat bevares; andre miljøers vindusstil er uendret.
  Se `docs/windows.md` for generering, geometri og kontroller.
- Playrooms sklier har tørr plastoverflate uten vannkaustikk. Vannsklier i Poolrooms
  beholder den animerte vannfilmen; nettleserkontrollen sjekker begge materialvariantene.
- Store statiske flater deles i romlige grupper på 16 × 16 m, slik at grafikkortet slipper
  geometri utenfor hvert kamerabilde, også i vannets speil-/brytningspass. Små flater beholdes
  samlet. Ballene i Playroom deles i instansgrupper på 8 × 8 m; antall, form, farge, lys og
  kjølvann er uendret. Bounds tar høyde for shaderbevegelsen, inaktive kjølvannspunkter
  hoppes over, og instansbuffere frigjøres når rommet byttes. Vertexstatistikken teller nå
  også ballene. Ingen endring av romdata, fysikk eller grafikkinnstillinger.
  Gjennomsnittet av tre faste kameravinkler, frø 6: 56–68 % færre innsendte trekanter i
  Playroom og 16–23 % i Poolrooms (48 × 40 og 96 × 80). Dette er geometrimålinger, med flere
  tegnekommandoer, ikke en målt FPS-økning. Se `docs/performance.md` og `scripts/measure-render.mjs`.
- Level 0 får et renere og mer velholdt uttrykk: lysere, jevnere gulfarget tapet uten
  vannringer, roligere teppefibre uten mørke fuktflekker og en egen himlingsvariant uten
  vannskader, med færre mørke porer. Gulfarge, tapetmønster og lysrør beholdes. Delte
  himlingsplater i andre temaer er uendret. Ingen nye renderpass eller romformatendringer.
- Dekorbassengene i Mall får egen grønn mosaikk med messingdetaljer, en lav kant i rosa
  stein og roligere, mer dempet vann. Kraftige svømmebasseng-kaustikker brukes ikke her.
  Geometri og gange deler kantens fotavtrykk (`core/fountains.js`, `world/fountains.js`);
  steinkanten ligger inne i vannrutene og tar ikke av gangarealet. Poolrooms er uendret.
- Dempet utvasket standardlys i Poolrooms: mindre flisglans på gulv og vegger, svakere
  armaturglød og bloom, samt litt lavere eksponering. Grunnbelysning og refleksjoner beholdes;
  øvrige temaer og de felles lys-/refleksjonsberegningene er uendret.
- Gålinjen øverst til venstre skjules under aktiv gåmodus på PC, både i fullskjerm og i
  panelet. Kontrollene vises i pausemenyen (Esc), også tydelig under drømmegange.
  Berøringsskjermer beholder den trykkbare gålinjen.
- Vindusstil følger miljøet: sprosser er eksplisitt valgt for School, Hotel og Basement.
  Poolrooms, Office og øvrige temaer har hele glassflater; solflekkene følger samme valg.
- Automatisk vindustetthet er redusert til omtrent en fjerdedel for kontor, bassengrom,
  lekerom, skole og sykehus. Håndmalte og lagrede vinduer endres ikke. Yttervegger undersøkes
  bare én gang per generering. Kontortemaet heter nå «The Office»; natt-eksempelet beholder
  «The Office at 3 AM» og nattehimmel.
- Vinduer har fysisk karm, sprosser og vindusbrett, med innfelt glass, disig bakgrunn og
  svake refleksstriper. Sprossefrie vinduer beholder stilen sin. Ingen ekstra renderpass.
- Raskere lysbaking: eksakte tallnøkler for vanlige rutenettpunkter, gjenbruk av romlige
  lyskandidater og lineær nabotelling for dagslys. Vilkårlige punkter/normaler bruker fortsatt
  tapsfrie nøkler; siktlinjer og lysets beregning er uendret. Modellene deler én poser per rom.
- «Toggle water reflections» og «Toggle detailed water» i View-menyen er erstattet av vannvalget i
  Settings. Størrelsen på 3D-bildet regnes ut i `view3d/display.js` (før i `viewer.js`).
- Bedre dører: vridere med rund rosett og nøkkelskilt (kontor, skole, sykehus, garasje, kjøpesenter,
  basseng …) eller runde dørknotter (paneldørene i hotellet og kjelleren) i stedet for en firkantet
  kloss, tre hengsler på siden døra slår ut mot, sparkeplate i stål nederst på dørene i offentlige bygg,
  og karmlist med en hevet kant ytterst (`world/door-hardware.js`; temaets `door.handle` og `door.kick`).
  `orientedBox` er flyttet fra `world/doors.js` til `world/mesher.js`.
- Musikken spilles i tilfeldig rekkefølge: alle sporene én gang per runde, så stokkes de på nytt
  (aldri samme spor to ganger på rad). To nye spor (Liminal 3 og 4, laget med Mureka) – nå seks.
- Kiosken har fått bedre grafikk: opplyst skilt med ramme og et ikon som passer til maten (burger,
  pizzastykke, nudler, pølse i brød, pommes frites – brett i kantina og kaffe i sykehuskiosken), stripete
  markise, disk med paneler, menytavle med bilder og priser, kjøleskap med glassdør og flasker,
  brusautomat, frityr og grill, kassaapparat, servietter og ketchup/sennep, og hjørnestolper i
  kioskens farge (`world/props-kiosk.js`, grafikken i `props-kiosk-art.js` og `props-kiosk-icons.js`).
  Byggede deler som stikker utenfor fotavtrykket (`overhang`) teller ikke når gjenstanden sentreres.
- Vanninnstillingene i View-menyen er flyttet fra `app/app.js` til `app/view-settings.js`.
- Ryddigere grensesnitt (alle funksjoner er med):
  - «▶ Walk the room» oppe til høyre går rett i fullskjerm, og «🌙 Drift» ved siden av starter
    drømmegangen. Går man ut av fullskjermen (Esc) eller trykker «✕ Exit», er man tilbake i
    editoren. Knappene «Walk the room», «Drift» og «Fullscreen» i 3D-panelet er borte, og View-menyen
    har «Walk the room», «Dream walk (drift)» og «Music on/off». Der fullskjerm ikke går (iframe,
    iPhone), går man i panelet som før.
  - 3D-panelet har bare kameravalgene (3D, Top, Reset) og Photo. Stripen i 3D-vinduet har etiketter
    (Mood, Light, New levels) og ♪ Music.
  - Verktøyene er gruppert: Build, Heights, Lights og Details.
  - Sidepanelet: «Light & atmosphere» samler lysstyrke, tåke, lysfarge, vinduslys og lysknappene, og
    frø, Generate, Random og «Make it wrong» har fått en egen seksjon, «Generate». «Key figures» er
    lukket fra start.
  - HUD-en i gåmodus: «Mood: Liminal» og «✕ Exit» i stedet for «Liminal» og «Overview».
  - Hurtigtastene (Help) viser også E, P, X, G og N.
- Velgerne for stemning, lysfarge og nivåstørrelse ligger i en stripe øverst i 3D-vinduet (skjult i
  gåmodus) i stedet for i panelhodet, så knappene der («Walk the room» osv.) får plass.
- `_applyLook` (tåke, eksponering, etterbehandling) er delt ut fra `view3d/viewer.js` til
  `view3d/look.js`.
- Gjenstander som stables (lekeklossene) regnes ut én gang per kall (`poser` i
  `core/object-pose.js`, delt ut fra `core/objects.js`): lekerommet genereres ca. 25 ganger raskere i
  store rom, og samme rom blir som før.
- Katalogen bruker `ccBy()` for CC BY-krediteringen (kortere oppføringer, samme innhold).
- Starten på vannskliene er en avrundet balje (kanten er like høy rundt hele bakenden, som enden
  på et badekar) i stedet for en flat endeplate, med høyere sider de første metrene og et håndtak
  av stål over startpunktet.
- Abandoned: nesten halvparten av lysene er døde (før 20 %), og de døde lysene ligger samlet i
  områder, så hele deler av bygget er mørke – ikke bare litt dimmet overalt.
- Fottrinn på teppe er mykere og lavere: et dempet trykk uten hard landing. Flislagte deler av
  teppetemaene høres ut som fliser, og butikkene i kjøpesenteret som teppe (`tiles.step`).
- Arkademaskinen har fått egen grafikk – et oppdiktet spill, «STAR LANES», med neonstriper,
  pikselskrift og solnedgang i toppskiltet – i stedet for originalens League of Legends-grafikk
  (varemerke og kunst tilhører Riot Games). Lages av `scripts/arcade-art.mjs`; endringen står i
  krediteringen (`attribution.changes`, vises på About-siden).
- Arkademaskiner står ikke lenger i lekerommet.
- Vinduene i Poolrooms har ikke lenger sprosser (store, rene glassflater). Temaer kan slå av
  sprossene med `window: { bars: false }`.
- Romformatet er versjon 2 med de valgfrie feltene `waterDepth`, `ceilings`, `depths`,
  `floors`, `finish` og `meta` (ett tegn per rute), rutetypen trapp og listen `slides`.
  Eldre filer og lenker åpnes som før.
- Gulvlist og brystning på veggene følger gulvhøyden (veggens v-koordinat regnes fra gulvet).
- Høyder per rute ligger i `core/heights.js` og nøkkeltallene i `core/stats.js`.
- Bakt lys tar hensyn til høyde: lavere tak, døroverliggere og bassengkanter kaster skygge.
- Veggtoppene i 3D-oversikten følger det høyeste taket rundt seg, og sprang mellom ulike
  høyder lukkes.
- Verktøypanelet, peker-input i skissen, skissebildet og app-koblingene ligger nå i egne
  filer (`ui/tool-panel.js`, `editor/pointer.js`, `editor/plan-image.js`,
  `app/wiring.js`, `app/status.js`).
- Hele brukergrensesnittet er nå på engelsk (menyer, verktøy, dialoger, HUD, temaer,
  eksempler og feilmeldinger).
- Delingslenker bruker `#room=` og filformatet heter `liminal-room`; gamle `#rom=`-lenker
  og `liminal-rom`-filer kan fortsatt åpnes.
- Fyll-verktøyet har fått hurtigtasten F (før G).
- Svakere kaustikker på bassengbunnen; `THREE.Clock` er erstattet med `THREE.Timer`.
- Den konstante vannsusen i Poolrooms (som lignet hav og bølger) er fjernet; de sjeldne
  vanndryppene er beholdt (`sound.drips` i temaet).
- Fottrinn på fliser (Poolrooms) høres ikke lenger ut som stiletthæler: et dumpt slag og et
  lavt klask i stedet for skarpe klikk og ringing, og litt svakere i de ekkoaktige rommene.
- Lysrørsurret er dempet til omtrent en tredjedel, nesten borte langt fra lysene, og glir
  sakte opp og ned i stedet for å ligge jevnt hele tiden. Lydeffektene (sklie, plask, dør)
  ligger i `audio/effects.js`.
- Dørverktøyet godtar også en åpning i en vegg (gulvrute med vegg i begge ender), viser
  grønt/rødt om døren får plass, og forklarer hvorfor når den ikke gjør det.
- CRT-TV-et er dobbelt så stort, laptopen halvparten så stor (katalogen har nå `scale`).
- Romformatet har feltet `sky` (tiden på døgnet), og vinduer er vegger med `meta` = 1.
- Vinduer i genererte rom settes i ytterveggen uansett hvor tykk den er.
- Vinduer blendet i lyse rom (Poolrooms), særlig mange sammen: dagslyset legges nå til mindre jo
  lysere rommet allerede er, vinduer som sitter tett deler på lyset, glasset og solflekkene dempes i
  temaer med høy eksponering, og Poolrooms får glissere vinduer.
- Solflekker fra vinduer gikk gjennom innervegger og landet i rom uten vinduer (stripene på kryss og
  tvers i skolen): nå må hele flekken ligge på åpent gulv, ikke bare hjørnene og midten.
- Kafestolene har en ordentlig ramme: bakbeina fortsetter opp som stolper som holder ryggen, med
  stag under setet og en rygg som heller litt bakover (før svevde ryggen).
- Flimring (z-fighting) mellom kioskskiltet, taket og sideveggene.
- Vinduene skinner mindre: himmelen i glasset er dempet så den ikke blender, og dagslyset inn i
  rommet er svakere, så rom med både taklys og mange vinduer ikke «brenner ut».
- Hjelperne for lydbuffere ligger i `audio/buffers.js`; nye skumle lyder i `audio/eerie-more.js`.
- Romklangen er ikke lenger fast per tema: temaets `reverb`/`reverbTime` gir nå hvor klangfullt
  temaet er og lengden på klangen i store rom (`audio/space.js`, `audio/acoustics.js`).
- Veifinning (avstandskart over rutenettet) ligger i `world/paths.js`, felles for monsteret og
  drømmegangen; ingen av dem skjærer lenger hjørner forbi vegger eller vann.
- Gjenstander har en valgfri variant `v` (fargen på lekeklossene), og katalogen ligger i
  `core/object-catalog.js`.
- Romformatet har den valgfrie listen `objects` ({ id, x, z, rot }); ukjente modeller hoppes
  over når et rom åpnes.
- Romformatet har det valgfrie laget `decks` (dekkehøyde per rute); trapper kan lagres opp
  til 5,5 m. `groundAt`/`headAt` tar høyden man står i, og kollisjon, vern og gange velger
  etasje ut fra den. Temaene etter hotellet ligger i `core/themes-more.js`.
- Simulatoren ligger nå i `app/` (delingslenker blir `…/app/#room=…`). Gamle lenker til
  roten med `#room=`/`#rom=` sendes automatisk videre. Logoen i simulatoren lenker til forsiden.
- Poolrooms har større rom: haller deles ikke opp under 8 ruter, stopper oftere tidlig og
  har bredere åpninger; de største bassengene får 3 ruters kant.
- Fottrinnene er dempet til omtrent halvparten og mykere i anslaget på alle underlag.
- Ny dørlyd: klikk i smekklåsen, et mykt sus mens bladet svinger og et dempet dunk i karmen
  når døren lukkes, i stedet for den syntetiske knirkingen.

### Fikset
- Spøkelset spiller kun den oppreiste delen av stoffanimasjonen, rolig frem og
  tilbake med myke vendinger. Originalklippets sammenfall til et flatt laken
  spilles ikke. Størrelse og sentrering beregnes fra de samme oppreiste posene.
  Gjentatte løkker, lange bilderuter, pause og ny opptreden testes med modellens
  faktiske animerte geometri.
- Runde Poolrooms-søyler fortsetter nå ned til bassengbunnen. Den gamle firkantede
  gulvruten under søylen erstattes av bassengbunn og vann rundt sirkelen. Vannkontakt,
  kollisjon, dybdesoner, flytende gjenstander og sletting av søylen følger vannruten.
  Nye søyler husker underlaget i metadata; eldre søyler omgitt av vann gjenkjennes.
- Fottrinn dempes med 85 % i avspillingsforsterkning (ytterligere til en tredel av
  forrige demping). Fliser og betong får lengre,
  mykere anslag, lavere filtergrense, svakere bassdunk og mindre romklang, uten å
  endre volumet på øvrige lyder. Ekko-trinn beholder sin relative demping.
- Mall samles under ett eksempelkort på forsiden og i romvelgerne. Hver åpning
  trekker nytt frø og velger Gallery, Cross Court eller Terraces. Gamle variantlenker
  virker fortsatt. Terraces tilpasser inntrukket til butikkdybden (én meter ved
  standardstørrelse, to i store rom), så oppsettet også blir synlig i vanlige
  genererte og uendelige Mall-rom. Minst fire meter butikkdybde beholdes.
- Vindusnisjene i Mall får nå også komplette, tosidige sidepaneler mot de åpne
  butikkdørene. De erstatter den ensidige veggen som tidligere ble tegnet fra
  inngangsruten og forsvant ved innsyn fra vindusnisjen. Panelets 4 cm tykkelse
  legges inn i vindusfeltet, så inngangen beholder full bredde. Regresjonen dekker
  begge inngangskanter, begge butikkrekker og begge etasjer, inkludert GPU-kontroll.
- Sidepanelene i Malls vindusnisjer har nå egne baksider med 4 cm avstand og separat
  bakt lys. De forsvinner ikke ved innsyn fra motsatt side; grunnplan og øvre etasje,
  begge butikkrekker og begge nisjeender kontrolleres med raycasting og GPU-markører.
- Mall-glasstakets gavler avsluttes med sammenhengende tverrbjelker ved himlingen,
  med overlapp i begge ender og mørkere ramme. Himmelen i glasset får retningsbaserte
  skylag og mer dybde, tilpasset valgt tid på døgnet og eksponering. En liten lokalt
  generert støytekstur erstatter bølgemønsteret; ingen nye nedlastede bildeaktiva.
  Tverrbjelkene raycast-testes langs begge gavler; GPU-sjekken viser begge ender.
- Gulvet ved Malls butikkvinduer i andre etasje ser ikke lenger ut som et hull ned til
  første etasje. Glassfrontenes åpne veggdybde får lukkede sideflater mot massive pilarer
  og over tilstøtende dører, også gjennom dekkets tykkelse. Retningen på endeflatene er
  riktig ved begge ender og på begge butikkrekker. Øvre dørterskler får gulv og underside.
  Geometritester kontrollerer skrå siktlinjer, dekkekanter, terskler og dørpassasje.
  GPU-testen gjenskaper feilen ved å skjule endeflatene og verifiserer at nederste gulv
  er skjult med både Full og Reduced Effects. Rettingen gjelder også eksisterende rom.
- Tomt grensesnitt når nettleseren avviser oppretting av WebGL-kontekst, for eksempel
  etter et tidligere GPU-krasj: 3D-feilen stoppet hele App-konstruktøren før menyer,
  verktøy og rommet var lastet. Appen starter nå i 2D med tydelig forklaring og knapp
  for nytt 3D-forsøk. Rom, utkast og lagring bevares; andre programmeringsfeil skjules
  ikke. Nettlesertest gjenskaper blokkert WebGL og kontrollerer 2D, menyer, bevaring
  av siste redigering/romliste og vellykket nytt 3D-forsøk. Se `docs/graphics-recovery.md`.
- Krasj ved innlasting av rom med vindusutsikt på Direct3D11: blandede heltalls- og
  flyttallskonstruktører i den nye GLSL-koden ga en tvetydig ANGLE/HLSL-hjelpefunksjon,
  etterfulgt av tapt grafikkontekst og blokkert simulator. Vektorkonstanter bruker nå
  eksplisitte flyttall; grafikken beholdes. Feilen ble gjenskapt mot den publiserte
  siden på Intel Graphics, og rettelsen verifisert i produksjonsbygg på samme driver.
  Nettlesersjekken tester nå tegnet 2D, shaderlinking og levende WebGL-kontekst i
  Office/Playroom/Poolrooms, feiler ved konsollfeil og støtter `--hardware`.
  Alle ni utsikter er også kontrollert på Direct3D11. Se `docs/windows.md`.
- Spisst hakk og små trekantede hull ved inngangen til rørsklier: rørtaket starter nå
  med en hel bue og lukket godstykkelse i ett tverrsnitt, i stedet for at sidekantene
  trekkes sammen til en spiss. Rennen fortsetter med samme profil under taket.
  Bane, skliing og platåklaring beholdes. Stråletester dekker åpning/tetthet i fire
  retninger med og uten tidlig sving; Playroom renderkontrolleres ovenfra og fra siden.
  Se `docs/slides.md` for geometri, avgrensning og kontroller.
- Delte sol-/skymotiver og smale ekstrastriper på avrundede Playroom-vegger: hele
  hjørnebanen får riktig retning, og UV følger sammenhengende rundt buen og videre på
  rette nabovegger i meterskala. Gjelder også øvrige temaer med formede hjørner.
  Regresjonstester dekker fire retninger, innvendig/utvendig, skrå form og hevet gulv;
  egen nettleserkontroll gjenskaper feilen med Playroom-materialene (`docs/corners.md`).
  Repeterbarhetstesten som genererer maksimale Playroom-rom to ganger får 15 s tidsfrist
  for å tåle varierende maskinlast; øvrige testers tidsfrister beholdes.
- Hvite/grå felt under rulletrappene sett ovenfra skyldtes manglende gulv i trappeløpets
  fotavtrykk. Rulletrappene får nå en egen flislagt gulvflate under det frie løpet.
  Renderkontrollen tar bilder fra siden og ovenfra og bekrefter gulvet med raycasting.
- Fontenene i Mall flyttes til siden av atriets trafikkakse, med to hele gulvrader fram
  til rulletrappene. Smale atrier utelater fontener hvis de ikke får plass. Palmer fjernes
  fra automatisk Mall-møblering; de beholdes i Poolrooms. Gjelder nye rom og Mall-eksempelet.
- Platåer skjærer ikke lenger gjennom skliestarten: kort, rett og vannrett innløp med
  3 cm gulvklaring. Fallet og krengingen begynner først etter klaring fra platåkanten,
  med en myk overgang nedover. Innløpet følger endringer av platået; 2D, 3D, kollisjon og
  skliing deler samme bane. Regresjonstester dekker tidlige svinger, diagonaler, fire
  retninger, rør og større platåer (`docs/slides.md`).
- Hopp, plask og bevegelse lager synlige ringer også når «Water waves» står på «Still».
  Slideren styrer bare bakgrunnsbølgene. Renderkontrollen gjenskaper en landing og sjekker
  synlige ringer og at vannet roer seg igjen i enkel, normal og detaljert vannkvalitet.
- Mørkt rektangel i vannflaten ved stupebrett og andre dybdesoner: vannets absorpsjon bruker
  nå dybden til den synlige bassengbunnen/veggen fra det eksisterende brytningspasset, med
  riktig invers av Refractors skrå klippeprojeksjon. Dype partier er fortsatt mørkere, men
  fargeskillet følger geometrien ved bevegelse. Enkel vannkvalitet bruker en jevn vannhinne.
  Regresjonskontroll: `node scripts/check-water-depth.mjs` (skjermbilder og GPU/raycast-prøver).
- Høye taksoner (fra 8,3 m), platåer (fra 6,2 m) og dekker (fra 8,5 m) kunne gjøre lagrede rom,
  utkast, eksport og delingslenker uleselige. Romformat v3 lagrer hele høydeområdet og leser fortsatt v1/v2.
- Blokkert nettleserlagring kunne rapporteres som vellykket. Feil meldes nå uten å tildele rommet id;
  ødelagte romlister bevares og åpning/sletting gir ingen ufanget feil. Utkast varsler ved feil og
  lagres straks ved sideskifte/skjult fane, også før 600 ms-timeren har gått.
- Pause stopper nå bevegelse, fysikk, hendelser og simuleringstid, tømmer input og demper romlyden.
  Nivåoverganger venter på Resume og avbrytes når man går ut. Berøring og fallback uten pointer lock beholdes.
- Endring av innstillinger kunne starte lyden igjen etter mute eller utgang fra gåmodus.
- Tomme strøk etter angre slettet gjør-om; ved full angrestakk kunne også det eldste steget forsvinne.
- Dialoger holder nå tastaturfokus inne i dialogen og gir det tilbake ved lukking.
- Store rom bygger ikke lenger hele 3D-verdenen gjentatte ganger mens penselen beveger seg.
  three.js skilles ut i en egen, bufret byggpakke. Nye regresjonstester og `npm run test:browser`
  dekker lagring, innlesing, deling, dialogfokus, lyd og pause; `CLAUDE.md` beskriver videre arbeid.
- TV-en på TV-benken stakk 28 cm ut over forkanten og så ut til å vippe. Benken står nå litt ut
  fra veggen (`gap` i katalogen), så TV-en har forkanten i flukt og bildeskjermen henger bak.
- Lekeklossene kunne ikke dyttes etter at man hadde stått stille et sekund (spillerens
  fysikk-kropp «sovnet» og kolliderte ikke lenger med klosser i ro) – særlig stabler stod fast.
- Arkademaskinen er senket litt ned i gulvet, så den rare sokkelen under den ikke synes.
- Håndlister på rekkverk stod av og til på skrå: høyden ble lest i naborutens hjørne.
- Vernet får åpning også der en sklie går diagonalt over et hjørne av plattformen, og der
  rennen (som er bredere enn én rute) passerer tett forbi – rekkverket stod før på tvers
  over starten av sklien.
- Sklier er rundere og glattere (flere kanter og lys per hjørne), banen jevnes ut så rennen
  ikke vrir seg i svinger, og rør er åpne ved inngangen i stedet for tette i toppen.
- Glipe mellom dørblad og karm: man kunne se gjennom åpningen langs kanten av en lukket dør.
- Poolrooms-generatoren la ikke sklie i de aller største bassengrommene.

## [0.1.0] – 2026-10-17

### Lagt til
- Prosjektoppsett med Vite, three.js 0.186 og Vitest.
- Romformat med vegg, gulv, vann, søyle og døråpning, pluss lys (på, blinkende, ødelagt)
  og startpunkt.
- 2D-skisse med linjaler, rutenett, panorering/zoom og verktøyene pensel, rektangel og fyll.
- 3D-forhåndsvisning synkronisert med skissen: oversikt («dukkehus»), toppvisning og
  «Gå i rommet» i førsteperson, med fullskjerm.
- Fem temaer med prosedyrelle teksturer: Nivå 0 (gule rom), Bassengrommene, Kontoret om
  natten, Parkeringskjelleren og Hotellgangen.
- Bakt lys med skygger fra vegger, blinkende og ødelagte lysrør, tåke, bloom, filmkorn og
  valgfritt VHS-filter.
- Prosedyrell lyd: lysrørsurr, romtone, fottrinn per underlag og romklang.
- Generator for tilfeldige rom per tema og seks ferdige eksempler.
- Lagring i nettleseren («Mine rom»), eksport/import av JSON og deling via lenke.
- Autolagring av utkast, angre/gjør om (også for størrelse, generering og lys).
- 3D-oversikten sentreres på det som er bygget; massive vegger vises som tak ovenfra.
- Startpunktet vises i skissen der spilleren faktisk starter.
- Vitest-tester for romformat, serialisering, verktøy, generatorer, lys, flater og kollisjon.
