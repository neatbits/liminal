// Butikkene i kjøpesenteret: eget gulv, vegg og innredning etter butikktypen (core/shopfronts.js SHOP_PROFILES) – parfymeri,
// leketøy, herreklær, godteri, platebutikk, klokke-/gullsmedbutikk, varehus, elektronikk, spillehall og kafé. De stengte butikkene
// er innredet på samme måte, og montrene lyser fortsatt; noen få er tømt. Ren logikk.
import { rectIndices } from '../core/ops.js';
import { fillZone, FINISH } from '../core/zones.js';
import { objectFits } from '../core/objects.js';
import { SHOP_PROFILES } from '../core/shopfronts.js';
import { electronicsShop } from './furnish-electronics.js';

/** Gjenstandene butikkene kan få (til testene). */
export const SHOP_ITEMS = ['shelf', 'wallshelf', 'cosmeticsshelf', 'pharmacyshelf', 'vhsshelf', 'vhsplayer', 'minifridge', 'counter', 'register', 'tv', 'tvbench', 'table', 'hifi', 'walkman', 'retropcdesktop', 'retropctower', 'retropccompact', 'retropcterminal', 'arcade2', 'pinball', 'soda', 'cafe', 'dinerset', 'pottedplant', 'gondola', 'displaytable',
  'perfumewall', 'perfumebar', 'toywall', 'toytable', 'suitrail', 'mannequin', 'sweetwall', 'sweetbar', 'handbagwall', 'cakecase', 'goodstable', 'menuboard', 'recordwall', 'recordbin', 'listeningbar', 'jewelwall', 'jewelcase', 'clockstand', 'shopposter', 'plinth'];

const DRESSED = 0.78; // andelen av de stengte butikkene som fortsatt står innredet; resten er tømt

/** Setter inn gjenstanden med gitt retning om den får plass. */
function put(level, id, x, z, rot, more = {}) {
  const o = { id, x, z, rot, ...more };
  const next = [...(level.objects ?? []), o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}

/** Det faste stativet i en butikk: retningene, radene og midten (inngangen er mid og mid + 1). */
function frame(s) {
  const d = s.front < s.z0 ? 1 : -1; // innover i butikken (fra fronten mot bakveggen)
  return {
    d,
    back: d > 0 ? s.z1 : s.z0, // raden inntil bakveggen
    front: d > 0 ? s.z0 : s.z1, // raden innenfor fronten
    toFront: d > 0 ? 2 : 0, // FACING: forsiden mot fronten
    mid: Math.floor((s.x0 + s.x1) / 2),
  };
}

/** Montre langs bakveggen, annenhver når det er flere slag; v varierer varene. */
function backWall(level, s, f, ids, from = s.x0 + 1) {
  for (let x = from, k = 0; x <= s.x1 - 1; x += 2, k++) put(level, ids[k % ids.length], x, f.back, f.toFront);
}

/** Møbler på gulvet på hver side av gangen fra inngangen og inn, med plass til å gå rundt. */
function islands(level, s, f, ids, more) {
  let k = 0;
  for (let z = f.back - f.d * 2; (z - f.front) * f.d >= 2; z -= f.d * 3) {
    for (const x of [f.mid - 2, f.mid + 3]) if (x > s.x0 && x < s.x1) put(level, ids[k++ % ids.length], x, z, f.toFront, more);
  }
}

/** Skranken med kassa innenfor fronten, langs den ene sideveggen, med kunden ut mot butikken. */
function till(level, s, f, left, top = 'register') {
  const [x, z, rot] = [left ? s.x0 + 1 : s.x1 - 1, f.front + f.d * 2, left ? 3 : 1];
  if (put(level, 'counter', x, z, rot, { v: s.style })) put(level, top, x, z, rot);
}

/** Innredningen per butikktype. left: skranken langs venstre vegg. */
const ROOMS = {
  shelves(level, s, f, left) {
    // Bred kosmetikkreol og vesker langs bakveggen, og en apotekreol der det er plass til den.
    const wide = s.x1 - s.x0 >= 4 && put(level, 'cosmeticsshelf', s.x0 + 2, f.back, f.toFront);
    const rest = s.x0 % 2 ? ['pharmacyshelf', 'handbagwall'] : ['handbagwall', 'pharmacyshelf'];
    backWall(level, s, f, rest, s.x0 + (wide ? 5 : 1));
    islands(level, s, f, ['goodstable'], { v: 0 });
    put(level, 'vhsshelf', s.x0, Math.floor((s.z0 + s.z1) / 2), 3); // den tosidige reolen passer mot sideveggen
    till(level, s, f, left);
    put(level, 'goodstable', left ? s.x1 - 1 : s.x0 + 1, f.front + f.d * 2, 0, { v: 0 }); // et bord med varer ved den andre sideveggen
    put(level, 'mannequin', left ? s.x1 - 1 : s.x0 + 2, f.front, f.toFront, { v: 3 + (s.x0 % 3) });
  },
  tv(level, s, f, left) {
    electronicsShop(level, s, f.back, f.toFront);
    put(level, 'vhsshelf', s.x0, Math.floor((s.z0 + s.z1) / 2), 3);
    till(level, s, f, left, 'walkman');
    till(level, s, f, !left, 'vhsplayer');
  },
  arcade(level, s, f, left) {
    // Arkademaskiner side om side langs bakveggen, og en brusautomat i hjørnet.
    for (let x = s.x0 + 1; x <= s.x1 - 1; x++) put(level, 'arcade2', x, f.back, f.toFront);
    put(level, 'soda', s.x1, f.back, f.toFront);
    // Og flipperspill på en rad lenger fram, med plass imellom.
    if ((f.back - f.d * 3 - f.front) * f.d >= 1) for (let x = s.x0 + 1; x <= s.x1 - 1; x += 2) put(level, 'pinball', x, f.back - f.d * 3, f.toFront);
    till(level, s, f, left);
  },
  cafe(level, s, f, left) {
    // Kakedisken foran bakveggen med menytavla over, og bord med benker på hver side.
    put(level, 'menuboard', f.mid, f.back, f.toFront);
    put(level, 'cakecase', f.mid, f.back - f.d, f.toFront);
    put(level, 'minifridge', s.x0, f.back, f.toFront);
    put(level, 'pottedplant', s.x0 + 1, f.back, f.toFront);
    till(level, s, f, left);
    for (let x = s.x0 + 2; x < s.x1 - 1; x += 3) put(level, 'dinerset', x, f.back - f.d, f.toFront);
    islands(level, s, f, ['dinerset']);
    // Små kafeer har ikke plass til bordene med benker: runde bord på hver side av gangen.
    if (s.x1 - s.x0 < 6) for (const x of [s.x0 + 1, s.x1 - 1]) put(level, 'cafe', x, f.front + f.d, f.toFront);
  },
  perfume(level, s, f, left) {
    backWall(level, s, f, ['perfumewall']);
    till(level, s, f, left);
    islands(level, s, f, ['perfumebar']);
    put(level, 'perfumebar', left ? s.x1 - 1 : s.x0 + 1, f.front + f.d * 2, left ? 1 : 3);
  },
  toys(level, s, f, left) {
    backWall(level, s, f, ['toywall']);
    till(level, s, f, left);
    islands(level, s, f, ['toytable', 'goodstable'], { v: 2 });
    put(level, 'toytable', left ? s.x1 - 1 : s.x0 + 1, f.front + f.d * 2, 0);
  },
  menswear(level, s, f, left) {
    backWall(level, s, f, ['suitrail']);
    till(level, s, f, left);
    islands(level, s, f, ['goodstable', 'mannequin'], { v: 1 });
    put(level, 'mannequin', s.x0 + 2, f.front, f.toFront, { v: s.x0 % 3 });
    put(level, 'mannequin', left ? s.x1 : s.x0, f.front + f.d * 2, left ? 1 : 3, { v: (s.x0 + 1) % 3 });
  },
  sweets(level, s, f, left) {
    backWall(level, s, f, ['sweetwall']);
    till(level, s, f, left);
    islands(level, s, f, ['sweetbar']);
    put(level, 'sweetbar', left ? s.x1 - 1 : s.x0 + 1, f.front + f.d * 2, 0);
  },
  records(level, s, f, left) {
    backWall(level, s, f, ['recordwall']);
    till(level, s, f, left);
    put(level, 'listeningbar', left ? s.x1 : s.x0, f.front + f.d * 2, left ? 1 : 3);
    islands(level, s, f, ['recordbin']);
    if (s.x1 - s.x0 < 6) put(level, 'recordbin', f.mid, f.back - f.d * 2, f.toFront);
  },
  jewel(level, s, f, left) {
    backWall(level, s, f, ['jewelwall']);
    till(level, s, f, left);
    put(level, 'clockstand', left ? s.x1 : s.x0, f.front + f.d * 2, left ? 1 : 3);
    islands(level, s, f, ['jewelcase']);
    if (s.x1 - s.x0 < 6) put(level, 'jewelcase', f.mid, f.back - f.d * 2, f.toFront);
  },
};

/** Innreder én butikk ({ x0, z0, x1, z1, front }) etter profilen, med utstilling i vinduet og plakater på sideveggene. */
export function dressShop(level, s, style, left = true) {
  const f = frame(s);
  s = { ...s, style };
  ROOMS[SHOP_PROFILES[style].kind](level, s, f, left);
  // Utstillingen innenfor glasset, med forsiden ut mot gangen, unna inngangen.
  for (const x of [s.x1 - 1, s.x0 + 2]) if (x < f.mid || x > f.mid + 1) put(level, 'plinth', x, f.front, f.toFront, { v: style });
  for (const [x, rot] of [[s.x0, 3], [s.x1, 1]]) {
    for (let z = f.back - f.d; (z - f.front) * f.d >= 1; z -= f.d * 3) put(level, 'shopposter', x, z, rot, { v: style });
  }
}

/** Tømt: ingenting, eller bare skranken igjen. */
function emptied(level, s, rand) {
  if (rand() >= 0.5) return 'bare';
  till(level, s, frame(s), rand() < 0.5);
  return 'empty';
}

/**
 * @param shops [{ x0, z0, x1, z1, front, style, closed }] – front = raden med butikkfronten (over eller
 *        under rommet)
 * @returns {string[]} butikktypene, i samme rekkefølge
 */
export function furnishShops(level, rand, shops) {
  return shops.map((s) => {
    fillZone(level, 'finish', rectIndices(level, s), FINISH.TILES);
    if (s.closed && rand() >= DRESSED) return emptied(level, s, rand);
    dressShop(level, s, s.style ?? 0, rand() < 0.5);
    return SHOP_PROFILES[s.style ?? 0].kind;
  });
}
