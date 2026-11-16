// Temaet (og varianten) på hvert av de hundre nivåene i Noclip (gen/noclip-levels.js), laget av scripts/plan-noclip-levels.mjs:
// jevnt fordelt, aldri samme tema tett på seg selv, alle variantene, og brevene som beskriver et sted, der de henger. Kjør skriptet
// på nytt i stedet for å endre her (og så scripts/plan-noclip-specials.mjs). Ren data.
// Lagt inn for hånd etterpå: de seks nyere lekeromsvariantene (candy 20, ocean 38, pickup 55, jungle 84, blank 94) og trampolineparkene (glowpark 46, bounce 77) i
// stedet for seks av de 22 Level 0-nivåene. Glassgården (24) og parkeringsplassen (49) står der de to Yellow Maze-nivåene var, og
// snøfeltet (96) der et sykehusnivå var (REPLACE i skriptet). Kjøpesenteret og skolen fikk varianter senere: én per nivå, lagt inn for hånd. Kjøres skriptet på nytt, må de legges inn igjen (COUNT der er oppdatert).
export const PLAN = [
  'backrooms:classic', 'office:classic', 'mall:classic', 'garage', 'playroom:classic', // 1 gult og summende, ved butikken
  'backrooms:harsh', 'office:cubicles', 'mall:classic', 'backrooms:classic', 'garage',
  'pool:classic', 'meadow', 'backrooms:damp', 'office:daylight', 'playroom:tunnels', // 11 det første bassenget
  'hotel', 'backrooms:vast', 'pool:lido', 'mall:golden', 'playroom:candy', // 16 hotellet med bjella · 18 The Lido
  'office:retro', 'garage', 'hotel', 'atrium', 'airport', // 24 glassgården (gen/atrium.js) · 25 flyplassen
  'pool:grotto', 'playroom:giant', 'backrooms:harsh', 'school:classic', 'office:night', // 29 skolen
  'mall:afterhours', 'hotel', 'backrooms:damp', 'pool:deep', 'basement', // 35 kjelleren
  'meadow', 'airport', 'playroom:ocean', 'garage', 'office:gutted',
  'ward', 'concrete', 'school:grey', 'backrooms:dim', 'hotel', // 41 sykehuset · 42 betongsalene (gen/concrete-halls.js)
  'playroom:glowpark', 'pool:cathedral', 'mall:dead', 'lot', 'basement', // 48 møbelbutikken i senteret · 49 parkeringsplassen (gen/empty-lot.js)
  'office:classic', 'pool:deep', 'ward', 'airport', 'playroom:pickup', // 52 vannet når taket
  'school:exam', 'hotel', 'garage', 'meadow', 'backrooms:harsh',
  'office:cubicles', 'airport', 'pool:night', 'basement', 'playroom:neon', // 62 gate 0
  'ward', 'cistern', 'mall:neon', 'school:night', 'hotel', // 67 cisternen (gen/cistern.js)
  'skybridge', 'playroom:nursery', 'office:daylight', 'pool:steam', 'basement', // 71 glassbroen (gen/skybridge.js) · 72 barnetegningen · 74 The Steam Baths
  'airport', 'playroom:bounce', 'ward', 'garage', 'school:old',
  'hotel', 'meadow', 'concrete', 'playroom:jungle', 'office:retro', // 81 hundre brev på gulvet (et åpent rom) · 83 betongsalene igjen
  'pool:pastel', 'mall:opening', 'basement', 'ward', 'dunes', // 86 det grunne bassenget · 90 dynene (gen/dunes.js)
  'airport', 'school:summer', 'hotel', 'playroom:blank', 'office:night',
  'whiteout', 'backrooms', 'basement', 'school:classic', 'backrooms:classic', // 96 snøfeltet (gen/whiteout.js) · 97 mezzaninen (gen/mezzanine.js) · 100 døren tilbake
];
