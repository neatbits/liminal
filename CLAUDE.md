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
- `npm run verify` – samlet helsesjekk (300-linjersgrense, renhet i `core`/`gen`, import-sjekk, `vitest` og `vite build`; `npm run verify:fast` hopper over Vitest)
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


Detaljreferanse for alle delsystemer (romformat, etasjer, objekter, lys, vann, Noclip, Pool Day, utsikter, ytelse): se docs/architecture.md.
