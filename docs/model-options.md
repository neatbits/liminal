# Valg i model.json og dørmodellene

Utfyller `docs/models.md` (pipeline, budsjett, lisenser). Valgene brukes av `scripts/models.mjs`.

## Flere valg i model.json (gjenstandene fra Sketchfab, desember 2026)

- `rotate: [x, y, z]` (grader) legger røttene i en dreid node (`scripts/model-rotate.mjs`): for modeller som ligger ned eller står
  på siden (nøkkelen, metalldetektoren, den klassiske døra). Retningen i katalogen (`turn`) gjelder fortsatt etterpå.
- `clip: { min, max }` (kildens enheter, før `rotate`) beholder bare trekantene med midtpunkt i boksen (`scripts/model-trim.mjs`).
  Stakittgjerdet var en lang rekke: én seksjon klippes ut mellom to stolper, så hver ende får en halv stolpe og seksjonene møtes.
  Ståldøra klippes fri for karmen.
  Hjørnene som ikke brukes lenger, fjernes (`compactPrimitive`): ellers regnes målene og midten med dem.
- `squash: [[akse, fra, til, k], …]` (kildens enheter, etter `clip`) trykker det mellom fra og til sammen til k av lengden og
  flytter resten inntil; k = 0 skjærer ut skiven. Lange flater blir kortere i stedet for å forsvinne. Røntgenbåndet er
  rulleseksjonene trykket sammen (fra over 8 m til 3,8 m), T-banevogna er to benkeskiver kortere (6 m) og smalere ved midtgangen
  (3 m, så den passer i overgangen), og understellet under gulvet er trykket flatt.
- `split: { "<navn>": { "clip": …, "squash": …, "nodes": … } }`: flere ting klippet ut av én scene, hver med egne valg (portalen og
  røntgenbåndet fra `airport_security`; lisensen ligger i kildemappen).
- `reshade: true` er for «trekantsuppe» (hver trekant med egne hjørner og normaler; `simplify` gjorde ingenting med gjerdet på
  236 000 trekanter): normaler og uv tas bort før sveisingen, og etter forenklingen får modellen flate normaler igjen. Materialer
  uten fargetekstur mister også metall/ruhet- og normalteksturen (uv-ene de trenger låste forenklingen): T-banevogna gikk fra
  1,3 millioner til 31 000 trekanter (med ventilene fjernet; et unntak fra budsjettet, siden den er et helt interiør man går gjennom).
- `reshade: "uv"`: for skannede modeller uten sveisede hjørner som også har tangenter og ekstra uv-sett (sekken): bare posisjon og
  første uv beholdes på alle delene før sveisingen, og etter forenklingen får modellen glatte normaler (69 000 → 12 000 trekanter).
- `instance: false` når modellen har gjentatte deler (rullene): spillet tegner bare én av hver instans.
- `gray: v` gjør fargeteksturene grå med median `v`, så en farge fra dørtemaet kan ganges inn. Katalogens `tints: ['#rrggbb', …]`
  gir hver gjenstand en farge ganget inn etter `o.v` (eller ruten) – bilene under presenning.
- `art: "tin"`: egen etikett på hermetikkboksen (`scripts/tin-art.mjs`; den gamle hadde et varemerke). `art: "departures"`:
  avgangene på tavla (`scripts/departures-art.mjs`), tre stående skjermer med 16 avganger hver malt inn i kildens tekstur (2048 px,
  så teksten kan leses). Nesten alt er forsinket, og nederst står det som ikke helt stemmer. `art: "lantern"`: egen etikett på gassboksen under
  campinglykta (`scripts/lantern-art.mjs`; den gamle hadde et merkenavn).
- Katalogens `hidden: true` er en usynlig sperre (setene i T-banevogna, der modellens benker står): tegnes ikke, ingen kontaktskygge.

## Dørene

Dørbladene er modeller (`core/door-models.js`, ren): temaets `door.leaf`-tekstur velger modell og farge – stål → `door_metal`,
glatt hvit/krem/finér → `door_standard` (grå, farget), speil hvit/tre → `door_classic`, og landskapet (`door.model: 'exterior'`)
→ `door_exterior`. `door.model: null` beholder det byggede bladet, `door.tint` overstyrer fargen. Skap beholder alltid det byggede.
`world/door-models.js` laster modellen når verdenen er bygget, strekker den til bladets mål (`leafMatrix`: ikke jevn skala, speilet
når håndtaket skal sitte på −x), baker lyset (`bakeLightSliced`) og legger den inn i dørens hengsel i stedet for bladet og
vrideren. Ensidige dører (til ingensteds, sperredørene) er nå også hengslede objekter, men `fixed` (de svinger aldri,
`world/swing-doors.js`). Gjenstanden `walldoor` er karmen; `doorLeaf: [b, h, z]` henter bladet fra temaets dørmodell.

