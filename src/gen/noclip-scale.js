// Feil skala i Noclip: på noen faste nivåer er man liten (omtrent halvparten så stor), så alt rundt en er for stort – stolene,
// pultene, hyllene. Kroppen krymper i gangen inn (view3d/zones.js setter walker.size ved skjøten, view3d/walker.js glir over)
// og vokser igjen i gangen ut. Liten kan man gå oppreist i krypeganger. Ren logikk.

/** Hvor stor man er på de små nivåene (1 = vanlig): kroppen 0,79 m, øynene 0,73 m – under taket i en krypegang (0,9 m). */
export const SMALL = 0.45;

/** Nivåene der man er liten: møblerte rom med vanlig takhøyde, spredt utover etter de rolige første. */
export const SMALL_LEVELS = [28, 51, 80, 92];

/** Størrelsen på nivå `depth`. */
export const playerSize = (depth) => (SMALL_LEVELS.includes(depth) ? SMALL : 1);
