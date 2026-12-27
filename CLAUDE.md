# Liminal – prosjektregler

Liminal-simulator i three.js: brukeren tegner rom i en 2D-skisse (rutenett, 1 rute = 1 m),
ser dem synkronisert i en 3D-forhåndsvisning, og kan gå i rommet (`walkFullscreen` i viewer).
Esc pauser; Resume, et klikk eller Esc fortsetter (Esc bare når musa er sluppet – ellers står pausen); bare Exit går tilbake til editoren (til hovedmenyen når spillet ble startet der), så to trykk på Esc aldri avslutter.
Rom kan lagres lokalt, eksporteres og importeres som JSON og deles som en lenke som limes inn i programmet (`#room=...`,
`app/shared-link.js`; gamle `#rom=`-koder og formatnavnet `liminal-rom` leses fortsatt).
Vanlig oppstart viser New room; med et utkast er «Continue “navn”» hovedknappen (ellers «Continue current room»).
Delte rom og eksempler åpnes direkte uten oppstartsdialog.

**Bare programmet**: produktet er PC-programmet (Electron, `desktop/`) på Steam, og det er det eneste stedet simulatoren kjører.
Ingen hensyn til nettlesere, mobil, berøringsskjermer, nettsted eller reklame (ikke tilpass, test eller hold bakoverkompatibilitet
for dem). Nettlesersjekken (hodeløs Chrome) brukes fordi programmet kjører de samme sidene i Chromium.

Sidene (Vite multi-page, i `dist/`): simulatoren `app/index.html` (`src/main.js`), der programmet starter (hovedmenyen), og
`about/index.html` (`src/about.js`, kreditering). `index.html` (`src/landing.js`) er den gamle forsiden fra nettstedet; programmet
viser den ikke (`desktop/files.mjs` sender dit til simulatoren). Ruting med hash i `app/`: `#example=<id>` åpner et eksempel, og `#play`
stemningsvalget og så Level 1 i utforskingen (`view3d/game-mode.js`). Modusen er valgt før siden med stemningen (`startPage`, `ui/game-dialog.js`), og editoren skal ikke vises på veien inn.

## Kommandoer

- `npm run dev` – utviklingsserver (Vite, port 5180)
- `npm test` – kjør alle tester én gang (Vitest)
- `npm run test:watch` – tester i watch-modus
- `npm run test:feedback` – PHP 8+-tester av e-post og spambeskyttelse uten ekte sending.
  Bruk `PHP_PATH` hvis PHP ikke ligger på PATH. Se `docs/feedback.md` for drift og publisering.
- `npm run test:browser` – bygger og tester import, lagring, deling, dialogfokus og pause i
  hodeløs Chrome/Edge. Hele sjekken tar lang tid: underveis `npm run test:browser -- --only graphics,mall` (delsjekkene med
  de navnene, etter grunnsjekkene for oppstart, lagring, deling og pause; `--levels 3,91` bare de bynivåene i Noclip, under et minutt), hele én gang før arbeidet er ferdig. Ved GLSL-endringer: kjør også `npm run test:browser -- --hardware` på ekte GPU; sett `CHROME_PATH` ved behov (Node 22+).
  Bruker en egen, midlertidig profil i `node_modules/.cache/`, uten å berøre vanlige nettleserdata.
- `npm run build` – produksjonsbygg til `dist/`
- `npm run build:web` – setter sammen nettstedet i `dist-web/` (vedlikeholdssiden, `.htaccess`, forhåndsbildet, `api/`) til
  opplasting for hånd. Last aldri opp `dist/` til nettstedet: det er programmet, med hele simulatoren.
- `npm run deploy` – laster opp `dist-web/` (ikke `dist/`) over SFTP (tilkobling i
  `.env.deploy`, se `deploy.example.env`; `--dry-run`, `--purge` sletter simulatoren på serveren men lar `api/` stå, `--env <fil>`)
- `npm run models` – gjør kildemodellene i `3dmodels/<navn>/` (glTF) om til optimaliserte
  `models/<navn>.glb` (bare endrede; `--all` for alle; mappenavn velger bestemte). Forbehandler spec/gloss → metal/rough,
  emissive-teksturer uten fargetekstur, og `model.json` med `drop` (fjern deler), `textureSize` (største tekstur: 1024 som standard, 2048 for store ting man ser nært, 512 for små; aldri mindre bare for filstørrelsen – budsjettet er trekanter og tekstur, ikke kB: `docs/models.md`),
  `simplify` (andel trekanter for tunge modeller; `join` slår sammen biter først), `matte` (fargede materialer uten tekstur, ellers kan de bli mørke), `glow` (materialer som bare lyser får lysfargen som grunnfarge), `colors` (ny grunnfarge per materiale uten tekstur: for mørke modeller), `plain` (materialer som mister fargeteksturen, så `colors` gjelder: andres kunst/plakater), `vertexColors` (farger i hjørnene blir k ensfargede materialer – ellers blir modellen hvit), `pose` (baker én stilling fra en skjelettanimasjon) og `split` (én fil med flere modeller → én .glb
  per modell; lisensen ligger i kildemappen). `disabled` utelater kilder også ved `--all`. Se `docs/models.md`. Sjekk alltid
  størrelse (`scale`) og retning (`turn`) visuelt – modeller fra Sketchfab har ofte rare enheter.
- `npm run desktop` / `desktop:check` / `desktop:dist` – programmet (Electron, `desktop/`): åpne, selvsjekk
  (3D, lagring, font, modeller, tilbakemeldinger) og pakker for Windows/Linux i `release/`. Sidene må
  virke uten nett (ingen eksterne fonter/skript). Steam og detaljer: `docs/desktop.md`.

**Nettstedet** (liminalsimulator.com, neatbits.no/liminal/) har ikke simulatoren, bare tilbakemeldingene programmet sender.
Det er én selvstendig vedlikeholdsside, `web/index.html` (forsidens stil, ingen skript eller filer fra bygget), og
`web/.htaccess`, som sender http:// til https:// og alle andre adresser (`app/`, `about/`, delingslenker) til siden. Unntaket er
`api/feedback.php`, som programmet bruker. `npm run deploy` laster opp bare disse, `public/og-image.jpg` og `public/api/`. Last aldri opp `dist/` dit. `dist/` er programmets sider
(Electron), og bygget bruker fortsatt relativ base (`./`).

## Faste regler

1. **Små filer: tak 300 linjer.** Nærmer en fil seg taket, del den opp etter ansvar
   (der det naturlig skiller lag), ikke bare for å komme under grensen – og ikke press kode sammen
   (énlinjere, tette uttrykk) for å få plass. Gjelder også CSS og tester.
   **Unntak opp til 400** bare når en deling ville gjort koden vanskeligere å følge: én sammenhengende
   shader, en tilstandsmaskin, en stor datatabell eller katalog. En fil over 300 linjer skal begrunne det i toppkommentaren.
2. **Endringslogger skal vedlikeholdes.** Bruker- og arkitekturendringer føres detaljert i
   `CHANGELOG.md` under `[Ukommet]`; ved versjonsbump flyttes de til en datert versjonsseksjon.
   Offentlig «What's new» i `about/index.html#changelog` får bare store nyheter og vesentlige
   brukerforbedringer: 3–5 korte engelske punkter per utgave, uten småfikser, refaktorering eller tester.
   **Commit og push er en utgivelse**: bump versjonen (`package.json`/`package-lock.json`), flytt `[Ukommet]` til en datert
   versjonsseksjon, og gjør «What's new» til en datert utgave med tittel og versjon (ingen «Coming next» igjen). Oppdater dato og
   antall utgaver i `scripts/check-browser.mjs` (public changelog). Bare arbeid som ikke er committet, står under «Coming next».
3. **Testing via Vitest.** Ny eller endret logikk i `src/core`, `src/gen` og den rene
   delen av `src/world` skal ha tester i `test/`. Kjør `npm test` før du sier deg ferdig.
4. **Ren logikk holdes fri for DOM og three.js** (`src/core`, `src/gen`,
   `src/world/lighting.js`, `src/world/collision.js`, `src/world/floaters.js`,
   `src/world/ball-layout.js`, `src/world/monster-ai.js`, `src/world/paths.js`,
   `src/world/autopilot.js`, `src/world/windows.js`, `src/view3d/flicker.js`,
   `src/view3d/events.js`, `src/audio/acoustics.js`, `src/audio/director.js`,
   `src/world/softphysics.js`, `src/world/soft-glide.js`, `src/world/anomalies.js`, `src/world/lamp-map.js`,
   `src/world/shifts.js`, `src/world/ripples.js`, `src/world/light-grid.js`, `src/world/wayfinding.js`, `src/world/chunks.js`,
   `src/world/sightline.js`, `src/world/window-ghost.js`, `src/world/edge-shade.js`, `src/world/light-shafts.js`, `src/world/lightmap.js`, `src/world/parking.js`, `src/gen/letters.js`, `src/world/monster-trail.js`, `src/world/flash-hint.js`, `src/world/discover.js`, `src/gen/zone-paths.js`, `src/world/daylight.js`, `src/world/outdoor-surfaces.js`, `src/world/terrain-floor.js`, `src/world/house-roofs.js`, `src/world/outdoor-ground.js`, `src/world/bounce.js`, `src/world/lamp-lobe.js`, `src/world/soft-shadow.js`, `src/world/surface-vary.js`, `src/world/gate-hint.js`, `src/world/chalk-marks.js`, `src/core/chalk-trail.js`, `src/world/duck-loop.js`, `src/world/duck-motion.js`, `src/world/duck-traits.js`, `src/gen/noclip-ambience.js`, `src/core/day-arc.js`, `src/world/swell.js`, `src/world/sea.js`, `src/world/sea-boat.js`, `src/world/follow-breath.js`, `src/core/camp.js`, `src/gen/camp-site.js`, `src/gen/seam-pieces.js`, `src/gen/flight.js`, `src/core/sky-cells.js`, `src/world/microlight.js`, `src/world/flight-city.js`, `src/world/flight-city-roofs.js`, `src/world/flight-space.js`, `src/world/flight-approach.js`, `src/gen/city-kit.js`, `src/gen/city-levels.js`, `src/gen/city-tower.js`, `src/gen/city-gallery.js`, `src/gen/city-bridge.js`, `src/gen/city-penthouse.js`, `src/gen/city-housing.js`, `src/gen/city-model.js`, `src/gen/city-underpass.js`, `src/gen/city-court.js`, `src/gen/city-cooling.js`, `src/gen/city-courtyard.js`, `src/gen/city-cablecar.js`, `src/gen/city-readbridge.js`, `src/gen/city-site.js`, `src/world/flight-city-lathe.js`, `src/world/skyline.js`, `src/world/city-around.js`, `src/world/city-streets.js`, `src/gen/terraces.js`, `src/world/city-shell.js`, `src/world/metro-route.js`, `src/core/hoops.js`, `src/world/flight-city-geometry.js`, `src/world/vertex-bake.js`, `src/world/lightmap-bake.js`, `src/core/arcade/`) slik at den
   kan testes i Node.
5. Brukergrensesnittet er på **engelsk** (all tekst brukeren ser: knapper, menyer,
   dialoger, feilmeldinger, temanavn og eksempler). Kode, identifikatorer og kommentarer
   kan være på norsk eller engelsk, men vær konsekvent innen en fil.
6. **Nye gjenstander møbleres inn i romtypene.** Når en ny modell legges i katalogen
   (`OBJECTS` i `core/objects.js`), skal den også legges inn i `PLANS` i `gen/furnish.js`
   for de temaene der den passer naturlig (f.eks. kontorstol på kontoret, vannkjøler på
   kontor/kjøpesenter, benk i kjøpesenteret), med en tetthet som passer stemningen –
   glissent i de tomme rommene. Gjenstander som hører til et bestemt rom i hotell og kontor, møbleres i `gen/furnish-rooms.js` i stedet. Passer den ingen steder, holdes den utenfor `PLANS`.
   Oppdater testene i `test/furnish.test.js` om nødvendig.

## Videre arbeid og regresjoner

- Les `git status` og relevante filer først. Arbeidsområdet kan inneholde upublisert arbeid
  fra både brukeren, Claude og Codex; bygg videre på dette uten å tilbakestille andre endringer.
- Kjør målrettede tester underveis, deretter `npm test`. Kjør produksjonsbygg og
  `npm run test:browser` ved endringer i lagring, brukerflyt, pause, input eller rendering.
  Nettlesersjekken bygger selv. I Windows PowerShell kan `npm.cmd` brukes hvis `npm.ps1` er blokkert.
- Bekreft hva som er testet og hva som gjenstår. Blokkert WebGL må bevare 2D/lagring (`docs/graphics-recovery.md`). Shaderfeil/konteksttap skal feile nettlesersjekken; bruk flyttall i GLSL-vektorer. Node-tester og SwiftShader sier ikke hva
  bildefrekvensen blir på en fysisk GPU (`--hardware` tegner på den, men måler ikke).
- **Romformat v5**: sonelag er rå byteverdier som to heksadesimale tegn per rute (`00` = standard),
  `storeys` holder etasjene over (v4), og rutetypen `CRAWL` kom i v5 (typen har tre biter: plass til én til). Les fortsatt v1/v2 med ett tegn per rute og v3 uten etasjer. Endre `VERSION` ved inkompatible formatendringer;
  behold gamle innlesere. Test hele lovlige høydeområdet via JSON, delt lenke og lokal lagring
  (`serialize-heights.test.js`, `storage.test.js`), særlig når høydegrenser eller lag endres.
- **Lagring**: suksess krever en faktisk skriving. Manglende/blokkert/full lagring skal gi
  feil; ødelagte romlister skal ikke overskrives automatisk. Nye rom får id etter vellykket lagring.
  `app/draft.js` lagrer ved `pagehide`/skjult fane og varsler ved feil; behold dette ved refaktorering.
- **Historikk**: tomme strøk skal bevare både angre og gjør-om, også ved full stakk.
  Avslutt strøket med `dropIfUnchanged`; sklie-/objektlistene må fortsatt være immutable.
- **Pause**: `WalkSession` styrer input, pointer lock og lyd. Når `walk.paused` er sann,
  stopper simuleringstiden, fysikken og utforskingshendelsene; ventende nivåoverganger fryses
  og avbrytes ved utgang. Gålinjen vises bare på pause. Unntak: Esc som slipper roret på lekebåten pauser ikke (`view3d/boat-escape.js`). Test Resume uten pointer lock.
  Settings på pause: `view3d/pause-settings.js`; i fullskjerm legger `ui/modal.js` dialogen i fullskjermelementet.
- **Lyd**: faktisk volum bestemmes av `enabled`, `playing` og `volume` i `AudioEngine`.
  Innstillingsendringer må aldri starte lyd etter mute, pause eller utgang fra gåmodus. Fotsteg/gummiklosser og lydkontroll: `docs/audio.md`.
- **Dialoger**: hold tastaturfokus i åpen modal og gi fokus tilbake ved lukking.
  **Ytelse**: rom med minst 4096 ruter venter med full 3D-bygging til penselen hviler;
  små rom har løpende forhåndsvisning. Mål før større endringer i lys/geometri eller flytting til worker.

## Arkitektur

**Tilbakemeldinger**: `ui/feedback.js` deler Suggestions-dialogen mellom alle tre sider.
`public/api/feedback.php` sender til hello@liminalsimulator.com via webhotellets PHP `mail()`;
`feedback-lib.php` validerer og begrenser sending. Programmet sender dit (`desktop/files.mjs FEEDBACK`), så `npm run deploy` laster dem opp
også nå nettstedet er stengt, og `web/.htaccess` slipper `api/feedback.php` gjennom.
Test både `npm run test:feedback` og nettlesersjekken ved endringer her. Se `docs/feedback.md`.

```
src/
  core/      romdata (level), serialisering, lagring, historikk, verktøyoperasjoner, temaer
  gen/       prosedyregenerering av rom og ferdige eksempler
  world/     bygger 3D-verden fra et rom: geometri, bakt lys, materialer, armaturer, kollisjon
  textures/  prosedyrelle canvas-teksturer per tema (ingen eksterne bildefiler; unntak: himmelbildet i assets/sky/)
  view3d/    renderer, kamera (oversikt/topp/gå), etterbehandling, input, HUD
  audio/     prosedyrell lyd (lysrørsurr, ventilasjon, fottrinn, romklang som følger rommet,
             bakgrunnslyder over tid: director.js bestemmer når, ambient.js lager lydene;
             musikken: alle mp3-er i music/ via import.meta.glob, music.js spiller dem i loop)
  editor/    2D-skissen: viewport, tegning, input
  ui/        toppmeny, sidepanel, modaler, toasts
  landing.js den gamle forsiden fra nettstedet (vises ikke i programmet)
  styles/    CSS delt per område
```

- **Romformat** (`core/level.js`): alle lag i `LAYERS` (`tiles`, `lights`, `ceilings`,
  `depths`, `floors`, `finish`, `meta`, `decks`, `corners`, `leds`, `panels`) er `Uint8Array(w*h)`, indeks `z*w+x`. Utenfor kartet regnes
  som vegg. Verdensenhet = meter, x = kolonne, z = rad. Nye lag legges i `LAYERS` (da
  følger kopiering, størrelsesendring og angre med) og i `LAYERS` i `serialize.js`.
- **Etasjer** (`core/storeys.js`): rommet er etasje 0, `level.storeys` etasjene over (samme størrelse,
  delt himmel/lysfarge via `storeyLevel`; temaet er per etasje). Stiger: `core/ladders.js` (hull i etasjen over, `view3d/climb.js`). Heiser: `core/elevators.js` (sjakt på 4 × 4 gjennom bygget, i `room.elevators`; `view3d/lifts.js`). Høyden regnes ut så bassenger får plass. Editoren tegner
  i `editor.level` (= etasjen), `editor.room` er hele rommet; angre per etasje eller `'all'`.
  Trapp opp (meta-bit `STAIR_THROUGH`) binder etasjene sammen: `core/stairwells.js` lager etasjene slik de
  bygges og gås i (`walkLevels`, med `seams`); bytte midt på reposet. 3D og gåing: `view3d/storeys.js`
  (eier alle etasjeverdenene; `walk.base` = etasjehøyden). Glasstaket i Mall bare i øverste etasje. Bassenger henger ned
  som kasse i rommet under (`storeyGap`). `room.spawnStorey` = startetasjen. Sklier ned fra etasjen over:
  `slide.drop` (`core/slide-drops.js`). Se `docs/storeys.md`.
- **Skrå og avrundede hjørner** (`core/corners.js`, laget `corners`): en gulvrute med vegg på to sider som
  møtes (innvendig hjørne) eller en veggrute med gulv på to slike sider (utvendig) kan formes; grensen går
  mellom nabohjørnene (rett eller kvart sirkel), og delen mot hjørnet får naboenes type. Bruk alltid
  `cornerShape` (sjekker at formen fortsatt passer) – geometri `world/corners.js`, kollisjon
  (`pushFromPolygon`), lys (`openPoint`), generering `gen/corners.js` (bare med vary). UV og tester: `docs/corners.md`.
- **Soner** (`core/zones.js`): `ceilings`, `depths` og `floors` holder takhøyde,
  bassengdybde og gulvhøyde i desimeter; 0 = rommets `height` / `waterDepth` / 0 m.
  `finish` er belegg (0 = temaets, 1 = fliser) og lagres som tall (`raw`).
- **Dekker** (andre etasje, laget `decks`, desimeter): bare gulv- og søyleruter. Søylen har
  to rom: gulv → `deck − SLAB` og `deck` → tak. `floorAt`/`ceilingAt` gjelder hele søylen;
  bruk `groundAt(level, x, z, y)` og `headAt(…, y)` med høyden man står i for å få riktig
  etasje (gange, kollisjon, vern). Vern på dekker har `y` i `railSides`. Lys i en rute med
  dekke gir én armatur per etasje; platen stenger siktlinjen (`cellHeights().slab`).
  Geometrien ligger i `world/decks.js` (`openSpans` deler vegger og søyler per etasje).
- **Gjenstander** (`core/objects.js`): katalogen `OBJECTS` (id → label, file, size, credit) og
  `level.objects` = [{ id, x, z, rot }], som sklielisten aldri endret på stedet. Posituren
  (`core/object-pose.js`) regnes ut med `poser(level)`, som husker hver gjenstand innenfor ett kall –
  bruk den i løkker over mange gjenstander (stablingen gjør `objectPose` alene kvadratisk). Ny modell:
  legg glTF i `3dmodels/<navn>/`, kjør `npm run models`, og legg en oppføring i `OBJECTS`
  (size = utstrekning i meter etter `scale`, forsiden mot +z – bruk `turn` om modellen vender
  feil), og gi den gruppe og ikon i `ui/object-info.js` (objektvelgeren). Bruk bare CC0/CC-BY-modeller (spillet selges, så ikke NC-lisenser) og før opp kreditering i `credit`;
  Tar man en gjenstand ut av katalogen, legges id-en i `RETIRED` (`core/objects.js`) med det lagrede rom skal få i stedet.
  CC BY krever i tillegg `attribution` (tittel, kilde, skaper, lisens med lenker – About-siden
  viser det); bruk `...ccBy(tittel, skaper, kilde, skaperUrl)` fra `core/object-credit.js` i katalogen. Nye interiører: `object-catalog-interiors.js`, `docs/models.md`. Behold lisensfilen i `3dmodels/<navn>/`. Teksturer med andres varemerker eller kunst (logoer, spillfigurer) males
  om med egen grafikk (som arkademaskinen: `scripts/arcade-art.mjs`), og endringen føres i
  `attribution.changes`. 3D-delen (`world/objects.js`) laster .glb
  asynkront, sentrerer modellen og baker rommets lys per vertex. `surface` (høyde) gjør en
  gjenstand til en flate andre settes oppå; `floats` lar den ligge i vann (`sink`: står fast `sink` m under vannflaten, bryggen), og i gåmodus
  dyttes slike rundt (`world/floaters.js` via `view3d/water-play.js`). Med `build` i stedet for
  `file` bygges gjenstanden av enkle former i `world/props.js` (variant per tema/rute via
  `propKey`); deler med `unlit` lyser av seg selv (skilt, lyskasser).
  `walk` (stupebrettet) gjør en stripe langs gjenstanden til en flate man går på (`core/object-walk.js`:
  `objectGround` for gange/klatring, `walkBlockers` for kollisjon; slike gjenstander snus aldri av
  andre), og `shift` flytter gjenstanden fram fra ruten.
  `pot` (plantene) gjør at bare potten stenger, så man går gjennom bladene (`core/object-pot.js`; mål som andeler av size, målt fra modellen).
  `animate: true` spiller modellens animasjon (`world/animated-objects.js`, lys fra feltet, ikke bakt). `mount: 'ceiling'|'wall'` (+ `lift`) henger gjenstanden under taket eller på veggen bak, `spin`
  får den til å snurre (takvifte). `soft` = lekeklosser: de
  stables på klossene før seg i listen, er ikke faste hindringer, og i gåmodus styres de av
  fysikk (`world/softphysics.js` med cannon-es, lastet dynamisk av `view3d/softplay.js`).
  `loose` gir lette gjenstander fysikk uten stabling: `parts` = bokser, `radius` = kule. Lekeballer:
  se `docs/play-balls.md` for 48-grense, hybridbinger og tester. `throwable` (basketballen): E plukker opp og venstre museknapp kaster (`view3d/ball-carry.js`; kurvene i fysikken: `core/hoops.js`). Spillerkroppen må aldri sove.
  Størrelse: `o.scale` (og `o.legs` for bord man går under) i posituren, flatene, kollisjonen, 3D og romformatet (`core/object-scale.js`;
  kjempemøblene og dukkehuset i `gen/special-rooms-scale.js`).
  Litt vridd: `o.yaw` (radianer i tillegg til rot, bare utseendet; posituren og `core/object-tip.js`).
  Veltede gjenstander: `o.tip` (på ryggen/siden), `o.lift` og `o.off` (`core/object-tip.js`, lagres i rommet);
  `tipFrame` er felles for pose, 3D og fysikk. Stolhauger i Level 0: `gen/chair-piles.js` – prøv nye
  oppsett i fysikken (`chair-piles.test.js`); øverst på en liggende stol er det bare beina.
- **Hovedmenyen** (`app/start-menu.js`): ved oppstart kommer først advarselen om lysfølsomhet (`ui/photosensitivity.js`, mørk, en tast går videre; også under Help og på About-siden). sidene Play/Create er data i `pages`. 3D-bakgrunnen er egen kontekst: `view3d/menu-scene.js` tegner `gen/menu-room.js`, og `app/menu-backdrop.js` holder den i live så lenge en `.start-screen`-side er åpen, hviler viewer (`resting`) og slipper konteksten etterpå. Uten 3D: gul tapet (`start-screen.css`).
- **Opplæringen i editoren** («Your first room»): stegene og sjekkene er rene data i `core/tutorial.js` (sammenlignet med tallene da steget begynte), kortet og markeringen i `ui/tutorial.js`. `App` kaller `tutorial.poke()` ved endring, lagring, verktøyvalg, visning og gåmodus – nye steg må kunne sjekkes derfra. Help → Editor tutorial, Tutorial på Create-siden; tilbys én gang (`settings.tutorial`). Nettlesersjekk: `scripts/check-tutorial.mjs`.
- **Spot the wrong, The Descent og Noclip** (`gen/spot.js`, `gen/descent.js`, `gen/noclip.js` og `view3d/`-filene med samme navn): moduser med egen tilstand i `Explorer` (`runs`; den aktive kan gripe inn i `goDeeper`; Noclip har én sammenhengende verden av områder uten dører: `gen/zones.js`, `view3d/zones.js`, `world/clip.js`), stemning via `quietMood` og rekorder i `loadRuns`. Noclip er hovedspillet (Play i hovedmenyen): hundre faste nivåer, like for alle (`gen/noclip-levels.js`; et feil nivå får nytt frø i `SEEDS`; planløsninger på rundgang, spesialrommene fordelt av `scripts/plan-noclip-specials.mjs`, rolig start), og på nivå 100 en dør rett inn i en forandret, tom butikk (et område, `gen/end-store.js`); `app/#noclip=57` eller Ctrl+G på Noclip-siden er en testtur til et nivå (PageDown/PageUp, lagrer ingenting). Noclip-brevene (`gen/letters.js`, brev n henger ved inngangen til nivå n) har ting i verden (`gen/story.js`, `world/props-story.js`), nivåer bygget for hånd rundt et brev (`gen/noclip-scenes.js`, byggerne i `gen/scene-*.js`, alle med sperre; mezzaninen; levende klokker: `live`, `world/live-clocks.js`) og en slutt (`gen/noclip-ending.js`); prestasjoner i `core/achievements.js`, første tur i `gen/noclip-intro.js`. Oppsummering når man går ut av en tur: `view3d/run-summary.js`. The Descent går ned trapper: man begynner i en trapp fra taket, og utgangene er trappeoppganger ned bak en ståldør (`gen/descent-stairs.js`, `view3d/descent-stairs.js`; nivåene har én etasje). Variasjonen gjennom nivåene: rytme i størrelse og tetthet (`gen/noclip-rhythm.js`), dør-, krype-, vann-, LED- og panelganger mellom nivåene (`gen/seam-kinds.js`, bygget i `gen/zone-corridor.js`), den høye som forsvinner (`view3d/tall-one.js`), telefoner og låste dører (`gen/noclip-things.js`), hendelser (radio, lyset som dupper, ekko, lyd langt borte: `gen/noclip-events.js`, `view3d/noclip-events.js`) og gallerier (`gen/galleries.js`). Se `docs/game-modes.md`.
- **Pool Day** (Play-siden, `app/#poolday`; `gen/pool-day.js`, `view3d/pool-day.js`, en modus i `Explorer.runs`): én svømmehall bygget for hånd i det skjulte temaet `poolday` (`core/themes-poolday.js`). Det øvre bassenget er senket ned i terrassen med egen vannflate (vannet i hallen ligger alltid i `WATER_SURFACE`). Endene: `world/duck-loop.js` (ren: strøm → sklie → strøm → bånd → fall, luke på sklie og bånd), tegnet av `world/ducks.js`; båndet `duckbelt` (`world/props-poolday.js`, alt overhang, linjen `BELT_LINE` = `level.poolDay.belt`). Utsikten: `level.view = 'alpine'` (`world/landscape-alpine.js`, `alpine-shader.js`, panoramaet i `assets/sky/`; furuene som kort: `world/alpine-pines.js`). Dagen: `core/day-arc.js`; dagslyset fra vinduene bakes i blinkegruppen `level.dayGroup` (`world/lighting.js`) og holdes med `flicker.pin`. `level.openEdges` åpner vernet der båndet går over kanten. Kontrollbordet: `view3d/control-desk.js` (skjermene, sikting) og `view3d/pool-controls.js` (bølger, bobler/stråler, strøm, ender, taklys i `level.lampGroup`, lys under vann `setGlow`, snø, klokka, peisen i `level.fireGroup`, lekebåten `view3d/toy-boat.js`); bølgene: `world/swell.js` (dønninger som løfter vannflaten: `uSwell` i vannets vertex-shader, samme formel i JS) – også i alle rom: `level.waves` (Waves i sidepanelet, lagres; `roomSwell`, `Floaters.wave`). Lekebåten kan styres i alle rom: `view3d/rc-boat.js`. Det hallen husker mellom besøkene (klokka, bordet, endene, andesamlingen `core/pool-ducks.js`, øyeblikkene `core/pool-moments.js`, tellerne på tavla `world/pool-board.js`, setningen når man går): `view3d/pool-keep.js` + `core/pool-keep.js` (`runs.poolDay`); det sjeldne (nordlys, stjerneskudd, lykt, damp; om dagen bjørnen, et kort i utsikten tegnet fra modellen: `world/alpine-bear.js`): `core/pool-wonders.js` → `view3d/pool-wonders.js`. Lydene som hører til et sted: `level.soundSpots` (`audio/pool-buffers.js`). Sitte, vedkurven og de gjemte endene: `view3d/pool-rest.js` (`core/pool-fire.js`, `core/pool-hidden.js`); dugg på glasset man tegner i med R: `view3d/pool-fog.js`; livet i utsikten (skiløper, stolheis, røyk m.m.): `world/alpine-life.js`. Andestua bak den låste døren (alle 96 endene): `gen/pool-gallery.js`, `view3d/pool-gallery.js`. F9 i Pool Day: feilsøking som hopper til det sjeldne og lagrer ingenting (`view3d/pool-debug.js`). Endenes personligheter og møtet: `world/duck-traits.js` (ren), `view3d/pool-life.js`; andeløpet: `view3d/pool-race.js`, `core/pool-race.js`; svar i duggen: `core/pool-fog-trail.js`. Noclip 52 (lys under vann, `level.poolGlow`) og 40/85 (fjellutsikten): `gen/noclip-ambience.js`. Se `docs/game-modes.md`.
- **Spesialrom** (`gen/specials.js`, katalog i `gen/special-rooms.js`): omtrent to av tre genererte nivåer får et rom som er noe uventet (oversvømt, klokker, LED, TV-ring …); endringen angres om noe stenges inne. Se `docs/specials.md`.
- **Under åpen himmel** (temaer med `outdoor`, `isOutdoor` i `core/terrain.js`; landskapet `meadow`, `core/themes-outdoor.js`): terreng med jevn bakke mellom rutene (`groundAt`), hus som finnes av seg selv (lukkede vegger med dør, `core/houses.js`) med tak, tapet og saltak, usynlig yttervegg, himmelkuppel fra et CC0-panorama og bakt dagslys med skygger (`world/daylight.js`). Ikke blant nivåene i utforskingen eller etasjene (`ROAM_THEMES`); eget generatorløp (`gen/meadow.js`). I Noclip nivå 12, 36, 59 og 82: gangene er skur med dør, og naboene vises bare inne i skuret (`view3d/zones.js`). Se `docs/outdoor.md`.
- **Biblioteket** (`library`, `core/themes-library.js`, `gen/library.js`, `gen/library-layouts.js`, `gen/furnish-library.js`): saler med hyllerader på tvers av midtgangen (`along` i planen), lesesaler, magasin. Reolene midt i salene er en bygget plassholder (`librarystack`, `world/props-library.js`); modellene i `core/object-catalog-library.js`. Høyst `SHELVING.BUDGET` reoler per nivå (`MAX_OBJECTS`). Noclip 21/30/93 (`LIBRARY_LEVELS` i `gen/noclip-levels.js`: rundgangen regnes med det som sto der).
- **Supermarkedet** (`supermarket`, `gen/supermarket-layouts.js`, `gen/furnish-biomes.js`; Noclip 51 `gen/market-hall.js`, 99 `gen/scene-end.js`): reoler med varer, kjøl, frys, pallreoler og vogner i `core/object-catalog-market.js`, bygget i `world/props-market.js`/`-more.js`; varene og etikettene (ett lerret per avdeling, oppdiktet merke) i `props-market-goods.js`. Håndbygde saler over 4,4 m får `level.hang` fra `gen/craft-kit.js`, ellers blir gulvet svart.
- **Innredningen i de store rommene** (`core/object-catalog-dress.js`, samlet i `world/props-dress.js`): pilastre, bjelker og kanaler legges av `trimHall` (`gen/hall-trim.js`, kall den sist, bjelkene viker for lampene), flyplassen (`props-terminal.js`, 37: `gen/arrivals-hall.js`), klasserommet, sykehuset (`bedside` i `gen/furnish-ward.js`) og neonet i arkaden (`gen/arcade-halls.js`; `glowColors` gir lyset fargen til utgaven `o.v`). `rimLeds` tar veggrutene, ikke gulvet. Rot 0–3 er sør, vest, nord, øst (`FACING`): en ting ved østveggen har rot 1.
- **Utsiktsnivåene i Noclip** (`gen/noclip-overlooks.js`, `overlook-kit.js`, `overlook-scenes-*.js`): man går oppe og ser ned i en sal man ikke når; hver sal er sitt eget sted (stupetårn 47, tomt basseng 52, operasjonssal 53, gymsal 65, samlebånd 66, ballsal 70, minigolf 94). Gjenstandene: `core/object-catalog-halls.js`, bygget i `world/props-halls-a.js`/`-b.js`; bevegelse nede: `o.vista` (`world/vista-motion.js`) og `wheel`. Bilder: `scripts/level-shots.mjs`.
- **Museet, hotellampene og kinosalen** (`core/object-catalog-museum.js`): Noclip 83 (`gen/museum.js`) er betongsalen med tomme sokler, hvalskjelett og en montere med et brev; `wallLamps` (`gen/hotel-dress.js`) setter vegglamper i alle hoteller; `basin` (`gen/craft-kit.js`) gir vannet fontenen må stå i (`put` gir null når noe ikke får plass: sjekk at det kom med). `keepFront`: snus aldri av «Make it wrong».
- **Flyplassterminalen** (`airport`, `core/themes-airport.js`, `gen/airport.js`, `gen/airport-layouts.js`, `gen/furnish-airport.js`, gjenstander i `world/props-airport.js`): oftest natt i vinduene; ingen krypeganger.
- **Planløsninger** (`gen/layouts.js`): hotell, kontor, Poolrooms (åtte: de tre nyeste, `gen/pool-halls.js`, og variantene lido/steam er ikke i Noclip – `noclipLayouts`, `noclip: false`), lekerom, skole, sykehus, parkering, Level 0, kjøpesenter, kjeller og flyplass bygges etter tre til fem planløsninger hver (`LAYOUTS`, med `classic` for de gamle oppsettene unntatt i hotell og kontor), eller to side om side; labyrintene (`maze: true`: trange, svingete ganger) er nesten borte – sjeldne (`MAZE`) og ikke i Noclip (`withoutMazes`); tester av det gamle kjøpesenteret/kjelleren må be om `layout: 'classic'`; rommene møbleres etter funksjon (`level.plan`, `gen/furnish-rooms.js`, finnes bare under genereringen). `level.look` gir egen tapet og teppefarge (`core/looks.js`). Eksemplene bruker `layout: 'gallery'` (de gamle oppsettene). Varianter og personlighet per generert nivå: `gen/variants.js` (data: utseende, lys, takhøyde, tåke, planløsningsvekter, tetthet, størrelse) og `gen/apply-traits.js`; Level 0 er alltid gul. Motiver (søyleskog, lang gang, lave/høye partier, glassvegg, plattform, buer): `gen/motifs.js`, trygt via `gen/safe-change.js` (delt med spesialrommene). Se `docs/layouts.md`.
- **Lommelykt** (`world/flashlight.js`, `view3d/flashlight.js`, F): sitter ved øyet, så den trenger ingen skygger. Nye shadere for flater må legge inn `flashlight(vWorld)` utenom `uBoost`, ellers er de svarte under strømbrudd; `withFlash` for enkle materialer. Se `docs/flashlight.md`.
- **Krypeganger** (`TILE.CRAWL`, `core/crawl.js`, `gen/crawlways.js`): tak 0,9 m, aldri lys. C i gåmodus; `moveCircle` tar kroppshøyden. Generatoren bygger en massiv blokk rundt gangen, gangen kommer alltid ut på andre siden (ingen blindganger), og den stenger aldri noe man når uten å krype; skikkelsen stopper ved åpningen og gir opp. Se `docs/crawlways.md`.
- **Rekkverk** (`core/railings.js`): reglene for hvilke kanter som får vern/håndlist brukes
  både av geometrien (`world/railings.js`) og kollisjonen – endre dem bare der. Rørene: `world/tubes.js` (glatte normaler via
  `MeshData.smooth()`), gjenskinnet: `world/shine.js` (temaets `railing.finish`); byggede gjenstander: `finish` i `parts`.
- **Vannsklier** (`core/slides.js`): `level.slides` er en liste med objekter
  `{ points: [[x, z], …], tube, wave }` oppå rutenettet (wave: den brede, rette bølgesklien, `WAVE`, `world/slide-wave.js`). Listen og objektene endres aldri på
  stedet – lag en ny liste (angre sammenligner med `===`, og banene bufres per objekt).
  `slidePath` gir den glattede banen for 3D (`world/slides.js`, `slide-shell.js`), kollisjon, 2D og
  skliingen (`view3d/rider.js`). Innløp, platåklaring og hel røråpning: `docs/slides.md`; behold samme bane for alle.
- **Utforsking** (`view3d/explore.js`): VHS-kassetter (`gen/tapes.js`, `view3d/tapes.js`),
  strømbrudd (`view3d/events.js`, demper via `world.setPower`) og uendelige nivåer: en dør
  til ingensteds i gåmodus kaller `walk.onExit` → `gen/endless.js` lager neste nivå, som
  vises med `viewer.setLevel(level, { explorer: true })` – men ikke fra et eget rom: der fører dørene til ingensteds ingen steder og det
  er ingen kassetter (`homeWalk`, og editoren lager rom uten utganger: `closeExits` i `gen/exits.js`); rommet fra editoren (`home`) settes
  tilbake når man går ut. `generateLevel` legger inn utganger (`gen/exits.js`), også i
  ytterkanten – kanten er da vegg eller en lukket dør til ingensteds – og gjenstander etter
  temaet (`gen/furnish.js`, `PLANS`). Begge har eget frø, så romoppsettet er uendret.
  Størrelsen på nye nivåer følger `settings.levelSize` (`gen/sizes.js`: grunnstørrelse per tema × skala, varierer per nivå med `variedDims`).
  Nye nivåer får 1–3 etasjer, oftest med hvert sitt tema, med trapp eller stige etter høyden (`gen/mixed-floors.js`, `docs/storeys.md`): alle etasjene skal kunne nås. New room og Generate/Random velger antall etasjer (`gen/new-building.js`).
  Takhøyde og bassengdybder varieres (`gen/variety.js`, eget frø; `vary: false` for eksemplene),
  og `gen/door-space.js` rydder dører og gjenstander som er i veien for hverandre.
  Lights out (`gen/fuses.js`, `view3d/lights-out.js`): Game mode uten strøm, sikringsskap (E) i stedet for kassetter.
  Kassettjakt (`view3d/tape-hunt.js`): på genererte nivåer er dørene til ingensteds låst til alle
  kassettene er funnet (`exitsLocked`), kassettene summer (`audio/tape-hum.js`), og kassetter legges
  bare der man kan gå (`reachableCells`). Fremgang: `loadProgress`/`saveProgress`.
  Påskeegg: sjeldne betongsaler (`gen/concrete-halls.js`, nivåtype `halls`, skjult tema `concrete` utenfor
  `THEME_IDS`; massive brystninger med `railing.solid`). Skal ikke stå i endringsloggene.
  De andre sjeldne nivåene (skjulte temaer, også på faste plasser i Noclip; heller ikke i endringsloggene): `docs/rare-levels.md`.
  Havet (bare Noclip 78, `gen/sea.js`): vannet går videre forbi kartet (`world/sea.js`), og båten styres i tredjeperson (`world/sea-boat.js`, `view3d/sea-boat.js`).
  Flyturen (bare Noclip 39, `gen/flight.js`): et mikrofly over betongbyen fra vinduene i betongsalene, mellom to saler; byen er ekte geometri utenfor kartet (`world/flight-city.js`), flyet `world/microlight.js` + `view3d/microlight.js` (tredjeperson, V setet), og smeller det, begynner nivået på nytt. Lufta er ruter under åpen himmel (`core/sky-cells.js`). Nivåene man går i samme by (18 i Noclip, bl.a. 3, 22, 33, 40, 44, 75, 91 og 98, `gen/city-levels.js` med én bygger per nivå i `gen/city-*.js`): `level.flight` uten fly gir byen rundt, `fogSky` disen; `flight.drums`/`flight.lathes` gir ekstra kjøletårn og et skall man står inne i (`world/flight-city-lathe.js`), og taubanen på 91 bærer en over (`view3d/cable-car.js`, `walker.carry`). Nivå 3 er T-banen inn til byen (`gen/city-metro.js`): vognen man går inni (R62A-modellen `subway_movable_train`; dørbladene glir: `slideDoors`, `world/object-slides.js`) går fra en stasjon under bakken gjennom mørket til en stasjon ute i byen (`view3d/metro-ride.js`, ruteplanen og gjerdet i vognen: `world/metro-route.js`); begge ritt styres av `view3d/noclip-rides.js`. Se `docs/rare-levels.md`.
  Utendørs tema med `daylight.own` ganger ikke inn himmelens lys (lyktene), `glowAt` gir lys fra et lykthode, `atrium: true` gir
  kjøpesenterets kuppel, fontener og glassrekkverk (`hasAtrium`).
- **Vinduer** (`core/windows.js`): en veggrute med `meta & 1` er et vindu – fortsatt vegg for
  kollisjon, lys og dører. `level.sky` (SKIES) gir himmel, dagslys (lyskilder med egen farge,
  `rgb`) og solflekker (`sunPatch`). Innfelte Poolrooms-glassfelt, temautsikt og landskapsdetaljer (`core/window-views.js`): `docs/windows.md`; sprosser er eksplisitt tilvalg. Byen utenfor: et rom med vinduer i ytterveggen er en etasje i et tårn i betongbyen fra flyturen, ekte geometri bak ekte glass, i alle temaer unntatt flyplassen, butikken og utsikter som er noe annet med vilje (`world/city-around.js`, `world/city-around-world.js`; `level.city = false` slår den av; Noclip: én by for alle områdene, `view3d/zone-city.js`). Gatene (brutalistisk og tom: slukkede betonglykter, trær i kasser, ingen biler): `world/city-streets.js`. Terrasser ut i byen: `gen/terraces.js` (ruter under åpen himmel, `core/sky-cells.js` – merket i taket, ikke bare i flyturen). Flyplassen har byen i horisonten bak rullebanen (`world/skyline.js`, også `level.skyline`). Se `docs/windows.md`.
- **Korridorbygg** (`gen/building.js`): skolen og sykehuset. Korridorene på skolen får belegg
  (`finish`), og temaets `tiles` tegner belegget som skap – samme triks kan brukes for andre
  vegger med eget utseende i deler av et bygg.
- **«Make it wrong»** (`gen/wrong.js`, flere i `gen/wrong-more.js`, felles rutehjelp i `gen/wrong-cells.js`): katalogen `CHANGES` med små endringer (hver returnerer
  `{ what, cells }` eller null), vektet (`WEIGHTS`) og begrenset (`MAX`). Nye endringer skal være
  subtile hver for seg, aldri skumle, og ikke dele rommet i to eller stenge noe inne (`wrong-more.test.js` sjekker hver endring mot det man når fra start).
- **Drømmegange** (`view3d/drift.js` + `world/autopilot.js`): autopiloten bruker
  `world/paths.js` (som monsteret) og går gjennom dører til ingensteds via `walk.onExit`.
- **Romlige avvik** (`world/anomalies.js`, ren logikk): `findLoops` finner rette ganger der
  alle lag og gjenstander ±3 ruter gjentar seg med periode L; `Loops` (i `WalkMode`) flytter
  gåeren `loopShift` (multiplum av L som går opp i teksturene, `textureRepeats`) når den krysser
  midten. Korridornivåer: `gen/corridors.js`. En dør til ingensteds fører alltid til et nytt rom med
  annet tema (`gen/endless.js`) – aldri det samme rommet igjen eller en dør tilbake, i noen stemning.
- **Stemningen** (`gen/moods.js`, `settings.mood`): MOODS styrer tåke/eksponering (viewer
  `_applyLook`), ødelagte lys, mørke deler (`dark`, `gen/darkness.js`) og «Make it wrong» (`moodLevel`, brukt av `view3d/explore.js` på en
  kopi av rommet), avvik (`walk.mood.anomalies`, `nextLevel`-odds), strømbrudd, skumle lyder og
  monsteret. Nye liminale/skumle effekter skal kobles til skalaen her.
- **Hendelser bak ryggen** (`world/shifts.js`, ren logikk): `Shifts` husker dører og lys man har
  passert og velger en endring (`KINDS`: doorWall, lightOut, objectTurn, doorClose) som bare skjer
  bak spilleren (`behind`) og aldri stenger en inne. `view3d/shifts.js` bygger verdenen på nytt fra
  en kopi av `walk.level` (Explorer setter `home`, så editorrommet kommer tilbake). Nye typer: legg
  dem i `KINDS` – subtile, aldri skumle hver for seg.
- **Monsteret** (Uncanny/Nightmare) er den sorte skikkelsen (`docs/figure.md`): `view3d/scary.js` styrer det (`world/monster-ai.js`,
  ren logikk: avstandskart over rutenettet, lukkede dører stenger; lister seg på avstand, raske utfall når det er nær; i Nightmare går det etter sporet, `world/monster-trail.js`; `view3d/monster.js` og `figure-material.js` tegner
  det, uten modellfil) og lydene (`audio/scary.js`). Det jakter når strømmen er borte (`Blackout`), unntatt i Noclip, der det er sky (`beShy`: et sjeldent glimt langt unna, aldri mot en – unntatt med Nightmare valgt: fra nivå 21 jakter det, og tatt = inngangen til nivået, `NOCLIP_NIGHTMARE`, `noclipLook`, `wakeAtWayIn`); stemningens
  `chase` (Nightmare) gir fart/avstand, jakt i mørke deler og «tatt = tilbake til start med
  kassettene spredt» (`view3d/nightmare.js`) i stedet for noclip, og et brøl fra monsteret når
  jakten begynner (`chase.roar`). Stemningens egne skumle lyder: `sounds` (`audio/eerie-night.js`).
- **Leiren i Noclip** (`view3d/noclip-camp.js`; sitte/sove: `view3d/camp-rest.js`; ren: `core/camp.js` for trøttheten (`CAMP.TIRED` = 20 min, F8 hopper et trinn) og `gen/camp-site.js` for plassen (`campSearch`: plassen eller grunnen, `WHY`), gjenstandene og `campLevel`/`packedLevel`; hintet, omrisset og søvn på gulvet: `view3d/camp-spot.js`, `camp-ghost.js`): campingsettet står foran firkanten i lageret (`mayLeave`), leiren lagres i `runs.noclip.camp`, og området bygges på nytt med den (`view3d/zone-replace.js`, `makeZone({ camp })`). Campinglyktas lys: blinkekanalen `level.camp.fire` får egen farge (`uWarm`/`uFireColor`, `world/fire-tint.js` – nye shadere med `uFlick` skal bruke `flickLight`); når den er tent, slukker `world.flickerOverride` alt som lyser i leirrommet (kanalen `camp.dim`: lamper, ting som lyser, paneler, LED – `campOff` i `world/lighting.js`) bare i den verdenen. Sekken henger på kroppen mens man bærer den (`walker.pack`, `view3d/player-body.js`).
- **Overgangene med en scene** (Noclip): `PIECE_AT` i `gen/seam-kinds.js` gir ti faste overganger en scene (heis, T-banevogn, svingdør, kasse, sikkerhetskontroll, fotoautomat, sceneteppe, rulleport, speilgang, kjølerom), og trappene er rulletrapper (`ESCALATOR_RUNS`) eller trapperom med etasjeskilt. `gen/seam-pieces.js` (ren) legger rutene (`pieceTiles`, fra `corridor`) og gjenstandene (`placePieces`) likt i begge områdene, i gangens mål (u langs, v på tvers; kolonne 0 er sperrens, 7 brevets). Katalogen `core/object-catalog-seam.js` (`shell`: ingen kollisjon/skygge), byggerne `world/props-seam-*.js`; det som beveger seg (`o.moves`, `o.anim`) styres i begge områdene av `view3d/seam-pieces.js` og `view3d/seam-lift.js`. Speil: `mirror`/`noSelf` i `world/mirrors.js`.
- **Arkademaskinene** (`arcade2`) kan spilles i alle rom: ett spill per motiv i `core/arcade/` (rene: `start`/`step`/`draw(pen)`), `Cabinet` styrer tittel/spill/slutt, `view3d/arcade-play.js` tar tastene og kameraet, `view3d/arcade-screen.js` er skjermflaten. Se `docs/arcades.md`.
- **Kritt** (hold R i gåmodus og tegn selv): `world/chalk-marks.js` (ren: punktet på veggen, `chalkBoard`/`boardPoint` for flaten) og `view3d/chalk-marks.js` (et lerret per veggflate i `walk.world.group`, så tegningen følger Noclip-områdene; høyst `CHALK.MAX` tavler per verden; prikken i HUD-en: `hud.setChalk`). I Noclip (`view3d/noclip-chalk.js`) må krittbiten i lageret tas først (`chalk.allowed`), og strøkene lagres per nivå i `liminal.chalk.v1` (`core/chalk-trail.js`, ren) og tegnes bleknet neste tur, av og til med et svar under (`replyFor`).
- **Gåmodus** jobber på en kopi av rommet (`cloneLevel` i `WalkMode.setWorld`), så dører
  man åpner med E ikke endrer rommet i editoren. Dører med rom på begge sider bygges som
  egne objekter som dreies om hengslet (`world/swing-doors.js`); lyset er bakt i
  editorstillingen. Beslagene (vridere/knotter, hengsler, sparkeplate) lages i `world/door-hardware.js`;
  temaets dørstil har `handle` ('lever' | 'knob') og `kick`. Bladet er en modell etter temaets `door.leaf` (`core/door-models.js`,
  `world/door-models.js` legger den i hengslet; ensidige dører er hengslede men `fixed`; `door.model`/`door.tint` overstyrer); se `docs/model-options.md`.
- **Høyder** (`core/heights.js`): bruk alltid `ceilingAt` / `floorAt` / `topFloorAt` /
  `groundAt` / `depthAt`, aldri lagene eller `level.height` direkte. Taket holdes minst
  `HEADROOM` (2,1 m) over gulvet. Vannflaten ligger alltid i samme høyde
  (`WATER_SURFACE`), så gulvhøyde gjelder ikke vann.
- **`meta`** tilhører rutetypen og nullstilles av `setTile` når typen endres: dørblad for
  dører og retning for trapper (`STAIR_DIRS`, bit 0–1); rulletrapp = bit 2, nedover = bit 3.
  Bue = bit 4 (`DOOR_ARCH`) på åpninger uten dørblad: `ceilingAt` gir toppen av buen (`ARCH_TOP`), og
  `world/arches.js` (ren) bygger buen i surfaces; Level 0 får dem ved generering (`gen/arches.js`, bare
  med vary). `meta` lagres med maks 31 (`serialize.js`).
  Trappens `floors` er toppen, bunnen kommer fra `stairSpan`. Ramper (`core/ramps.js`, verktøy G) er trapper med bit 3 uten bit 2 (`RAMP`): glatt flate og skrå sider
  (`world/stairs.js`), ingen håndlist på veggen; Level 0 får pukler i ganger og lave hevede flater (`gen/ramps.js`, bare med vary). Manuelt Escalator-verktøy (E, opp/ned), motor, GPU-trinn og Mall-dekorbasseng: `docs/escalators.md`.
- **Lys er bakt per vertex** (`world/lighting.js`) med siktlinje gjennom rutenettet. Skygge i kroker: `world/edge-shade.js` (avstand til kanten, ekstra punktrekke inntil). Fargebehandling per tema/stemning i sluttpasset: `core/grades.js` (Neutral-tonemapping beholdes; AgX bleker Level 0). Struktur: høydekart fra teksturen (`textures/relief.js`, styrke i `RELIEF`), normal og relieff i `world/relief.js`; flateshaderen ligger i `world/surface-shader.js`, med variasjonen fra `world/surface-vary.js` (støyfelt i fire skalaer, brutt gjentakelse i `STOCHASTIC`-teksturene uten fliser/mønster, glans i streifvinkel på tepper); lommelykten med den normalen er `flashlightN`. Slitasje (`grime` i MOODS: bare Uncanny/Nightmare; i Noclip per område etter nivå 25, `noclipGrime` + `world.setGrime`): `world/grime.js`, på `vPos` (ikke vWorld – Noclip flytter områdene). Lysstråler fra vinduer: `world/light-shafts.js` (fra sunPatch). Grafikkvalgene (kantutjevning, anisotropi, av/på for effektene) slås opp i `core/graphics.js`. Lyskart (Lighting detail: Detailed): `world/lightmap.js` (ren: atlas, teksler, koding) og `world/lightmapper.js` (regnes i tidsbudsjettet etter byggingen, byttes inn; `setLightmaps` gjelder alle verdenene). Nye flateshadere med bakt lys må bruke `lit` (ikke `vLight`) så lyskartet virker; `MeshData.ao` må følge med nye attributtlister. Temaets `ambient` følger lampene (`AMBIENT`: fullt der det direkte lyset er minst `REF`, bare `FLOOR` der ingen lampe når), så rom uten lamper er mørke; oversikten legger det tilbake (`world/fill.js`, `withFill` i flateshaderne, `uFill` via `setBoost`), og tåken i gåmodus følger lyset der man står og strømmen (`view3d/fog-light.js`); der
  siktlinjen krysser en rutegrense må den gå under taket og over gulvet i begge ruter, og
  ikke gjennom en lukket dør.
  Armaturene har form (`world/lamp-lobe.js`, etter `fixture.shape`, `fixture.lobe` overstyrer): rett ned gir alle fullt lys, men en
  innfelt panelarmatur lyser nesten ikke opp i taket rundt seg og treffer veggene skrått; plafond og bart lysrør lyser mer til sidene.
  Lyskartene har myke skyggekanter fra armaturens flate (`world/soft-shadow.js`, `spread` på lyset; vertekslyset har én siktlinje).
  Sprettlys fra gulvet (temaets `bounce`, Level 0): en lyskilde i gulvet under hver lampe som bare lyser oppover (`world/bounce.js`; `up`, `tint`, uten armatur).
  Armaturen sitter alltid i taket (`top` = `ceil`). I rom høyere enn `HANG` over gulvet får lyskilden `low`:
  den bakes som en søyle fra taket ned til `HANG`, så gulvet får lys som fra en lampe der nede (ingen hengende lamper).
  LED-striper (`core/leds.js`) og lyspaneler (`core/panels.js`) er fargede lyskilder uten armatur; 2D, 3D
  og bakingen bruker samme `ledFaces`/`panelCells`. Flatene ganges med strømmen (`update(power)`).
  Blinkende lys bakes i egne kanaler (`aFlick`, 4 grupper) som animeres via uniforms.
  Lysfargen (`level.tint` / `settings.light`, `core/tints.js`) bakes ikke: den ganges inn i `vLight`
  via den delte uniformen `uTint` (og armaturene/glansen), regnet ut hver ramme i viewer. Nye shadere
  med bakt lys må gange inn `uTint`.
  Blanke fliser (`gloss` på en flate i temaet) speiler armaturene i shaderen via et kart over
  armaturene (`world/lamp-map.js` → `world/gloss.js`), uten ekstra tegnepass. Poolrooms har dempet glans/glød i temaet; juster lokalt, ikke globalt.
- **Sprang i gulvet** (`world/surfaces.js`): den høyeste ruten eier den loddrette flaten mot
  naboen; vannruter eier bassengkanten opp til 0.
- **3D-oversikten** bruker backface culling som «dukkehus»: tak og nære vegger forsvinner
  når man ser ovenfra/utenfra. Ikke slå på `DoubleSide` på vegger/tak.
- **Vann** (`world/water/`): all vannflate ligger i samme høyde, så én `Reflector`
  (speiling) og én `Refractor` dekker alle bassenger. Absorpsjon bruker synlig geometri fra brytningsdybden (`water/refraction.js`); ringer (`world/ripples.js`, fra
  `view3d/water-play.js`) går til shaderen som `uRipples`; gjenstandsplask: `docs/object-splashes.md`. `settings.waterDetail` gir flere småbølger og full oppløsning. Geometrien ligger i et
  lokalt XY-plan (normal +Z) og roteres -90° om X. Speilingen er av i oversikten (taket
  ville ellers speilet seg). Water: Realistic (`waterRealism`, `world/water/realism.js`: støybølger, brytning etter dybde, kaustikk med fargekanter) er én delt uniform, også i flatematerialene. `waterReflections` slår speiling av/på; `waterWaves` (0–2, standard 1) styrer kun bakgrunnsbølger via `setWaves`; plaskringer vises også ved 0.
- **Grafikkinnstillinger** (`ui/settings-dialog.js`, `core/graphics.js`): `fullscreenAspect`, `renderScale`, `effects`, `antialiasing`, `textureFilter`, `lighting`, `lightShafts`, `surfaceDetail`, `ambientOcclusion`, `colorGrading`, `wear`, `fpsCap`, vann
  (`waterReflections`/`waterDetail`). Størrelse, format og bildefrekvens styres i `view3d/display.js`
  (`resizeView`, `frameDue`); effektnivået i `postfx.setQuality`. Sluttpasset (`view3d/film-shader.js`): eksponering,
  tonekurve (`toneCurve`, `core/tone-curve.js`: samme regning i JS), sRGB, fargebehandling, korn og dithering i ett pass – ikke
  OutputPass. Kontaktskyggen (`ambientOcclusion`): `view3d/ao-pass.js` fra dybdeteksturen i komponistens buffere, ganget inn i sluttpasset (`AO`). Smoothing: TAA: `view3d/taa-pass.js` (postfx forskyver projeksjonen i `begin`/`end`; `core/taa.js`). Grafikkendringer sammenlignes med `scripts/look-shots.mjs` (faste stillinger, `--compare`; vurder på `--hardware`).
- Hodeløs Chrome (SwiftShader) kan bruke 0,5–1,5 s per bilde; vent før skjermbilder.
- **Bakgrunnstråder og kompilering** (Noclip): lysbaking `world/bake-remote.js`, teksturer `textures/remote.js`, byen `world/city-remote.js` – alle svarer null uten Worker, og da regnes det på hovedtråden. Nye ting som synes senere, kompileres på forhånd (`view3d/compile.js`), og tunge GLSL-funksjoner kalles bare ett sted (D3D limer inn hvert kall). Naboene tegnes bare når de synes: `view3d/zone-sight.js`; vannpassene bare der det er vann: `world/water/visible.js`.
- **Ytelse og utseende**: se `docs/performance.md` for målinger, lyscache, renderkontroll og Level 0s renere teksturer (egen himling, ikke den delte).
  Behold tapsfrie lysnøkler og del `poser` mellom modeller. Vinduer/skilt samles per materialgruppe.
  Faste gjenstander tegnes samlet (`world/object-batches.js`): det som flyttes (fysikk, flyter, snurrer) må holdes utenfor. Løse gjenstander og dører tegnes samlet mens de står stille (`world/rest-batches.js`: kall `follow` når noe flyttes); nye ting som beveger seg, må utelukkes i `staysPut` (`core/loose-props.js`). Matriser i ro regnes ikke på nytt (`world/still-matrix.js`).
  Modelldeler slås sammen ved lasting (`object-parts.js`, atlas/palett); gjenstander bakes med `objectSample`, flater med `sample`.
  Editorbygging strupes/debounces, og stoppes helt mens bare 2D vises (`App._show3D`: bygges når 3D vises/man går); three.js har egen cachebar byggpakke (`vite.config.js`).
- **Ballbinger**: `pit: 'balls'` tegner bassengruter som baller (`world/ball-layout.js`, ren logikk).
  `world/balls.js` bruker instansgrupper (`chunks.js`), impostorer lenger unna enn 6 m (`ball-shaders.js`); behold bounds/frigjøring. Løse fysikkballer: `docs/play-balls.md`; måling: `docs/performance.md`.
