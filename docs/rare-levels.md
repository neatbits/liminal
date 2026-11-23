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
| The Whiteout | `whiteout` (utendørs) | `gen/whiteout.js` | Slake snødrev under en helt hvit himmel (`level.sky = 'overcast'`, `white` i `world/sky-dome.js`) i tett tåke: man ser bare den neste av lyktene (`snowlamp`, tent gatelykt, hver `LAMP_GAP` m langs en slak bue), og et busskur (`busshelter`, rutetabellen lyser) der de slutter. Snødekte furuer (`snowpine*`) står spredt i tåken, minst 6 m fra veien og kanten (`PINES`, eget frø fra veien, så resten av feltet og Noclip 96 er som før). |
| The Stacks | `bookstacks` | `gen/book-stacks.js` | En smal gang (3 m) mellom bokhyller som går 14 m opp i disen: hyllene er veggen (`bookWall`, `textures/library.js`), én rekke lysrør midt i taket (sterkt nok til å nå teppet), og en liten bokhall i hver ende. Gangen gjentar seg som glassbroen (`level.endless`, `loopRepeats: [48]`: veggen 2 m, teppet 4 m og lysene 3 m går opp i det). En åpen bok med tomme sider ligger der gangen slutter (`openbook`, `gateSpot`). |
| The Atrium | `atrium` | `gen/atrium.js` | En hage under glasskuppelen: temaet har `atrium: true` (`hasAtrium` i `core/themes.js`: kuppel, fontener med kant og glassrekkverk, som kjøpesenteret) men egen stein (`atriumStone`, textures/atrium.js) på gulvet, i veggfoten og fontenen, hvitt tak og ikke speilgulv. Balkong rundt (`ATRIUM_DECK`) på søyler langs langsidene, rulletrapper opp i vest og ned i øst, fontene midt i, benker, og hevede plantebed (`BED`, 0,4 m: under `GUARD_DROP`, så kanten ikke får rekkverk) med gress (belegget `FINISH.LAWN`) og steinkant (veggens `wall2`), der trærne står med potten senket ned (`lift` < 0, `SINK`). |

| The Crossing | `sea` (utendørs, bare i Noclip) | `gen/sea.js` | Havet, nivå 78 (brev 78: «nothing is humming»). To korte kaier av betong midt på kartet (`SEA.BAND`; gangene inn og ut kommer på dem: `level.seamBand` i `gen/zones.js addSeams`), hav mellom og rundt (6 m dypt), og ingen åser utenfor kartet (`sea` i temaet): vannet går videre til horisonten (`seaRing` i `world/sea.js`, fra skjøtene ut – `seaSpan`, der området klippes – et eget, uklippet vannmesh med samme stoff, `far` i `world/water/water.js`, som synes som `groundFar`). Dønningene er de største (`SWELL.SEA`: 0,7 m, tre ganger så lange og raskere, `uSwellScale` i vannet) og legger seg de siste 6 m inn mot kaiene og bryggene (`seaCalm`, også `aEdge` i vannet og det som flyter). En brygge (`pier`, `sink`: dekket i kaihøyde uansett dybde, `walk`) ut fra hver kai; båten (`boat`) ligger fortøyd ved den vestre (`level.sea.boat`) og vugger (`world/sea-world.js`). E går om bord: inne i styrehuset med hendene på rattet, i tredjeperson (`view3d/sea-boat.js`; kroppen er `view3d/player-body.js`, `bodyYaw` og `atHelm`). Vannet inne i skroget tegnes ikke (`uHull` i `world/water/shader.js`), etter skrogets form i vannlinjen målt fra trekantene i modellen (`waterline` i `world/sea-boat.js`), for dørken ligger under bølgetoppene. Kanten der gangene står, er usynlig vegg langs hele kartet: der går ringen (`seaSpan`), og den regnes som hav for bølgene (`seaWater`). Ringen og bunnen under den følger med fra bakgrunnstråden (`packMeshes`). Den som svømmer, kommer ikke gjennom bryggen (`SWIM_BODY` i `core/object-walk.js`), W/S gass, A/D ror, musa og hjulet for kameraet. Skroget støter i kaien (`world/sea-boat.js steerSea`), stamper og ruller etter vannet (`floatSea`), og E der kai eller brygge er inntil, går i land. Nord for overfarten står et fyr på en holme (`lighthouse`, `SEA.LIGHTHOUSE`; lyset går rundt, `world/lighthouse.js`); holmen er land for bølgene og båten. Over havnen står en høy mast (`lotlamp`) med et lys uten tåke (`BEACON`) – det man ser over vannet. Bildet fra 50 henger nå på 79. |

## Når de kommer

- **Utforskingen** (`gen/endless.js`): `RARE_CHANCE` (0,08 til sammen, for de sju) rett under betongsalenes 0,05, i samme trekning, så de andre
  sjansene er som før. Fra Level 2, aldri etter et sjeldent nivå eller betongsalene, bare i stemninger med avvik (ikke Normal), og ikke
  i Lights out (`odds.rare = false`: sikringsskapene trenger vegger). Ikke gjort feil etter stemningen (`kind: 'rare'`).
- **Noclip**: nivå 24 (glassgården), 49 (parkeringsplassen), 67 (cisternen), 71 (glassbroen), 90 (dynene) og 96 (snøfeltet), satt inn med `REPLACE` i `scripts/plan-noclip-levels.mjs`, så
  resten av de hundre nivåene er som før. Bokgangen står på 50 (brev 50: «I keep finding blank sheets»; boka er tingen, «read the
  open page»), der et kjellernivå var: rundgangen regnes med kjelleren (`STACKS_WAS` i `gen/noclip-levels.js`), spesialrommet med
  lavt tak står fortsatt på 88, og bildet som tas der, henger på 79 (før 78, der havet er nå). TV-en som slo seg over til kameraet på 50, er borte (nå bare 92). Brevene der er skrevet om så de nevner stedet. `gen/zone-own.js` bygger dem med `margin`/`edge`
  til gangene. Trapperommet er ikke i Noclip: områdene der har bare én etasje.
  Glassgården og parkeringsplassen står der de to labyrintene i Level 0 var (The Yellow Maze, som nå har `noclip: false`, og
  `maze` er ute av rundgangen i `gen/noclip-levels.js`): de fikk planløsningen fra varianten, så ingen andre nivåer endret seg.
  Snøfeltet står på nivå 96, der et sykehusnivå var: utendørs trenger flate overganger, og plassen måtte være uten spesialrom og
  uten ting fra brevet som henger på en vegg (kvitteringen på 96 ligger under brevet). Utendørs: `daylight.own` i temaet – det bakte
  dagslyset er allerede tiden på døgnet, så himmelens lys ganges ikke inn (`world/build.js setTime`), og lyktene lyser.

## Tester

- `test/sea.test.js`: havet (kaiene, bryggen i kaihøyde, gangene på kaiene, nivå 78), bølgene (samme formel lengre, roligere inn mot land,
  ringen utenfor kartet) og båten (gass og ror, støt i kaien, stamping og rulling, i land ved bryggen).
- `test/rare-levels-more.test.js`: parkeringsplassen, snøfeltet og glassgården, og plassene og brevene i Noclip.
- `test/rare-levels.test.js`: temaene er skjulte, hvor ofte de kommer, og hvert nivå (gåbart, utgangene nås, vann og søyler,
  den uendelige gangen også i Noclip, trapperommets etasjer og låste dører).
- `scripts/check-rare-levels.mjs` (i `npm run test:browser`): hvert nivå tegnes i gåmodus uten shaderfeil; trapperommet gås opp og
  havner i etasje 1 igjen; glassbroen flytter en tilbake og ser lik ut 48 m bak; testturer i Noclip til nivå 24, 49, 67, 71, 96 og 90, og til havet (78) med båten et stykke ut.
  Skjermbilder: `node_modules/.cache/rare-*.png`.
