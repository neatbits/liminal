// Navnene på de hundre nivåene i Noclip (tittelkortet når man kommer dit, view3d/noclip.js): unike, og hentet fra brevet som henger
// ved inngangen (gen/letters.js) – det Ellis så eller tenkte der. De hinter uten å forklare, og bygger bare på det som er fast i planen
// (tema, variant, spesialrom, tingene fra brevet), så de passer også om rommene selv endrer seg litt. Navn nr. n hører til nivå n.
// Andre steder (editoren, de uendelige nivåene) brukes variantens navn (gen/variants.js levelName). Ren data.

export const NOCLIP_NAMES = [
  'The Yellow Rooms', // 1: «It's yellow here, and it hums»
  'A Different Coat', // 2: «every room is the same room wearing a different coat»
  'Half a Note Flat', // 3: lysene surrer en halv tone for lavt
  'The Arrow Marked S', // 4: det første krittmerket, S 41
  'Dated Tomorrow', // 5: kvitteringen er datert i morgen
  'The Counting Pillars', // 6: S-38, S-35 – tallene går nedover
  'Three Wide, Eight Long', // 7: gangen som alltid er den samme
  'The Straightened Shoes', // 8: noen rettet på skoene mens Ellis sov
  'A Bar Behind', // 9: sangen fra butikken bak veggene, en takt etter
  'The Warm Stairs', // 10: «Don't take the stairs if they're warm»
  'The Waiting Pool', // 11: det første bassenget, som venter på noen
  'Counting in the Grass', // 12: landskapet – Ellis begynner å nummerere brevene
  'The Honest Door', // 13: «the only honest one»
  'The Warm Chair', // 14: alle stolene skjøvet inn, unntatt én
  'Right Then', // 15: det June sier før hun går ut av et rom
  'The Second Bell', // 16: bjella, og en til som svarer langt borte
  "Don't Go Back to Check", // 17: rom som gjentar seg
  'The Ankle-High Square', // 18: Ellis' egen lille firkant, ved konkurransebassenget (The Lido)
  'The Lights That Follow', // 19
  'In Order', // 20: tjue brev – les dem i rekkefølge
  'Taller Than a Door', // 21: lysene går, og en skikkelse i enden av gangen
  'Not Watching So Hard', // 22: den høye – «It only arrives»
  'Saturday Afternoons', // 23: «you came in through the store too»
  "Lovely, Don't Stay", // 24: S-19, S-19, S-19
  'Every Gate Delayed', // 25: flyplassen
  'My Name to the Water', // 26: høyttaleren over bassenget
  'The Day We Met', // 27: kvitteringen har byttet dato igjen
  'Lower on the Walls', // 28: Surveyorens merker lenger ned
  'The Clocks Are Right', // 29: skolen
  'The Frozen Lake', // 30: ikke redd lenger, bare forsiktig
  'The Nest', // 31: stolreiret med teppet og ferskenboksen
  'The Same Dent', // 32: ferskenboksen igjen
  'Keep Going', // 33: «Hi. Keep going. – S.»
  'The Fridge at Night', // 34: summingen beskrevet
  'Names on the Boxes', // 35: kjelleren med burene
  'Cut Grass and Rain', // 36: landskapet – lukten av at stedet tilgir
  'Doors onto Walls', // 37: jo lenger inn, jo mindre prøver rommene
  'Remembered Badly', // 38: «SOMEONE IS REMEMBERING THEM BADLY»
  'The Plane Over the City', // 39: flyturen over betongbyen (gen/flight.js)
  'Someone Left the Lamp On', // 40: inne i tårnet – skrivebordslampa nederst
  'Ellis, Waiting', // 41: skriveplaten på den siste senga
  'The One Who Wandered Off', // 42: betongsalene – Ellis skriver navnet sitt
  "Don't Trust Forty-One", // 43: balkongen rundt tårnet – et brev i Ellis' håndskrift Ellis ikke skrev
  'Where You Put Them', // 44: ting blir der man legger dem
  'The Idea of a Face', // 45: den høye i enden av hotellgangen
  'It Goes On', // 46: «FOUND THE EDGE. … IT GOES ON.»
  "The Face I Can't See", // 47: June
  'The Lamp with the Price Tag', // 48: møbelbutikken i et dødt kjøpesenter
  'The Wrong Note', // 49: den femte takten
  'Blank Sheets', // 50: halvveis, eller knapt begynt
  'Leaving a Trail', // 51: rødt kritt på gulvet
  'A Blink Behind', // 52: speilbildet blunker litt etter
  "To Whoever's Next", // 53: brevene er hvordan vi snakker sammen
  'The Typewriter', // 54: det første brevet, skrevet på maskin
  'Better Spelled', // 55: kopien
  'Twice, Gently', // 56: en hånd i mørket
  'A Step Ahead', // 57: den delen av June Ellis tok med seg
  "Knock If You're Ellis", // 58: Surveyorens dør
  'The Lamp Was On', // 59: landskapet – rommet bak døren
  'Now I Am Ahead', // 60: E-60
  'Sorry About the Bell', // 61
  'Gate 0', // 62: BOARDING – ingen destinasjon
  'Pieces of the Others', // 63: rom laget av biter av de andre
  'The Kitchen Drawer', // 64: skuffen som knirker riktig
  'The Vent Breathes In', // 65
  'Thank You for Shopping', // 66: pennen fra butikken
  'One Room Behind', // 67: den høye, som vasser etter en i cisternen (gen/cistern.js)
  'Like an Afternoon', // 68: ferskenene, spist
  'Both Places', // 69: kvitteringen er blank
  'Twelve Hundred Steps', // 70: mellom skjøtene
  'Shrinking Behind Me', // 71: glassbroen (gen/skybridge.js) – kort bak en, uendelig foran
  'It Was on the Outside', // 72: barnetegningen
  'A Door with Good Manners', // 73: firkanten på lagerveggen
  'The Dark Is Furnished', // 74: dampbadet (The Steam Baths), mørkt og møblert
  'Folded the Other Way', // 75: brevene går også
  'Round, Careful Handwriting', // 76: noen svarer på brevene
  'Look for the Small E', // 77: de gode rommene
  "The Watch I'm Not Wearing", // 78: stillheten
  'The Gap Between Rooms', // 79: hva dette stedet er
  'No Full Stop', // 80: en lang setning
  'A Hundred, in Rows', // 81: de hundre brevene på gulvet
  'Carried in Order', // 82: landskapet – den eneste veien ut
  'The Important Part', // 83: betongsalene – den som leser
  'The Wrong Train', // 84: den høye peker tilbake
  'A Better Trail', // 85
  'Older by Years', // 86: speilbildet med skjegg
  'Down the Middle', // 87: råd til den neste («Walk down the middle of corridors»)
  'The Edge', // 88: døren med skyvestang
  'Not Yet', // 89
  'Quiet, Mostly', // 90: dynene (gen/dunes.js) – «this wasn't a sad thing»
  'My Feet Know the Way', // 91: ved døren
  "Don't Wait at the Tills", // 92
  "Don't Lean Yet", // 93: den runde håndskriften igjen
  'Still as a Coat Stand', // 94: den høye ved døren
  'The Letters Remember', // 95
  'A Refund on the Time', // 96: kvitteringen
  'A Bright Kitchen', // 97: les dem for noen
  'Saturday on the Other Side', // 98: butikken bak døren
  'Hold the Door', // 99: Ellis går gjennom
  'You Were Never Lost', // 100: det siste brevet
];

/** Navnet på nivå nr. depth (1–100), eller null utenfor de hundre. */
export const noclipName = (depth) => NOCLIP_NAMES[depth - 1] ?? null;

/** Overskriften på tittelkortet: «LEVEL 28 · THE CINEMA» (stedet + nummeret, over det poetiske navnet). */
export function noclipHeading(depth, place) {
  const clean = place && place.toLowerCase() !== `level ${depth}` ? place.toUpperCase() : null;
  return clean ? `LEVEL ${depth} · ${clean}` : `LEVEL ${depth}`;
}
