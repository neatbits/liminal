# Arbeidslogg: scenene fra brevene i Noclip

Startet 2026-11-18 (Claude). Brukerens valg: fire steder fra brevene blir egne, liminale nivåer bygget for hånd (som mezzaninen på
nivå 97, men ikke likt den og ikke Level 0), og nivå 14 er det tidlige. Alt er ucommittet til brukeren ber om det (commit = utgivelse,
regel 2 i CLAUDE.md). Loggen oppdateres underveis og slettes (eller flyttes til CHANGELOG/docs) når alt er ferdig.

## Plan

Felles: `FIXED_LAYOUTS` i `gen/noclip-levels.js` peker på scenen; `zoneLevel` (gen/zones.js) bygger den; ingen «Make it wrong» og
ingen galleri (som mezzaninen). Scenegjenstanden er nivåets sperreting (`gen/gate-items.js`): den settes på forhånd med `gateSpot`,
og `placeGate` bruker den i stedet for å lete. Spesialrommene i `SPECIAL_PLAN` for de nivåene tas ut.

1. **Nivå 14, den varme stolen** (brev 14: «An office with every chair pushed in except one. That one was warm.»): et stort,
   helt ordnet kontorlandskap med dagslys, rader av like pulter med stolene skjøvet inn – én er dratt ut og snudd. Sperretingen: stolen.
2. **Nivå 54, skrivemaskinen** (brev 54: «A check-in desk with a typewriter on it … My first letter, word for word. Typed.»):
   innsjekkingshall om natten, en lang rad like skranker, tomme køsperrer, avgangstavler; én gammel pult med en skrivemaskin.
   Sperretingen: skrivemaskinen (arket er brev 1).
3. **Nivå 58, Surveyorens dør** (brev 58: S-3, S-2, «KNOCK IF YOU'RE ELLIS»): et lavt, tomt parkeringshus med søyler, krittet
   S-3 og S-2 på søylene som leder til en vanlig dør i en betongvegg med krittet ved siden av. Sperretingen: døren (man banker).
   **Nivå 59** (brev 59: rommet «exactly the size of a person lying down, carpeted, with a lamp»): i landskapet står Surveyorens
   dør i et bitte lite hus med lampen på. Sperretingen: lampen.
4. **Nivå 63, rommene av biter** (brev 63: «A pool with a school clock. A hotel corridor with a car parked in it.»): en
   hotellgang med dører og en parkert bil, som går over i en bassenghall om natten med en skoleklokke og ting fra andre nivåer.
   Sperretingen: bilen (motoren tikker mens den kjøles).

## Venter (tas siden)

Ting fra brevene som ikke er i verden ennå (brev/nivå → idé):
- 41 utklippstavler på sengene, den siste «ELLIS – waiting» · 48 leselampen med prislapp på en hylle i møbelbutikken
- 8 skoene satt pent inntil veggen · 66 pennen fra butikken («Thank you for shopping with us») ved E-66
- 26 høyttaler i taket som sier «Ellis» ut over vannet · 62 «BOARDING – gate 0» blant DELAYED, tom kø
- 35 pappesker med navnelapper i burene i kjelleren (ferdig 2026-11-21, se arbeidslogg-noclip-spikking.md) · 65 det lille grå rommet med en rist som puster inn
- 10/23/43 lapper fra andre (annen håndskrift), lesbare med E · 33/76 svar med blyant på eldre brev når man leser dem igjen

## Fremdrift

- 2026-11-18: plan skrevet, kartlegging ferdig (mezzaninen, sperren, objektkatalogen).
- **Alle fem scenene ferdig (kode, tester, bilder)**: `gen/noclip-scenes.js` (planløsningene `scene-…`: `checkin` var allerede en
  flyplassplanløsning), `gen/scene-kit.js`, `scene-office.js`, `scene-checkin.js`, `scene-surveyor.js` (58 og 59), `scene-collage.js`.
  `placeGate` bruker `gateSpot`; nye sperreting-tekster (faksen flyttet 14 → 95; «turn the lamp off», siden 77 har «switch off»);
  egen bankelyd `knock` (`audio/gate-sounds.js`). 14 og 58 ut av `SPECIAL_PLAN`; lagunen på 26 (grotten), og 26 mistet tv-rommet
  (ingen spesialrom får plass i lagunen). 63: tåken dempet (`level.fog`) og skoleklokken ×2,6, ellers syntes den ikke over vannet.
  Bildene (`check-noclip-scenes.mjs`, `node_modules/.cache/noclip-scene-*.jpg`) sett og ser riktige ut. `npm test` grønn (1567),
  `npm run test:browser` grønn (med scenesjekken). Ikke prøvd: på ekte GPU (`--hardware`) og i programmet (`desktop:check`).
- **FERDIG 2026-11-18.** Alt er ucommittet. Lista «Venter» over står til neste runde.
- 2026-11-20: rettet nivå 59 – lampen lyste ikke (skjermen var mørk; bare en taklampe lyste opp). Nå `tablelamplit`: lyset inne i
  skjermen og skjermen lyser selv (`glowFrom`, `world/object-glow.js`), ingen taklampe i huset. Sett i bilde innenfra.
