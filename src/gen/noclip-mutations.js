// Radikale nivå-mutasjoner i Noclip (kalles fra gen/noclip-ambience.js): gir utvalgte nivåer et eget arkitektonisk
// eller sanselig særpreg uten å endre gangbarhet, skjøter, dører eller trapper:
//   overgrownFloor — ekte gressgulv (FINISH.LAWN) + trær/benker midt i et sterilt bygg
//   biomePatch     — en avgrenset rektangulær «fremmed lapp» (flis, gymsal, arkade, gress, kafé) sydd inn i gulvet
//   neonWalls      — alle taklys slukket; veggene i midtpartiet bades kun i fargede LED-striper
//   ceilShift      — ekstrem takhøyde (6,5 m katedraltak eller 2,2 m lavt trykk) på åpne gulvruter
//   propScale      — drømmeaktig forvrengt skala (0,72× eller 1,35×) på møbler i nivået
//   followLights   — flagg for følgelys (world/lighting.js + view3d/noclip-sense.js)
//   silentRoom     — flagg for 100 % dødsstille bakgrunn der bare dine egne fottrinn runger (audio/engine.js)
// Ren logikk.
import { TILE, LIGHT, getTile } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { SEAM } from './zone-corridor.js';

export const LEVEL_MUTATIONS = Object.freeze({
  17: { biomePatch: FINISH.TILES, ceilShift: 65 }, // enormt 6,5 m høyt Level 0 med steril flisøy i midten
  19: { followLights: true }, // «The Lights That Follow»: taklysene tenner foran deg og slukker bak
  20: { neonWalls: 1 }, // rosa LED-natt i Candy Playroom
  27: { propScale: 1.32 }, // overdimensjonerte lekeroms-møbler
  30: { overgrownFloor: true, silentRoom: true }, // gjengrodd, dødsstille bibliotek («The Frozen Lake»)
  32: { biomePatch: FINISH.ARCADE }, // mørk arkade-øy sydd inn i sent hotell
  33: { ceilShift: 22 }, // klaustrofobisk 2,2 m tak i fuktig Level 0
  40: { overgrownFloor: true }, // gress og trær som bryter gjennom ribbet kontor
  44: { biomePatch: FINISH.COURT }, // blank gymsal-flekk midt i mørkt Level 0
  45: { silentRoom: true }, // dødsstille hotellgang («The Idea of a Face»)
  46: { neonWalls: 5 }, // lilla UV-natt i Glowpark
  55: { propScale: 0.72 }, // dukkehus-små møbler
  56: { followLights: true }, // følgelys i mørk eksamensskole («Twice, Gently»)
  57: { ceilShift: 58 }, // 5,8 m monumentalt, tomt hotell
  64: { neonWalls: 3 }, // ravfarget maskinrom i kjeller
  66: { biomePatch: FINISH.LAWN }, // mose-/gresslapp midt i gammelt sykehus
  73: { neonWalls: 5 }, // lilla natt-arkade etter stengetid
  74: { ceilShift: 23 }, // lavt, dampende tak i dampbadet
  75: { followLights: true }, // følgelys i kald kjeller
  79: { biomePatch: FINISH.CAFE }, // lun kafé-øy midt i betong-kjellerparkering
  80: { propScale: 1.26, silentRoom: true }, // overdimensjonerte skolepulter i total stillhet
  85: { overgrownFloor: true }, // gjengrodd retrokontor
  89: { neonWalls: 8, silentRoom: true }, // nød-rød, dødsstille nattsykehusfløy
  92: { biomePatch: FINISH.TILES }, // hvit flissone midt i sommerskole
});

const NO_SCALE_IDS = new Set(['letter', 'key', 'chalkstick', 'walldoor', 'exitsign', 'clock', 'scoreboard', 'tv', 'radio', 'subwaycar', 'projectorbooth', 'pavillon', 'fountain']);

/** Indre gulvboks mellom gangene (aldri i skjøtene). */
function innerBox(level) {
  return [SEAM.S + 2, 2, level.w - SEAM.S - 3, level.h - 3];
}

/** Gjør midtpartiet om til gressgulv (FINISH.LAWN) og setter inn 3–4 trær/benker på ledige gulvruter. */
function applyOvergrown(level) {
  const [x0, z0, x1, z1] = innerBox(level);
  const taken = footprintCells(level);
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const rx = Math.max(4, (x1 - x0) * 0.28);
  const rz = Math.max(4, (z1 - z0) * 0.3);
  const spots = [];
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      if (level.tiles[i] !== TILE.FLOOR || level.floors[i]) continue;
      const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2;
      if (d <= 1 + 0.22 * Math.sin(x * 0.6 + z * 0.4)) {
        level.finish[i] = FINISH.LAWN;
        if (d < 0.7 && !taken.has(i)) spots.push([x, z]);
      }
    }
  }
  const flora = ['pottedtree', 'pottedpalm', 'gardenbench', 'leafyplant'];
  let placed = 0;
  const step = Math.max(1, Math.floor(spots.length / 8));
  for (let k = 0; k < spots.length && placed < 4; k += step) {
    const [x, z] = spots[k];
    const o = { id: flora[placed % flora.length], x, z, rot: placed % 4 };
    if (objectFits(level, o, [...level.objects, o])) {
      level.objects = [...level.objects, o];
      placed++;
    }
  }
}

/** Syr inn en rektangulær «fremmed» gulvlapp (FINISH.*) i midtpartiet av nivået. */
function applyBiomePatch(level, finish) {
  const [x0, z0, x1, z1] = innerBox(level);
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2)];
  const [hw, hh] = [Math.min(7, Math.floor((x1 - x0) / 4)), Math.min(5, Math.floor((z1 - z0) / 4))];
  for (let z = Math.max(z0, cz - hh); z <= Math.min(z1, cz + hh); z++) {
    for (let x = Math.max(x0, cx - hw); x <= Math.min(x1, cx + hw); x++) {
      const i = z * level.w + x;
      if (level.tiles[i] === TILE.FLOOR) level.finish[i] = finish;
    }
  }
}

/** Slukker taklysene i midtpartiet og legger fargede LED-striper på veggene (inkl. ytterveggene) mot rommet. */
function applyNeonWalls(level, ledColor) {
  const [x0, , x1] = innerBox(level);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let z = 0; z < level.h; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      if (level.lights[i] === LIGHT.ON) level.lights[i] = LIGHT.BROKEN;
      if (level.tiles[i] === TILE.WALL && !level.corners[i]) {
        if (dirs.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.FLOOR)) level.leds[i] = ledColor;
      }
    }
  }
}

/** Endrer takhøyden i midtpartiet (i dm) der gulvet er på bakkenivå og uten dekke/trapper. */
function applyCeilShift(level, ceilDm) {
  const [x0, z0, x1, z1] = innerBox(level);
  const taken = footprintCells(level);
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      if (level.tiles[i] !== TILE.FLOOR || level.floors[i] || level.decks[i]) continue;
      if (ceilDm < 24 && taken.has(i)) continue; // ikke press taket ned i høye gjenstander
      level.ceilings[i] = ceilDm;
    }
  }
}

/** Skalerer frittstående gulvmøbler forsiktig (ikke stablede soft-klosser), og sjekker alltid at den nye størrelsen passer. */
function applyPropScale(level, factor) {
  for (const o of level.objects) {
    if (o.scale || o.surveyor || o.gate || o.ellisCamp || o.wayfinding || NO_SCALE_IDS.has(o.id)) continue;
    const def = OBJECTS[o.id];
    if (!def || def.soft || def.mount === 'wall' || def.mount === 'ceiling' || def.surface) continue;
    if (def.size && Math.max(def.size[0], def.size[2]) > 1.3) continue;
    o.scale = factor;
    if (!objectFits(level, o)) delete o.scale;
  }
}

/** Kjører eventuell mutasjon for nivå `depth` (endrer nivået på stedet). Returnerer mutasjonen eller null. */
export function applyMutations(level, depth) {
  const m = LEVEL_MUTATIONS[depth];
  if (!m) return null;
  if (m.overgrownFloor) applyOvergrown(level);
  if (m.biomePatch) applyBiomePatch(level, m.biomePatch);
  if (m.neonWalls) applyNeonWalls(level, m.neonWalls);
  if (m.ceilShift) applyCeilShift(level, m.ceilShift);
  if (m.propScale) applyPropScale(level, m.propScale);
  if (m.followLights) level.followLights = true;
  if (m.silentRoom) level.silentRoom = true;
  return m;
}
