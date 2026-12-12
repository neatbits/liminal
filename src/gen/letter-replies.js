// Svar på Ellis' brev (gen/letters.js), skrevet med blyant i hjørnet – de står der når man leser brevet igjen (ui/letters-dialog.js),
// men først når man har funnet brevet som forteller om dem. Brev 33: «In the corner of number 31, in pencil: Hi. Keep going. – S.»
// Brev 76: «The handwriting is round and careful, like someone learning. Thank you for the peaches. I rang the bell too.» Ren data.

import { translatedReply } from './letters-lang/index.js';

/** on: brevet svaret står på (0 = det første); after: brevet som må være funnet først; hand: Surveyorens eller den runde. */
export const REPLIES = [
  { on: 30, after: 32, text: 'Hi. Keep going. – S.', hand: 'surveyor' }, // på brev 31 (stolreiret med ferskenboksen)
  { on: 31, after: 75, text: 'Thank you for the peaches.', hand: 'round' }, // på brev 32 (den samme bulkete boksen)
  { on: 15, after: 75, text: 'I rang the bell too.', hand: 'round' }, // på brev 16 (bjella på resepsjonen)
];

/** Svarene på brev n når brevene i `picked` (Set med brevnumre) er funnet, på aktivt språk. */
export const repliesTo = (n, picked, lang) => REPLIES.filter((r) => r.on === n && picked.has(r.after)).map((r) => ({ ...r, text: translatedReply(r.text, lang) }));
