// Navnene på de hundre nivåene i Noclip (tittelkortet når man kommer dit, view3d/noclip.js, kartet og Places-loggen):
// unike, korte og på engelsk – hentet fra det faktiske stedet og brevet ved inngangen (gen/letters-text-1.js og -2.js).
// De hinter uten å forklare, og passer med både den omskrevne historien, betongbyen og de håndbygde spesialnivåene.
// Andre steder (editoren, de uendelige nivåene) brukes variantens navn (gen/variants.js levelName). Ren data.

export const NOCLIP_NAMES = [
  'The Yellow Rooms', // 1: gule summende haller, kvitteringen
  'A Different Coat', // 2: hver døråpning åpner mot en ny bygning i samme stillhet
  'The Train to the City', // 3: T-banen som bryter ut i den endeløse betongbyen (gen/city-metro.js)
  'The Arrow Marked S', // 4: vaskehallen med det første krittmerket, S 41
  'Dated Tomorrow', // 5: selskapsrommene, kvitteringen datert i morgen
  'The Counting Pillars', // 6: seks krympende rom, S-40 ned til S-38
  'Three Wide, Eight Long', // 7: skjøtegangen som holder byen sammen
  'The Straightened Shoes', // 8: sengeutstillingen der skoene ble satt pent mot øst
  'A Bar Behind', // 9: arkadehallen med butikksangen en takt etter gjennom veggen
  'The Warm Stairs', // 10: T-baneperrongen, «Don't take the stairs if they're warm»
  'The Waiting Pool', // 11: det første bassenget, varmt og blikkstille
  'Counting in the Grass', // 12: engen omgitt av betongtårnene, tolv brev
  'The Honest Door', // 13: venterommet med vinduer mot byen og S-29
  'The Warm Chair', // 14: kontoret i dagslys, én stol fortsatt varm
  'Right Then', // 15: skumgummitunnelene, minnet om June
  'The Second Bell', // 16: hotellet med bordbjella som får svar fra mørket
  "Don't Go Back to Check", // 17: den 9 m høye søylekatedralen
  'The Ankle-High Square', // 18: The Lido, den lille krittfirkanten ved gulvlisten
  'The Lights That Follow', // 19: den gyldne kjøpesentergaten der lysene følger hælene
  'In Order', // 20: tjue brev som holder veien åpen
  'Taller Than a Door', // 21: det høye biblioteket der lysene dør og den høye står i enden
  'Across the Roofdeck', // 22: takterrassen høyt over betongbyen (gen/city-roofdeck.js)
  'Saturday Afternoons', // 23: hotellobbyen med fontenen og lappen om lørdagene
  "Lovely, Don't Stay", // 24: glassgården med S-19 overalt
  'Every Gate Delayed', // 25: flyplasshallen, Gate 14, avgangstavlene
  'My Name to the Water', // 26: grottebassenget med høyttaleren i taket
  'The Day We Met', // 27: de store lekeromsbuene, kvitteringen skifter dato igjen
  'Dust in the Projector', // 28: den tomme kinosalen (gen/cinema.js), S-15 nede ved listen
  'The Clocks Are Right', // 29: skolen der alle klokkene viser nøyaktig riktig tid
  'The Frozen Lake', // 30: stille lesesaler og kalde fliser
  'The Nest', // 31: det stengte mattorget med stolringen, teppet og ferskenboksen
  'The Same Dent', // 32: den mørke festsalen under søylegangen, ferskenboksen igjen
  'Keep Going', // 33: boligkorridoren i byen (gen/city-housing.js), «Hi. Keep going. – S.»
  'The Humming Viaduct', // 34: betongviadukten over disen (gen/city-viaduct.js)
  'Names on the Boxes', // 35: kjelleren med låste boder og navnelapper på eskene
  'Cut Grass and Rain', // 36: engen mellom tårnene igjen
  'Doors onto Walls', // 37: ankomsthallen i tåke der dører åpner mot murvegg
  'The City in Miniature', // 38: modellbyen med møbelbutikken i sentrum (gen/city-model.js)
  'The Plane Over the City', // 39: propellflyet over betongbyen (gen/flight.js)
  'Someone Left the Lamp On', // 40: trettién etasjer ned inne i betongtårnet (gen/city-tower.js)
  'Ellis, Waiting', // 41: sykehusposten med skriveplaten på den siste senga
  'Signed in Full', // 42: betongsalene – Ellis signerer med fullt navn
  "Don't Trust Forty-One", // 43: den svimlende balkongen rundt tårnet (gen/city-gallery.js)
  'Beneath the Avenue', // 44: betongundergangen under avenyen (gen/city-underpass.js)
  'The Amber Gallery', // 45: det ravgule hotellgalleriet der den høye står helt stille
  'It Goes On', // 46: svartlyshallen, rødt kritt S-7: «FOUND THE EDGE... IT GOES ON»
  'The Storm Pool', // 47: stupetårnet over stormbassenget med fiskebåten (gen/overlook-scenes-a.js)
  'The Lamp with the Price Tag', // 48: kopien av møbelbutikken inne i det døde kjøpesenteret
  'The Wrong Note', // 49: parkeringsplassen i skumring, feil tone på femte takt
  'Blank Sheets', // 50: bokgangen med tomme ark i alle skuffer
  'Leaving a Trail', // 51: engrosbutikken med rødt kritt tvers over gulvet
  'Two Pools, One Empty', // 52: tvillingbassengene – ett fullt, ett tomt med bunnlys (gen/overlook-scenes-b.js)
  'The Operating Theatre', // 53: operasjonssalen med benkerader rundt bordet (gen/overlook-scenes-c.js)
  'The Typewriter', // 54: innsjekkingsskranken med skrivemaskinen
  'Behind the Pool Glass', // 55: visningskorridoren som ser rett inn i Pool Day-svømmehallen (gen/scene-poolday.js)
  'The Rooftop Court', // 56: ballbanen på taket mellom mørke tårn (gen/city-court.js)
  'The Indoor Cloister', // 57: klostergården med gressrom, hagelykter og én seng (gen/craft-levels-b.js)
  "Knock If You're Ellis", // 58: det våte parkeringshuset med Surveyorens dør
  'The Lamp Was On', // 59: engen og det lille soverommet bak Surveyorens dør
  'Where S Stopped', // 60: arkadegulvet der Surveyorens merker slutter og E-60 begynner
  'The Iron Conservatory', // 61: vinterhagen med ekte bregner og støpejernsbuer (gen/conservatory.js)
  'Gate 0', // 62: BOARDING – GATE 0 uten destinasjon
  'Pieces of the Others', // 63: kollasjen av basseng, hotelltapet, bil og skoleklokke
  'The Kitchen Drawer', // 64: kjøkkenskuffen som knirker riktig, felt inn i kjellerveggen
  'The Vent Breathes In', // 65: gymsalen der basketballene har rullet mot gulvristen
  'Thank You for Shopping', // 66: pakkehallen med de tre samlebåndene i gang
  'One Room Behind', // 67: den kolossale cisternen med svart vann til anklene (gen/cistern.js)
  'The Sunken Atrium', // 68: det mørke neon-atriet med basseng og gangbro (gen/noclip-landmarks.js)
  'The Night Waiting Room', // 69: det symmetriske natt-venterommet, blank kvittering (gen/noclip-landmarks.js)
  'The Grand Ballroom', // 70: ballsalen med tre buede balkonger, lysekroner og scene (gen/overlook-scenes-c.js)
  'The Glass Skybridge', // 71: glassbroen høyt mellom betongtårnene (gen/skybridge.js)
  'It Was on the Outside', // 72: barnerommet med tegningen av døren på utsiden
  'The Prize Vault', // 73: arkaderingen rundt gummianda på alteret (gen/arcade-halls.js)
  'The Dark Is Furnished', // 74: dampbadet med den varme lenestolen i mørket
  'Inside the Cooling Tower', // 75: inne i det hule kjøletårnet mot død himmel (gen/city-cooling.js)
  'Round, Careful Handwriting', // 76: siste-tog-undergangen med blyantsvarene i margen
  'Look for the Small E', // 77: betonggårdsrommet merket med små e-er nede ved gulvet (gen/city-courtyard.js)
  'Beyond the Breakwater', // 78: det mørke havet, båten, moloen og fyret – stillhet (gen/sea.js)
  'The Dead Avenue', // 79: gatenivå i betongbyen med tomme avenyer og biler (gen/city-street.js)
  'The Exam Hall', // 80: eksamenssalen med pultrader og én tent lærerpult (gen/craft-levels-b.js)
  'A Hundred, in Rows', // 81: salen med de hundre brevene i ti rette rader
  'Carried in Order', // 82: engen en siste gang, tårnene bak gjerdet
  'Beneath the Whale', // 83: det tømte museet med hvalskjelettet i taket (gen/museum.js)
  'The Overgrown Garden', // 84: den gjengrodde hagen med steinfontene og palmer (gen/craft-levels-b.js)
  'The Concrete Skywalk', // 85: den høye gangbroen over avgrunnen mellom tårnene (gen/city-skywalk.js)
  'Older by Years', // 86: det grunne pastellbassenget der speilbildet nikker tilbake
  'Down the Middle', // 87: den lange hallen med de 22 dørene (gen/noclip-landmarks.js)
  'The Edge', // 88: gangbroen over byens ytterring, det første synet av den grå døren (gen/city-bridge.js)
  'Not Yet', // 89: den dunkle sykehusgangen med den grå døren som ennå låser seg
  'Quiet, Mostly', // 90: sanddynene med den frittstående døren under åpen himmel (gen/dunes.js)
  'The Canyon Cable Car', // 91: taubanen over betongkløften (gen/city-cablecar.js)
  "Don't Wait at the Tills", // 92: den solbelyste sommerkantinehallen med byvinduer (gen/craft-levels-b.js)
  "Don't Lean Yet", // 93: lesesalen inne i betongbroen (gen/city-readbridge.js)
  'The Turning Mill', // 94: minigolfen under den buede S-broen der mølla fortsatt går (gen/overlook-scenes-c.js)
  'Out of Blueprint', // 95: det uferdige råbygget høyt i tårnet (gen/city-site.js)
  'A Refund on the Time', // 96: snøfeltet med lyktene og det ensomme busskuret (gen/whiteout.js)
  'Who Dreamed Saturday', // 97: mezzaninen over ekspeditøren som drømmer frem lørdagen (gen/mezzanine.js)
  'Saturday on the Other Side', // 98: toppleiligheten i glass med lyden av butikkbjella (gen/city-penthouse.js)
  'Hold the Door', // 99: den opplyste hallen med rader av lamper rett før utgangen
  'You Were Never Lost', // 100: det siste brevet og den grå døren tilbake til lørdagsbutikken
];

/** Navnet på nivå nr. depth (1–100), eller null utenfor de hundre. */
export const noclipName = (depth) => NOCLIP_NAMES[depth - 1] ?? null;

/** Overskriften på tittelkortet: «LEVEL 28 · THE CINEMA» (stedet + nummeret, over det poetiske navnet). */
export function noclipHeading(depth, place) {
  const clean = place && place.toLowerCase() !== `level ${depth}` ? place.toUpperCase() : null;
  return clean ? `LEVEL ${depth} · ${clean}` : `LEVEL ${depth}`;
}
