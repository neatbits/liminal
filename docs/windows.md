# Vinduer og tematilpasset utsikt

Vinduer er fortsatt veggruter med `meta & 1`. Alle ruter beholdes i editor, lys,
kollisjon, angre, JSON og delingslenker. Romformatet er uendret.

## Store glassfelt i Poolrooms

Temaets `window` definerer `merge`, `flush`, `inset`, `depth`, `sill` og `head`.
Poolrooms har 2,5 cm sideavstand, glass 10 cm inne i veggen og en smal ramme som
starter i veggplanet. Det finnes ikke vindusbrett eller karm som stikker inn i rommet.
Brystningen er 45 cm og overkanten 3 m over gulvet, begrenset av taket minus 25 cm.

`core/windows.js` gir sideavstand null mot kompatible nabovinduer. Bare like
normaler, gulvhøyder og åpninger får dele glass. `world/surfaces.js` fjerner
veggstripene mellom slike ruter; `core/window-panes.js` samler dem til én flate for
`world/windows.js`. Dermed får glasset ett sammenhengende utebilde og én ytre
lysning, uten innvendige stolper. 2D-skissen viser også sammenhengende glassfelt.

`gen/windows.js` bruker egne Poolrooms-regler: 3–5 sammenhengende ytterveggruter
med like gulv/tak, 12–20 solide ruter mellom forsøk og 55 % sannsynlighet per forsøk.
Små eller oppdelte veggstrekk får ingen isolerte erstatningsvinduer. Håndmalte
vinduer bevares. Automatisk plassering gjelder nye rom; eksisterende vinduer får
den nye høyden/innfelte stilen og samles der de allerede ligger inntil hverandre.
Andre temaer beholder sin vindusplassering, sine høyder og sine karmer.

Solflekker beregnes per glassfelt. Brede flekker kontrollerer både lengde og bredde
i omtrent 20 cm steg, så de ikke hopper over smale vegger eller andre etasjer.
Dagslyset beregnes fortsatt per rute med eksisterende nabonormalisering.

## Utsikt per tema

`core/window-views.js` beskriver farger, terrengtype, høyde, avstand og bygningsstørrelser
som rene data. `windowViewFor` gir null for Level 0 og ukjente temaer; disse beholder
den gamle diffuse himmelen. `world/build.js` velger utsikt bare der et vindu finnes.
Vindusplassering, generering og lagrede romdata endres ikke av utsiktsprofilen.

| Tema | Uttrykk | Første rekke fra veggen |
| --- | --- | ---: |
| Playroom | Tomt gressområde, betongstriper, lave bygg med skråtak og noen trær | 48 m |
| Poolrooms | Første forslag: lys bassenggård, brede kanter og lave hvite bygg i dis | 62 m |
| Office | Kjølig byhorisont og høyere kontorbygg, sett fra et høyere plan | 65 m |
| Mall | Stor, tom parkeringsplass og brede, lave næringsbygg | 65 m |
| Garage | Grå parkering og enklere betongbebyggelse | 56 m |
| School | Tom skolegård, ballbane og lave skolefløyer | 55 m |
| Ward | Grønt gårdsrom, gangveier og lyse sykehusfløyer | 50 m |
| Hotel | Stillferdig gate, varmere bebyggelse og noen opplyste vinduer om natten | 50 m |
| Basement | Skjult, høy byutsikt over tette betongblokker, tak og gangbroer i dis | 42 m |
| Store (Noclip) | Fortau, parkeringsplass med biler og lyktestolper, vei og en boliggate med hager | 52 m |

Butikken i Noclip (bakketype 7) har alt det egne i `world/landscape-store.js`, som tas med før `landscape-surfaces.js`:
bakken i bånd ut fra glasset (fortau 0–4,3 m, oppmerkede plasser i tre rader på 2,6 m, kjørefelt med lyktestolper hver
26 m, grønn stripe, fortau, veien 30,5–37,5 m med stiplet midtlinje, fortau og hager med innkjørsel til hvert hus) og
husfargene (malt, liggende kledning, takstein og gavl i husets farge). Faste farger ganges med `uLight` (dagslyset).
Stolpene lyser om natta.

Bilene er ekte modeller (`sedan`, `smallcar`) som står utenfor veggen: `world/parking.js` (ren logikk) velger plassene
(halvparten opptatt, noen rygget inn, fast frø) og regner dem om fra utsiktens koordinater til verden – x = −x for en vegg
med rommet mot +z, z = glassplanet minus avstanden ut (glasset sitter 0,14 m inn i veggen). `world/parked-cars.js` tegner dem
som instanser med et eget materiale som deler dagslyset, sola, disen og `uGain` med glasset, og en myk skygge under hver.
For at de skal synes gjennom glasset, skriver glasset i butikken `gl_FragDepth` = dybden til det utsikten treffer (bare
bakketype 7): bilene dekkes da av husene og stolpene der de er nærmere, og av veggene og karmen som før. Andre temaer
skriver glassplanets dybde som før. Etterbehandlingen bruker ikke dybden; vannets brytning gjør det, men butikken har ikke vann.

Butikkvinduene er dempet: `window.daylight` (0,4) ganger dagslyset inn og solflekkene, `posts` (2,4 m) gir smale stolper i
sammenhengende glass og `transom` en tverrpost, med mørk karm (`world/windows.js`, `world/lighting.js`).
Sjekk: `node scripts/check-store-view.mjs` (bilder fra den ekte butikken i `node_modules/.cache/store-view-*.png`, også bilene
og skyggene). Testene: `parking.test.js`, `window-views.test.js`.

Avstanden gjelder rekkens sentrum; bygningenes fremside ligger litt nærmere.
Poolrooms-varianten er bevisst svak og diffus og har ikke vindusruter, bylys eller
aktivitet utenfor. Den er et utgangspunkt for visuell vurdering. Bakken antyder
stille vann med lys himmelfarge, uten en ny vannsimulering eller speilpass.

`world/window-landscape.js` bruker kameraets stråler til å treffe analytiske 3D-former.
Perspektiv og parallakse følger kameraets virkelige posisjon. Vinduer i
samme vegg deler koordinater. Himmel og lys følger alle fire tider på døgnet; noen
vinduer i bebyggelsen lyser svakt om natten, med tetthet per tema.

Dette er et virtuelt landskap i glassmaterialet, uten eksteriørmodeller eller ny
rendertekstur. Vanlige profiler har tre rader med tre bygningskandidater hver,
Basement har fem rader. Ingen raymarching,
ekstra scene eller renderpass. Det endrer ikke spillverdenen eller
lar spilleren gå gjennom vinduene. Ikke erstatt det med et bilde som følger kameraet.

## Mykere former og mer detaljer

- `landscape-shapes.js` har boks-, ellipsoide- og skråtakstreff. Playroom, School,
  Hotel får lave saltak; Office får inntrukne toppetasjer. Bygningenes
  plassering/avstand er beholdt. Playroom, School og Ward får sparsomt
  grønt med ujevne trekroner av fire overlappende ellipsoider. Poolrooms og Mall
  får ingen trær; Poolrooms beholder lave, flate og lyse bygg uten fasadevinduer.
- `landscape-surfaces.js` gir rolig skydekke, myke bakkevariasjoner, enkel
  kontakt-/slagskygge og retning på sollyset fra tidspunktet. Fasader får svake
  materialvariasjoner, sokkel-/takkanter, vindusfalser og himmelglans i rutene.
  Dette er en stilisert forbedring, ikke fotorealistiske modeller eller fysisk
  korrekte skygger/refleksjoner. Det fjerne bassengvannet er fortsatt en antydning.
- `landscape-shader.js` velger nærmeste treff før materialet beregnes. Tak, trær,
  inntrukne etasjer og fasadevinduer kompileres bort der profilen ikke bruker dem.
  Trekronene prøves først etter en billig omsluttende boks. Detaljene koster mer
  fragmentarbeid enn de gamle enkle boksene, men bare på synlig glass.
- `landscape-noise.js` lager en deterministisk 128 × 128 gråtonetekstur (16 KiB
  før mipkart) per materiale. Bilineær/mipfiltrert teksturstøy erstatter gjentatte
  sinusberegninger; vinduslinjer kantutjevnes med skjermderivater. Materialets
  `dispose` frigjør teksturen; prober som kloner materiale deler originalteksturen.
  Ingen nedlasting eller ny rendertekstur. Bildefrekvens må vurderes på fysisk GPU.

## Skjult byutsikt i Basement (og betongsalene)

Det skjulte temaet `concrete` (`gen/concrete-halls.js`) – sjeldne betongsaler i den uendelige utforskingen –
bruker samme by (`WINDOW_VIEWS.concrete`, gatene 64 m ned) bak vinduer fra gulvet nesten til
taket langs begge langveggene. Påskeegg: nevnes ikke i endringsloggene.


Basement bruker `basement-city.js` og `basement-city-surfaces.js` som egen shader.
Gaten ligger 52 m under rommets nullplan. Fem rekker med tre kandidater hver gir
tette blokker i ulik høyde, inntrukne toppetasjer, takoppbygg, ventiler og enkelte
gangbroer, og omtrent 40 % runde tårn av to–tre stablede, smalere sylindre
(`drumHit`) med et dypt vindusbånd i skygge og lys brystning på hver etasje. Rundt
tårnet er det et helt antall vindusfag, og kantutjevningen regnes fra verdensposisjonen,
så `atan`-skjøten ikke synes. Blokkene er massive med få, små, firkantede vinduer.
Treffer testes analytisk; materialet beregnes bare for nærmeste flate. Støvete,
rosa-beige betong og sandfarget dis gir stemningen; alt er laget her, uten andres modeller
eller teksturer.

I Uncanny og Nightmare (stemninger med monster) står spøkelset av og til helt stille
ute i byen, 8–15 m fra veggen med midten omtrent i øyehøyde. Det er den samme modellen som
monsteret: `view3d/figure-snapshot.js` tegner den én gang forfra (stillestående, tilfeldig
kledestilling) til et lite bilde med gjennomsiktig bakgrunn og mipmaps, og
`world/window-ghost-view.js` setter bildet i et loddrett plan i utsikten, med dis etter avstand.
UV-ens deriverte tas før alle greiner, og bildet slås opp med `textureGrad`. Det samme gjelder
alle temaer med vindusutsikt (landskapsshaderen), ikke Level 0, som bare har diffus himmel. `view3d/window-ghost.js` velger et
vindu man ikke ser mot, og lar det dukke opp mens man ser bort fra den veggretningen
(`world/window-ghost.js`), siden det synes gjennom alle vinduer i samme retning. Det er bare
et glimt: borte når man har sett mot det i 1,5–3,5 s (også mens man ser), eller etter 25 s usett.
`windowGhostProbe` kontrollerer for hvert tema at det tegnes utenfor riktig vegg og ellers ikke. Dag/natt følger samme
rominnstilling som andre vinduer. Nabovinduer deler koordinater. Profilen endrer
bare utsikten: `addWindows` lager fortsatt ingen vinduer i Basement, og den skjulte
utsikten viser seg ved manuelt malte vinduer, også i eldre lagrede rom.
`basementCityProbe` leser faktiske GPU-treffhøyder og kontrollerer gate langt under
spilleren og bygninger både over og under øyehøyde. Fire veggretninger testes.

## Byen utenfor vinduene

Ser man ut, er man i byen fra flyturen (Noclip 39, `world/flight-city.js`): et rom med vinduer i ytterveggen er én etasje i
et tårn der, i alle temaer og moduser. Vinduene er ekte glass, så det er den samme byen man ser fra vinduene og (senere)
fra terrassene.

- **Når** (`world/city-around.js cityAroundSpec`, ren): et vindu i ytterveggen (`outerWindow`: vegg ut til kanten bak
  glasset) eller ruter under åpen himmel (en terrasse: vinduene der vender inn mot den) i en av etasjene (`looksOut`). Ikke under åpen himmel, i nivåene i byen (`level.flight`), med `level.city = false` (fløyene i Night Shift: de ligger tett rundt navet, og hver ville fått sin egen by), eller der
  utsikten er noe annet med vilje (`CITY_AROUND.OTHER`: flyplassen, butikken, fjellene, kjelleren, betongsalene, glassbroen).
  `level.city = { seed }` flytter rommet `SEED_STEP` m bortover i byen per steg.
- **Byen** (`world/city-around-world.js`): `cityLayout` med tårnet under rommet (kind 1, fra gatene i −62 m til like under
  gulvet, uten tak: det ville dekket bunnen av bassengene), `createFlightCity` med egen dis (`haze`: `CITY_OWN_HAZE`, exp²
  fra kameraet; rommets tåke ville slukt byen) og en himmelkuppel (`createSkyDome(level, theme, { haze, gain })`) inne i
  gruppen `groundFar`. Lyset ganges med `1.15 / theme.exposure`, så byen ser lik ut fra et mørkt og et lyst tema. Glasset:
  `cityGlassMaterial` (svakt speilende, mer om natta). Etasjene over: bare etasje 0 bygger byen (`view3d/storeys.js`).
- **Landskapet** (`meadow`, `lot`: `CITY_AROUND.OUTSIDE`; de sjeldne landskapene er egne verdener): byen står som en ring
  `RING` (130) m utenfor kanten, uten tårn, med bunnen nede i åsene (`RING_GROUND`), ruvende over dem. Disen er tynnere
  (`RING_HAZE`) og følger fargen til scenens tåke (`haze.follow`), så åsene og byen forsvinner i den samme disen. Ingen egen
  himmel (landskapet har sin), og husene beholder den tegnede utsikten i vinduene. Åsene utenfor går over i en ås foran byen
  (`BRINK` i `world/outdoor-ground.js`: kammen rundt 100 m ut, bratt ned under gatene bak), så man ser tårnene over kammen og
  aldri foten av dem i gresset.
- **Terrassene** (`gen/terraces.js`, `TERRACE`): i `generateLevel` med `vary`, etter vinduene. En strekning av ytterveggen i
  nord eller sør (aldri øst/vest: gangene i Noclip) med `DEPTH` rader vanlig gulv innenfor blir terrasse: rutene får `ceilings =
  OPEN` (under åpen himmel, `core/sky-cells.js skyCell`), fliser og ingen lys; raden innenfor blir vegg med vinduer og en åpning
  (`terraceDoor`), og sidene vegg der det var gulv. `tryChange` angrer om noe man nådde blir borte. Ute ved kanten:
  `railSides` gir vern mot kanten av kartet, veggene står opp til `openRoof` (det høyeste taket under tak), og dagslyset er
  byens (`flightDaylight`). Tårnet under rommet har ikke tak, så terrassen står rett på det.
- **Gatene** (`world/city-streets.js`, ren; brutalistisk og tom: ingen biler, ingen folk, lyktene slukket, bare et vindu her
  og der tent – `CITY_DUSK.lit`): kjørebane (`STREET.ROAD`) og fortau (`WALK`) i rutenettet av tomter, og `cityLayout`
  krymper tomtene så byggene alltid står bak fortauet (`CORRIDOR`). Kjørebanen, kantsteinen, midtlinjen, overgangene og
  hellene (fortau og plasser, med litt slitt gress) males i `cityGround` (`world/basement-city-surfaces.js`) med de samme
  målene; bakkeflaten forskyves med `streetShift` (origin modulo `shiftPeriod`, så flyttallene holder). `streetProps` gir
  firkantede lyktestolper av betong med et flatt hode ut over kjørebanen og trær i betongkasser, nær nivået (`POST_REACH`,
  `TREE_REACH`), aldri i et bygg eller der nivået står (`clear`), og likt i to Noclip-områder (mønsteret ligger i den store
  byen). Geometrien er en del av byens flate (`world/city-street-mesh.js`, nøkkel `PROP.KIND`), så den får byens sol, skygger
  og dis; utseendet `world/city-street-glsl.js`. Første etasje er trukket inn bak søyler under en tung bjelke, med mørkt glass
  (`cityRecess`; `cityStreet` er høyden over gatene, bare satt i byen).
- **Noclip** (`view3d/zone-city.js`): områdene står i den samme byen, på rad slik de henger sammen (`placeInCity`:
  `zoneOffset` fra naboen; det første området i origo), med `origin` til `cityLayout`, så kvartalene ligger fast i byen og er
  de samme på begge sider av skjøten. Naboene får hvert sitt tårn og ingen hus (`near`), og kles inn som et bygg opp til
  `zoneRoof` (`clad`: fra kanten til skjøten, siden mot rommet åpen, `box.open`) – veggene i et nivå tegnes bare innenfra, så
  ellers så man inn i naboen fra vinduene. Nivåene hentes to områder fram (`view3d/zones.js`), og kommer en nabo likevel etter
  at byen er bygget, bygges den på nytt (`refreshCities`, `world.setCityAround`, `cityAroundPart` i
  `world/city-around-world.js`). Bare én by tegnes om gangen, med hull for naboene (`view3d/zone-clip.js`) under taket på
  kledningen, bare mellom skjøtene de tegner selv. `zoneRoof` tar med bakkene, saltakene og tingene i et landskap, og den åpne
  siden av kledningen lukkes over taket på rommet (`box.above` → `addBox` i `world/flight-city-mesh.js`).
- **Rommets egen utside** (`world/city-shell.js`, ren, `spec.shell`): fasade langs kanten av kartet og tak over nivået i høyden
  `roofOf + 0,5`. Flatene vender ut og synes aldri innenfra (heller ikke gjennom vinduene); ingen tak over terrassene og ingen
  fasade foran dem eller der gangen går ut av kartet. Uten den så man fra et vindu langs fasaden inn i rommene bak ytterveggen.
  Vinduene mot en terrasse (`through`) får lysningen gjennom hele veggen og glasset sett utenfra (`world/windows.js`).
- **Kontroll**: `test/city-around.test.js`, `test/city-streets.test.js`; `node scripts/check-city-around.mjs [--hardware]` (et generert nivå per tema og
  engen, med og uten byen, tid per bilde; bilder `node_modules/.cache/city-around-*.png`); `node scripts/check-noclip-city.mjs
  [--hardware] [nivå]` (testturen, plassen i byen for naboene, over skjøten; bilder `noclip-city-*.png`).

## Betongbyen i horisonten

På flyplassen står byen bak rullebanen i stedet for rundt rommet: et omriss i den tegnede utsikten, ikke for langt borte.
Rom uten den ekte byen rundt (`level.city = false`) kan få det samme med `level.skyline`.

- **Når**: utsiktens `skyline` (bare `airport`: `{ dist: 1100, clarity: 1.2 }`) eller rommets `level.skyline`
  (`{ dist, clarity, side, seed, dir, turn }`; `false` slår den av). `world/skyline.js skylineFor` slår sammen de to.
  Ikke i byutsiktene (`basement`, `concrete`, `skybridge`), som allerede er byen. Mot byen står bare den første raden av
  temaets bygg (radene bak dekker ellers hele horisonten): hele bygg i rad 2–3 med midten i byens retninger tas bort, så
  det blir et åpent landskap mellom vinduet og byen, og ingen kant. Byggene i første rad står fortsatt i veien fra noen
  vinduer – fra andre ser man byen i glipene og over takene.
- **Hvor**: i en fast retning i verden (`dir`), ikke i hvert vindu: uten `dir` ut fra veggen med flest vinduer
  (`windowSide`), dreid høyst `SKYLINE.TURN` til siden. Vinduene den andre veien viser den ikke.
- **Omrisset** (`skylineProfile`, ren): fra `cityLayout` for flyturen, sett `dist` m unna fra siden `side`. Per retning
  (1024 binner) en stabel av synlige skiver (topp i vinkel, avstand, et tall til fasaden), nærmeste først; tynne ting
  smalere enn en bin (mastene) faller bort, men de røde varsellysene på dem står (32, de høyeste som ses).
  Under ~1,1 km fyller byen hele utsikten.
- **Variasjon** (`seed`, fra rommet om ikke gitt): hver tomt kan bli inntil 14 % høyere/lavere eller mangle (6 %),
  og man ser byen fra en annen side. Muren står alltid likt, så den er kjennemerket: på langs fra øst/vest, én høy
  spiss fra sør/nord.
- **Shaderen** (`world/skyline-glsl.js`, uniformene i `world/skyline-material.js`, koblet i `landscape-shader.js` som
  `surface == 9` og `#if SKYLINE`): retningen fra kameraet i verden slås opp i omrissteksturen (flyttall, nærmeste);
  byen tegnes bare der ingenting i utsikten er nærmere. Egen dis (tettest nede i gatene), tente vinduer etter døgnet
  (`cityDaylight`, som nivåene i byen), og røde lys som blinker (`onBeforeRender` setter tiden). Pikselstørrelsen i
  vinkel regnes fra retningsvektoren, ikke `fwidth(atan(…))`, som eksploderer rett bak byen.
- **Kontroll**: `test/skyline.test.js`; `node scripts/check-skyline.mjs` (flyplassen gjennom døgnet, fra øst, nær, og
  bassenget, sykehuset og lekerommet med `level.city = false`; at byen tegnes og ikke ses fra vinduene som vender bort).
  Bilder: `node_modules/.cache/skyline-*.png`.

## Direct3D-kompatibilitet

Bruk eksplisitte flyttall i GLSL-vektorer: `vec3(0.0, sign(p.y), 0.0)`, ikke
`vec3(0, sign(p.y), 0)`. Blandede heltalls-/flyttallskonstruktører i ulike
komponentrekkefølger utløste `vec3_ctor_int_int: ambiguous function call` i ANGLEs
Direct3D11-oversettelse på Intel-driver 32.0.101.8724. Det var ikke bare en svart
glassflate: konteksten gikk tapt og videre innlasting av simulatoren kunne blokkeres.
Feilen ble gjenskapt mot produksjon; eksplisitte flyttall retter den uten å endre utsikten.

SwiftShader godtok den feilende koden. Kjør derfor også tester med `--hardware`
ved GLSL-endringer. Den hodeløse nettleseren bruker fortsatt egen midlertidig profil.
Produksjonssjekken bekrefter tegnet 2D, linkede shaderprogrammer og levende WebGL-
kontekst for Office/Playroom/Poolrooms; konsollens shaderfeil gir testfeil.
Maskinvarekontrollen skal ikke godta programvarerendering som skjult reserve.

Playrooms sklier bruker vanlig plast: `slideIn` får `caustics: !theme.pit` i
`world/build.js`. Poolrooms beholder den animerte vannfilmen på vannskliene.

## Kontroll

- `npx vitest run test/pool-windows.test.js test/windows.test.js test/window-generation.test.js`:
  fire veggretninger, glassbredde/høyde, ingen fremspring/stolper, oppdeling ved
  endrede høyder/fjerning, lagring, sparsom generering og brede solflekker.
- `node scripts/check-windows.mjs`: ekte materialer i Chrome/SwiftShader, Poolrooms,
  Playroom dag/gyllen time/natt og tørr/våt sklie. En midlertidig prøveshader leser
  faktisk treffavstand og treffpunkt fra GPU for å verifisere dybde og kameraforflytning.
  Bilder: `node_modules/.cache/window-*.png`. Dette måler ikke fysisk GPU-bildefrekvens.
- `npx vitest run test/window-views.test.js`: valg/fravalg av profil, avstand til bygg,
  ulike omgivelser og sammenhengende plassering ved bytte mellom dag og natt.
- `node scripts/check-window-views.mjs`: alle profiler ved fire tider på døgnet, fire
  veggretninger, GPU-målt avstand/parallakse og åtte direkte GPU-prøver av skråtak,
  runde former og parallelle stråler. Valgfritt temafilter, f.eks. `pool office`.
  Bilder: `node_modules/.cache/view-*.png`; utsnitt av Poolrooms-forslaget:
  `node_modules/.cache/poolrooms-window-proposal.png`.
- `npm test` og `npm run test:browser` (inkluderer produksjonsbygg).
- `npm run test:browser -- --hardware` og `node scripts/check-window-views.mjs --hardware`:
  produksjonsflyter og alle utsiktsprofiler med maskinens faktiske grafikkdriver.
  Verifisert på Intel Graphics/ANGLE Direct3D11; dette dekker ikke alle GPU-er/nettlesere.
