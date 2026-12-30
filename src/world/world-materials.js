// Surface material definitions, kept separate from world assembly.
import * as THREE from 'three';
import { surfaceMaterial } from './materials.js';
import { getTexture } from '../textures/index.js';
import { shopGlassMaterial } from './shop-glass.js';
import { windowGlassMaterial, skyWindowMaterial } from './window-glass.js';
import { SIGN_TEXTURES } from './wayfinding.js';
import { skyCanvas, sunCanvas } from '../textures/windows.js';
import { landscapeMaterial } from './window-landscape.js';
import { alpineMaterial } from './landscape-alpine.js';
import { SLIDE_COLORS } from '../core/slides.js';
import { roofGlassMaterial } from './roof-glass.js';
import { shopInteriorMaterials } from './shop-interiors.js';
import { luma } from './lifts.js';
import { metalLamps } from './metal.js';
import { FINISHES } from '../core/finishes.js';

export const DEFAULT_RAILING = { rail: '#8c8a84', bars: '#8c8a84' };
// Flislagte rom: flisgulv, og fliser på veggene opp til `height` med en list øverst.
export const DEFAULT_TILES = {
  floor: { tex: 'tileFloorGrey', size: [0.9, 0.9], gloss: { amount: 0.8, grid: 3 } },
  wall: { tex: 'tileWallWhite', size: [0.6, 0.6], gloss: { amount: 1, grid: 4 } },
  height: 1.4,
  trim: '#d8d8d2',
};
const CAP_COLOR = '#55534e';
const MASS_COLOR = '#a7a49c';
const SLIDE_LEGS = '#c6cbcf';
const LIFT_BRASS = '#d2ad62'; // håndlistene, karmen og panelene

/** De delte uniformene med blinkelyset i grått (samme styrke): resten deles fortsatt med verdenen. */

function neutralLight(shared) {
  const c = shared.uFlickColor.value;
  return { ...shared, uFlickColor: { value: new THREE.Color().setScalar(luma(c.r, c.g, c.b)) } };
}

export function worldMaterials({ s, theme, door, railing, tiles, shared, anisotropy, own, sky, bars, level, cityGlass = false }) {
  let liftLamps = null; // lyspanelene i heisene, delt av stålet og messingen (world/metal.js, oppdateres av world/lift-doors.js)
  const lamps = () => (liftLamps ??= metalLamps(level));
  return {
    ...shopInteriorMaterials(shared, anisotropy),
    mallRoofGlass:()=>roofGlassMaterial(level),
    mallRoofFrame:()=>surfaceMaterial({color:'#2d3c40'},shared,anisotropy),
    mallRoofGlow:()=>new THREE.MeshBasicMaterial({color:new THREE.Color('#ff96d0').multiplyScalar(1.65),fog:true}),
    mallNeonPink:()=>new THREE.MeshBasicMaterial({color:new THREE.Color('#ff8ec8').multiplyScalar(1.6),fog:true}),
    mallNeonTeal:()=>new THREE.MeshBasicMaterial({color:new THREE.Color('#62e8dc').multiplyScalar(1.5),fog:true}),
    mallBrass:()=>surfaceMaterial({color:'#c8ae72',smooth:true,shine:'brass'},shared,anisotropy),
    mallBanners:()=>Object.assign(surfaceMaterial({tex:'mallBanners',size:[1,1]},shared,anisotropy),{side:THREE.DoubleSide}),
    wall: () => surfaceMaterial({ ...s.wall, map2: s.wall2, base: s.base }, shared, anisotropy),
    floor: () => surfaceMaterial(s.floor, shared, anisotropy),
    shopFloor: () => surfaceMaterial(s.floor, shared, anisotropy),
    shopCeiling: () => surfaceMaterial(s.ceiling, shared, anisotropy),
    shopReveal: () => surfaceMaterial({ ...s.wall, map2: s.wall2, base: s.base }, shared, anisotropy),
    shopGlass: () => shopGlassMaterial(shared),
    shopFrame: () => surfaceMaterial({ color: '#9c865e', smooth: true, shine: 'brass' }, shared, anisotropy),
    shopFascia: () => surfaceMaterial({ tex: 'mallFascia', size: [1.2, 1.2] }, shared, anisotropy),
    shopSigns: () => new THREE.MeshBasicMaterial({ map: getTexture('shopSigns', anisotropy), color: new THREE.Color('#fff4ec').multiplyScalar(1.12), fog: true }),
    ceiling: () => surfaceMaterial(s.ceiling, shared, anisotropy),
    basin: () => surfaceMaterial({ ...s.basin, caustics: s.basin.caustics ?? !theme.pit }, shared, anisotropy),
    fountainStone: () => surfaceMaterial({ tex: 'fountainStone', size: [1.2, 1.2] }, shared, anisotropy),
    fountainTrim: () => surfaceMaterial({ color: '#b59b60' }, shared, anisotropy),
    caps: () => new THREE.MeshBasicMaterial({ map: getTexture(s.wall.tex, anisotropy), color: level?.flight ? '#b8a9a2' : CAP_COLOR, fog: !!level?.flight }),
    mass: () => new THREE.MeshBasicMaterial({ map: getTexture(s.wall.tex, anisotropy), color: level?.flight ? '#a89a93' : MASS_COLOR, fog: !!level?.flight }),
    trim: () => surfaceMaterial({ color: door.frame ?? '#ffffff' }, shared, anisotropy),
    leaf: () => surfaceMaterial({ tex: door.leaf, size: [1, 1] }, shared, anisotropy),
    closet: () => surfaceMaterial({ tex: door.closet ?? door.leaf, size: [1, 1] }, shared, anisotropy),
    knob: () => surfaceMaterial({ color: door.knob }, shared, anisotropy),
    // Runde rør med glans (world/shine.js): stål som standard, temaets finish ellers; massive brystninger får veggtekstur i verdensrom.
    rail: () => (railing.solid
      ? surfaceMaterial({ tex: s.wall.tex, size: s.wall.size, triplanar: true }, shared, anisotropy)
      : surfaceMaterial({ color: railing.rail, smooth: true, shine: railing.finish ?? 'steel' }, shared, anisotropy)),
    bars: () => surfaceMaterial({ color: railing.bars, smooth: true, shine: railing.barsFinish ?? railing.finish ?? 'steel' }, shared, anisotropy),
    railGlass: () => shopGlassMaterial(shared),
    // Heisene er like i alle temaer (world/lifts.js): børstet stål, messing og gummigulv (textures/lift.js), og blinkelyset uten
    // temaets lysfarge. Stålet og messingen speiler taklyset (world/metal.js).
    lift: () => surfaceMaterial({ tex: 'liftSteel', size: [1, 1], metal: { amount: 0.75, lamps: lamps() } }, neutralLight(shared), anisotropy),
    liftTrim: () => surfaceMaterial({ color: LIFT_BRASS, metal: { amount: 0.85, lamps: lamps() } }, neutralLight(shared), anisotropy),
    liftFloor: () => surfaceMaterial({ tex: 'liftFloor', size: [0.5, 0.5] }, neutralLight(shared), anisotropy),
    escalatorPanel: () => shopGlassMaterial(shared), // herdet glass-rekkverk på kjøpesenterrulletrapper
    escalatorRail: () => surfaceMaterial({ color: '#1c1e24', smooth: true, shine: 'plastic' }, shared, anisotropy),
    escalatorMetal: () => surfaceMaterial({ tex: 'liftSteel', size: [1, 1], metal: { amount: 0.72, lamps: lamps() } }, shared, anisotropy),
    // Bare vannsklier får vannfilm; Playrooms ballbinger og sklier bruker tørr plast.
    slideLeg: () => surfaceMaterial({ color: SLIDE_LEGS }, shared, anisotropy),
    ...Object.fromEntries(
      Object.entries(SLIDE_COLORS).flatMap(([c, col]) => [
        [`slideIn_${c}`, () => surfaceMaterial({ color: col.inner, caustics: !theme.pit }, shared, anisotropy)],
        [`slideOut_${c}`, () => surfaceMaterial({ color: col.outer }, shared, anisotropy)],
      ]),
    ),
    // Sprosser og karm er ekte geometri med svak halvblank malings-/metallglans; glasset har Fresnel og romspeiling.
    windowFrame: () => surfaceMaterial({ color: theme.window?.frame ?? '#e3e0d7', smooth: true, shine: 'plastic' }, shared, anisotropy),
    signs: () => surfaceMaterial({ tex: SIGN_TEXTURES[theme.id], size: [1, 1] }, shared, anisotropy),
    windowGlass: () => {
      if (cityGlass) return windowGlassMaterial(sky, shared, { clean: !!level?.storeExterior }); // ekte arkitekturglass med bølging, smuss og speilte taklamper
      if (level?.view === 'alpine') return alpineMaterial(sky, theme, shared); // Pool Day: fjellene og hyttene + samme glassrefleksjon
      // level.view: et annet temas utsikt (kontorene i betongbyen, gen/city-levels.js: 'concrete').
      const landscape = landscapeMaterial(sky, theme, level?.view ?? theme.id, level, shared);
      if (landscape) return landscape;
      const map = own(skyCanvas(sky.sky, null));
      map.colorSpace = THREE.SRGBColorSpace;
      return skyWindowMaterial(map, sky, theme, shared); // samme bølgede glass, smuss og lampespeiling også på himmelsvinduer
    },
    sunPatch: () => Object.assign(
      new THREE.MeshBasicMaterial({
        map: own(sunCanvas(bars)),
        // Svakere i lyse temaer (Poolrooms): hvite fliser med høy eksponering blir ellers helt hvite.
        color: new THREE.Color(sky.sun?.color ?? '#000').multiplyScalar(((sky.sun?.strength ?? 0) * (theme.window?.daylight ?? 1)) / theme.exposure ** 2),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      { userData: { sunPatch: true } }), // Pool Day demper dem når dagen går (view3d/pool-day.js)
    // Husene i landskapet (world/outdoor-surfaces.js, house-roofs.js): inne, taket og gavlene i kledningen.
    houseFloor: () => surfaceMaterial(s.house.floor, shared, anisotropy),
    houseWall: () => surfaceMaterial({ ...s.house.wall, base: s.house.base }, shared, anisotropy),
    houseCeiling: () => surfaceMaterial(s.house.ceiling, shared, anisotropy),
    roof: () => surfaceMaterial(s.roof, shared, anisotropy),
    gable: () => surfaceMaterial(s.wall, shared, anisotropy),
    groundFar: () => surfaceMaterial(s.floor, shared, anisotropy), // bakken utenfor kartet (world/outdoor-ground.js)
    fence: () => surfaceMaterial({ color: '#f3f1ea', grain: 'wood' }, shared, anisotropy), // gjerdet langs kanten (world/outdoor-fence.js) med malt trestruktur
    tileFloor: () => surfaceMaterial(tiles.floor, shared, anisotropy),
    // Belegg med eget gulv (core/finishes.js floor): idrettsgulvet i gymsalen, gresset i plantebedene.
    ...Object.fromEntries(FINISHES.filter((f) => f.floor).map((f) => [`finishFloor_${f.value}`, () => surfaceMaterial(f.floor, shared, anisotropy)])),
    tileWall: () => {
      const wainscot = { ...tiles.wall, split: tiles.height, trim: { h: 0.03, color: tiles.trim } };
      return surfaceMaterial({ ...s.wall, map2: wainscot }, shared, anisotropy);
    },
  };
}
