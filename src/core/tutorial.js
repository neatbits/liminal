// Opplæringen i editoren («Your first room»): et kort, styrt første bygg. Hvert steg går videre av seg selv når rommet
// (eller det man har gjort) viser at det er gjort – ikke på Next. Stegene sammenlignes med tallene da steget begynte (base),
// så et rom man har tegnet i fra før, ikke hopper over noe. UI-et: ui/tutorial.js. Ren logikk.
import { TILE, LIGHT } from './level.js';

/** Rommet opplæringen begynner i: lite og helt tomt (bare vegg), i Level 0. */
export const TUTORIAL_ROOM = Object.freeze({ name: 'My first room', theme: 'backrooms', w: 24, h: 16 });

const open = (level, x, z) => x >= 0 && z >= 0 && x < level.w && z < level.h && level.tiles[z * level.w + x] !== TILE.WALL;

/** Døråpninger med åpent på begge sider (mellom to rom), ikke inn i en vegg. */
function doorways(level) {
  let n = 0;
  for (let i = 0; i < level.tiles.length; i++) {
    if (level.tiles[i] !== TILE.DOOR) continue;
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if ((open(level, x - 1, z) && open(level, x + 1, z)) || (open(level, x, z - 1) && open(level, x, z + 1))) n++;
  }
  return n;
}

/** Det stegene ser på: gulv, vann, døråpninger og lys i etasjen som tegnes. */
export function tutorialStats(level) {
  const count = (layer, ...values) => level[layer].reduce((n, v) => n + (values.includes(v) ? 1 : 0), 0);
  return {
    floor: count('tiles', TILE.FLOOR),
    water: count('tiles', TILE.WATER),
    doorways: doorways(level),
    lights: count('lights', LIGHT.ON, LIGHT.FLICKER, LIGHT.BROKEN),
  };
}

/**
 * Stegene: { id, title, text, done(now, base, seen) }. now/base: tutorialStats nå og da steget begynte; seen: det UI-et har
 * sett siden steget begynte – { shape (formen som er valgt nå), looked (dratt eller zoomet i 3D), walked (gått i rommet og
 * kommet tilbake), saved (rommet er lagret, uten endringer siden) }.
 */
export const STEPS = Object.freeze([
  {
    id: 'floor',
    title: 'Draw a floor',
    text: 'Everything starts as solid wall. With Floor (1) chosen, drag across the plan to carve out a room.',
    done: (now, base) => now.floor >= base.floor + 20,
  },
  {
    id: 'rect',
    title: 'A second room',
    text: 'Pick Rectangle (R) and drag out another room a little way from the first. Leave a strip of wall between them.',
    done: (now, base, seen) => seen.shape === 'rect' && now.floor >= base.floor + 12,
  },
  {
    id: 'door',
    title: 'Join them with a door',
    text: 'Choose Door (5) and click the wall between the two rooms. No wall between? Draw one with Wall (2) first.',
    done: (now, base) => now.doorways > base.doorways,
  },
  {
    id: 'water',
    title: 'Add a pool',
    text: 'Choose Water (3) and paint inside one of the rooms. Later, Depth (D) makes parts of it deeper.',
    done: (now, base) => now.water >= base.water + 4,
  },
  {
    id: 'lights',
    title: 'Turn on the lights',
    text: 'A room without lamps stays dark. Choose Light (6) and drag a Rectangle over a room: the lamps land in an even pattern.',
    done: (now, base) => now.lights > base.lights, // et lite rom kan få bare én lampe av rektangelet
  },
  {
    id: 'look',
    title: 'Look at it in 3D',
    text: 'The 3D preview follows every change. Drag in it to turn the room, and scroll to zoom. (Only the plan showing? Choose 2D + 3D at the top.)',
    done: (now, base, seen) => seen.looked,
  },
  {
    id: 'walk',
    title: 'Walk through it',
    text: 'Press ▶ Walk the room. WASD to walk, the mouse to look around. Esc pauses – Exit brings you back here.',
    done: (now, base, seen) => seen.walked,
  },
  {
    id: 'save',
    title: 'Keep it',
    text: 'Save with Ctrl+S (or File → Save) and give it a name. The room is then under My rooms, and you can share it as a link.',
    done: (now, base, seen) => seen.saved,
  },
]);

/** Det neste å prøve når opplæringen er ferdig: [tekst, verktøy-id]. */
export const NEXT_TOOLS = Object.freeze([
  ['Another floor', 'stairwell'],
  ['A water slide', 'slide'],
  ['Furniture & things', 'object'],
  ['Windows', 'window'],
]);
