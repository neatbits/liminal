// Fysikkdata for lette gulv- og bordobjekter (cannon-es i world/softphysics.js):
// gir 38 lette, flyttbare gjenstander (stoler, krakker, esker, kofferter, bøtter, køstolper, gummiender, kopper,
// permer, papirbunker, skrivemaskiner, bærbare m.m.) realistisk masse og tyngdepunkt slik at de sklir, velter og
// ruller når man krasjer i dem. Tunge møbler, boltede kinoseter og lysende/interaktive nøkkelting holdes faste. Ren data og logikk.

/** [masse i kg, lydmateriale ('hard' | 'light' | 'soft')] per gjenstands-id (utenom de tre som allerede har egen loose-def). */
export const LOOSE_SPECS = Object.freeze({
  // Lette stoler og krakker (gulv):
  officechair: [6.5, 'hard'],
  foldingchair: [3.2, 'hard'],
  cafechair: [3.6, 'hard'],
  dinerchair: [4.2, 'hard'],
  librarychair: [4.5, 'hard'],
  stool: [3.0, 'hard'],
  deckchair: [4.8, 'hard'],

  // Esker, kofferter, bøtter, søppel og rullende/lette gulvting:
  cardbox: [1.6, 'soft'],
  cardboxbig: [2.8, 'soft'],
  suitcase: [4.5, 'hard'],
  garbagebag: [2.2, 'soft'],
  trashcan: [3.5, 'hard'],
  stanchion: [5.5, 'hard'],
  mopbucket: [5.0, 'hard'],
  logbasket: [4.2, 'hard'],
  luggagecart: [8.5, 'hard'],
  medicaltrolley: [7.5, 'hard'],

  // Små gulv- og pynteting:
  dryduck: [0.35, 'soft'],
  shoes: [0.6, 'soft'],
  blanket: [0.9, 'soft'],
  peachtin: [0.45, 'light'],
  cactus: [0.8, 'light'],
  vase: [1.2, 'light'],
  figurine: [0.5, 'light'],

  // Små bord-/pultting (hviler på statiske flater i SoftPhysics og flyr av bordet når man dytter borti dem):
  mug: [0.35, 'light'],
  alarmclock: [0.4, 'light'],
  binder: [0.65, 'soft'],
  papers: [0.45, 'soft'],
  kettle: [1.1, 'light'],
  deskbell: [0.35, 'light'],
  rolodex: [0.7, 'light'],
  coffeebrewer: [2.2, 'hard'],
  laptop: [1.5, 'light'],
  console: [1.6, 'light'],
  gamepad: [0.3, 'light'],
  walkman: [0.25, 'light'],
  vhsplayer: [2.4, 'hard'],
  fax: [3.2, 'hard'],
  openbook: [0.5, 'soft'],
  desklamp: [1.4, 'light'],
  tablelamp: [1.6, 'light'],
  homelamp: [1.5, 'light'],
  bankerslamp: [1.6, 'light'],
  typewriter: [4.0, 'hard'],
});

/** Kobler på standard boks-fysikk (`def.loose`) for alle gjenstander i LOOSE_SPECS uten å overskrive spesiallagde former. */
export function applyLooseSpecs(objects) {
  for (const [id, [mass, sound]] of Object.entries(LOOSE_SPECS)) {
    const def = objects[id];
    if (!def || def.loose || def.soft || !def.size) continue;
    const [w, h, d] = def.size;
    // Litt lavere tyngdepunkt (0,42 × h) og svakt innstrammet boks (0,92×) så ting står støtt uten å skjelve og velter pent.
    const hx = Math.max(0.03, (w * 0.46));
    const hy = Math.max(0.02, (h * 0.49));
    const hz = Math.max(0.03, (d * 0.46));
    def.loose = {
      mass,
      com: h * 0.42,
      sound,
      parts: [[0, hy, 0, hx, hy, hz]],
    };
  }
  return objects;
}

/**
 * Kan akkurat denne gjenstands-instansen ha fysikk?
 * Beskytter nøkkel-, sperre-, kassett-, TV-, telefon-, skift- og Ellis-spor slik at gåter og E-bruk alltid står fast.
 */
export function canBeLoose(o, objects) {
  const def = objects?.[o?.id];
  if (!def?.soft && !def?.loose) return false;
  if (o.gate || o.gateSpot || o.surveyor || o.ring || o.broadcast || o.wrongDuck || o.vanish || o.shiftHidden || o.ellisCamp || o.vista) return false;
  return true;
}

/** Skjules når man tar dem (view3d/noclip-camp.js og noclip-chalk.js). */
const TAKEN = ['campkit', 'chalkstick'];

/**
 * Står gjenstanden stille hele tiden, også synlig? Da kan den tegnes samlet med andre (world/object-batches.js). Alt som flyttes, dreies
 * eller skjules enkeltvis mens man går, må være unntatt her – ellers blir den stående i den samlede geometrien:
 * moves/anim (view3d/seam-pieces.js, cable-car.js, metro-ride.js), pickup (brev, nøkler), vanish (view3d/tall-one.js), gate, surveyor,
 * shiftHidden og vista.
 */
export function staysPut(o, objects) {
  const def = objects[o.id];
  if (def.floats || def.spin || def.wheel || def.live || def.pickup || TAKEN.includes(o.id) || isLooseInstance(o, objects)) return false;
  return !(o.moves || o.anim || o.vanish || o.gate || o.shiftHidden || o.surveyor || o.vista);
}

/**
 * Har instansen fysikk? Som `canBeLoose`, men `o.fixed` holder den fast (en scene der orden er poenget, som de 98 stolene
 * skjøvet inn på nivå 14: hver løs stol er et eget nett og et eget legeme) – unntatt når en hendelse skal røre den (`o.kinetic`).
 */
export function isLooseInstance(o, objects) {
  return canBeLoose(o, objects) && (!o.fixed || !!o.kinetic);
}
