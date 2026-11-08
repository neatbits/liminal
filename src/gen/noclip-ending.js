// Slutten på Noclip: på nivå 100 ender gangen i en dør (gen/zones.js), og brev 100 ber deg gå gjennom den og si at Ellis sier
// hei (gen/letters-text-2.js). Bak døren er butikken – men den har forandret seg: lørdag ettermiddag, varmt, gyllent lys, slik
// Ellis hørte den i brev 98, firkanten på lagerveggen er borte, og på disken står lampen. Ekspeditøren bak kassen er «den som
// smiler uten grunn» (brev 99). Sier man det til ham, er historien slutt. Ren logikk; view3d/noclip-ending.js styrer det i gåmodus.
import { NOCLIP } from './noclip.js';

export const ENDING = {
  REACH: 2.6, // m fra ekspeditøren: man står ved disken
  SKY: 'golden', // core/windows.js: lørdag ettermiddag i vinduene
  TINT: 'warm', // core/tints.js
  BRIGHT: 1.2,
  LAMP: { id: 'desklamp', x: 30, z: 5, rot: 2 }, // leselampen på disken ved kassen (gen/noclip.js SHOWROOM)
};

/** Teksten på sluttsiden (ui/run-dialogs.js, noclipEndingDialog), avsnitt for avsnitt. */
export const ENDING_TEXT = [
  'The store is bright and warm, and full of Saturday. A trolley wheel squeaks somewhere. The chime before an announcement.',
  'The man behind the till looks up and smiles, for no reason at all. You tell him. He nods slowly, as if he has been waiting a long time to hear it.',
  'On the counter there is a reading lamp, still in its box, and a receipt dated today.',
  'Thank you for carrying them out.',
];

/**
 * Hvordan butikken er når man kommer inn: lørdag (saturday) når man kom gjennom døren på nivå 100 på denne turen (arrived) –
 * eller har fullført før (finished), så butikken er lørdag også når man begynner der. Ekspeditøren venter (ending) bare når man
 * kom gjennom døren.
 */
export function endingState({ arrived = false, finished = 0 }) {
  return { saturday: arrived || finished > 0, ending: arrived };
}

/**
 * Butikken som lørdag ettermiddag: gyllent dagslys i vinduene, varmt lys og litt lysere. changed: man kom gjennom døren – firkanten
 * på lagerveggen er borte (ingen vei inn igjen), og lampen står på disken. Endrer og returnerer nivået.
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
