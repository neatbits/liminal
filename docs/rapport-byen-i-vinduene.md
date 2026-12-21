# Rapport: nabonivåer og en flimrende vegg sett fra vinduene i Noclip

Gjelder upublisert arbeid på grenen `grafikk-vann-noclip-brev` (ingenting er committet). Les `CLAUDE.md` først: faste regler
(filer under 300 linjer, ren logikk testes i Vitest, endringer føres i `CHANGELOG.md` under `[Ukommet]`, ikke commit uten å bli bedt).

## Feilene som fortsatt finnes

Brukeren har spilt programmet etter alle rettingene nedenfor, og ser fortsatt begge feilene:

1. **Nivå 7 og 14:** ser man ut av et vindu og til siden, synes nivået før (naboområdet) – rom og ganger, ikke byen.
2. **Nivå 7:** en vegg står midt i lufta utenfor vinduet og flimrer (z-fighting).

Sannsynligvis gjelder det alle nivåer med byen utenfor, ikke bare 7 og 14. Noclip-nivåene med byen rundt er
3, 7, 8, 11, 12, 14, 18, 19, 20, 27, 29, 36, 41, 46, 49, 59, 61, 63, 82 og 86 (12, 36, 49, 59 og 82 er enger).

Jeg (Claude) har ikke klart å gjenskape feilene på bilder. Jeg vet ikke nøyaktig hvor brukeren sto eller hvilken vei hen så.

## Hvordan det henger sammen

- **Byen.** Betongbyen fra flyturen (`world/flight-city.js` for oppsettet, `world/flight-city-mesh.js` for mesh og shader) står
  utenfor alle vinduer. Rommet er en etasje i et tårn. Spec-en lages i `cityAroundSpec` i `world/city-around.js`, og i Noclip
  per område i `zoneCity` i `view3d/zone-city.js`.
- **Noclip-områdene** står på rad og er klippet ved skjøtene (`view3d/zone-clip.js`, `clipWorld`).
  - Naboen står på `zoneOffset(a, b) = [a.level.w - SEAM.S, a.exit - b.entry]` (`gen/zones.js`).
  - Skjøtene er `seamWest() = SEAM.S / 2` og `seamEast(level) = level.w - SEAM.S / 2` (`gen/zone-corridor.js`).
  - Naboene overlapper altså de siste/første `SEAM.S` kolonnene, og står ofte forskjøvet i z. Nivå 6 står for eksempel på
    `[-106, -12]` i forhold til nivå 7, altså 12 m lenger nord.
- **Bare én by tegnes om gangen** (`cityAround` i `view3d/zone-clip.js`). Det er byen til området man står i, om det har en.
  Byen har hull (`city.setHoles`, discard i shaderen) der naboene står, så husene ikke går gjennom dem.
- **Veggene i et nivå tegnes bare innenfra** (backface culling; `DoubleSide` er forbudt på vegger og tak, se `CLAUDE.md`).
  Sett utenfra er et nivå derfor gjennomsiktig. Det er roten til begge feilene.
- **Kledningen rundt naboene.** Byen bygger en betongkasse rundt hver nabo (`clad` i `cityAroundSpec`,
  `CITY_AROUND.CLAD = 0.3`).
  - Høyden er `zoneRoof(naboens nivå) + CLAD`.
  - I x går den fra naboens ytterkant til skjøten (`cut`).
  - Siden mot rommet man står i, er åpen (`box.open`, så den ikke stenger gangen). Den tegnes bare over taket på rommet
    (`box.above` = `shellTop`, se `addBox` i `world/flight-city-mesh.js`).
- **Skallet rundt rommet selv** (`world/city-shell.js`, nytt): en fasade langs kanten av kartet og et tak i høyden
  `roofOf + 0.5`.
  - Alle flatene vender ut, så de synes aldri innenfra.
  - I Noclip går skallet bare mellom skjøtene (`span` fra `zoneCity`), med en vegg der.
  - Det har ingen flate der gangen går ut av kartet, og ingen foran terrassene.

## Sterkeste mistanke: den åpne siden av kledningen

Den åpne siden av kledningen (`box.open`) er åpen over hele naboens dybde i z, fra bunnen opp til `shellTop`. Rommet man står
i, er bare `h` dypt. Står naboen forskjøvet i z (nivå 6 står 12 m nord for nivå 7), stikker naboen ut forbi rommets nord- eller
sørkant, og der er siden mot oss åpen. Fra et vindu i nordveggen til nivå 7, sett mot vest (venstre), ser man rett inn i nivå 6
fra siden. Det passer med feil 1.

Det passer trolig også med feil 2. Over `shellTop` er den samme siden tegnet (`box.above`), og under er den åpen. Utenfor
rommets z-område henger altså en vegg i lufta, fra taket på rommet og opp til toppen av kledningen. Den står i skjøtens plan
(`x = cut`), der naboens egen geometri er klippet (`zone-clip.js`, `PAST`). Det kan forklare flimringen.

**Foreslått retting:**
- Den åpne siden skal bare være åpen der den møter rommet man står i, helst bare rundt gangen gjennom skjøten
  (`zone.entry`/`zone.exit` + `midRow`, se `gen/zones.js`).
- Ellers skal den være lukket fra bunnen til toppen: del flaten i biter i z i `addBox`, eller legg den åpne delen som et
  eget hull.
- Sjekk samtidig at skallet til rommet (`city-shell.js`) og kledningen ikke har flater i samme plan med samme retning.

## Andre ting å sjekke

- **Dybdekonflikt:** tårnet under naboen (`blocks`: toppen i `y - 0.05`) står 5 cm under naboens gulv.
- **Hull og kledning:** hullet for naboen (`view3d/zone-clip.js`) går nå bare mellom skjøtene naboen tegner selv
  (`x0`/`x1`). Sjekk at det aldri fjerner kledningens egne flater, og at skallet ikke fjernes ved skjøten.
- **Nivåer uten by:** står man i et nivå uten byen (for eksempel 6), tegnes byen til en nabo med hull for nivået man står i.
  Sjekk hvordan det ser ut fra vinduene der.

## Slik gjenskaper og sjekker man

- **I programmet:** `npm run desktop` bygger og åpner. Ctrl+G på Noclip-siden, eller `app/#noclip=7`, gir en testtur til et
  nivå; PageDown og PageUp bytter nivå.
- **Bilder fra et vindu:** `node scripts/check-noclip-city.mjs --hardware 7`.
  - Miljøvariablene `WIN` (0–1, hvilket vindu), `TURN` (radianer bort fra vinduet), `PITCH`, `SELF=1` (nivået selv utenfra) og
    `NEXT=1` (neste nabo utenfra) styrer bildene.
  - Bildene havner i `node_modules/.cache/noclip-city-*.png`.
- **Hvert nivå utenfra:** `node scripts/check-noclip-shell.mjs --hardware [nivå …]` tar bilder fra fire hjørner høyt over,
  til `node_modules/.cache/noclip-shell-<nivå>-<hjørne>.png`. Den er ny og bare prøvd på nivå 7.
- **Editorrom og terrasser:** `node scripts/check-city-around.mjs --hardware`.
- **Tester:** `npm test`. Ni tester feilet allerede før dette arbeidet (galleries, layouts hotel lobby, letters, mezzanine,
  noclip-collectibles, noclip-kinetic-place, noclip-variety-more, noclip-variety, shift); de gjelder ikke byen. Byens tester:
  `test/city-around.test.js`, `test/city-shell.test.js`, `test/city-streets.test.js`, `test/terraces.test.js`,
  `test/meadow-cover.test.js`, `test/flight.test.js`.
- **Nettlesersjekk:** `npm run test:browser`, i tillegg `--hardware` ved endringer i GLSL. I PowerShell: `npm.cmd`. Vitest
  kjøres fra PowerShell i `C:\appl\liminal`.

## Det som allerede er gjort (rør ikke uten grunn)

- **Kledning rundt naboene:**
  - `clad` i `world/city-around.js` og `view3d/zone-city.js`.
  - `zoneRoof` tar med bakker, saltak og gjenstander i et landskap.
  - Byen bygges på nytt når en nabo kommer til (`refreshCities`), og nivåene hentes to områder fram (`view3d/zones.js`).
- **Rommets eget skall:** `world/city-shell.js`, med `span` mellom skjøtene. Kledningen lukkes over taket på rommet
  (`box.above`).
- **Hullet i byen** gjelder bare den delen naboen tegner selv (`view3d/zone-clip.js`).
- **Vinduer mot en terrasse** (`through` i `core/windows.js`) har lysningen gjennom hele veggen (`world/windows.js`,
  `world/surfaces.js`).
- **Engen** har en ås foran byen (`BRINK` i `world/outdoor-ground.js`).
- **Utforming av byen:** gatene og en brutalistisk, tom by (`world/city-streets.js`, `city-street-mesh.js`,
  `city-street-glsl.js`). Brukeren vil ha byen brutalistisk og tom: ingen biler, ingen folk, slukkede gatelys og bare et
  vindu her og der tent.
