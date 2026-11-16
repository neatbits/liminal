# De sjeldne nivåene

Påskeegg, som betongsalene: står ikke i endringsloggene. Hvert har et skjult tema (`hidden`, `core/themes-rare.js`) og sin egen
generator i `gen/`. Katalogen er `RARE_LEVELS` i `gen/rare-levels.js`.

| Nivå | Tema | Generator | Det spesielle |
| --- | --- | --- | --- |
| The Dunes | `dunes` (utendørs) | `gen/dunes.js` | Lange, myke dyner (formet med `gen/terrain-shape.js`, som landskapet), ingen gjerde (`fence: false`), ikke gress. Utgangene er dører i den usynlige kanten; to dører med en vegg på hver side står midt i sanden og fører ingen steder. |
| The Cistern | `cistern` | `gen/cistern.js` | Ankeldypt vann (`CISTERN_DEPTH`), runde søyler som står i vannet (`ROUND_PILLARS` i `core/pillar-water.js`, som Poolrooms), få gitre i taket, lang etterklang. |
| The Stairwell | `stairwell` | `gen/stairwell.js` | Fem etasjer rundt en kjerne, trappene i sikksakk. `room.wrap = { top: 3, to: 1 }`: opp til etasje 3 kommer man inn i etasje 1 (`view3d/storeys.js follow`). Etasje 1 og 3 er bygget likt (begge har en partallsetasje over og under, derfor den femte), og bare naboetasjene vises, så man går oppover for alltid – ned er det to trapper. `sealed` på etasjene over: dørene til ingensteds er låst (`view3d/walkmode.js`). Ingen kassetter i etasjene man aldri kommer inn i (`view3d/tape-placing.js`). |
| The Skybridge | `skybridge` | `gen/skybridge.js` | En glassgang på 100 m mellom to lobbyer, over byen i skumringen (`core/window-views.js skybridge`). `level.endless` gir den uendelige gangen (`world/anomalies.js`) to–tre runder uansett stemning. Flyttingen er 48 m (`loopRepeats`), og byen gjentar seg like langt (`period`: hashene i `world/basement-city.js` går på `cityKey`), så ingenting hopper. |
| The Empty Lot | `lot` (utendørs) | `gen/empty-lot.js` | En flat asfaltplass i skumringen (`level.sky = 'dusk'`). Rader med oppmalte felt rygg mot rygg (`stallrow`, `o.v` = antall felt), høye lykter på ryggen (`lotlamp`: lyset sitter i hodet, `glowAt`, og kort rekkevidde i temaet gir en lyskjegle under hver), en bil eller to i feltene (`off` midt i feltet) og en lav butikk i nord: et hus med nesten flatt tak (`roofPitch` i temaet, `core/houses.js`), lavt tak inne (`ceilings`), reoler og disk, og et opplyst vindu som gjenstand utenfor hvert vindu (`litwindow`, det ekte vinduet vender inn). |
| The Whiteout | `whiteout` (utendørs) | `gen/whiteout.js` | Slake snødrev under en helt hvit himmel (`level.sky = 'overcast'`, `white` i `world/sky-dome.js`) i tett tåke: man ser bare den neste av lyktene (`snowlamp`, tent gatelykt, hver `LAMP_GAP` m langs en slak bue), og et busskur (`busshelter`, rutetabellen lyser) der de slutter. |
| The Atrium | `atrium` | `gen/atrium.js` | En hage under glasskuppelen: temaet har `atrium: true` (`hasAtrium` i `core/themes.js`: kuppel, fontener med kant og glassrekkverk, som kjøpesenteret) men egen stein (`atriumStone`, textures/atrium.js) på gulvet, i veggfoten og fontenen, hvitt tak og ikke speilgulv. Balkong rundt (`ATRIUM_DECK`) på søyler langs langsidene, rulletrapper opp i vest og ned i øst, fontene midt i, benker, og hevede plantebed (`BED`, 0,4 m: under `GUARD_DROP`, så kanten ikke får rekkverk) med gress (belegget `FINISH.LAWN`) og steinkant (veggens `wall2`), der trærne står med potten senket ned (`lift` < 0, `SINK`). |

## Når de kommer

- **Utforskingen** (`gen/endless.js`): `RARE_CHANCE` (0,08 til sammen, for de sju) rett under betongsalenes 0,05, i samme trekning, så de andre
  sjansene er som før. Fra Level 2, aldri etter et sjeldent nivå eller betongsalene, bare i stemninger med avvik (ikke Normal), og ikke
  i Lights out (`odds.rare = false`: sikringsskapene trenger vegger). Ikke gjort feil etter stemningen (`kind: 'rare'`).
- **Noclip**: nivå 24 (glassgården), 49 (parkeringsplassen), 67 (cisternen), 71 (glassbroen), 90 (dynene) og 96 (snøfeltet), satt inn med `REPLACE` i `scripts/plan-noclip-levels.mjs`, så
  resten av de hundre nivåene er som før. Brevene der er skrevet om så de nevner stedet. `gen/zone-own.js` bygger dem med `margin`/`edge`
  til gangene. Trapperommet er ikke i Noclip: områdene der har bare én etasje.
  Glassgården og parkeringsplassen står der de to labyrintene i Level 0 var (The Yellow Maze, som nå har `noclip: false`, og
  `maze` er ute av rundgangen i `gen/noclip-levels.js`): de fikk planløsningen fra varianten, så ingen andre nivåer endret seg.
  Snøfeltet står på nivå 96, der et sykehusnivå var: utendørs trenger flate overganger, og plassen måtte være uten spesialrom og
  uten ting fra brevet som henger på en vegg (kvitteringen på 96 ligger under brevet). Utendørs: `daylight.own` i temaet – det bakte
  dagslyset er allerede tiden på døgnet, så himmelens lys ganges ikke inn (`world/build.js setTime`), og lyktene lyser.

## Tester

- `test/rare-levels-more.test.js`: parkeringsplassen, snøfeltet og glassgården, og plassene og brevene i Noclip.
- `test/rare-levels.test.js`: temaene er skjulte, hvor ofte de kommer, og hvert nivå (gåbart, utgangene nås, vann og søyler,
  den uendelige gangen også i Noclip, trapperommets etasjer og låste dører).
- `scripts/check-rare-levels.mjs` (i `npm run test:browser`): hvert nivå tegnes i gåmodus uten shaderfeil; trapperommet gås opp og
  havner i etasje 1 igjen; glassbroen flytter en tilbake og ser lik ut 48 m bak; testturer i Noclip til nivå 24, 49, 67, 71, 96 og 90.
  Skjermbilder: `node_modules/.cache/rare-*.png`.
