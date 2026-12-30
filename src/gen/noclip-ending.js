// Slutten på Noclip: i gangen ut av nivå 100 står en dør (gen/zones.js), og brev 100 ber deg gå gjennom den og si at Ellis sier
// hei (gen/letters-text-2.js). Bak døren er butikken, rett inn gjennom lagerveggen (gen/end-store.js) – men den har forandret seg:
// lørdag ettermiddag, varmt, gyllent lys, slik Ellis hørte den i brev 98, og på disken står lampen. Men det er ingen der, og ingen
// biler utenfor. Brev 99: «If the store is empty, wait by the lamps.» Venter man ved lampen, er historien slutt. Ren logikk;
// view3d/noclip-ending.js styrer det i gåmodus.
import { NOCLIP, STORE_ORIGIN } from './noclip.js';
import { translatedEnding } from './letters-lang/index.js';

export const ENDING = {
  REACH: 2.6, // m fra lampen på disken: man står foran disken
  WAIT: 4, // s man står stille der før det er slutt
  STILL: 0.3, // m/s: så sakte er å stå stille
  SKY: 'golden', // core/windows.js: lørdag ettermiddag i vinduene
  TINT: 'warm', // core/tints.js
  BRIGHT: 1.2,
  LAMP: { id: 'desklamp', x: STORE_ORIGIN.x + 30, z: STORE_ORIGIN.z + 5, rot: 2 }, // leselampen på disken ved kassen (gen/noclip.js SHOWROOM)
};

/** Teksten på sluttsiden (ui/run-dialogs.js, noclipEndingDialog), avsnitt for avsnitt. */
export const ENDING_TEXT = [
  'The grey door clicks shut behind you, and the concrete city is gone. The furniture store is flooded with warm, golden Saturday light. Somewhere down an aisle, a trolley wheel squeaks, followed by the soft chime before an announcement.',
  'There is no one at the tills, no one in the aisles, and no cars on the lot outside. You walk up to the counter and wait by the lamps, the way Ellis asked, and say it out loud to the bright, empty room: Ellis says hello.',
  'The chime sounds again — closer this time, clear and unhurried, as if a shift is finally beginning. Sitting on the counter beside the register is the reading lamp, still boxed, and a fresh receipt dated today.',
  'The storeroom wall behind you is solid concrete again. Thank you for carrying the trail out into the daylight.',
];

/** Slutteksten på aktivt språk (core/i18n.js). */
export const endingText = (lang) => translatedEnding(lang) ?? ENDING_TEXT;

/**
 * Hvordan butikken er når man kommer inn: lørdag (saturday) når man kom gjennom døren på nivå 100 på denne turen (arrived) –
 * eller har fullført før (finished), så butikken er lørdag også når man begynner der. Slutten venter (ending) bare når man kom
 * gjennom døren (da er butikken et område, gen/end-store.js).
 */
export function endingState({ arrived = false, finished = 0 }) {
  return { saturday: arrived || finished > 0, ending: arrived };
}

/**
 * Butikken som lørdag ettermiddag: gyllent dagslys i vinduene, varmt lys og litt lysere. changed: man kom gjennom døren – firkanten
 * på lagerveggen er borte (ingen vei inn igjen), og lampen står på disken (gen/end-store.js tar også bort ekspeditøren og bilene).
 * Endrer og returnerer nivået.
 */
export function saturdayStore(level, { changed = false } = {}) {
  level.sky = ENDING.SKY;
  level.tint = ENDING.TINT;
  level.bright = ENDING.BRIGHT;
  if (changed) {
    level.objects = [...level.objects.filter((o) => o.id !== NOCLIP.MARK), { ...ENDING.LAMP }];
    level.noclip = null;
  }
  return level;
}

/** Rekorden med én fullført historie til (finished = antall ganger). */
export function withEnding(records = {}) {
  return { ...records, finished: (records.finished ?? 0) + 1 };
}
