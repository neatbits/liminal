// Temaet (og varianten) på hvert av de hundre nivåene i Noclip (gen/noclip-levels.js), laget av scripts/plan-noclip-levels.mjs:
// jevnt fordelt, aldri samme tema tett på seg selv, alle variantene, og brevene som beskriver et sted, der de henger. Kjør skriptet
// på nytt i stedet for å endre her (og så scripts/plan-noclip-specials.mjs). Ren data.
// Lagt inn for hånd etterpå: de seks nyere lekeromsvariantene (candy 20, ocean 38, pickup 55, jungle 84, blank 94) og trampolineparkene (glowpark 46, bounce 77) i
// stedet for seks av de 22 Level 0-nivåene. Glassgården (24) og parkeringsplassen (49) står der de to Yellow Maze-nivåene var, og
// snøfeltet (96) der et sykehusnivå var (REPLACE i skriptet). Havet (78) står der et sykehusnivå var (gen/noclip-levels.js SEA_WAS). Biblioteket (21, 30, 93) står der to kontornivåer og et hotellnivå var
// (gen/noclip-levels.js LIBRARY_LEVELS: rundgangen regnes som før), og bokgangen (50) der et kjellernivå var. Kjøpesenteret og skolen fikk varianter senere: én per nivå, lagt inn for hånd. Kjøres skriptet på nytt, må de legges inn igjen (COUNT der er oppdatert).
export const PLAN = [
  'backrooms:classic', 'office:classic', 'supermarket:classic', 'garage:classic', 'playroom:classic', // 1 gult og summende · 3 supermarkedet
  'backrooms:harsh', 'office:cubicles', 'mall:classic', 'arcade:classic', 'subway:classic', // 9 arkadehallen · 10 T-banen
  'pool:classic', 'meadow', 'backrooms:damp', 'office:daylight', 'playroom:tunnels', // 11 det første bassenget
  'hotel:classic', 'backrooms:vast', 'pool:lido', 'mall:golden', 'playroom:candy', // 16 hotellet med bjella · 18 The Lido
  'library', 'garage:sodium', 'hotel:grand', 'atrium', 'airport:classic', // 21 biblioteket · 24 glassgården (gen/atrium.js) · 25 flyplassen
  'pool:grotto', 'playroom:giant', 'cinema', 'school:classic', 'library', // 28 kinosalen (gen/cinema.js) · 29 skolen · 30 biblioteket
  'mall:afterhours', 'hotel:late', 'backrooms:damp', 'subway:transfer', 'basement:classic', // 34 T-banen · 35 kjelleren
  'meadow', 'airport:fog', 'playroom:ocean', 'garage:wet', 'office:gutted',
  'ward:classic', 'concrete', 'school:grey', 'backrooms:dim', 'hotel:amber', // 41 sykehuset · 42 betongsalene (gen/concrete-halls.js)
  'playroom:glowpark', 'pool:cathedral', 'mall:dead', 'lot', 'bookstacks', // 48 møbelbutikken · 49 parkeringsplassen · 50 bokgangen
  'supermarket:wholesale', 'pool:deep', 'ward:sterile', 'airport:redeye', 'playroom:pickup', // 51 supermarkedet · 52 vannet når taket
  'school:exam', 'hotel:empty', 'garage:classic', 'meadow', 'arcade:retro', // 60 arkadehallen
  'conservatory', 'airport:gate0', 'pool:night', 'basement:boiler', 'playroom:neon', // 61 vinterhagen (gen/conservatory.js) · 62 gate 0
  'ward:old', 'cistern', 'mall:neon', 'school:night', 'hotel:night', // 67 cisternen (gen/cistern.js)
  'skybridge', 'playroom:nursery', 'arcade:afterhours', 'pool:steam', 'basement:cold', // 71 glassbroen · 72 barnetegningen · 73 arkadehallen
  'subway:lasttrain', 'playroom:bounce', 'sea', 'garage:sublevel', 'school:old', // 76 T-banen · 78 havet (gen/sea.js)
  'hotel:quiet', 'meadow', 'concrete', 'playroom:jungle', 'office:retro', // 81 hundre brev på gulvet · 83 betongsalene igjen
  'pool:pastel', 'mall:opening', 'basement:low', 'ward:night', 'dunes', // 86 det grunne bassenget · 90 dynene (gen/dunes.js)
  'airport:dawn', 'school:summer', 'library', 'playroom:blank', 'office:night', // 93 biblioteket (magasinet)
  'whiteout', 'backrooms', 'basement:service', 'supermarket:nightstock', 'backrooms:classic', // 96 snøfeltet · 97 mezzaninen · 99 supermarkedet · 100 døren tilbake
];
