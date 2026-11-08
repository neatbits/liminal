# Under åpen himmel: landskapet (The Meadow)

Temaer med `outdoor: true` (`core/themes-outdoor.js`) er under åpen himmel. `isOutdoor(level)` (`core/terrain.js`) slår det opp.
Foreløpig er det ett slikt tema, `meadow`.

## I editoren

Alt tegnes med de vanlige verktøyene. Det er ingen nye lag i romformatet, så lagring, deling og angring virker som før.

| Verktøy | Ute |
| --- | --- |
| Floor | Gress. |
| Raise (gulvhøyde) | Åser. Høyden er midt i ruten, og bakken går jevnt mellom rutene. Hold det under 0,3 m per rute, ellers går man ikke opp. |
| Floor finish → Tiles | Grussti, med skrå kanter. |
| Wall + Door | En lukket ring av vegger med minst én dør blir et hus, med tak, tapet, tregulv og saltak. Rom side om side blir ett hus. |
| Window | Vender inn i huset. Utsiden får vinduet som gjenstand (House window). |
| Light | Bare inne i husene. Ute er det ikke noe tak å henge en lampe i, så lampen vises bare i 2D. |
| Object → Outdoors | Picket fence (1 m og 3 m) står på kanten bak ruten (snu den med rotasjonen), og House window henger på husveggen utvendig. Gjerdet langs kanten av feltet kommer av seg selv. |
| Water | Bassengene virker. Vannflaten ligger på 0, så terrenget rundt må ligge der også. |

- **Takhøyden** (rommets `height`) er hvor høye veggene på husene er.
- **Ytterveggen** er usynlig. Bakken fortsetter utenfor, og gjerdet langs kanten viser hvor feltet slutter.
- **I oversikten** er takene, himmelen og bakken utenfor skjult, så man ser inn i husene. I gåmodus er alt med.
- **Etasjer:** New room og Generate gir alltid én etasje. Det finnes ikke noe tak å stable etasjer under.

## Slik virker det

### Terreng (`core/terrain.js`)

- Hvert rutehjørne får snittet av gulvrutene rundt seg, og høyden i et punkt er bilineær mellom hjørnene.
- `groundAt` bruker dette for gulvruter (uten dekke) i utendørs temaer. Det gjelder gåing, kollisjon, gjenstander (`object-pose.js`), flatene og dagslyset.
- `floorAt` er fortsatt rutens egen verdi.
- Rekkverk og loddrette kanter mellom terrengruter er slått av (`core/railings.js`, `cliffs` i `world/surfaces.js`).

### Hus (`core/houses.js`)

- **`outdoorMask`:** fyller fra kanten gjennom alt som ikke er vegg eller dør. Resten er inne.
- **`houses`:** hver sammenhengende del av det som er inne (uten store gårdsplasser over `ROOF.MAX_CELLS`, og uten dører som står alene) blir et rektangel med veggene rundt.
  - Dørene i ytterveggen gjør ikke rektangelet større.
  - Rektangler som rører hverandre, slås sammen.
  - Mønet går langs den lengste siden.
- **`roofTop`** gir takhøyden. Takfoten ligger der veggen er, og utstikket fortsetter ned forbi den.

### Flater

| Fil | Hva den gjør |
| --- | --- |
| `world/outdoor-surfaces.js` (fra `surfaces.js`) | Ingen tak ute. Egne flater inne (`houseFloor`, `houseWall`, `houseCeiling`). Veggene sett utenfra går fra laveste terrenghjørne opp til takfoten. Bare veggen over døra i et hus. Ingen flater mot ytterveggen. |
| `world/terrain-floor.js` | Gress og grus med marching squares på rutenettet mellom midtpunktene, med kanten der stiverdien (`pathValue`: ½ fra ruten, ⅛ fra hver nabo) er ½. En rett sti holder bredden, og trappetrinn blir jevne kurver. Inntil vegger bygges kvarte ruter med skygge. |
| `world/house-roofs.js` | Takflater, underside og vindski (`roof`) og gavltrekanter i kledningen (`gable`). |
| `world/outdoor-ground.js` | Bakken utenfor kartet (`groundFar`), bakt med samme lys. |
| `world/outdoor-fence.js` | Gjerdet langs den usynlige kanten (`fence`), bare flatene som vender inn i feltet. Det er geometri, ikke gjenstander, så landskapet holder seg under `MAX_OBJECTS` (ellers kuttes de siste gjenstandene når rommet lagres). |

### Himmel og lys

- **Himmelen (`world/sky-dome.js`)** er en kuppel rundt kameraet med øvre del av HDRI-panoramaet Kloofendal 48d Partly Cloudy (Greg Zaal, Poly Haven, CC0; `src/assets/sky/`, lisens i mappen).
  - Bildet er senket litt (`SKY.shift`), så trærne og husene i horisonten står over vår bakke.
  - Tåkens farge (temaets `fog`) er valgt så bakken langt ute glir over i trærne i bildet.
  - Ved skjøten i u brukes `textureGrad`, ellers ville mipmappingen tegnet en strek.
- **Dagslyset (`world/daylight.js`)** legges til det bakte lyset i `lighting.js`:
  - himmellys etter hvor mye flaten vender opp;
  - sol fra samme retning som solen i bildet (`sunDirection`), med skygger fra hus, tak, frittstående vegger og åser;
  - styrkene i temaets `daylight`.
  - Inne kommer lyset fra lampene og vinduene.
- **Ingen strømbrudd ute** (`view3d/explore.js`).

### Generatoren (`gen/meadow.js`, `gen/meadow-houses.js`)

Det er et eget løp fra `generateLevel`, uten spesialrom, motiver, krypeganger eller utganger. Rekkefølgen:

1. Stien bukter seg fra vest til øst.
2. Husene plasseres ved stien, med døra mot den.
3. Terrenget lages: myke hauger, flatt ved kanten og i hagene (hagen ligger på den laveste høyden der den er), og aldri brattere enn `TERRAIN_STEP`.
4. Husene bygges med skillevegg, vinduer, lamper og møbler. Det som sperrer veien rundt i huset, tas ut igjen.
5. Grusstien går rett ut fra døra til grinden.
6. Gjerdene settes rundt hagene, i biter på 3 m der det går (de legges rett inn, der ingenting står ennå). Gjerdet langs kanten er en del av landskapet (`world/outdoor-fence.js`).
7. Til slutt kommer ting i hagene og benker langs stien.

### I Noclip (nivå 12, 36, 59 og 82)

`meadowZone` (`gen/zones.js`) lager landskapet med to egenskaper på nivået:

- `edge = SEAM.S`: feltet, stien, husene og gjerdet ligger innenfor gangene.
- `open`: et punkt i feltet som det som er ute, regnes fra. Gangene går helt ut til kanten av kartet.

Slik ser gangene og kantene ut:

- **Skuret:** `shedFront` setter en vegg med en dør (lukket, E åpner) foran hver gang. Gangen blir dermed inne, et lite skur med tak og tapet.
- **Usynlig kant:** kanten utenfor gjerdet er usynlig (`ghostWalls`), unntatt veggene rundt gangene. De usynlige veggene bygger kledningen på utsiden av skuret (`ghostFaces`).
- **Bakken utenfor:** `groundFar` begynner ved gjerdet og ligger litt lavere enn gulvet (`GROUND_Y`). Den klippes ikke ved skjøtene (`noClip`, `world/clip.js`) og vises bare i området man er i (`setOuterGround`).

Ute i feltet ville naboområdene synes utenfra over gjerdet. Derfor skjuler `view3d/zones.js` dem:

- **Ute:** når man står i et landskap, er naboene skjult (`inShed`).
- **I skuret:** naboene vises bare når man er inne i skuret eller rett foran døra, og da klippet til tverrsnittet av gangen. Hvert område har fem klippeplan: skjøtene og tre til.

Hvilke nivåer som blir landskap, bestemmer `scripts/plan-noclip-levels.mjs`. Det legger landskapet bare der overgangene er flate (ingen `LIFT_RUNS`).

`test/meadow.test.js`, `test/outdoor.test.js` og `test/meadow-noclip.test.js` sjekker dette.
