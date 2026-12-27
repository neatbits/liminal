// Møblering etter rommets funksjon for de tre nye hovedtemaene (gen/furnish-rooms.js): T-banestasjonen (subway),
// arkadehallen (arcade) og supermarkedet (supermarket). Holder god gangplass og bruker bare eksisterende 3D-modeller. Ren logikk.
import { put } from './furnish-sets.js';
import { rotOf, edges, alongWalls, shuffled } from './room-tools.js';
import { objectFits } from '../core/objects.js';

function putItem(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return null;
  level.objects = next;
  return o;
}

const wideOf = (r) => (r.along ? r.along[0] !== 0 : r.x1 - r.x0 >= r.z1 - r.z0);

function axes(r) {
  const wide = wideOf(r);
  return {
    a0: wide ? r.x0 : r.z0, a1: wide ? r.x1 : r.z1, b0: wide ? r.z0 : r.x0, b1: wide ? r.z1 : r.x1,
    at: (a, b) => (wide ? [a, b] : [b, a]),
    alongRot: wide ? 0 : 1,
    acrossRot: wide ? 1 : 0,
    faceB: (s) => (wide ? (s > 0 ? 0 : 2) : (s > 0 ? 3 : 1)),
  };
}

/** T-baneperrong: gul taktil sikkerhetsstripe mot sporet, benker, hengende stasjonsskilt, avgangstavler og automater. */
function platform(level, rand, r) {
  const ax = axes(r);
  const rot = r.front ? rotOf(r.front) : ax.faceB(1);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  // Gul sikkerhetsstripe langs perrongkanten mot sporet.
  const edgeB = r.front && ((r.front[0] > 0 || r.front[1] > 0) ? ax.b1 : ax.b0);
  if (edgeB !== undefined) {
    for (let a = ax.a0 + 2; a <= ax.a1 - 2; a += 4) {
      const [x, z] = ax.at(a, edgeB);
      putItem(level, { id: 'subwayedge', x, z, rot: ax.alongRot });
    }
  }
  for (let a = ax.a0 + 3; a <= ax.a1 - 3; a += 6) {
    const [x, z] = ax.at(a, midB);
    if (!r.fronts.has(z * level.w + x)) put(level, rand() < 0.65 ? 'mallbench' : 'indoorbench', x, z, rot);
  }
  // Hengende opplyste stasjonsskilt under taket langs perrongen.
  for (let a = ax.a0 + 5, s = 0; a <= ax.a1 - 5; a += 10, s++) {
    const [x, z] = ax.at(a, midB);
    putItem(level, { id: 'subwaysign', x, z, rot: ax.alongRot, v: s % 4 });
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['fids', 'fids', 'cardmachine', 'clock', 'soda', 'trashcan', 'trashcan', 'exitsign', 'extinguisher', 'fusebox']);
}

/** Sporgrøft i T-banen: togskinner og tresviller hele veien, og en parkert, opplyst T-banevogn oppå skinnene (lift: 0,08). */
function trackbed(level, rand, r) {
  const ax = axes(r);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  for (let a = ax.a0 + 2; a <= ax.a1 - 2; a += 4) {
    const [x, z] = ax.at(a, midB);
    putItem(level, { id: 'subwaytrack', x, z, rot: ax.alongRot });
  }
  // Parker en hel T-banevogn rett oppå stålskinnene langs perrongen (prøv både vest-, øst- og midtdelen): den moderne på 11,5 m,
  // eller – på annenhver perrong der det er plass – den gamle, grønne på 12,9 m. Valget følger perrongen, ikke frøet.
  const len = ax.a1 - ax.a0 + 1;
  const old = len >= 14 && (ax.a0 * 7 + midB * 3) % 2 === 1;
  const half = old ? 6 : 5;
  if (len >= 12) {
    for (const frac of [0.22, 0.78, 0.35, 0.65, 0.5]) {
      const carA = Math.min(ax.a1 - half, Math.max(ax.a0 + half, Math.floor(ax.a0 + len * frac)));
      const [cx, cz] = ax.at(carA, midB);
      if (putItem(level, { id: old ? 'oldmetrocar' : 'subwaycar', x: cx, z: cz, rot: ax.alongRot, lift: 0.08 })) break;
    }
  }
}

/** Fordelingshall i T-banen: billettskranke, ekte sperreporter (turnstiles), stasjonsskilt, benker og avgangstavler. */
function subconcourse(level, rand, r) {
  const ax = axes(r);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  // Sperrelinje av T-bane-sperreporter med god gangbredde imellom.
  for (let a = ax.a0 + 4; a <= ax.a1 - 4; a += 4) {
    const [x, z] = ax.at(a, midB);
    if (!r.fronts.has(z * level.w + x)) put(level, 'turnstile', x, z, ax.alongRot);
  }
  for (let a = ax.a0 + 5, s = 2; a <= ax.a1 - 5; a += 9, s++) {
    const [x, z] = ax.at(a, Math.max(ax.b0 + 2, midB - 3));
    if (!r.fronts.has(z * level.w + x)) put(level, 'mallbench', x, z, ax.faceB(1));
    putItem(level, { id: 'subwaysign', x, z, rot: ax.alongRot, v: s % 4 });
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['receptiondesk', 'cardmachine', 'cardmachine', 'fids', 'fids', 'soda', 'soda', 'clock', 'trashcan', 'luggage', 'exitsign', 'extinguisher']);
}

/** Overgangstunnel i T-banen: sparsom med hengende skilt, benker, automater, klokker og søppelbøtter mot veggene. */
function subtunnel(level, rand, r) {
  const ax = axes(r);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  for (let a = ax.a0 + 6, s = 2; a <= ax.a1 - 6; a += 14, s++) {
    const [x, z] = ax.at(a, midB);
    putItem(level, { id: 'subwaysign', x, z, rot: ax.acrossRot, v: s % 4 });
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['indoorbench', 'soda', 'clock', 'trashcan', 'exitsign', 'fusebox', 'extinguisher']);
}

/** Arkadegulv: rader av arkademaskiner og flipperspill rygg-mot-rygg i øyer, og flere langs veggene. */
function arcadefloor(level, rand, r) {
  const ax = axes(r);
  let placed = 0;
  for (let b = ax.b0 + 3; b <= ax.b1 - 3 && placed < 46; b += 5) {
    for (let a = ax.a0 + 3; a <= ax.a1 - 3 && placed < 46; a += 2) {
      if ((a - ax.a0) % 8 === 1) continue; // tverrgang mellom øyene
      const [x1, z1] = ax.at(a, b);
      const id = rand() < 0.72 ? 'arcade2' : 'pinball';
      if (!r.fronts.has(z1 * level.w + x1) && put(level, id, x1, z1, ax.faceB(-1))) placed++;
      if (b + 1 <= ax.b1 - 2) {
        const [x2, z2] = ax.at(a, b + 1);
        const id2 = rand() < 0.72 ? 'arcade2' : 'pinball';
        if (!r.fronts.has(z2 * level.w + x2) && put(level, id2, x2, z2, ax.faceB(1))) placed++;
      }
    }
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  const extra = [...Array(Math.min(10, Math.floor(walls.length / 4))).fill('arcade2'), 'clawmachine', 'clawmachine', 'clawmachine', 'neonwave', 'neonwave', 'neonwave', 'neonsign', 'neonsign', 'tokenmachine', 'skeeball', 'skeeball', 'pinball', 'pinball', 'soda', 'soda', 'boombox', 'tv', 'exitsign'];
  alongWalls(level, rand, walls, extra);
}

/** Snack- og premiehjørne i arkadehallen: disk med kasseapparat, premiebord, sittebåser og brusautomater. */
function snackbay(level, rand, r) {
  const ax = axes(r);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  for (let a = ax.a0 + 3; a <= ax.a1 - 3; a += 5) {
    const [x, z] = ax.at(a, midB);
    if (!r.fronts.has(z * level.w + x)) put(level, rand() < 0.55 ? 'dinerset' : 'cafetable', x, z, ax.alongRot);
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['prizewall', 'prizewall', 'neonwave', 'neonsign', 'clawmachine', 'counter', 'counter', 'displaytable', 'soda', 'soda', 'minifridge', 'trashcan', 'clock', 'exitsign']);
  const c = level.objects.findLast((o) => o.id === 'counter');
  if (c) put(level, 'register', c.x, c.z, c.rot);
}

/** Arkadelounge: sittegrupper, flipperspill, TV og boombox. */
function arcadelounge(level, rand, r) {
  const ax = axes(r);
  for (let b = ax.b0 + 3; b <= ax.b1 - 3; b += 5) {
    for (let a = ax.a0 + 3; a <= ax.a1 - 3; a += 6) {
      const [x, z] = ax.at(a, b);
      if (!r.fronts.has(z * level.w + x)) put(level, rand() < 0.35 ? 'airhockey' : rand() < 0.5 ? 'dinerset' : 'cafetable', x, z, ax.alongRot);
    }
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['neonwave', 'neonwave', 'neonsign', 'neonsign', 'clawmachine', 'clawmachine', 'arcade2', 'arcade2', 'pinball', 'pinball', 'sofa', 'soda', 'tvbench', 'boombox', 'trashcan', 'exitsign']);
}

/** Supermarkedgulv: lange, rette reolganger med varer (én avdeling per rad), frysedisker, midtgangsskilt og kjøl og frys langs veggene. */
function marketfloor(level, rand, r) {
  const ax = axes(r);
  let placed = 0;
  let aisleNum = 0;
  for (let b = ax.b0 + 3; b <= ax.b1 - 3 && placed < 56; b += 4, aisleNum++) {
    const useFreezer = aisleNum === 0 && ax.b1 - ax.b0 >= 12;
    const empty = rand() < 0.2; // en rad her og der står tom
    for (let a = ax.a0 + 3; a <= ax.a1 - 3 && placed < 56; a += useFreezer || empty ? 3 : 2) {
      if (Math.abs(a - Math.floor((ax.a0 + ax.a1) / 2)) <= 1) continue; // bred tverrgang midt gjennom butikken
      const [x, z] = ax.at(a, b);
      if (r.fronts.has(z * level.w + x)) continue;
      if (putItem(level, { id: useFreezer ? 'freezer' : empty ? 'gondola' : 'marketaisle', x, z, rot: ax.alongRot, ...(useFreezer || empty ? {} : { v: aisleNum % 6 }) })) placed++;
    }
    const [ex, ez] = ax.at(ax.a0 + 1, b);
    if (!r.fronts.has(ez * level.w + ex) && rand() < 0.6) put(level, ['displaytable', 'promostack', 'producestand'][Math.floor(rand() * 3)], ex, ez, ax.acrossRot);
    // Hengende midtgangsskilt i gangen ved siden av reolen.
    if (b + 2 <= ax.b1 - 2) {
      const [sx, sz] = ax.at(Math.floor((ax.a0 + ax.a1) / 2), b + 2);
      putItem(level, { id: 'aislesign', x: sx, z: sz, rot: ax.acrossRot, v: aisleNum % 5 });
    }
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['chillerwall', 'freezerdoors', 'chillerwall', 'soda', 'clock', 'exitsign', 'extinguisher', 'shoppingcart', 'mopbucket']);
}

/** Kasselinje foran i supermarkedet: jevne kassedisker med kasseapparater, hengende CHECKOUT-skilt og køstolper. */
function checkout(level, rand, r) {
  const ax = axes(r);
  const midB = Math.floor((ax.b0 + ax.b1) / 2);
  for (let a = ax.a0 + 3; a <= ax.a1 - 3; a += 5) {
    const [x, z] = ax.at(a, midB);
    if (r.fronts.has(z * level.w + x)) continue;
    if (put(level, 'counter', x, z, ax.acrossRot)) put(level, 'register', x, z, ax.acrossRot);
  }
  const [sx, sz] = ax.at(Math.floor((ax.a0 + ax.a1) / 2), midB);
  putItem(level, { id: 'aislesign', x: sx, z: sz, rot: ax.alongRot, v: 5 });
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['cartrow', 'promostack', 'basketstack', 'soda', 'trashcan', 'clock', 'exitsign', 'stanchion']);
}

/** Engroslager / varehus: rader med pallreoler, og paller og store pappesker langs endene. */
function warehousebay(level, rand, r) {
  const ax = axes(r);
  let placed = 0;
  for (let b = ax.b0 + 3; b <= ax.b1 - 3 && placed < 54; b += 4) {
    for (let a = ax.a0 + 3; a <= ax.a1 - 3 && placed < 54; a += 3) {
      if (Math.abs(a - Math.floor((ax.a0 + ax.a1) / 2)) <= 1) continue;
      const [x, z] = ax.at(a, b);
      const id = rand() < 0.75 ? 'palletrack' : 'palletstack';
      if (!r.fronts.has(z * level.w + x) && put(level, id, x, z, ax.alongRot)) placed++;
    }
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['palletstack', 'metalshelf', 'cardboxbig', 'palletstack', 'cardbox', 'shoppingcart', 'mopbucket', 'extinguisher', 'exitsign']);
}

/** Baklager i supermarkedet: tett med metallreoler, pappesker, kjøleskap og vaskebøtte. */
function marketstock(level, rand, r) {
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, ['metalshelf', 'palletstack', 'metalshelf', 'cardboxbig', 'palletstack', 'cardbox', 'fridge', 'mopbucket', 'fusebox', 'trashcan']);
}

export const BIOME_ROOMS = {
  platform, trackbed, subconcourse, subtunnel,
  arcadefloor, snackbay, arcadelounge,
  marketfloor, checkout, warehousebay, marketstock,
};
