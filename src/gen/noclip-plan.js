// Temaet (og varianten) på hvert av de hundre nivåene i Noclip (gen/noclip-levels.js), laget av scripts/plan-noclip-levels.mjs:
// jevnt fordelt, aldri samme tema tett på seg selv, alle variantene, og brevene som beskriver et sted, der de henger. Kjør skriptet
// på nytt i stedet for å endre her (og så scripts/plan-noclip-specials.mjs). Ren data.
// Lagt inn for hånd etterpå: de nyere lekeromsvariantene (candy 20, pickup 55, jungle 84, blank 94) og trampolineparkene (glowpark 46, bounce 77) i
// stedet for seks av de 22 Level 0-nivåene. Glassgården (24) og parkeringsplassen (49) står der de to Yellow Maze-nivåene var, og
// snøfeltet (96) der et sykehusnivå var (REPLACE i skriptet). Havet (78) står der et sykehusnivå var (gen/noclip-levels.js SEA_WAS). Biblioteket (21, 30, 93) står der to kontornivåer og et hotellnivå var
// (gen/noclip-levels.js LIBRARY_LEVELS: rundgangen regnes som før), og bokgangen (50) der et kjellernivå var. T-banen inn til byen (3, gen/city-metro.js) står der supermarkedet var. Kjøpesenteret og skolen fikk varianter senere: én per nivå, lagt inn for hånd. Kjøres skriptet på nytt, må de legges inn igjen (COUNT der er oppdatert).
export const PLAN = [
  'backrooms:classic', 'office:classic', 'subway:classic', 'garage:classic', 'playroom:classic', // 1 gult og summende · 3 T-banen inn til byen
  'backrooms:harsh', 'office:cubicles', 'mall:classic', 'arcade:classic', 'subway:classic', // 9 arkadehallen · 10 T-banen
  'pool:classic', 'meadow', 'backrooms:damp', 'office:daylight', 'playroom:tunnels', // 11 det første bassenget
  'hotel:classic', 'backrooms:vast', 'pool:lido', 'mall:golden', 'playroom:candy', // 16 hotellet med bjella · 18 The Lido
  'library', 'garage:sodium', 'hotel:grand', 'atrium', 'airport:classic', // 21 biblioteket · 24 glassgården (gen/atrium.js) · 25 flyplassen
  'pool:grotto', 'playroom:giant', 'cinema', 'school:classic', 'library', // 28 kinosalen (gen/cinema.js) · 29 skolen · 30 biblioteket
  'mall:afterhours', 'hotel:late', 'backrooms:damp', 'subway:transfer', 'basement:classic', // 34 T-banen · 35 kjelleren
  'meadow', 'airport:fog', 'mall:opening', 'concrete', 'office:gutted', // 38 modellbyen (gen/city-model.js) · 39 flyturen over betongbyen (gen/flight.js) · 40 inne i et tårn (gen/city-tower.js)
  'ward:classic', 'concrete', 'garage', 'backrooms:dim', 'hotel:amber', // 41 sykehuset · 42 betongsalene (gen/concrete-halls.js) · 43 balkongen rundt tårnet (gen/city-gallery.js)
  'playroom:glowpark', 'pool:cathedral', 'mall:dead', 'lot', 'bookstacks', // 48 møbelbutikken · 49 parkeringsplassen · 50 bokgangen
  'supermarket:wholesale', 'pool:deep', 'ward:sterile', 'airport:redeye', 'poolday', // 51 supermarkedet · 52 vannet når taket · 55 svømmehallen bak glass (gen/scene-poolday.js)
  'school:exam', 'hotel:empty', 'garage:wet', 'meadow', 'arcade:retro', // 58 det våte parkeringshuset (før 39, der flyturen er nå) · 60 arkadehallen
  'conservatory', 'airport:gate0', 'pool:night', 'basement:boiler', 'school:old', // 61 vinterhagen (gen/conservatory.js) · 62 gate 0 · 65 gymsalen (gen/overlook-scenes-b.js; før playroom:neon)
  'supermarket:wholesale', 'cistern', 'mall:neon', 'school:night', 'hotel:night', // 66 pakkehallen (før ward:old) · 67 cisternen (gen/cistern.js)
  'skybridge', 'playroom:nursery', 'arcade:afterhours', 'pool:steam', 'basement:cold', // 71 glassbroen · 72 barnetegningen · 73 arkadehallen
  'subway:lasttrain', 'playroom:bounce', 'sea', 'garage:sublevel', 'school:old', // 76 T-banen · 78 havet (gen/sea.js)
  'hotel:quiet', 'meadow', 'concrete', 'playroom:jungle', 'office:retro', // 81 hundre brev på gulvet · 83 betongsalene igjen
  'pool:pastel', 'mall:opening', 'concrete', 'ward:night', 'dunes', // 86 det grunne bassenget · 88 gangbroen i byen (gen/city-bridge.js) · 90 dynene (gen/dunes.js)
  'airport:dawn', 'school:summer', 'library', 'playroom:neon', 'office:night', // 93 biblioteket (magasinet) · 94 80-talls neon-minigolf
  'whiteout', 'backrooms', 'hotel', 'supermarket:nightstock', 'backrooms:classic', // 96 snøfeltet · 97 mezzaninen · 98 loungen på toppen av et tårn i byen (gen/city-penthouse.js) · 99 supermarkedet · 100 døren tilbake
];
