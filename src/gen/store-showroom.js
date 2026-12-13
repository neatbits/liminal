// Utstillingene i butikken (gen/noclip.js storeLevel), som data: den samme planløsningen står i møbelbutikken i det døde
// kjøpesenteret på nivå 48 (gen/scene-middle.js, brev 48: «The same layout as ours, but empty»). Egen fil, så scenen ikke henter
// gen/noclip.js (den henter nivåplanen, som henter scenene). Ren data.

/** Utstillingene: [id, x, z, rot]. Stuer, et soverom, en spisestue, et hjemmekontor og planter (også møbelbutikken på nivå 48, gen/scene-middle.js). */
export const SHOWROOM = [
  ['sofa', 5, 13, 2], ['table', 5, 11, 0], ['tvbench', 5, 9, 0], ['tubchair', 8, 11, 1], ['pottedplant', 2, 14, 1],
  ['double_bed', 13, 14, 2], ['nightstand', 11, 15, 2], ['nightstand', 15, 15, 2], ['desklamp', 11, 15, 2],
  ['table', 20, 12, 1], ['woodenchair', 19, 12, 3], ['woodenchair', 21, 12, 1], ['pottedplant', 23, 14, 3],
  ['desk2', 4, 4, 0], ['officechair', 4, 5, 2], ['bookshelf', 1, 7, 3], ['bookshelf', 1, 10, 3],
  ['pottedplant', 10, 2, 0], ['yucca', 16, 7, 0], ['tubchair', 23, 8, 0], ['tubchair', 27, 8, 0], ['pottedplant', 25, 8, 0],
  ['counter', 28, 5, 0], ['counter', 30, 5, 0], ['register', 28, 5, 2], ['cashier', 28, 4, 0], ['clock', 16, 15, 2],
  // Det klassiske settet ved vinduene: sofa, salongbord og to lenestoler som vender mot bordet.
  ['classicsofa', 20, 3, 0], ['classictable', 20, 5, 0], ['classicarmchair', 18, 5, 3], ['classicarmchair', 22, 5, 1],
];
/** Teppe under utstillingene (temaets `tiles`): stua, soverommet og det klassiske settet ved vinduene. Gangene har butikkgulv. */
export const CARPETS = [{ x0: 2, z0: 9, x1: 9, z1: 14 }, { x0: 11, z0: 12, x1: 15, z1: 15 }, { x0: 18, z0: 2, x1: 22, z1: 6 }];
