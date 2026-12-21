// Inngang til generatorene: tilfeldige rom, maler for «Nytt rom» og ferdige eksempler.
import { createLevel, TILE } from '../core/level.js';
import { autoLights } from '../core/ops.js';
import { mulberry32, randomSeed } from '../core/rng.js';
import { autoSpawn, yawFromDir } from '../core/spawn.js';
import { getTheme } from '../core/themes.js';
import { stillBacked } from '../core/objects.js';
import { fillInterior } from './util.js';
import { addExits } from './exits.js';
import { furnish, furnishStructure } from './furnish.js';
import { addWindows } from './windows.js';
import * as styles from './styles.js';
import { basement } from './basement.js';
import { playroom } from './playroom.js';
import { mall, mallLayout } from './mall.js';
import { school, ward } from './building.js';
import { airport } from './airport.js';
import { library } from './library.js';
import { subway, arcade, supermarket } from './biomes-new.js';
import { levelHeight, poolDepths, tallHalls } from './variety.js';
import { untangleDoors, clearDoorways } from './door-space.js';
import { shapeCorners } from './corners.js';
import { archways } from './arches.js';
import { stackFloors } from './floors.js';
import { addCrawlways } from './crawlways.js';
import { addSpecials } from './specials.js';
import { rectIndices } from '../core/ops.js';
import { levelTraits } from './variants.js';
import { applyLights, applyAtmosphere } from './apply-traits.js';
import { addMotifs } from './motif-pools.js';
import { generateMeadow } from './meadow.js';
import { openPassages } from './passage.js';
import { addTerraces } from './terraces.js';

const BY_THEME = {
  backrooms: styles.backrooms,
  pool: styles.pool,
  office: styles.office,
  garage: styles.garage,
  hotel: styles.hotel,
  basement,
  playroom,
  mall,
  school,
  ward,
  airport,
  library,
  subway,
  arcade,
  supermarket,
};

/** Rutene krypeganger holder seg unna i en planløsning: rom med et bestemt innhold, ikke de store flatene. */
const CRAWL_FREE = ['cubicles', 'archive', 'storage', 'lounge', 'office', 'kitchen', 'copy', 'bare', 'bays', 'waiting', 'subconcourse', 'subtunnel', 'arcadefloor', 'arcadelounge', 'marketfloor', 'warehousebay', 'marketstock'];
function roomCells(level) {
  return level.plan ? new Set(level.plan.filter((r) => !CRAWL_FREE.includes(r.kind)).flatMap((r) => rectIndices(level, r))) : null;
}

/**
 * Tilfeldig rom i stilen til temaet. Samme frø gir samme rom. Rommet får noen utganger
 * (dører til ingensteds i ytterveggen) – i gåmodus fører de videre til et nytt nivå – og
 * gjenstander som passer til temaet (gen/furnish.js). Med vary varierer takhøyden og
 * bassengdybdene (gen/variety.js) – eksemplene bruker det ikke, så de er som de alltid har vært. onPlan(rommene):
 * rommene fra planløsningen (hotell og kontor), for tester og sjekker. special: undefined = av og til et spesialrom (trukket),
 * null = ingen, en id = bare det (når det får plass) – de faste nivåene i Noclip (gen/noclip-levels.js).
 */
export function generateLevel({ theme = 'backrooms', w = 48, h = 48, seed = 1, name, vary = true, layout, onPlan = null, traits = null, special } = {}) {
  if (getTheme(theme).outdoor) return generateMeadow({ theme, w, h, seed, name }); // landskapet har sitt eget løp (gen/meadow.js)
  const rand = mulberry32(seed ^ 0x4e16); // eget frø: romoppsettet er det samme som uten variasjon
  // Variant og personlighet (gen/variants.js): bare med vary, så eksemplene er som før. traits: valgt av den som kaller.
  const t = vary ? traits ?? levelTraits(theme, mulberry32(seed ^ 0x7a17)) : null;
  const height = vary ? t.height ?? levelHeight(theme, rand) : undefined;
  const level = createLevel({ theme, w, h, height, name: name ?? getTheme(theme).label });
  level.seed = seed; // vises i sidepanelet, så rommet kan lages igjen
  level.traits = t; // planløsningene leser variantens ønsker (gen/layouts.js); fjernes til slutt
  (BY_THEME[level.theme] ?? styles.backrooms)(level, mulberry32(seed),{layout:layout??(vary?undefined:'gallery')});
  if (t) applyLights(level, t.lights, mulberry32(seed ^ 0x11e7));
  furnishStructure(level, mulberry32(seed ^ 0x1a1f));
  if (vary && !getTheme(level.theme).pit) {
    poolDepths(level, rand, { deep: t.deep });
    if (level.theme === 'pool' && !level.layout) tallHalls(level, rand, t.tallHalls);
  }
  level.spawn = autoSpawn(level, level.start); // start: planløsningens ønskede startsted (salen med bakke ned)
  delete level.start;
  // Eget frø, så rommene ellers blir som før.
  addExits(level, mulberry32(seed ^ 0x5eed), 3, level.spawn);
  untangleDoors(level); // dørblad som slår inn i hverandre
  if (vary) archways(level, mulberry32(seed ^ 0xa4c4)); // buede åpninger i Level 0 (ikke i eksemplene)
  if (vary) addCrawlways(level, mulberry32(seed ^ 0x7c0d), undefined, roomCells(level)); // krypeganger (ikke i eksemplene)
  furnish(level, mulberry32(seed ^ 0xf00d), level.spawn, { deepEnds: vary, density: t?.density ?? 1 });
  if (t) addMotifs(level, mulberry32(seed ^ 0x3071), t); // søyleskog, lang gang, lave/høye partier … (gen/motifs.js)
  if (vary) addSpecials(level, mulberry32(seed ^ 0x5bec), special); // av og til et spesialrom (gen/specials.js, ikke i eksemplene)
  clearDoorways(level); // ingen gjenstander foran døråpningene eller krypegangene
  if (vary) openPassages(level, [level.spawn.x, level.spawn.z]); // eller i en smal gang, så en del av rommet blir stengt (gen/passage.js)
  addWindows(level, mulberry32(seed ^ 0x51de));
  if (vary) addTerraces(level, mulberry32(seed ^ 0x7e7a)); // av og til en terrasse ut i byen (gen/terraces.js, ikke i eksemplene)
  if (vary) shapeCorners(level, mulberry32(seed ^ 0xc0e2)); // skrå og avrundede hjørner (ikke i eksemplene)
  // Vinduene og hjørnene kom etter møbleringen: det som henger på veggen eller må stå mot den (backWall, kiosken), men nå er halvveis
  // foran et vindu eller en åpning, tas bort.
  level.objects = level.objects.filter((o) => stillBacked(level, o));
  if (t) applyAtmosphere(level, t, mulberry32(seed ^ 0xa7a5)); // utseende, lys, tåke, lysfarge og himmel
  if (t) level.variant = t.variant; // til navnet i tittelkortet (gen/variants.js levelName); lagres ikke
  if (level.plan) onPlan?.(level.plan);
  delete level.plan; // rommene fra planløsningen trengs bare her
  delete level.traits;
  return level;
}

export const TEMPLATES = [
  { id: 'hall', label: 'One big room', hint: 'A single open hall with ceiling lights' },
  { id: 'random', label: 'Randomly generated', hint: "A room in the theme's style" },
  { id: 'empty', label: 'Empty', hint: 'Only walls – draw everything yourself' },
];

export function levelFromTemplate(template, { theme, w, h, seed, name }) {
  if (template === 'random') return generateLevel({ theme, w, h, seed, name });
  const level = createLevel({ theme, w, h, name });
  if (template === 'hall') {
    fillInterior(level, TILE.FLOOR);
    // Under åpen himmel er det ikke noe tak å henge lampene i (core/terrain.js).
    if (!getTheme(level.theme).outdoor) autoLights(level, { spacing: getTheme(level.theme).lightSpacing, state: 1 });
  }
  level.spawn = autoSpawn(level);
  return level;
}

/** Kjøpesenteret starter nede i atriet, med blikket langs atriet mot broen. */
function makeMall({ seed = randomSeed(), layout = 'auto' } = {}) {
  const level = generateLevel({ theme: 'mall', w: 56, h: 40, seed, layout, name: 'The Mall', vary: false });
  const { atrium } = mallLayout(level.w, level.h);
  level.spawn = { x: atrium.x0 + 10.5, z: (atrium.z0 + atrium.z1) / 2 + 3, a: yawFromDir(1, 0) };
  return level;
}

/** Fire nesten like hotelletasjer med trapper mellom dem (gen/floors.js). */
function makeHotelFloors() {
  const level = generateLevel({ theme: 'hotel', w: 34, h: 34, seed: 14, name: 'The Hotel Floors', vary: false });
  stackFloors(level, mulberry32(14), 3);
  return level;
}

function makeCorridor() {
  const level = createLevel({ name: 'The Endless Corridor', theme: 'hotel', w: 128, h: 8 });
  styles.corridor(level);
  level.spawn = { x: 3.5, z: 4, a: yawFromDir(1, 0) };
  return level;
}

export const PRESETS = [
  {
    id: 'level0',
    name: 'Level 0',
    hint: 'The classic yellow rooms. Soft carpet and endless humming.',
    make: () => generateLevel({ theme: 'backrooms', w: 56, h: 56, seed: 1007, name: 'Level 0', vary: false }),
  },
  {
    id: 'pools',
    name: 'The Poolrooms',
    hint: 'White tiles and still water. Sound carries a long way.',
    make: () => generateLevel({ theme: 'pool', w: 48, h: 48, seed: 21, name: 'The Poolrooms', vary: false }),
  },
  {
    id: 'office',
    name: 'The Office at 3 AM',
    hint: 'Meeting rooms, corridors and doors left ajar.',
    // Klokka er tre om natta: mørke vinduer.
    make: () => Object.assign(generateLevel({ theme: 'office', w: 48, h: 40, seed: 5, name: 'The Office at 3 AM', vary: false }), { sky: 'night' }),
  },
  {
    id: 'hotel',
    name: 'The Hotel Corridor',
    hint: 'Long corridors that keep turning. Every door looks the same.',
    make: () => generateLevel({ theme: 'hotel', w: 46, h: 46, seed: 9, name: 'The Hotel Corridor', vary: false }),
  },
  {
    id: 'garage',
    name: 'Parking Level P3',
    hint: 'Pillars, concrete and not a single car.',
    make: () => generateLevel({ theme: 'garage', w: 60, h: 48, seed: 3, name: 'Parking Level P3', vary: false }),
  },
  {
    id: 'basement',
    name: 'The Basement',
    hint: 'Clean carpet, white doors and warm lights. Nobody is home.',
    make: () => generateLevel({ theme: 'basement', w: 40, h: 30, seed: 12, name: 'The Basement', vary: false }),
  },
  {
    id: 'playroom',
    name: 'The Playroom',
    hint: 'Ball pits in red, green, yellow and blue. The slide is still warm.',
    make: () => generateLevel({ theme: 'playroom', w: 48, h: 40, seed: 8, name: 'The Playroom', vary: false }),
  },
  {
    id: 'mall',
    name: 'The Mall',
    hint: 'Two floors of quiet shops. Explore changing galleries, cross courts and recessed storefronts.',
    make: makeMall,
  },
  {
    id: 'school',
    name: 'The School',
    hint: 'Lockers, linoleum and classrooms in the late afternoon sun. Nobody is coming back today.',
    make: () => Object.assign(generateLevel({ theme: 'school', w: 52, h: 40, seed: 6, name: 'The School', vary: false }), { sky: 'golden' }),
  },
  {
    id: 'ward',
    name: 'The Ward',
    hint: 'Closed doors, a pale green corridor and a monitor beeping somewhere.',
    make: () => Object.assign(generateLevel({ theme: 'ward', w: 48, h: 36, seed: 2, name: 'The Ward', vary: false }), { sky: 'dusk' }),
  },
  {
    id: 'hotel-floors',
    name: 'The Hotel Floors',
    hint: 'Four floors of the same hotel – almost. Take the stairs and see what changed.',
    make: makeHotelFloors,
  },
  {
    id: 'corridor',
    name: 'The Endless Corridor',
    hint: '125 metres of hotel corridor. How long does it take to reach the end?',
    make: makeCorridor,
  },
];

export function presetById(id) {
  const preset = PRESETS.find((p) => p.id === id);
  if (preset) return preset;
  // Gamle direktelenker virker fortsatt, men variantene har ikke egne eksempelkort.
  const layout = id === 'mall-cross-court' ? 'cross-court' : id === 'mall-terraces' ? 'terraces' : null;
  return layout ? { id, make: () => generateLevel({ theme: 'mall', w: 64, h: 44, seed: 7,
    vary: false, layout, name: `The Mall – ${layout === 'terraces' ? 'Terraces' : 'Cross Court'}` }) } : null;
}
