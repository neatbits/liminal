// Setter sammen hele 3D-verdenen for et rom: flater, materialer og armaturer.
import * as THREE from 'three';
import { getTheme } from '../core/themes.js';
import { collectLights, createLightField } from './lighting.js';
import { createSharedUniforms, toGeometry } from './materials.js';
import { surfaceChunks } from './chunks.js';
import { buildFixtures } from './fixtures.js';
import { createGlossUniforms } from './gloss.js';
import { createFloorReflection } from './floor-reflection.js';
import { createMirrors } from './mirrors.js';
import { createEscalatorMotion } from './escalator-motion.js';
import { createFountainSpray } from './fountain-spray.js';
import { createSwingDoors } from './swing-doors.js';
import { createLiftDoors } from './lift-doors.js';
import { createBalls } from './balls.js';
import { createObjects } from './objects.js';
import { buildPillarShadows } from './contact-shadows.js';
import { createParkedCars } from './parked-cars.js';
import { createLightShafts } from './shaft-mesh.js';
import { createAirParticles } from './air-particles.js';
import { createLightmapper } from './lightmapper.js';
import { surfacesOf } from '../core/looks.js';
import { buildWorldMeshes, DEFAULT_DOOR } from './world-meshes.js';
import { buildLedStrips } from './led-strips.js';
import { buildPanels } from './panels.js';
import { skyOf } from '../core/windows.js';
import { worldMaterials } from './world-materials.js';
import { buildWaterData } from './water/geometry.js';
import { createWater } from './water/water.js';
import { roomSwell, roomScale, roomWild } from './swell.js';
import { createSea } from './sea-world.js';
import { createBeams } from './lighthouse.js';
import { createSkyDome, SKY_TIMES } from './sky-dome.js';
import { createMeadowCover } from './meadow-grass.js';

const OUTDOOR_VIEW = ['roof', 'gable', 'groundFar']; // bare i gåmodus (setOutdoorView)

const DEFAULT_RAILING = { rail: '#8c8a84', bars: '#8c8a84' };
// Flislagte rom: flisgulv, og fliser på veggene opp til `height` med en list øverst.
const DEFAULT_TILES = {
  floor: { tex: 'tileFloorGrey', size: [0.9, 0.9], gloss: { amount: 0.8, grid: 3 } },
  wall: { tex: 'tileWallWhite', size: [0.6, 0.6], gloss: { amount: 1, grid: 4 } },
  height: 1.4,
  trim: '#d8d8d2',
};

/**
 * @param options anisotropy, waterQuality (true = speiling og lysbrytning i vannet), waterDetail (detaljert vann),
 *                grass (tettheten av gress og blomster i landskapet, 0–1; world/meadow-grass.js)
 * @returns {{ group, theme, lights, field, water, doors, objects, balls, stats, update(time, flicker),
 *            setBoost(v), setPower(p), setTint(rgb), dispose() }}
 *          doors: dører som kan dreies (createSwingDoors), objects: gjenstandene (createObjects),
 *          balls: ballbingene (createBalls) eller null
 */
export function buildWorld(level, { anisotropy = 8, waterQuality = true, waterDetail = false, waterWaves = 1, prebuilt = null, grass = 1 } = {}) {
  const started = performance.now();
  const theme = getTheme(level.theme);
  const lights = collectLights(level);
  const field = createLightField(level, theme, lights);
  const door = { ...DEFAULT_DOOR, ...theme.door };
  const railing = { ...DEFAULT_RAILING, ...theme.railing };
  const tiles = { ...DEFAULT_TILES, ...theme.tiles };
  // Flatene med bakt lys: ferdige fra en bakgrunnstråd (prebuilt, packMeshes), eller lages her (world/world-meshes.js).
  const { meshes, waterData, cover } = prebuilt ?? buildWorldMeshes(level, field);
  const sky = skyOf(level);
  const bars = theme.window?.bars === true; // bare temaer som uttrykkelig bruker sprosser
  const ownTextures = []; // teksturer laget for akkurat dette rommet (himmel, sol)
  const own = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    ownTextures.push(t);
    return t;
  };
  const shared = createSharedUniforms(field.color, field.ambient);
  const gloss = createGlossUniforms(level, lights, theme); // armaturene speiler seg i blanke fliser
  Object.assign(shared, gloss.uniforms);
  const floorReflection = createFloorReflection(level, shared);
  const mirrors = createMirrors(level); // speilene over vaskene speiler rommet i gåmodus
  const s = surfacesOf(level, theme); // bygningens tapet og teppe (core/looks.js)

  // Materialene lages bare for flater som finnes (teksturene males første gang de brukes).
  const defs = worldMaterials({ s, theme, door, railing, tiles, shared, anisotropy, own, sky, bars, level });

  const group = new THREE.Group();
  const escalators = createEscalatorMotion(level, field, shared);
  group.add(escalators.group);
  const geometries = [];
  const materials = {};
  for (const [key, make] of Object.entries(defs)) {
    const data = meshes[key];
    if (!data.vertexCount) continue;
    materials[key] = make();
    const parts = data.chunks ?? surfaceChunks(data); // delt opp på forhånd i en bakgrunnstråd (world/world-meshes.js presplit)
    const batch = parts.length > 1 ? new THREE.Group() : null;
    if (batch) { batch.name = key; group.add(batch); }
    for (const part of parts) {
      const geometry = toGeometry(part);
      geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, materials[key]);
      mesh.name = key;
      (batch ?? group).add(mesh);
    }
  }

  // Dører med rom på begge sider kan åpnes og lukkes mens man går.
  materials.leaf ??= defs.leaf();
  materials.knob ??= defs.knob();
  const doors = createSwingDoors(meshes.swing, materials.leaf, materials.knob);
  group.add(doors.group);
  if (level.lifts?.length) materials.lift ??= defs.lift();
  const lifts = createLiftDoors(level.lifts ?? [], field, materials.lift); // heisdørene, -lampene og taklyset (core/elevators.js)
  group.add(lifts.group);

  const fixtures = buildFixtures(lights.filter((l) => !l.object && !l.bare), theme, field); // bare: heisen har sin egen lampe
  group.add(fixtures.group);

  // Ballbinger (theme.pit === 'balls') fylles med baller; ellers vann med speiling og brytning.
  const balls = theme.pit === 'balls' ? createBalls(level, field, shared, theme.pitColors) : null;
  if (balls) group.add(balls.mesh);
  const water = balls || theme.pit ? null : createWater(waterData ?? buildWaterData(level, field), theme, shared, { quality: waterQuality, detail: waterDetail, waves: waterWaves });
  if (water) group.add(water.mesh);
  if (water?.far) group.add(water.far, water.bed); // havet utenfor kartet (world/sea.js): synes som bakken utenfor landskapet (groundFar)
  if (water && level.poolGlow) water.setGlow(new THREE.Color(level.poolGlow).multiplyScalar(0.3).toArray()); // lys under vann (Noclip 52, gen/noclip-ambience.js)
  if (water && (level.waves || level.sea)) water.setSwell(roomSwell(level), roomScale(level), roomWild(level));
  const spray = createFountainSpray(level, field, shared);
  group.add(spray.group);

  // Gjenstander (ferdige 3D-modeller) lastes i bakgrunnen og dukker opp når de er klare.
  const objects = createObjects(level, field, shared);
  group.add(objects.group);
  const pillarShadows = buildPillarShadows(level);
  if (pillarShadows.mesh) group.add(pillarShadows.mesh);
  const parked = createParkedCars(level, materials.windowGlass); // bilene utenfor butikken i Noclip (bare den utsikten)
  group.add(parked.group);
  const ledStrips = buildLedStrips(level);
  group.add(ledStrips.group);
  const panels = buildPanels(level);
  group.add(panels.group);
  const shafts = createLightShafts(level); // solen gjennom vinduene som lys i lufta (world/light-shafts.js)
  if (shafts.mesh) group.add(shafts.mesh);
  const airParticles = createAirParticles(level, theme, shared); // svevende støv/damp/pollen i lufta (world/air-particles.js)
  if (airParticles.mesh) group.add(airParticles.mesh);
  floorReflection?.attach(group);
  mirrors?.attach(group);
  const lightmap = createLightmapper(group, field); // lyskart for de store flatene, når valgt (world/lightmapper.js)
  const skyDome = createSkyDome(level, theme); // landskapet: himmelen (world/sky-dome.js), ellers null
  if (skyDome) group.add(skyDome.mesh);
  const meadow = cover ? createMeadowCover(cover, shared, grass) : null; // gress og blomster (world/meadow-grass.js)
  if (meadow) group.add(meadow.group);
  const sea = level.sea ? createSea(level, field) : null; // havet: båten og lyset over havnen (world/sea-world.js)
  if (sea) group.add(sea.group);
  if (sea && water) sea.clip(water); // ikke vann inne i båten
  const beams = createBeams(level); // det snurrende lyset i fyret (world/lighthouse.js)
  if (beams) group.add(beams.group);
  const outdoorParts = group.children.filter((o) => OUTDOOR_VIEW.includes(o.name));
  // Bakken utenfor kartet klippes ikke i Noclip (world/clip.js): den skal gå forbi skjøtene, ut til horisonten.
  const outerGround = group.children.filter((o) => o.name === 'groundFar');
  for (const o of outerGround) o.traverse((m) => (m.userData.noClip = true));

  let lastTime = null;
  let boost = 1;
  let power = 1; // strømmen (strømbrudd i gåmodus): demper flater og armaturer
  let tint = [1, 1, 1]; // lysfargen (core/tints.js)
  let vertices = escalators.vertices+spray.vertices;
  if (balls) vertices += balls.vertices;
  for (const g of geometries) vertices += g.attributes.position.count;
  if (water) vertices += water.mesh.geometry.attributes.position.count;

  const world = {
    group,
    theme,
    lights,
    field,
    shared, // de delte uniformene (lys, lommelykt, tid): også for det som legges inn etterpå (endene i Pool Day)
    water,
    floorReflection,
    mirrors,
    spray,
    stats: { vertices, lights: lights.length, ms: Math.round(performance.now() - started) },
    doors,
    lifts,
    objects,
    parked,
    balls,
    lightmap,
    sea,
    /** @param camera valgfritt: brukes til detaljnivå (ballbingene) */
    update(time, flicker, camera) {
      const dt = Math.min(0.1, Math.max(0, time - (lastTime ?? time)));
      doors.update(dt);
      balls?.update(dt, camera);
      objects.update(dt);
      lastTime = time;
      shared.uTime.value = time;
      sea?.update(dt, time);
      beams?.update(time, camera);
      shared.uFlick.value.set(flicker[0], flicker[1], flicker[2], flicker[3]);
      fixtures.update(flicker, power, tint);
      lifts.update(flicker, tint);
      ledStrips.update(power);
      panels.update(power, tint);
      shafts.update(time);
      meadow?.update(camera);
    },
    // Oversikten (boost over 1, view3d/look.js og storeys.js) får omgivelseslyset tilbake der lampene ikke når (world/fill.js).
    setBoost(v) {
      boost = v;
      shared.uFill.value = v > 1 ? 1 : 0;
      shared.uBoost.value = boost * power;
      fixtures.setBoost(v);
    },
    setPower(p) {
      power = p;
      shared.uBoost.value = boost * power;
      lifts.setPower(p);
    },
    setTint(rgb) {
      tint = rgb;
      shared.uTint.value.set(rgb[0], rgb[1], rgb[2]);
    },
    /**
     * Landskapet i gåmodus: himmelen, bakken utenfor kartet og takene på husene. Oversikten viser husene uten tak, så man ser
     * inn i dem mens man tegner (view3d/look.js).
     */
    setOutdoorView(walking) {
      skyDome?.setVisible(walking);
      meadow?.setVisible(walking);
      for (const o of outdoorParts) o.visible = walking;
    },
    /**
     * Tiden på døgnet i landskapet (world/sky-dome.js SKY_TIMES: golden, dusk, night; k = 0 … 1 fra dag): himmelen, og `skyLight` – lyset
     * den gir – ganges inn i lysfargen (view3d/viewer.js, view3d/zones.js) og tåken (view3d/fog-light.js). Fra himmelen i sidepanelet
     * (level.sky) og lampen på nivå 12 i Noclip (setNight, view3d/noclip-gate.js).
     */
    skyLight: null,
    nightK: 0,
    setTime(id, k = 1) {
      const light = skyDome?.setTime(id, k) ?? null;
      // daylight.own (core/themes-rare-more.js): det bakte dagslyset er allerede tiden på døgnet; ellers ble lampene like mørke.
      this.skyLight = theme.daylight?.own ? null : light;
    },
    setNight(k) {
      this.nightK = k;
      this.setTime('night', k);
    },
    /** Noclip (view3d/zones.js): bakken utenfor kartet bare i området man er i – den går under naboene. */
    setOuterGround(on) {
      for (const o of outerGround) o.visible = on;
    },
    /** Verdenens egen slitasje (Noclip-områdene, gen/noclip.js noclipGrime), i tillegg til stemningens. */
    setGrime(v) {
      shared.uGrimeZone.value = v;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of Object.values(materials)) m.dispose();
      for (const t of ownTextures) t.dispose();
      gloss.dispose();
      floorReflection?.dispose();
      mirrors?.dispose();
      escalators.dispose();
      fixtures.dispose();
      doors.dispose();
      lifts.dispose();
      water?.dispose();
      spray.dispose();
      balls?.dispose();
      objects.dispose();
      pillarShadows.dispose();
      parked.dispose();
      ledStrips.dispose();
      panels.dispose();
      shafts.dispose();
      airParticles.dispose();
      lightmap.dispose();
      skyDome?.dispose();
      meadow?.dispose();
      sea?.dispose();
      beams?.dispose();
    },
  };
  // Tiden på døgnet i et landskap fra editoren (himmelen i sidepanelet: gyllen time, skumring eller natt).
  if (skyDome && SKY_TIMES[level.sky]) world.setTime(level.sky);
  return world;
}
