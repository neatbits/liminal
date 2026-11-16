# Arbeidslogg: mer variasjon i Noclip

Startet 2026-11-12 (Claude). Brukeren valgte tre retninger: **hendelser i nivåene**, **nye overganger** og **etasjer i nivåene**.
Loggen oppdateres underveis, så arbeidet kan tas opp igjen om økten stopper. Slettes (eller flyttes til CHANGELOG/docs) når alt er ferdig.

## Utgangspunkt

- `src/gen/arches.js` manglet avsluttende `}` (bygget og `npm run desktop` feilet) – rettet, lik siste commit.
- `src/gen/zones.js` er på 298 linjer: nye ting i gangene må i egen fil (plan: flytte gangbyggingen til `gen/zone-corridor.js`).
- Nivåene er faste; endringer som trekker tall fra nivåets `rand` endrer nivåene. Nye ting bruker eget frø (`levelSeed(depth) + konstant`).

## Plan

### 1. Hendelser i nivåene (status: ferdig)
- Ren plan `gen/noclip-events.js`: hvilket nivå får hvilken hendelse (fast, rundgang, ikke samme to ganger på rad, fra nivå 6).
- Typer: `radio` (gjenstand som spiller fjern musikk via `audio/placed-sources.js`), `brownout` (lyset dupper og stotrer et par
  sekunder når man er et stykke inn; ganges inn i strømmen i `view3d/explore.js`), `echo` (fottrinnene gjentas litt etter, svakere),
  `distant` (én lyd – heisklokke/høyttaler/dør – fra et fast sted når man passerer midten).
- Kjøring: `view3d/noclip-events.js`, oppdateres fra `NoclipRun.update`; frosset på pause, stille ved mute/utgang.

### 2. Nye overganger (status: ferdig)
- Nye typer i `gen/seam-kinds.js`: `wade` (grunt vann i gangen), `strip` (mørkt, nødlys i LED-striper langs gulvet), `panel` (lyspanel i taket).
- Bytt ut noen av duplikatene i `ORDER` (ikke forskyv de andre), rows = 3 så nivåenes tilfeldige tall er uendret.

### 3. Etasjer i nivåene (status: ferdig – gallerier)
- Galleri/mesanin med dekker (`decks`) og trapp opp i store rom på utvalgte nivåer, via trygg endring (`gen/safe-change.js`).

## Fremdrift

- 2026-11-12: plan skrevet, kartlegging ferdig.
- Vitest i Git Bash/`c:` med liten bokstav feiler med «reading 'config'» (to kopier av vitest pga. stavemåten på stasjonen).
  Kjør testene fra `C:\appl\liminal` (PowerShell `Set-Location C:\appl\liminal; npx.cmd vitest run …`).
- Fingeravtrykk av alle 100 områdene: skript i scratchpad (`fp.mjs`); før/etter sammenlignes per lag.
- Gangbyggingen flyttet til `gen/zone-corridor.js` (zones.js eksporterer videre) – fingeravtrykk identisk.
- **Del 2 ferdig (generering)**: `wade`, `strip`, `panel` i `gen/seam-kinds.js` (ORDER-plass 11, 17, 2; farge per runde i `seamSpec`),
  bygget i `dress` i `gen/zone-corridor.js`. Bare de 18 nivåene ved overgang 10, 19, 25, 47, 63, 76, 85, 91, 98 endret, bare
  gangenes lag. Test: `test/seam-kinds-new.test.js` (grønn). Gjenstår: se dem i nettleseren (check-noclip / Ctrl+G), CHANGELOG, docs.
- **Del 1 ferdig (kode og tester)**: `gen/noclip-events.js` (plan: 47 nivåer, distant/radio/brownout/echo etter tur; `placeEvent` i
  makeZone, uten tilfeldige tall – bare gjenstandene i de 12 radionivåene endret), `view3d/noclip-events.js` (via `NoclipThings.events`;
  strømmen ganges inn i `explore.js`, ekko via `walk.onStep` i `walkmode.js`, E slår radioen av/på), radioen: gjenstand `radio`
  (`props-story.js`, katalog i `object-catalog-story.js`, ikon i `ui/object-info.js`), lyd `audio/radio.js` (16 kHz, lages i
  `eerie-worker.js`), lydkilde i `audio/placed-sources.js`/`placed-audio.js`. Test: `test/noclip-events.test.js` (grønn).
- Rettet en eksisterende feil: `Explorer.noclip()` (skikkelsen tar deg) ble skygget av feltet `this.noclip` (Noclip-turen) →
  TypeError i Uncanny utenfor Noclip. Metoden heter nå `noclipAway()`.
- Gjenstår del 1: høre/se i nettleseren (check-noclip), CHANGELOG, docs/game-modes.md.
- **Del 3 ferdig (kode og tester)**: `gen/galleries.js` (`addGallery` fra makeZone etter gangene): galleri (dekke 3 dypt, 2,8–3,4 m)
  langs en lang vegg, trapp langs veggen (fra rute 1), søyler under kanten, høyere tak i en bukt rundt; `tryChange` angrer om noe
  stenges inne. 26 nivåer prøver, 13 får det (pool, backrooms, office, garage, school, airport). Test: `test/galleries.test.js` (grønn).
- Vann-gangen: vann bare vest for døråpningen (brevet i det nye nivået må henge over gulv). Fontener i kjøpesenteret hoppes over i vann
  inntil en dør (`core/fountain-jets.js`). `placed-audio.test.js`: én stemme per lydkildetype (nå fire).
- Nettlesersjekk `scripts/check-noclip-variety.mjs` (registrert i `check-browser.mjs`): grønn alene; bilder av galleri og ganger sett
  og ser riktige ut. Midlertidig `scripts/zz-run-one-check.mjs` (kjører én sjekk mot dist/) – slettes til slutt.
- CHANGELOG (Ukommet), about «Coming next» (utvidet Noclip-punktet), docs/game-modes.md og CLAUDE.md oppdatert.
- `npm test`: 195 filer / 1424 tester grønne. `npm run test:browser`: alle 86 grønne (første kjøring stoppet på
  `check-mixed-floors.mjs:84` «This floor only», som besto alene to ganger: ustabil, ikke knyttet til Noclip). `desktop:check` grønn.
  Midlertidig `zz-run-one-check.mjs` slettet.
- 2026-11-13: `check-mixed-floors.mjs` gjort robust (nytt frø ved «Couldn’t connect», diagnose i feilteksten). Fant ikke feilen
  igjen: 0 av 700 i Node, 0 av 60 i nettleseren; besto 3 av 3 etterpå.
- **FERDIG 2026-11-12.** Alt er uncommitted. Når det committes (= utgivelse, regel 2 i CLAUDE.md), kan denne loggen slettes.
