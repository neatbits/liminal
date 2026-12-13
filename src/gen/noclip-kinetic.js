// Fysiske hendelser i Noclip (knyttet til SoftPhysics): plutselige, ekte bevegelser på løse gjenstander i rommet
// (veltet lampe, stol som sklir eller kommer flyvende tvers over gangen, baller som ruller ut, brak rundt hjørnet,
// eller et kort strømrykk). Tett og engasjerende på nivå 2–10, så sjeldent og uforutsigbart spredt videre (14–94).
// Helt av i stemningen Normal; aktivt fra nivå 2 når spilleren har valgt Liminal, Abandoned eller Uncanny. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { canBeLoose, isLooseInstance } from '../core/loose-props.js';
import { SEAM } from './zone-corridor.js';

/** Glidet (chairSlide): andel av farten i kineticImpulse (3–4 m/s → 1,7–2,2 m/s), av spinnet, og hvor lenge (s): 1–1,5 m bortover. */
export const GLIDE = Object.freeze({ speed: 0.55, spin: 0.35, time: 1.3 });

export const KINETIC_KINDS = Object.freeze(['tipOver', 'chairSlide', 'chairFling', 'rollOut', 'cornerCrash', 'jolt']);

/**
 * Kuratert plan: nivå (1–100) → fysisk hendelse.
 * Nivå 2–10 har hver sin skreddersydde hendelse for å skape liv og spenning fra starten;
 * videre utover (14–94) skjer det bare på utvalgte nivåer (ca. hvert 3.–5.) så man aldri vet når det skjer.
 */
export const KINETIC_PLAN = Object.freeze({
  // Første ti nivåer (2–10): tydelig stigning fra subtilt til dramatisk, tilpasset hvert nivås faktiske møbler.
  2: {
    kind: 'tipOver',
    prefer: ['desklamp', 'mug', 'laptop', 'coffeebrewer', 'trashcan'], // står ingen lampe ved veien: en papirkurv på gulvet
    minX: 0.22,
    earlyAmbience: 'typing',
    secondary: { kind: 'chairSlide', prefer: ['officechair'], minX: 0.56, strength: 0.9 },
  },
  3: {
    kind: 'chairFling',
    prefer: ['mopbucket', 'cardboxbig', 'cardbox', 'trashcan'],
    minX: 0.28,
    strength: 0.72,
    earlyAmbience: 'announce',
  },
  4: {
    kind: 'jolt',
    prefer: ['trashcan', 'plasticchair', 'suitcase', 'cardbox'],
    minX: 0.3,
    count: 2,
    lightDip: true,
    earlyAmbience: 'doorclose',
  },
  5: {
    kind: 'rollOut',
    prefer: ['playball', 'softcube', 'dryduck'],
    minX: 0.22,
    count: 3,
    secondary: { kind: 'tipOver', prefer: ['softcube', 'softpillar', 'dryduck'], minX: 0.58, strength: 0.85 },
  },
  6: {
    kind: 'chairFling',
    prefer: ['woodenchair', 'foldingchair', 'plasticchair', 'dinerchair'],
    minX: 0.3,
    strength: 0.85,
  },
  7: {
    kind: 'cornerCrash',
    prefer: ['desklamp', 'officechair', 'mug'],
    minX: 0.32,
    count: 2,
  },
  8: {
    kind: 'chairSlide',
    prefer: ['cafechair', 'stanchion'],
    minX: 0.26,
    count: 2,
    strength: 0.92,
  },
  9: {
    kind: 'jolt',
    prefer: ['plasticchair', 'trashcan'],
    minX: 0.32,
    count: 2,
    lightDip: true,
  },
  10: {
    kind: 'chairFling',
    prefer: ['trashcan', 'plasticchair'],
    minX: 0.3,
    strength: 0.92,
    earlyAmbience: 'liftding',
  },

  // Utvalgte nivåer videre (14–94): spredt og uforutsigbart, tilpasset biomet og faktiske løse gjenstander.
  // 14 er scenen med stolene skjøvet inn mot pultene (gen/scene-office.js): bare de som står der, ingen nye stoler midt i.
  14: { kind: 'chairSlide', prefer: ['officechair'], minX: 0.34, count: 3, strength: 1.0, markOnly: true },
  16: { kind: 'tipOver', prefer: ['desklamp', 'tablelamp', 'woodenchair'], minX: 0.32, strength: 0.95 },
  21: {
    kind: 'tipOver',
    prefer: ['bankerslamp', 'mug', 'librarychair'], // lampene står sjelden ved veien: da en lesesalsstol
    minX: 0.28,
    strength: 0.95,
    secondary: { kind: 'chairSlide', prefer: ['librarychair', 'cafechair'], minX: 0.62, strength: 0.9 },
  },
  // 23 er en stor, åpen hall uten noe å gjemme et brak bak: noe velter foran en i stedet.
  23: { kind: 'tipOver', prefer: ['desklamp', 'mug', 'officechair'], minX: 0.3, count: 2 },
  // (Ikke 27: hovedveien går tvers gjennom kjempeballbingen, og det er ikke gulv der noe kan rulle ut.)
  31: { kind: 'chairFling', prefer: ['woodenchair', 'foldingchair'], minX: 0.34, strength: 0.95 },
  35: { kind: 'jolt', prefer: ['cardbox', 'woodenchair', 'foldingchair'], minX: 0.32, count: 3, lightDip: true, strength: 1.0 },
  43: { kind: 'chairSlide', prefer: ['plasticchair', 'officechair'], minX: 0.3, count: 3, strength: 1.0 },
  51: { kind: 'chairFling', prefer: ['woodenchair', 'stanchion', 'cardbox'], minX: 0.34, strength: 1.0 },
  55: { kind: 'rollOut', prefer: ['playball', 'softcube'], minX: 0.3, count: 4, strength: 1.0 },
  62: { kind: 'chairSlide', prefer: ['stanchion', 'luggagecart'], minX: 0.34, count: 2, strength: 0.95 },
  66: { kind: 'chairSlide', prefer: ['medicaltrolley', 'foldingchair'], minX: 0.32, count: 2, strength: 1.05 },
  70: { kind: 'tipOver', prefer: ['desklamp', 'laptop', 'officechair'], minX: 0.34, count: 2, strength: 1.0 },
  73: { kind: 'jolt', prefer: ['dryduck', 'foldingchair', 'cardbox'], minX: 0.32, count: 3, lightDip: true, strength: 1.05 },
  80: { kind: 'cornerCrash', prefer: ['desklamp', 'foldingchair', 'officechair'], minX: 0.35, count: 2, strength: 1.05 },
  85: { kind: 'chairFling', prefer: ['officechair', 'desklamp', 'mug'], minX: 0.32, count: 2, strength: 1.05 },
  89: { kind: 'jolt', prefer: ['foldingchair'], minX: 0.34, count: 2, lightDip: true, strength: 1.05 },
  92: { kind: 'chairFling', prefer: ['woodenchair', 'plasticchair'], minX: 0.34, count: 2, strength: 1.1 },
  94: { kind: 'rollOut', prefer: ['playball', 'softcube'], minX: 0.3, count: 5, strength: 1.05 },
});

/** Returnerer fysisk hendelsesspesifikasjon for nivået (1–100), eller null i Normal-stemning / uten hendelse. */
export function kineticSpec(depth, cap = null) {
  if (cap === 'normal') return null;
  return KINETIC_PLAN[depth] ?? null;
}

/** Er objektet en trygg, lett gjenstand som kan dyttes/veltes (aldri nøkler, sperreting, brev, kassetter eller digre skumblokker)? */
export function isKineticProp(o, { fixedOk = false } = {}) {
  // fixedOk: utleggingen kan merke en fast ting (o.fixed), og merket gjør den løs; under spillet bare de som er løse.
  if (!o || !(fixedOk ? canBeLoose : isLooseInstance)(o, OBJECTS)) return false;
  if (o.shiftHidden || o.gate || o.opens !== undefined || o.surveyor || o.ring || o.wrongDuck || o.vanish) return false;
  const def = OBJECTS[o.id];
  if (def.soft && def.size && def.size[0] * def.size[1] * def.size[2] > 0.4) return false;
  return true;
}

/** Fri sikt i rutenettet mellom to punkter (stopper ved vegg eller søyle). */
export function hasLineOfSight(level, ax, az, bx, bz) {
  const dist = Math.hypot(bx - ax, bz - az);
  if (dist < 0.4) return true;
  const steps = Math.ceil(dist / 0.35);
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const tile = getTile(level, Math.floor(ax + (bx - ax) * t), Math.floor(az + (bz - az) * t));
    if (tile === TILE.WALL || tile === TILE.PILLAR) return false;
  }
  return true;
}

/**
 * Hvor tingen må stå for at hendelsen skal merkes: det man skal se, står nær nok (lenger unna enn 8–9 m flyttet en kopp seg en
 * halv meter uten at man så det) og midt i synsfeltet (cos 53°: innenfor skjermen, ikke i kanten av den). Brak rundt hjørnet og
 * strømrykket kan være bak eller ved siden av.
 */
export function kineticView(kind) {
  if (kind === 'cornerCrash') return { minD: 4.0, maxD: 12.0, minDot: -0.1 };
  if (kind === 'jolt') return { minD: 2.0, maxD: 9.0, minDot: -0.35 };
  if (kind === 'chairFling' || kind === 'rollOut') return { minD: 3.0, maxD: 9.0, minDot: 0.6 };
  return { minD: 2.4, maxD: 8.0, minDot: 0.6 };
}

/** Retningsvektorer fra walker.yaw: fremover og til høyre. */
function basis(yaw) {
  return { fx: -Math.sin(yaw), fz: -Math.cos(yaw), rx: Math.cos(yaw), rz: -Math.sin(yaw) };
}

/**
 * Velger 1..count passende løse gjenstander i nivået for en fysisk hendelse basert på spillerens posisjon og blikkretning.
 * Returnerer liste av { i, x, y, z, id, dist, seen }.
 */
export function pickKineticTargets(level, poseOf, player, spec, used = new Set()) {
  const objects = level.objects ?? [];
  const { fx, fz } = basis(player.yaw);
  const prefer = spec.prefer ?? [];
  const want = spec.count ?? 1;
  const isCorner = spec.kind === 'cornerCrash';
  const isJolt = spec.kind === 'jolt';
  const { minD, maxD, minDot } = kineticView(spec.kind);

  // spec.mark: bare tingene som ble lagt ut til denne hendelsen (o.kinetic), så lenge noen av dem er igjen.
  // spec.late: man gikk en annen vei, så hvilken som helst ting – men ikke det som er lagt ut til den andre hendelsen.
  const mark = spec.mark && !spec.late && objects.some((o, i) => o.kinetic === spec.mark && !used.has(i)) ? spec.mark : 0;
  const candidates = [];
  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    // Det som er lagt ut til den andre hendelsen i nivået, venter på den.
    if (used.has(i) || !isKineticProp(o) || (mark && o.kinetic !== mark) || (spec.mark && o.kinetic && o.kinetic !== spec.mark)) continue;
    if (o.x <= SEAM.S || o.x >= level.w - SEAM.S - 1 || getTile(level, o.x, o.z) !== TILE.FLOOR) continue;
    const p = poseOf(o, i);
    if (!p) continue;
    const dx = p.x - player.x;
    const dz = p.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minD || dist > maxD) continue;
    const dot = (dx * fx + dz * fz) / dist;
    if (dot < minDot) continue;
    const seen = hasLineOfSight(level, player.x, player.z, p.x, p.z);
    if (!isCorner && !isJolt && !seen) continue;
    // Brak rundt hjørnet: det man hører, ikke ser (en bordlampe som fløy tre meter midt i synet var ikke et brak rundt hjørnet).
    if (isCorner && seen && !spec.late) continue;
    const prefIdx = prefer.indexOf(o.id);
    // Tingene lagt ut til hendelsen (gen/noclip-kinetic-place.js: o.kinetic) går foran alt annet.
    const prefScore = (o.kinetic && o.kinetic === spec.mark ? 400 : 0) +(prefIdx >= 0 ? 100 + (prefer.length - prefIdx) * 18 : 0);
    // Idealavstand: midt i synsfeltet for synlige hendelser, eller rett rundt et hjørne (ikke sett) for cornerCrash.
    const ideal = isCorner ? 7 : 5;
    const score = prefScore + (isCorner ? (seen ? 0 : 28) : dot * 20) - Math.abs(dist - ideal) * 2.2;
    candidates.push({ i, x: p.x, y: p.y, z: p.z, id: o.id, dist, seen, score });
  }
  if (!candidates.length) return [];
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, want);
}

/** Retning bort fra tilstøtende vegger/søyler rundt (x, z), så ting aldri sparkes rett inn i veggen bak et bord. */
function awayFromWalls(level, x, z) {
  if (!level) return [0, 0];
  const [tx, tz] = [Math.floor(x), Math.floor(z)];
  let ox = 0;
  let oz = 0;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = getTile(level, tx + dx, tz + dz);
    if (t === TILE.WALL || t === TILE.PILLAR) { ox -= dx; oz -= dz; }
  }
  const len = Math.hypot(ox, oz);
  return len > 0 ? [ox / len, oz / len] : [0, 0];
}

/**
 * Beregner hastighets- og rotasjonsimpuls { vx, vy, vz, ax, ay, az } for ett valgt mål.
 * `chairFling` kaster alltid på tvers foran spilleren (aldri rett i ansiktet); med `level` styres
 * impulsen også bort fra vegger rett bak et bord/disk så tingen faktisk flyr ut i rommet.
 */
/** Fri lengde (m, høyst max) fra (x, z) i retningen (dx, dz) før en vegg eller søyle. */
function freeRun(level, x, z, dx, dz, max = 3) {
  if (!level) return max;
  for (let d = 0.5; d <= max; d += 0.5) {
    const t = getTile(level, Math.floor(x + dx * d), Math.floor(z + dz * d));
    if (t === TILE.WALL || t === TILE.PILLAR) return d - 0.5;
  }
  return max;
}

export function kineticImpulse(kind, player, target, strength = 1, slot = 0, level = null) {
  const { fx, fz, rx, rz } = basis(player.yaw);
  const dx = target.x - player.x;
  const dz = target.z - player.z;
  const dist = Math.max(0.5, Math.hypot(dx, dz));
  // Retning mot spilleren (normalisert) og hvilken side av blikklinjen tingen står på.
  const toPx = -dx / dist;
  const toPz = -dz / dist;
  const side = dx * rx + dz * rz;
  const cross = side >= 0 ? -1 : 1; // kryss alltid forbi midten foran spilleren
  const s = strength;
  const sign = slot % 2 === 0 ? 1 : -1;
  const [wx, wz] = awayFromWalls(level, target.x, target.z);
  const clear = (vx, vz, push = 2.0) => {
    if (!wx && !wz) return [vx, vz];
    const into = vx * wx + vz * wz;
    const add = into < push ? push - into : 0;
    return [vx + wx * add, vz + wz * add];
  };

  if (kind === 'tipOver') {
    // Tipp av bord/hylle: skyv ut fra veggen/bordkanten mot åpent gulv + skarp vipp-rotasjon.
    const [vx, vz] = clear((toPx * 0.8 + cross * rx * 0.35) * 3.1 * s, (toPz * 0.8 + cross * rz * 0.35) * 3.1 * s, 2.8 * s);
    return { vx, vy: 1.55 * s, vz, ax: (6.8 * sign) * s, ay: 2.2 * cross, az: (-6.4 * cross) * s };
  }
  if (kind === 'chairSlide') {
    // Stol/vogn som brått sklir eller ruller ut fra pulten/bordet og skrått ut i gangen foran deg.
    const sp = (3.4 + (slot % 3) * 0.45) * s;
    const [vx, vz] = clear((toPx * 0.55 + cross * rx * 0.75) * sp, (toPz * 0.55 + cross * rz * 0.75) * sp, 2.2 * s);
    return { vx, vy: 0.42 * s, vz, ax: 0.8 * cross, ay: (3.8 * cross * sign) * s, az: 0.8 * sign };
  }
  if (kind === 'chairFling') {
    // Flyvende stol/bøtte: skytes dramatisk tvers over korridoren et par meter foran spilleren.
    // I en smal gang (to ruter) smalt stolen i veggen på andre siden og ble liggende en halv meter unna (nivå 31, 85):
    // da skytes den bortover gangen, bort fra en, i stedet.
    const narrow = freeRun(level, target.x, target.z, cross * rx, cross * rz) < 2;
    const [ux, uz] = narrow ? [cross * rx * 0.3 + fx * 0.95, cross * rz * 0.3 + fz * 0.95] : [cross * rx * 0.94 + fx * 0.14, cross * rz * 0.94 + fz * 0.14];
    const sp = (5.4 + (slot % 2) * 0.7) * s;
    const [vx, vz] = clear(ux * sp, uz * sp, (narrow ? 0.6 : 2.6) * s);
    return { vx, vy: (1.75 + (slot % 2) * 0.25) * s, vz, ax: (5.8 * cross) * s, ay: (4.8 * sign) * s, az: (6.4 * cross) * s };
  }
  if (kind === 'rollOut') {
    // Baller/klosser som kommer trillende ut mot et punkt ca. 2 m foran spilleren.
    const aimX = player.x + fx * 2.0 + rx * (slot - 1) * 0.55;
    const aimZ = player.z + fz * 2.0 + rz * (slot - 1) * 0.55;
    const ax = aimX - target.x;
    const az = aimZ - target.z;
    const ad = Math.max(0.5, Math.hypot(ax, az));
    const sp = (3.8 + (slot % 3) * 0.55) * s;
    const [vx, vz] = clear((ax / ad) * sp, (az / ad) * sp, 1.8 * s);
    return { vx, vy: (1.45 + (slot % 2) * 0.25) * s, vz, ax: 3.5 * sign, ay: 1.5 * cross, az: -3.5 * cross };
  }
  if (kind === 'cornerCrash') {
    // Krasj rett rundt hjørnet: kraftig vipp og sleng så den smeller i gulv/vegg flere ganger.
    const [vx, vz] = clear((toPx * 0.55 + cross * rx * 0.75) * 3.6 * s, (toPz * 0.55 + cross * rz * 0.75) * 3.6 * s, 2.4 * s);
    return { vx, vy: 1.45 * s, vz, ax: 7.4 * sign * s, ay: 4.0 * cross, az: 6.6 * cross * s };
  }
  // jolt: plutselig rykk/hopp samtidig med et kort lysdipp.
  const [vx, vz] = clear((toPx * 0.65 + cross * rx * 0.55) * 2.2 * s, (toPz * 0.65 + cross * rz * 0.55) * 2.2 * s, 2.0 * s);
  return { vx, vy: (2.05 + (slot % 2) * 0.35) * s, vz, ax: 5.8 * sign * s, ay: 3.4 * cross, az: -5.0 * cross * s };
}
