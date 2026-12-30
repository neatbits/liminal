// Meridian Municipal Archive (gen/archive-room.js): håndlaget 3D-arkivrom som låses opp i hovedmenyen
// når spilleren finner det første dokumentet i Noclip. Rommet fylles gradvis med ekte 3D-plaketter,
// blåkopier og spillbare 3D DOS CRT-terminaler etter hvert som de 12 delene av Byens arkiv samles inn.
// Ren logikk (ingen DOM/Three.js).
import { createLevel, TILE, LIGHT, setTile, setLight } from '../core/level.js';
import { paintWindows } from '../core/windows.js';
import { yawFromDir } from '../core/spawn.js';
import { CITY_ARCHIVE } from './city-archive.js';

const W = 22;
const H = 18;

const PLAQUES = CITY_ARCHIVE.filter((r) => r.kind === 'plaque');     // 4: L3, L22, L38, L56
const BLUEPRINTS = CITY_ARCHIVE.filter((r) => r.kind === 'blueprint'); // 4: L33, L75, L88, L95
const TERMINALS = CITY_ARCHIVE.filter((r) => r.kind === 'terminal');   // 4: L40, L43, L79, L98

/**
 * Bygger det håndlagde 3D City Archive-rommet for mengden av funne arkiv-ID-er (`foundIds`).
 * Kun funne gjenstander er opplyst/aktive; ufunne plasser står som tomme rammer, tomme tegnebord
 * eller avslåtte CRT-skjermer med nivåhint.
 */
export function archiveRoomLevel(foundIds = []) {
  const found = new Set(foundIds);
  const level = createLevel({ name: 'Meridian Municipal Archive', theme: 'library', w: W, h: H, height: 4.8 });
  level.view = 'city';
  level.sky = 'golden';

  // Rommet: én stor, rolig galleri- og arkivsal (x = 1..20, z = 1..16).
  for (let z = 1; z < H - 1; z++) {
    for (let x = 1; x < W - 1; x++) setTile(level, x, z, TILE.FLOOR);
  }

  // Panoramavinduer langs hele nordveggen (z = 0) mot den tåkete betongbyen i kveldslys!
  const north = [];
  for (let x = 3; x <= W - 4; x++) {
    if (x === 7 || x === 14) continue; // slanke bærepilarer mellom glassfeltene
    north.push([x, 0]);
  }
  paintWindows(level, north, true);

  // Inngang: spilleren starter i sør og ser rett nordover (-z) gjennom arkivsalen mot vinduet og byen.
  level.spawn = { x: 11.5, z: 14.5, a: yawFromDir(0, -1) };

  // Dempet grunnbelysning ved inngangen og langs utsiktsveggen — hver funnet arkivdel tenner sin egen spot!
  setLight(level, 11, 14, LIGHT.ON);
  setLight(level, 11, 3, LIGHT.ON);
  setLight(level, 5, 3, LIGHT.ON);
  setLight(level, 16, 3, LIGHT.ON);

  const objects = [];
  const add = (o) => objects.push(o);

  // ── 1. VESTVEGGEN (x = 1, rot = 3 mot øst): 4 messingplaketter ──
  const plaqueZs = [4, 7, 10, 13];
  PLAQUES.forEach((rec, i) => {
    const z = plaqueZs[i];
    if (found.has(rec.id)) {
      add({ id: 'cityplaque', x: 1, z, rot: 3, cityArchive: rec.id });
      setLight(level, 2, z, LIGHT.ON);
    } else {
      add({ id: 'archiveslot', x: 1, z, rot: 3, archiveMissing: rec.id });
    }
  });

  // ── 2. MIDT I SALEN: 4 arkitekt-tegnebord for blåkopiene ──
  const bpSpots = [
    [8, 6, 0], [13, 6, 0],
    [8, 10, 2], [13, 10, 2],
  ];
  BLUEPRINTS.forEach((rec, i) => {
    const [x, z, rot] = bpSpots[i];
    if (found.has(rec.id)) {
      add({ id: 'table', x, z, rot });
      add({ id: 'cityblueprint', x, z, rot, cityArchive: rec.id });
      setLight(level, x, z, LIGHT.ON);
    } else {
      add({ id: 'table', x, z, rot, archiveMissing: rec.id });
    }
  });

  // ── 3. ØSTVEGGEN (x = 20, rot = 1 mot vest): 4 CRT-terminaler på skrivebord ──
  const termZs = [4, 7, 10, 13];
  TERMINALS.forEach((rec, i) => {
    const z = termZs[i];
    add({ id: 'table', x: 20, z, rot: 1 });
    if (found.has(rec.id)) {
      add({ id: 'pc', x: 20, z, rot: 1, cityArchive: rec.id });
      setLight(level, 19, z, LIGHT.ON);
    } else {
      // Avslått/låst PC til man har funnet terminalen i Noclip (TerminalPlay hopper over archiveLocked).
      add({ id: 'pc', x: 20, z, rot: 1, archiveLocked: rec.id });
    }
  });

  // ── 4. NORDVEST: Kortbølgeradio på lite sidebord ved vinduet ──
  add({ id: 'table', x: 4, z: 2, rot: 0 });
  add({ id: 'boombox', x: 4, z: 2, rot: 0 });

  // ── 5. NORDØST: Bærbar 16mm-projektor på bord rettet mot et lerret på føtter (3 m foran!) ──
  add({ id: 'tripodscreen', x: 17, z: 2, rot: 0 });
  add({ id: 'table', x: 17, z: 5, rot: 2 });
  add({ id: 'archiveprojector', x: 17, z: 5, rot: 2 });

  // ── 6. ARKIVMØBLER, HYLLER, PLANTER OG SKJULT UV-MERKE (12/12) ──
  add({ id: 'archiveshelf', x: 4, z: 16, rot: 2 });
  add({ id: 'archiveshelf', x: 6, z: 16, rot: 2 });
  add({ id: 'filecabinet', x: 15, z: 16, rot: 2 });
  add({ id: 'filecabinet', x: 16, z: 16, rot: 2 });
  add({ id: 'pottedplant', x: 2, z: 15, rot: 0 });
  add({ id: 'pottedplant', x: 19, z: 15, rot: 0 });
  add({ id: 'mallbench', x: 10, z: 2, rot: 0 });
  // Skjult UV-arkitektmerke på sørveggen (vises med U-lykten når 12/12 er låst opp!).
  add({ id: 'uvmark', x: 11, z: 16, rot: 2, uvDepth: 98 });

  level.objects = objects;
  level.archiveRoom = { count: found.size, total: CITY_ARCHIVE.length };
  return level;
}
