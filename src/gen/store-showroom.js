// Utstillingene i butikken (gen/noclip.js storeLevel), som data: den samme planløsningen står i møbelbutikken i det døde
// kjøpesenteret på nivå 48 (gen/scene-middle.js, brev 48: «The same layout as ours, but empty»). Egen fil, så scenen ikke henter
// gen/noclip.js (den henter nivåplanen, som henter scenene). Ren data.

/** Utstillingene: [id, x, z, rot]. Stuer, soverom, spisestue, hjemmekontor, lesekrok, kasse, planter og varm vegg-/lampebelysning (også møbelbutikken på nivå 48, gen/scene-middle.js). */
export const SHOWROOM = [
  // Stueutstilling (SV) – avgrenset med lav skillevegg mot soverommet.
  ['sofa', 5, 13, 2], ['table', 5, 11, 0], ['vase', 5, 11, 0], ['tvbench', 5, 9, 0], ['tv', 5, 9, 0],
  ['tubchair', 8, 11, 1], ['pottedplant', 2, 14, 1], ['pottedtree', 2, 9, 0],
  ['halfwall', 10, 13, 1],
  // Soveromsutstilling (sør-midt) med nattbord, ttent bordlampe, vekkerklokke og speil på bakveggen.
  ['double_bed', 13, 14, 2], ['nightstand', 11, 15, 2], ['nightstand', 15, 15, 2],
  ['tablelamplit', 11, 15, 2], ['alarmclock', 15, 15, 2], ['mirror', 13, 15, 2], ['palmplant', 10, 15, 2],
  // Spisestue (sørøst-midt) med fire stoler, vase på bordet og bokhyller langs bakveggen.
  ['table', 20, 12, 1], ['vase', 20, 12, 0],
  ['woodenchair', 19, 11, 3], ['woodenchair', 19, 13, 3], ['woodenchair', 21, 11, 1], ['woodenchair', 21, 13, 1],
  ['bookshelf', 19, 15, 2], ['bookshelf', 22, 15, 2], ['pottedplant', 23, 14, 3],
  // Hjemmekontor (NV) med to skrivebord, laptop, lamper, bokhyller og planter langs vinduet.
  ['desk2', 4, 4, 0], ['officechair', 4, 5, 2], ['laptop', 4, 4, 0],
  ['moderndesk', 8, 4, 0], ['officechair', 8, 5, 2], ['desklamp', 8, 4, 0],
  ['bookshelf', 1, 7, 3], ['bookshelf', 1, 10, 3], ['pottedtree', 2, 2, 0], ['pottedplant', 10, 2, 0],
  // Det klassiske settet ved vinduene (front-midt): sofa, salongbord med vase, to lenestoler og trær på flankene.
  ['classicsofa', 20, 3, 0], ['classictable', 20, 5, 0], ['vase', 20, 5, 0],
  ['classicarmchair', 18, 5, 3], ['classicarmchair', 22, 5, 1],
  ['pottedtree', 15, 2, 0], ['pottedtree', 24, 2, 0], ['yucca', 16, 7, 0],
  // Lesekrok / salong (øst) med lenestoler, lite bord, bokhyller og plante.
  ['tubchair', 24, 8, 0], ['tubchair', 28, 8, 0], ['pottedplant', 26, 8, 0], ['classictable', 26, 10, 0],
  ['bookshelf', 32, 9, 1], ['bookshelf', 32, 12, 1], ['pottedtree', 32, 14, 1],
  // Kasseområde (NØ): to disker (30,5 holdes fri oppå for lampen på nivå 48), kassaapparat, ekspeditør, vanndispenser og søppelbøtte.
  ['counter', 28, 5, 0], ['counter', 30, 5, 0], ['register', 28, 5, 2], ['cashier', 28, 4, 0],
  ['watercooler', 32, 3, 1], ['trashcan', 26, 4, 0], ['pottedtree', 32, 2, 1],
  // Veggdetaljer: klokke, skilt ved lagerdøra og varme vegglamper rundt utstillingen.
  ['clock', 16, 15, 2], ['exitsign', 25, 15, 2],
  ['sconce', 5, 15, 2], ['sconce', 29, 15, 2], ['sconce', 1, 4, 3], ['sconce', 1, 13, 3], ['sconce', 32, 6, 1],
];
/** Teppe under utstillingene (temaets `tiles`): stue, soverom, spisestue, hjemmekontor, klassisk salong og lesekrok. Gangene har butikkgulv. */
export const CARPETS = [
  { x0: 2, z0: 9, x1: 9, z1: 14 },
  { x0: 11, z0: 12, x1: 15, z1: 15 },
  { x0: 18, z0: 10, x1: 23, z1: 14 },
  { x0: 2, z0: 3, x1: 9, z1: 6 },
  { x0: 18, z0: 2, x1: 22, z1: 6 },
  { x0: 24, z0: 8, x1: 30, z1: 11 },
];
