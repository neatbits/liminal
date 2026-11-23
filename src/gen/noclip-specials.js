// Spesialrommet på hvert nivå i Noclip (gen/noclip-levels.js): nivå → type (gen/special-rooms.js). Laget av
// scripts/plan-noclip-specials.mjs, som prøver hver type på hvert nivå og fordeler dem jevnt; kjør det på nytt når genereringen
// eller nivåene endres (noclip-levels.test.js sier fra). Nivåer som ikke står her, har ikke noe spesialrom. Ren data.
// Fjernet for hånd: 55 (lekerommet The Last Pickup: ingen fikk plass), 77 (trampolineparken skal stå hel) og 97 (mezzaninen), og
// 14 og 58 (scenene fra brevene, gen/noclip-scenes.js: den varme stolen og Surveyorens dør), og 26 (grotten fikk lagunen, der ingen
// av rommene får plass).
// Byttet for hånd: 26 tvroom (var fanroom; kanalene, en labyrint, ble det vanlige bassenget, og viftene fikk ikke plass).
// Lagt til for hånd på nivåer uten spesialrom: kjempemøblene (giantroom) på 45, 75 og 99 og dukkehuset (dollhouse) på 57 og 81 –
// feil skala (gen/special-rooms-scale.js); resten av planen står. Byttet for hånd: 23 perspective (var pillarforest, som også står på
// 70): gangen i falskt perspektiv får bare plass i avlange rom med dører i endene, og her er et. Byttet for hånd: 35 og 50 (bodene
// i kjelleren kom til 35, gen/noclip-levels.js, og der er ikke noe rom stort nok til det lave taket; automatene får plass). Fjernet for
// hånd: 50 (bokgangen, gen/book-stacks.js, har ikke spesialrom; det lave taket står på 88).
export const SPECIAL_PLAN = {
  11: 'chairgrid',
  13: 'tvroom',
  16: 'dormitory',
  17: 'chairpiles',
  20: 'plantroom',
  23: 'perspective',
  25: 'shelfmaze',
  28: 'chairgrid',
  29: 'waitingroom',
  32: 'lonebed',
  35: 'vending',
  37: 'clockroom',
  38: 'tvroom',
  40: 'poolroom',
  41: 'stairsnowhere',
  43: 'flooded',
  44: 'chairpiles',
  45: 'giantroom',
  53: 'darkroom',
  56: 'ledroom',
  57: 'dollhouse',
  61: 'panelroom',
  62: 'fanroom',
  64: 'waitingroom',
  70: 'pillarforest',
  73: 'lonebed',
  74: 'tallroom',
  75: 'giantroom',
  76: 'shelfmaze',
  79: 'chairpiles',
  80: 'clockroom',
  81: 'dollhouse',
  85: 'dormitory',
  86: 'plantroom',
  88: 'lowroom',
  89: 'poolroom',
  91: 'stairsnowhere',
  92: 'chairgrid',
  94: 'tvroom',
  95: 'flooded',
  98: 'darkroom',
  99: 'giantroom',
  100: 'plantroom',
};
