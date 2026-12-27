// Ferdige 3D-modeller (gjenstander) i rommet. `level.objects` er en liste med
// { id, x, z, rot, v? } – id i OBJECTS (object-catalog.js), v = valgfri variant (farge), (x, z) er ruten og rot kvarte omdreininger med klokken
// sett ovenfra (0 = forsiden mot +z, sør i skissen). Som sklielisten endres listen aldri på
// stedet. Gjenstander står midt i ruten eller inntil veggen bak seg; store gjenstander kan
// stikke inn i naboruter. Små gjenstander settes oppå en flate (`surface`, f.eks. et
// skrivebord) som dekker ruten, og flytende (`floats`) kan ligge i vannet. Ren logikk.
import { TILE, getTile, inBounds } from './level.js';
import { cornerShape } from './corners.js';
import { pillarsTouchBox } from './pillars.js';
import { getTheme } from './themes.js';
import { floorAt, ceilingAt } from './heights.js';
import { OBJECTS } from './object-catalog.js';
import { isLooseInstance } from './loose-props.js';
import { FACING, objectBox, objectPose, overlaps, poser } from './object-pose.js';
import { tipFromJSON } from './object-tip.js';
import { potCollider } from './object-pot.js';
import { scaleFromJSON, surfaceOf, legColliders, scaleOf } from './object-scale.js';

export { OBJECTS, OBJECT_IDS } from './object-catalog.js';
export { FACING, objectBox, objectPose, poser } from './object-pose.js';
export { objectGround, walkBlockers } from './object-walk.js';

export const MAX_OBJECTS = 400;
export const STEP_OVER = 0.15; // m: gjenstander på gulvet som er lavere enn dette (et teppe, en boks, papir), går man over

/** Går man over gjenstanden (lav, på gulvet), i stedet for rundt? Kollisjonen (world/collision.js) og veisjekken (gen/zone-paths.js). */
export const stepOver = (def) => !!def && !def.mount && (def.size?.[1] ?? 1) < STEP_OVER;

const list = (level) => level.objects ?? [];
const covers = (b, x, z) => x > b[0] && x < b[2] && z > b[1] && z < b[3];

/** Gjenstandene som står i ruten eller dekker midten av den, øverste først (indekser). */
export function objectsAt(level, x, z) {
  const hits = [];
  const pose = poser(level);
  list(level).forEach((o, i) => {
    if (!OBJECTS[o.id]) return;
    const p = pose(o);
    if ((o.x === x && o.z === z) || covers(objectBox(p), x + 0.5, z + 0.5)) hits.push([i, p.y]);
  });
  return hits.sort((a, b) => b[1] - a[1]).map(([i]) => i);
}

/** Får gjenstanden plass i rommet med listen `objects` (der den selv er med)? */
export function objectFits(level, o, objects = list(level)) {
  const def = OBJECTS[o.id];
  // Scenene i overgangene i Noclip (o.seam) er lagt for hånd i karmer, inntil og inn i vegger: de har egne regler og tester
  // (gen/seam-pieces.js, test/seam-pieces.test.js). Andre gjenstander må fortsatt ikke stå i dem (lista under).
  if (o.seam !== undefined && def) return true;
  const tile = getTile(level, o.x, o.z);
  if (!def || !(tile === TILE.FLOOR || ((def.floats || def.inWater || (def.pit && getTheme(level.theme).pit === 'balls')) && tile === TILE.WATER))) return false;
  // På veggen: det må være vegg bak.
  if (def.mount === 'wall' && getTile(level, o.x - FACING[o.rot & 3][0], o.z - FACING[o.rot & 3][1]) !== TILE.WALL) return false;
  const pose = poser({ ...level, objects });
  const p = pose(o);
  const box = objectBox(p);
  if (pillarsTouchBox(level, box)) return false;
  if (def.backWall && !wallBehind(level, box, o.rot)) return false;
  if(def.fullSupport)for(const q of objects) {
    const surface = OBJECTS[q.id]?.surface && surfaceOf(q);
    if(!surface)continue;
    const support = pose(q), b = objectBox(support);
    if(Math.abs(p.y-support.y-surface)>.01||p.x<b[0]||p.x>b[2]||p.z<b[1]||p.z>b[3])continue;
    if(box[0]<b[0]-.01||box[1]<b[1]-.01||box[2]>b[2]+.01||box[3]>b[3]+.01)return false;
  }
  // Alle ruter fotavtrykket dekker må være åpne (ikke vegg eller søyle). Et gjerde på kanten (edge) hører til sin egen rad av ruter.
  const across = FACING[o.rot & 3][0] === 0;
  const [zA, zB] = def.edge && across ? [o.z, o.z] : [Math.floor(box[1] + 0.02), Math.floor(box[3] - 0.02)];
  const [xA, xB] = def.edge && !across ? [o.x, o.x] : [Math.floor(box[0] + 0.02), Math.floor(box[2] - 0.02)];
  const [bx, bz] = FACING[o.rot & 3];
  for (let z = zA; z <= zB; z++) {
    for (let x = xA; x <= xB; x++) {
      const t = getTile(level, x, z);
      if (t === TILE.WALL || t === TILE.PILLAR || ((def.floats || def.inWater) && t !== TILE.WATER)) return false;
      // På veggen: vanlig vegg bak hele bredden – ikke halvveis foran et vindu (meta & 1, core/windows.js), en dør eller en åpning.
      // window: gjenstanden er selve vinduet (karmen på husene i landskapet), og hører hjemme der.
      if (def.mount === 'wall' && (getTile(level, x - bx, z - bz) !== TILE.WALL || (level.meta[(z - bz) * level.w + x - bx] & 1 && !def.window))) return false;
      if (def.structural && (t !== TILE.FLOOR || Math.abs(floorAt(level, x, z) - p.y) > 0.01 || ceilingAt(level, x, z) < p.y + p.h + 0.05)) return false;
      if (t === TILE.FLOOR && cornerShape(level, x, z)) return false; // skrått/avrundet hjørne
    }
  }
  for (const q of objects) {
    if (q === o || !OBJECTS[q.id] || o.inBed === q.id || q.inBed === o.id) continue; // inBed: ligger i senga (gen/mezzanine.js)
    if (def.edge && OBJECTS[q.id].edge) continue; // gjerdene møtes i hjørnene (stolpene)
    const qp = pose(q);
    if (!overlaps(box, objectBox(qp))) continue;
    // Den ene oppå den andre (på en flate eller en stabel) er greit; ellers står de i hverandre.
    if (p.y < qp.y + qp.h - 0.01 && qp.y < p.y + p.h - 0.01) return false;
  }
  return true;
}

/**
 * backWall (kiosken, som er bygget inn i veggen): ryggen står inntil vanlig vegg langs hele bredden – ikke et vindu, ikke en
 * åpning eller en vegg som slutter halvveis.
 */
function wallBehind(level, box, rot) {
  const [fx, fz] = FACING[rot & 3];
  const edge = fx ? (fx > 0 ? box[0] : box[2]) : (fz > 0 ? box[1] : box[3]); // ryggen
  if (Math.abs(edge - Math.round(edge)) > 0.05) return false; // står ikke inntil
  const line = Math.round(edge) - ((fx || fz) > 0 ? 1 : 0); // ruten bak
  const [a, b] = fx ? [box[1], box[3]] : [box[0], box[2]];
  for (let k = Math.floor(a + 0.02); k <= Math.floor(b - 0.02); k++) {
    const [x, z] = fx ? [line, k] : [k, line];
    if (getTile(level, x, z) !== TILE.WALL || level.meta[z * level.w + x] & 1) return false;
  }
  return true;
}

/**
 * Står det som henger på veggen (mount 'wall') eller må stå mot den (backWall), fortsatt mot vanlig vegg i hele bredden – ikke halvveis
 * foran et vindu, en dør eller en åpning? Bare veggen bak, ikke resten av objectFits: billig nok til å sjekke alle etter at vinduer
 * og hjørner er lagt inn (gen/index.js, gen/motifs.js windowWall). Alt annet: true.
 */
export function stillBacked(level, o) {
  const def = OBJECTS[o.id];
  if (!def || (def.mount !== 'wall' && !def.backWall)) return true;
  const box = objectBox(objectPose(level, o));
  if (def.backWall) return wallBehind(level, box, o.rot);
  const [bx, bz] = FACING[o.rot & 3];
  for (let z = Math.floor(box[1] + 0.02); z <= Math.floor(box[3] - 0.02); z++) {
    for (let x = Math.floor(box[0] + 0.02); x <= Math.floor(box[2] - 0.02); x++) {
      const back = (z - bz) * level.w + x - bx;
      if (getTile(level, x - bx, z - bz) !== TILE.WALL || (level.meta[back] & 1 && !def.window)) return false;
    }
  }
  return true;
}

/** Forsiden vekk fra en vegg ved siden av, så en ny gjenstand står med ryggen mot veggen. */
function autoRotation(level, x, z) {
  for (let rot = 0; rot < 4; rot++) {
    const [fx, fz] = FACING[rot];
    if (getTile(level, x - fx, z - fz) === TILE.WALL) return rot;
  }
  return 0;
}

/** Prøver retningene fra `rot` og utover; legger inn den første som får plass. */
function tryRotations(level, make, start, from) {
  for (let k = from; k < 4; k++) {
    const { t, objects } = make((start + k) % 4);
    if (objectFits(level, t, objects)) {
      level.objects = objects;
      return 1;
    }
  }
  return 0;
}

/**
 * Objektverktøyet: klikk på en gjenstand av samme slag snur den (kvart omdreining), ellers
 * settes en ny inn (oppå en flate om ruten har det); står noe i veien, snus det som står der.
 * Med erase fjernes den øverste gjenstanden i ruten. Returnerer antall endringer.
 */
export function placeObject(level, x, z, id, erase = false) {
  const objects = list(level);
  const hits = objectsAt(level, x, z);
  const turn = (i) =>
    tryRotations(level, (rot) => {
      const t = { ...objects[i], rot };
      return { t, objects: objects.map((q, j) => (j === i ? t : q)) };
    }, objects[i].rot, 1);
  if (erase) {
    if (!hits.length) return 0;
    level.objects = objects.filter((_, i) => i !== hits[0]);
    return 1;
  }
  const same = hits.find((i) => objects[i].id === id);
  if (same !== undefined) return turn(same);
  if (OBJECTS[id] && objects.length < MAX_OBJECTS) {
    const placed = tryRotations(level, (rot) => {
      const variants = OBJECTS[id].soft ? 8 : OBJECTS[id].loose?.radius ? 4 : 0;
      const t = { id, x, z, rot, ...(variants ? { v: (x * 7 + z * 13 + objects.length) % variants } : {}) };
      return { t, objects: [...objects, t] };
    }, autoRotation(level, x, z), 0);
    if (placed) return 1;
  }
  // Stupebrettet (walk) snus ikke av at noe annet settes i en rute det dekker.
  return hits.length && !OBJECTS[objects[hits[0]].id].walk ? turn(hits[0]) : 0;
}

/** Kollisjonsbokser { box: [x0, z0, x1, z1], bottom, top } for gjenstander som når inn i ruten. */
export function objectColliders(level, cx, cz) {
  const out = [];
  const cell = [cx, cz, cx + 1, cz + 1];
  const pose = poser(level);
  for (const o of list(level)) {
    const def = OBJECTS[o.id];
    if (!def || def.floats || def.walk || def.shell || isLooseInstance(o, OBJECTS)) continue; // shell: kledning (object-catalog-seam.js)
    if (o.shiftHidden && !o.shiftShown) continue; // usynlig til den dukker opp bak en (view3d/noclip-props.js): ingen usynlig hindring
    const reach = Math.max(3, Math.ceil((Math.max(def.size[0], def.size[2]) * scaleOf(o)) / 2) + 1); // store gjenstander (holmen med fyret)
    if (Math.abs(o.x - cx) > reach || Math.abs(o.z - cz) > reach) continue;
    const p = pose(o);
    const box = objectBox(p);
    if (!overlaps(box, cell, 0)) continue;
    // Med bein (o.legs, kjempebordet): bare beina og platen stenger, så man går under (core/object-scale.js).
    if (o.legs) out.push(...legColliders(p, o.legs, scaleOf(o)).filter((c) => overlaps(c.box, cell, 0)));
    else if (def.pot && !o.tip) { // plantene: bare potten (core/object-pot.js), man går gjennom bladene
      const pot = potCollider(o, p, def.pot);
      if (overlaps(pot.box, cell, 0)) out.push(pot);
    } else out.push({ box, bottom: p.y, top: p.y + p.h });
  }
  return out;
}

/** Fargen på lyset: gjenstandens, eller utgavens (glowColors, valgt som i propKey i world/props.js). */
const glowHex = (def, o) => def.glowColors ? def.glowColors[(o.v ?? (o.x * 7 + o.z * 13)) % def.glowColors.length] : def.glowColor;

/** Lyskilder fra skjermer (glow): punktet rett foran skjermen, { x, y, z, power, cx, cz }. */
export function glowSources(level) {
  const out = [];
  const pose = poser(level);
  for (const o of list(level)) {
    const def = OBJECTS[o.id];
    if (!def?.glow) continue;
    const p = pose(o);
    // Lykter (glowAt): lyset sitter i lykthodet, midt over gjenstanden – og de suser ikke som en skjerm (lamp, view3d/walkmode.js).
    // glowLow (lysekronen): lyser som en søyle ned til så høyt over gulvet, som taklysene i høye saler (world/lighting.js).
    if (def.glowAt !== undefined) {
      // glowOut (montrene i butikkene): så langt foran forsiden, så varene får lyset forfra.
      const reach = def.glowOut === undefined ? 0 : def.size[2] / 2 + def.glowOut;
      const [gx, gz] = [p.x + FACING[p.rot][0] * reach, p.z + FACING[p.rot][1] * reach];
      out.push({ x: gx, y: p.y + def.glowAt, z: gz, power: def.glow, cx: Math.floor(gx), cz: Math.floor(gz), lamp: true, ...(def.glowLow === undefined ? {} : { low: Math.min(p.y + def.glowAt, floorAt(level, o.x, o.z) + def.glowLow) }), ...(def.fire ? { fire: true } : {}), ...(glowHex(def, o) ? { hex: glowHex(def, o) } : {}) });
      continue;
    }
    const [fx, fz] = FACING[p.rot];
    const reach = (fx ? p.w : p.d) / 2 + 0.15;
    const x = p.x + fx * reach;
    const z = p.z + fz * reach;
    out.push({ x, y: p.y + p.h * 0.62, z, power: def.glow, cx: Math.floor(x), cz: Math.floor(z) });
  }
  return out;
}

/**
 * Gjenstander som er tatt ut av katalogen, og hva lagrede rom og lenker får i stedet (ellers ville de forsvunnet uten å si fra):
 * den rutete lenestolen (arm_chair) ble tatt ut 2026-11-21.
 */
export const RETIRED = { armchair: 'tubchair', campfire: 'camplight', campash: 'camplight', woodpile: 'campkit' }; // bålet ble campinglykta

/** Gjenstander fra en fil/lenke: kjente id-er innenfor rommet, hele ruter, rot 0–3 (tip/lift/off: object-tip.js; scale/legs: object-scale.js). */
export function objectsFromJSON(level, data) {
  if (data === undefined || data === null) return [];
  if (!Array.isArray(data)) throw new Error('Invalid objects in the room.');
  return data
    .slice(0, MAX_OBJECTS)
    .map((o) => {
      const v = Math.trunc(Number(o?.v));
      return { id: RETIRED[String(o?.id)] ?? String(o?.id), x: Math.trunc(Number(o?.x)), z: Math.trunc(Number(o?.z)), rot: Math.trunc(Number(o?.rot)) & 3, ...(v >= 0 && v < 16 ? { v } : {}), ...tipFromJSON(o), ...scaleFromJSON(o) };
    })
    .filter((o) => OBJECTS[o.id] && inBounds(level, o.x, o.z));
}
