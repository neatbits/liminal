# Importerte interiørmodeller

Kildene beholdes i `3dmodels/<navn>/` med original `license.txt`. Appen bruker bare de
optimaliserte `models/*.glb`.

**Budsjett.** Spillet er et program (Electron) som laster filene lokalt, så det er ikke filstørrelsen som teller, men
trekantene (lyset bakes per hjørne, og alt tegnes) og teksturenes størrelse (videominnet følger pikslene: 2048 px er ca. 21 MB på
skjermkortet, 1024 px ca. 5 MB). Teksturene blir WebP i kvalitet 90 (`TEXTURE` i `scripts/models.mjs`) og er høyst 1024 px; normal- og okklusjonskart tas ut (de
brukes ikke: lyset bakes, og `world/objects.js` leser bare farge og metall/ruhet); 2048 for
store ting man ser nært og som fyller bildet (`textureSize` i `model.json`, fyret), 512 for små ting (under 0,6 m: koppen,
videospilleren, eskene). Ikke mindre bare for å få en mindre fil. Testene sjekker trekanter og tekstur, ikke filstørrelse
(`test/model-budget.js`: `MODEL_BUDGET`). Ingen av modellene lastes ned før rommet bruker dem;
hver modell dekodes og bufres én gang per side. Geometri og lysdata kopieres fortsatt
per plassert møbel, så automatisk møblering skal være sparsom.

## Nye modeller

Alle tolv bruker CC BY 4.0. Tittel, skaper, kilde, skaperlenke og lisens er gjengitt fra
kildens lisensfil i `src/core/object-catalog-interiors.js`. `object-credit.js` lager
kreditering med merknad om skalering/optimalisering; `src/about.js` viser lenkene i Credits.
Fullstendige kildefiler beholdes i prosjektet. Geometri forenkles uten å endre silhuetten
vesentlig; teksturer er WebP på høyst 1024 px (se Budsjett) og geometrien bruker Meshopt.

| ID | Kildefil/mappenavn | Automatisk bruk | GLB, kB (før teksturene ble 1024 px, kvalitet 90) | Trekanter |
| --- | --- | --- | ---: | ---: |
| armchair | arm_chair | Kontor, hotell, kjeller | 930 | 19 959 |
| mug | coffee_mug | På pulter i kontor, skole, sykehus, hotell, kjeller | 75 | 1 032 |
| desklamp | office_desk_lamp | Samme pulter som koppen | 32 | 2 546 |
| moderndesk | office_desk_modern | Kontor, skole, sykehus | 194 | 12 343 |
| schoolcabinet | school_cabinet | Skolerom, utenfor skapgangene | 108 | 13 068 |
| whiteboard | whiteboard_standing | Kontor, skole | 64 | 12 204 |
| wallboard | whiteboard_wall | Kontor, skole; montert 1,05 m over gulv | 90 | 254 |
| hospitalbed | hospital_bed | Pasientoppsett på sykehuset | 625 | 18 899 |
| waitingchairs | hospital_chair_row | Sykehus (Mall bruker egen mallbench) | 69 | 14 166 |
| medicalscreen | hospital_curtain_emergency | Ved noen pasientsenger | 275 | 7 754 |
| medicalcabinet | hospital_medical_treatment_cabinet | Sykehusrom | 176 | 14 487 |
| medicaltrolley | hospital_medical_trolley | Ved senger og i sykehusrom | 71 | 10 273 |
| double_bed | double_bed | Soverommene i hotellets romfløy (`gen/furnish-rooms.js`) | 357 | ca. 9 000 |
| toilet | toilet | Bad, toaletter og garderober (`gen/furnish-rooms.js`, `furnish-institutions.js`) | 58 | ca. 4 000 |
| bunkbed | bunk_bed | Sovesalene i tilfluktsrommet (`gen/furnish-cellar.js`), sjelden i kjellerens soverom (`PLANS`) | 12 | 896 |
| washer | washing_machine_2 | Vaskerom, tørkerom, vaskerier og hotellets personalrom | 77 | 12 278 |
| cashier | man_behind_desk | Ekspeditøren bak kassen i Noclip-butikken (`gen/noclip.js`), animert; ikke i `PLANS` | 260 | 4 780 |
| tallone | long_man_standing | Den høye ved døren på nivå 100 i Noclip (`gen/zones.js`), 2,4 m; skannet skulptur, malt svart (`color`), står (uten skjelett); ikke i `PLANS` | 40 | 11 074 |
| pinball | pinball_machine | Spillehallene i kjøpesenteret (`gen/mall-shops.js`), lekerommet, Level 0 og kjellerens rom; glasset og kula er fjernet (`drop`) | 512 | 21 776 |
| luggage | three_luggage_models | Tre kofferter i én gjenstand: flyplassen og hotellet | 256 | 18 142 |
| cardbox, cardboxbig | cardboard_box, cardboard_box_big | Kjelleren, parkeringshuset, kontorets rom og glissent i Level 0; to av fire kasser (`split`, stabelen i kilden svevde) | 13 / 15 | 20 / 60 |
| wheelchair | wheel_chair | Sykehusets rom og (sjelden) flyplassen | 84 | 12 792 |
| cafeteriatable | school_cafeteria_table | Langbord med benker i skolens kantine (`gen/furnish-institutions.js`) | 122 | 8 056 |
| chalkboard | chalk_board | Klasserommene, én av tre tavler (`gen/furnish-institutions.js`); på veggen | 77 | 100 |
| watercooler, filecabinet, drawerunit, stool, deskphone, cactus | water_cooler, file_cabinet, drawer_unit, office_stool, desk_phone, desk_cactus | Kontorpakken (seenoise), delt med `split` og nøyaktige nodenavn (`Object_3$`); kontoret, sykehuset, skolen, kjøpesenteret og flyplassen. Telefonen og kaktusen står på pultene (`ON_DESK`) | 17–88 | 196–4 856 |
| sedan | car_1 | Parkert utenfor butikken i Noclip (`world/parked-cars.js`), uten presenning på en av tre opptatte plasser i parkeringshuset | 249 | 7 586 |
| smallcar | car_2 | Samme steder; setene, rattet og bremsene inni er fjernet (`drop`) | 405 | 13 242 |
| classicsofa | classic_furniture_set (`split`) | Utstillingen i Noclip-butikken, hotellets lobby (halvparten av sittegruppene) og salonger | 146 | 9 080 |
| classicarmchair | classic_furniture_set (`split`) | Samme; dreid 90° (setet vender mot −x i kilden) | 142 | 5 920 |
| classictable | classic_furniture_set (`split`) | Salongbordet i de samme gruppene | 70 | 600 |
| donut | inflatable_donut (`instance: false`) | Flyter i Poolrooms (`PLANS`, som flamingoen) | 48 | ca. 4 200 |
| slimplant | potted_plant_05 | Kontor, flyplass, sykehus; rom etter funksjon og spesialrom | 58 | 1 132 |
| leafyplant | potted_plant_06 | Hotell, Mall, Poolrooms; rom etter funksjon og spesialrom | 369 | 15 568 |
| pothos | potted_plant_07 | Kontor, hotell, kjellerens stuer; rom etter funksjon og spesialrom | 342 | 15 744 |
| hoopstand | basketball_hoop | Gymsalen (`gen/furnish-gym.js`): to på stolpe, ringen (3,05 m) rett over kurvene i baneoppmerkingen (`basketSpots` i `core/court.js`; `rim` = ringen foran midten av fotavtrykket, flyttet med `off`) | 165 | 16 696 |
| scoreboard | school_score_board | Gymsalen, på langveggen uten tribune (ellers en endevegg); `keepWall`: det blir ikke vindu bak den (`gen/windows.js`). Festene bak er fjernet (`dropMaterials`), sifrene har fått lysfargen (`glow`); dreid −90° | 216 | 14 103 |
| sink | simple_sink | Samme rom, kjøkken, vaskeri og vaskerom ved operasjonsstuene; henger på veggen (`mount`, `lift` 0,51 m) | 36 | ca. 2 700 |

Smultringen (Holly_Climpson) er et par centimeter i kilden og skalert 50× til 1,1 m. Strøsselet er 26 like sylindere, som
`gltf-transform` ellers gjør til `EXT_mesh_gpu_instancing`; objektlasteren bruker ikke instansmatrisene, så én strøssel ble tegnet
50 ganger for stor midt i modellen – derfor `instance: false`. Den høye planten (Ingenuitee) er i ukjente enheter (20,3 høy), skalert
til 1,4 m; Rhyzome-planten (Blizzy) er 1,8 m i kilden og skalert til 1,36 m; pothosen på stativ (AllQuad) er i meter (0,79 m).

Plantene har `pot` i katalogen: bare potten stenger, så man går gjennom bladene (`core/object-pot.js`). Målene er andeler av
gjenstanden (`size: [bredde, høyde, dybde]`, `at: [x, z]` for midten av potten), målt fra de nederste ringene i .glb-en (bredden der
potten er bredest under bladene, høyden der stammen begynner). En ny plante bør få det samme; `object-pot.test.js` sjekker at potten
ligger inni gjenstanden i alle fire retninger.

Samlet: 104,49 MB originalmodell, geometri og teksturer → 2,71 MB GLB (97,4 % mindre).
Katalogmål er målt fra den faktiske geometrien etter `scale`/`turn`, med forsiden mot +z.
Toalettet (motaman) er skalert fra 8,6 enheter til 0,8 m. Vasken (Andrew.Mischenko) er i centimeter og dreid −90°, så rørene går
inn i veggen; kanten står 85 cm over gulvet. Speilet over vasken (`mirror`) bygges av enkle former og settes over vasker på bad,
toaletter og garderober. Køyesengen (Aarón Galindo Chavero) er skalert til 2 m lengde og dreid 90°, så lengden går ut fra veggen. Alle tre erstatter de gamle
formene med samme id, så lagrede rom får modellene. `washing_machine` i `3dmodels/` har Sketchfab Standard-lisens og er slått av
(`disabled`). Vaskemaskinen er `washing_machine_2` (nikita.bulgakov, 290 000 trekanter i kilden): `drop` fjerner slangene bak,
fjærene under, trommelen inni (glassdøra er ugjennomsiktig) og en ledning over toppen, og resten forenkles til 12 300 trekanter. Dreid
−90° (døra mot +z), 0,85 m høy.

Bilene og det klassiske møbelsettet står i `object-catalog-store.js` (CC BY 4.0). «Dirty car» (3D Error 404) er i centimeter og 6 m lang
i kilden, skalert til 4,7 m; «Small price car» (Oliv1e) er skalert til 4 m. Møbelsettet (chris_models) er én fil med sofa, to speilvendte
lenestoler og et salongbord; `split` lager tre GLB-er (den ene lenestolen). Bilene utenfor butikken bruker samme GLB-er som gjenstandene,
men med eget materiale uten bakt lys (dagslyset og disen fra utsikten) og som instanser; se [windows.md](windows.md).
`node scripts/preview-models.mjs --store` viser størrelse og retning.

`model.json.pose` (sekunder) baker én stilling fra skjelettanimasjonen inn i geometrien og fjerner skjelettet (`scripts/model-pose.mjs`): spillet tegner
modeller stillestående, og ellers står en animert figur i grunnstillingen. `animate: true` i katalogen spiller i stedet den første animasjonen i løkke (`world/animated-objects.js`): skjelettet beholdes, lyset hentes
fra lysfeltet der gjenstanden står (ikke per vertex), og lommelykten lyser den opp. Ekspeditøren (360SMS) er animert slik.

`model.json.color: "#rrggbb"` erstatter teksturen med én matt farge (metall 0, ruhet 1) – for skannede kunstverk der teksturen er
kunstnerens maling. Den høye (`long_man_standing`, skannet skulptur) er malt svart, uten ansikt, som i brevene.
Bibliotekmodellene (`core/object-catalog-library.js`, alle CC BY 4.0): lenestolen og stolen er i meter; bokskapet med stigen
(`library_book_shelf`) er dreid 90° (bøkene mot +z), skalert 0,9 til 2,7 m; skapet, lampen og bordet er i
centimeter (bordet skalert til 0,78 m høyt, `surface`, så lampen står oppå). `library_stairs` er CC BY-SA og står utenfor (`disabled`).
`3dmodels/soviet_*` er slått av (`disabled`): Soviet-temaet ble forkastet (`soviet_station_kiosk` er dessuten CC BY-SA). Tas de i
bruk igjen: panelblokkene trenger `"instance": false` (gjentatte vegg- og vindusdeler ble ellers instanser, og bare én av hver ble tegnet).
`model.json.colors: { "materialnavn": "#rrggbb" }` gir materialer uten tekstur en annen grunnfarge. Vedovnen (`wood_stove`, b0ho,
ukjente enheter, skalert til 1,15 m, forenklet fra 138 000 til 11 000 trekanter) var nesten svart (0,03 lineært) og ble en
silhuett med bakt lys; nå er den mørkegrå med synlig dør og vindu. Innebenken (`indoor_bench`, Elasta Kristya) er i meter (1,3 m).
`model.json.matte: true` nullstiller metall/ruhet i materialer uten tekstur før optimaliseringen. Ellers kan paletten
(`gltf-transform optimize` slår fargede materialer sammen) få en metall/ruhet-tekstur, og den røde kanalen der leses som skygge i
`world/objects.js` (`arm`): modellen blir mørk. Gjelder `simple_sink` og `whiteboard_standing` (tavla var mørkegrå før).
`model.json.glow: ["materialnavn"]` gir materialer som bare lyser (emissiv farge, svart grunnfarge) lysfargen som grunnfarge: spillet
tegner ikke emissive farger, så sifrene på resultattavla (`LIGHT_ON`) ble svarte. De lyser ikke selv, men har fargen.
Skal en del lyse selv, og modellen har bare ett materiale (bordlampen): `glowFrom` (m i modellen, før `scale`) i katalogen skiller ut
trekantene over den høyden som en egen del uten bakt lys (`world/object-glow.js`); lyset ut i rommet kommer fra `glow`/`glowAt`.
`model.json.vertexColors: k` er for modeller som har fargene i hjørnene (`COLOR_0`) i stedet for teksturer, ofte skannede
modeller delt i biter på 65k hjørner. Spillet bruker bare posisjon, normal og uv (`world/object-parts.js`), så de ble hvite.
`scripts/model-colors.mjs` samler trekantene i k fargegrupper (k-means) og gir hver et ensfarget materiale; med `join` blir det
k deler. Det skjer etter `simplify` (kantene mellom fargegruppene ville ellers låst forenklingen). Gjelder yuccaen
(`potted_plant_03`, k = 7: 16 000 trekanter og 107 kB, som før).
Skapet og skjermbrettet har skjeve lokale akser; behold deres korrigerte dreining.
Småting står ett om gangen på en pult, så automatisk møblering ikke plasserer dem i hverandre.
Dette er statiske møbler; de nye modellene har ikke løs fysikk eller animasjon.

## Glass og speil

Gjenstandene tegnes uten gjennomsiktighet, så glass foran noe (klokkeglasset) blir en tett flate. `model.json.dropMaterials` fjerner
delene med de materialene (`wall_clock`: `wall_clock_glass`, ellers var viserne skjult). Speilet over vaskene (`mirror`, bygget) får
en ekte speiling i gåmodus når man står nær (`world/mirrors.js`, én om gangen); se `test/mirrors.test.js`.

## Flimring (z-fighting)

To flater i samme plan flimrer om hverandre i dybdebufferen. `model.json.unfight: n` (modellens enheter) finner flater fra to
deler som ligger i samme plan, vender samme vei og overlapper (finér limt rett på skroget i `tv_bench`), og skyver den minste delen
ut langs normalen (`scripts/model-unfight.mjs`; `0.06` i en modell i tommer ≈ 1,5 mm). `model.json.sole: true` fjerner trekantene
som ligger flatt i modellens laveste plan (bunnen av bena står ellers rett i gulvet og flimrer ovenfra med tosidig materiale;
`indoor_bench`). Lag ned mot ~1 mm i modellene er greit på de avstandene man ser dem (kameraets `near` er 0,05).

## Flere valg i model.json og dørmodellene

`rotate`, `clip`, `squash`, `reshade`, `gray`, `art`, `split` med egne valg, katalogens `tints` og `hidden`, og dørbladene: se `docs/model-options.md`.

## Kroppen man går i

`male_rigged` («Michael – LOD Man character», Egunoff, CC BY 4.0) har tre detaljnivåer i én fil; `model.json dropMeshes` fjerner de to
grovere (meshnavn med `001_`/`002_`, nodene heter bare Object_n), og skjelettet beholdes (ingen `join`/`simplify`). Ingen animasjoner:
`view3d/player-body.js` bøyer leddene selv (aksene i `AXES`, funnet ved å se på dem: lår/knær om x, armene ned fra T-stillingen om x med
samme fortegn, armsving og albuer om z, albuene speilvendt). Synlig bare i speilene (`world/mirrors.js`), gulvspeilingen og kamerabildene
(`view3d/shift-monitor.js`, `body.showFor`); ikke i vannets speiling (den tegnes midt i hovedbildet). Kreditering: `core/player-credit.js`.
Med lommelykten på løftes høyrearmen (`_rightArm`, glidende `flash`), fingrene knyttes om grepet, og lykten (enkle former) henger i
`RightHand`, skalert tilbake til meter og rettet langs blikket hver ramme (`_aimTorch`), uansett hvordan hånden står.

## Modellpakkene

Pakker med flere modeller i én fil deles med `model.json split` og nøyaktige nodenavn (`"Bell$"`); katalogen er
`core/object-catalog-packs.js` (sykehus, hotell, kontor, butikk, flyplass, kafé, gatelykter, baderinger, iskiosk) og
`core/object-catalog-home.js` («Trailer Park Props»: kjøkken, stue og bakgård). Alle er CC BY 4.0 og krediteres med `ccBy`.

| Kilde | Gjenstander | Merknad |
| --- | --- | --- |
| hospital_props | ventilator, extinguisher, mopbucket, hospitalbench, computercart, receptiondesk | i meter; brannskapet på veggen |
| hotel_props | deskbell, bellcart, suitcase, tablelamp, sidetable, tubchair | forenklet (bjella er 51 000 trekanter i kilden) |
| office_props | corkboard, typewriter, rolodex, coffeebrewer, binder, exitsign, papers | uten teksturer (`matte`) |
| trailer_park_props | fusebox, alarmclock, kettle, stove, fridge, trashcan, garbagebag, clothesline, vase, figurine, plaidarmchair, foldingchair, homelamp | frokostblanding, kaffe, salt og brødrister med andres merker er ikke tatt med; mikrobølgeovnen og TV-en var for grove |
| store_shelves | gondola (én av tre) | tosidig, dreid 90°; to og to i butikkene |
| street_lamps | streetlamp, streetlampsign | landskapet, langs stien |
| snowy_tree_pack | snowpine, snowpinetall, snowpinewide | tre furuer i én fil (`split`), skalert 0,45 fra 10–19 m; spredt i snøfeltet (`gen/whiteout.js` `PINES`), bort fra veien; ikke i `PLANS` |
| various_inflatable_rings | ringpink, ringyellow, ringorange, ringmelon | to av seks (smultringene) er like den gamle `donut` |
| ice_cream_kiosk | icecream | isbøttene (480 000 trekanter hver) fjernet (`drop`), forenklet til 25 000 trekanter |
| rack, metal_shelf | wallshelf (erstatter den bygde), metalshelf | |
| airport_seats, cafe_table, cafe_chair, fax_machine, store_three_tier_stand, book_shelf_2 | airportseats, cafetable, cafechair, fax, displaytable, smallbookshelf | kafébordet står med 2–4 stoler (`cafeSet`) |
| night_stand, copy_machine, book_shelf_3 | nightstand, copier, bookshelf | erstatter de bygde formene med samme id |

`test/pack-models.test.js` sjekker kreditering, mål etter `scale`/`turn`, teksturstørrelse, trekanter, objektvelgeren og at hver gjenstand
møbleres inn et sted. Sjekk retningen visuelt (kontaktark) – flere av kildene vender mot ±x.

## Butikkreoler

`store_empty_cosmetics_shelf` og `store_farmacy_shelf` er CC BY 4.0-modeller av vmmaniac.
Katalogen `object-catalog-mall.js` oppgir kilde, skaper, lisens og endringer. Modellene
heter Cosmetics display og Pharmacy display i objektvelgeren, med henholdsvis
3,128 × 2,272 × 0,391 m og 0,857 × 2,208 × 0,356 m (bredde/høyde/dybde).
Begge er dreid 180° for å vende mot +z. Mall plasserer dem i butikkene via
`gen/mall-shops.js`; de generelle møbleringsplanene brukes bare i gangene/atriet.

`scripts/retail-art.mjs` lager originale geometriske PALISADE-plakater, pakninger og
apotekskilt som del av `npm run models`. Opprinnelig logogeometri fjernes fra apoteket;
kildene endres ikke. `model.json.art: "retail"` aktiverer behandlingen, og endring i
art-skriptet utløser ny modellbygging. GLB-ene er ca. 212/129 kB med under 10 000
trekanter hver. `node scripts/preview-models.mjs --mall` viser størrelse og retning.
`model.json.instance: false` baker gjentatte hylledeler til eksplisitt geometri;
objektlasterens bakte lys håndterer ikke `EXT_mesh_gpu_instancing`.

## Retroelektronikk og minikjøleskap

Ni CC BY-objekter står i `object-catalog-electronics.js`. Hi-fi-anlegget inkluderer
egen benk. Walkman inkluderer kildefilens løse kassetter. Den nye VHS-spilleren er
«Vintage VHS Player 1» av Tejay21; den erstattet en NC-SA-kilde og kan brukes med
prosjektets CC BY-valg. De fire PC-ene kommer fra TheAlex' «80s / 90s Computer Pack».
Kildens tastatur/mus følger hvert relevant sett; hver maskin lastes som egen GLB.

`model.json.split` kan velge flere nodeprefikser per utfil (f.eks. `desktop` + `screen1`).
`scripts/electronics-art.mjs` erstatter OS-bilder, album/kassettkunst og merker med egne
PALISADE/DRIFT-motiver. `scripts/vhs-art.mjs` fyller den tosidige VHS-reolen med 210
fysiske bokser og tolv originale filmtitler/cover i ett delt atlas. Kildene beholdes.
Hi-fi/VHS-spilleren forenkles før komprimering; alle ni GLB-er er samlet under 1,6 MB.

Alle ni finnes i objektvelgeren. `gen/furnish-electronics.js` lager PC-/TV-utstillinger
i Mall; hyller/disksystemet setter inn VHS/WALKMAN. Kontor/skole velger mellom gamle
og fire nye PC-er på pulter. Båndspillere brukes sparsomt i de eksisterende pultoppsettene.
Minikjøleskap passer kafé, kontor, hotell og kjeller; hi-fi kan også stå i kjelleren.
`node scripts/preview-models.mjs --electronics` viser størrelser og retning i cache.

## PC-bord og støtteflater

`table` er Office Table av Konstantin Koretskyi (CC BY 4.0), optimalisert til ca.
66 kB. Skala 0,0125 gir 1,877 × 0,769 × 0,939 m og støtteflate 0,769 m over gulvet.
Den brukes i Mall-elektronikkbutikker og kontor-/skoleoppsett. `fullSupport` på de
fem PC-modellene krever at hele fotavtrykket ligger på bordplaten. `desk-items.js`
bytter en for grunn pult til dette bordet ved generering, med plasskontroll og
samme retning. `pc-support.test.js` dekker alle PC-er/retninger og relevante temaer.

## Utsatte modeller

`stop_sign_level_0` har Sketchfab Standard-lisens og er `disabled`; stoppskiltet bygges i stedet av
enkle former med egen grafikk (`world/props-stop-sign.js`). Trestolen (`wooden_chair`, CC BY) står i
`object-catalog-chairs.js`.

`plastic_palm` er tatt ut etter brukerens ønske. `model.json.disabled` markerer den
som utelatt fra modellbygg, også med `--all`. Ingen GLB eller katalogoppføring
beholdes. Poolrooms bruker fortsatt `potted_palm_tree`.

Mall-benken og tre CC BY-planter står i `object-catalog-mall.js`; se [mall.md](mall.md)
for mål, temabruk og gulv-/butikkendringer. `potted_plant_01` har Sketchfab Standard
og holdes også utenfor med `model.json.disabled`, det samme gjelder `stop_sign_level_0`.

Etter brukerens valg holdes `book_shelf` (Sketchfab Standard) og `school_desk`
(CC BY-SA 4.0) utenfor. Ingen GLB, katalogoppføring eller automatisk plassering er laget.
Kildene er bevart, og `model.json.disabled` oppgir grunnen. Disse lisensene skal ikke
omtales som CC BY 4.0. Eventuell senere bruk krever at prosjektets lisensvalg vurderes først.

## Bygg og kontroll

- `npm run models -- arm_chair coffee_mug` bygger bare navngitte kildemapper.
- `3dmodels/ice_cream_kiosk/scene.bin` (160 MB) er over GitHubs grense og ligger ikke i git (`.gitignore`); den ferdige
  `models/ice_cream_kiosk.glb` gjør det. Hent kilden fra Sketchfab (lenken står i lisensfilen) for å bygge modellen på nytt.
- `npm run models` bygger nye/endrede kilder; `--all` tvinger ombygging av tillatte kilder.
  `model.json.disabled` gjelder også ved `--all`.
- `model.json.split`: et navn som slutter på `$` er nøyaktig det nodenavnet (`Object_3$` tar ikke med `Object_30`), ellers prefiks.
- `model.json`: `textureSize` (største tekstur, se Budsjett), `simplify` og `simplifyError` styrer komprimeringen. `join: true` slår
  sammen delene først – nødvendig når en modell er kuttet i biter på 65k hjørner (låste kanter
  stopper ellers forenklingen; yuccaen `potted_plant_03` gikk fra 2,67 mill. til 16k trekanter).
  `drop` fjerner noder, `split` deler en kilde i flere modeller. Se `scripts/models.mjs`.
- `node scripts/preview-models.mjs` lager en belyst kontaktoversikt med faktisk størrelse
  og retning i `node_modules/.cache/models.png` (bruker lokal Vite og ekte GPU).
- `npm test`: lisensmetadata, fil-/geometribudsjett, utelatte kilder, pultstøtte,
  monteringshøyde, romfil/deling, temabruk og plassering uten overlapp.
- `npm run test:browser -- --hardware`: tester produksjonsbyggets faktiske GLB-URL-er,
  alle 27 interiør-/Mall-/retromodeller i fire retninger, bounds mot kollisjonsbokser innen 1,5 cm, pultstøtte,
  shaderkompilering/kontekst og synlige krediteringslenker. Normal browser-sjekk kjører
  samme kontroller med SwiftShader. Skjermbilde: `node_modules/.cache/imported-models.png`.
  `check-bedding.mjs` kontrollerer også GPU-piksler fra sengens tosidige sengetøy;
  skjermbilde: `node_modules/.cache/bedding.png`.

Når katalogen utvides, gi objektene grupper/ikoner i `ui/object-info.js`, relevante
`PLANS`/oppsett i `gen/furnish.js`, og oppdater oversikten og testene. Automatisk
hjørneforming beskytter hele objektfotavtrykket, også tynne tavler over flere ruter.
Monterte gjenstander skal aldri bruke møbler som underlag i `core/object-pose.js`.

`world/object-light.js` baker eget lys og blinkekanaler for begge sider av `DoubleSide`-deler.
`object-shader.js` velger riktig side med `gl_FrontFacing` og ganger begge med `uTint`.
Dette unngår svarte trekantfelt på stoff der baksiden vender mot kameraet. Bare tosidige
deler får de ekstra attributtene/prøvene; ensidige deler beholder sitt gamle budsjett.

## Peisen (Pool Day)

`fireplace` («fireplace», korolevalidia, CC BY 4.0) er i ukjente enheter (30,9 bred) og har forsiden mot +x: `scale` 0,04528 (1,4 m bred) og
`turn: -π/2`. Brennkammeret (ca. 0,48 × 0,43 m, nederst i midten) er målt i bildet forfra; ilden i `world/hearth-fire.js` (`HEARTH`) står
på rista der, litt fram fra midten av peisen.

## Bjørnen i utsikten (Pool Day)

`bear_animated_walk` («Bear Walk», LostBoyz2078, CC BY 4.0) er ingen gjenstand i katalogen: `world/alpine-bear.js` tegner den fra siden
inn i en liten tekstur som utsikten bruker som kort (kreditert via `core/landscape-credits.js`). Skjelettet og gåanimasjonen beholdes
(`model.json`: bare `textureSize` 512 – den er liten i bildet); animasjonen går på stedet, så kortet flyttes i koden. Kilden har
`alphaMode: BLEND` på pelsen langs ryggen, som skjæres ut med `alphaTest`.
