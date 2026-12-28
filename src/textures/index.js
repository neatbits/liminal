// Teksturregister: lager canvas-teksturer ved behov og bufrer dem.
import * as THREE from 'three';
import { mulberry32 } from '../core/rng.js';
import { wallpaperYellow, carpetDamp, ceilingTiles, levelZeroCeiling } from './yellow.js';
import { poolTiles, poolTilesBlue, officeWall, officeCarpet, tileWallWhite, tileFloorGrey } from './tiles.js';
import { concreteWall, concreteFloor, garagePaint } from './concrete.js';
import { concretePink, concretePinkFloor } from './concrete-halls.js';
import { hotelCarpet, hotelWallpaper, hotelWood, hotelCeiling, plaster } from './hotel.js';
import { carpetClean, paintBeige, basementCeiling } from './basement.js';
import { doorPanel, doorLouver, doorFlat } from './doors.js';
import { foamMat, playWall, playStripe, ballBed } from './playroom.js';
import { mallFloor, mallWall, mallStone, mallCeiling, mallFascia, shopCarpet } from './mall.js';
import { mallBanners } from './mall-banners.js';
import { schoolFloor, blockWall, schoolPaint, lockers, wardFloor, wardMint } from './school.js';
import { mallSigns, playSigns, schoolSigns } from './signs.js';
import { mallMosaic, fountainStone } from './fountains.js';
import { shopSigns } from './shop-signs.js';
import { arcadeCarpet, arcadeWall, arcadePanel } from './arcade-room.js';
import { retailFloor, electronicsFloor, electronicsWall, cafeFloor, cafeTiles } from './retail-room.js';
import { perfumeCarpet, perfumeWall, perfumePanel, departmentFloor, departmentWall, departmentPanel, sweetsFloor, sweetsWall, sweetsPanel, cafeWall } from './boutique.js';
import { toyCarpet, toyWall, toyPanel, toyCeiling, tailorFloor, tailorWall, recordFloor, recordWall, recordPanel, jewelFloor, jewelWall, jewelPanel } from './boutique-more.js';
import { LOOK_PAINTERS } from './looks.js';
import { airportCarpet, airportWall, airportCeiling, airportSigns } from './airport.js';
import { meadowGrass, meadowGravel, sidingWhite, roofShingles, floorboards, wallpaperHome } from './meadow.js';
import { liftSteel, liftFloor } from './lift.js';
import { sand } from './sand.js';
import { asphalt } from './asphalt.js';
import { libraryCarpet, libraryWall, libraryCeiling, bookWall } from './library.js';
import { snow } from './snow.js';
import { atriumStone } from './atrium.js';
import { courtFloor } from './court.js';
import { spaSlats, spaStone } from './spa.js';
import { subwayTile, subwayStripe, subwayPlatform, arcadeCeiling, marketFloor, marketWall, mossStone, conservatoryWall, cinemaCarpet, cinemaWall } from './biomes-new.js';
import { reliefStrength, reliefCanvas, isGlazed } from './relief.js';

const PAINTERS = {
  ...LOOK_PAINTERS,
  airportCarpet, airportWall, airportCeiling, airportSigns,
  meadowGrass, meadowGravel, sidingWhite, roofShingles, floorboards, wallpaperHome, // landskapet (textures/meadow.js)
  sand, // dynene (textures/sand.js, gen/dunes.js)
  asphalt, // parkeringsplassen (textures/asphalt.js, gen/empty-lot.js)
  libraryCarpet, libraryWall, libraryCeiling, bookWall, // biblioteket og bokgangen (textures/library.js, gen/library.js, gen/book-stacks.js)
  snow, // snøfeltet (textures/snow.js, gen/whiteout.js)
  atriumStone, // glassgården (textures/atrium.js, gen/atrium.js)
  arcadeCarpet, arcadeWall, arcadePanel,
  retailFloor, electronicsFloor, electronicsWall, cafeFloor, cafeTiles, cafeWall,
  perfumeCarpet, perfumeWall, perfumePanel, departmentFloor, departmentWall, departmentPanel, sweetsFloor, sweetsWall, sweetsPanel, // textures/boutique.js
  toyCarpet, toyWall, toyPanel, toyCeiling, tailorFloor, tailorWall, recordFloor, recordWall, recordPanel, jewelFloor, jewelWall, jewelPanel,
  courtFloor, // idrettsgulvet (textures/court.js)
  spaSlats, spaStone, // ribbepanelet og varme natursteinsfliser i svømmehallen i Pool Day (textures/spa.js)
  subwayTile, subwayStripe, subwayPlatform, arcadeCeiling, marketFloor, marketWall, mossStone, conservatoryWall, cinemaCarpet, cinemaWall,
  shopSigns,
  mallMosaic,
  fountainStone,
  mallSigns,
  playSigns,
  schoolSigns,
  wallpaperYellow,
  carpetDamp,
  ceilingTiles,
  levelZeroCeiling,
  poolTiles,
  poolTilesBlue,
  officeWall,
  officeCarpet,
  concreteWall,
  concreteFloor,
  garagePaint,
  concretePink,
  concretePinkFloor,
  hotelCarpet,
  hotelWallpaper,
  hotelWood,
  hotelCeiling,
  plaster,
  carpetClean,
  paintBeige,
  basementCeiling,
  tileWallWhite,
  tileFloorGrey,
  liftSteel, liftFloor, // heisene (textures/lift.js)
  foamMat,
  playWall,
  playStripe,
  ballBed,
  mallFloor,
  mallWall,
  mallStone,
  mallCeiling,
  mallFascia,
  mallBanners,
  shopCarpet,
  schoolFloor,
  blockWall,
  schoolPaint,
  lockers,
  wardFloor,
  wardMint,
  // Dørblad per tema
  doorFlatCream: doorFlat('#d6c99c'),
  doorFlatWhite: doorFlat('#e7ecea'),
  doorVeneer: doorFlat('#b48c5c', { grain: true }),
  doorSteel: doorFlat('#66705f'),
  doorPanelWood: doorPanel('#5b3a22', { grain: true }),
  doorPanelWhite: doorPanel('#f1eee7'),
  doorLouverWhite: doorLouver('#efece4'),
};

const cache = new Map();
const reliefs = new Map();

function seedFor(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Maler teksturen (et nytt canvas). */
export function paintTexture(key) {
  const painter = PAINTERS[key];
  if (!painter) throw new Error(`Unknown texture: ${key}`);
  return painter(mulberry32(seedFor(key)));
}

/** Er teksturen (og høydekartet) laget? */
export const hasTexture = (key) => cache.has(key);

/** Tar i bruk en tekstur malt i bakgrunnen (textures/remote.js): råe piksler, som lastes opp i striper (world/texture-strips.js). */
export function adoptTexture(key, { w, h, color, relief }, anisotropy = 8) {
  const make = (data, colorSpace) => {
    const tex = new THREE.DataTexture(data, w, h);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = colorSpace;
    tex.anisotropy = anisotropy;
    tex.generateMipmaps = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    return tex;
  };
  if (!cache.has(key)) cache.set(key, make(color, THREE.SRGBColorSpace));
  if (relief && !reliefs.has(key)) reliefs.set(key, make(relief, THREE.NoColorSpace));
}

/** Henter (og lager første gang) teksturen for nøkkelen. */
export function getTexture(key, anisotropy = 8) {
  let tex = cache.get(key);
  if (tex) {
    if (anisotropy > tex.anisotropy) { tex.anisotropy = anisotropy; tex.needsUpdate = true; }
    return tex;
  }
  tex = new THREE.CanvasTexture(paintTexture(key));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Høydekartet for teksturen (textures/relief.js), eller null når den ikke skal ha struktur. */
export function getRelief(key, anisotropy = 8) {
  if (!reliefStrength(key)) return null;
  let tex = reliefs.get(key);
  if (tex) {
    if (anisotropy > tex.anisotropy) { tex.anisotropy = anisotropy; tex.needsUpdate = true; }
    return tex;
  }
  tex = new THREE.CanvasTexture(reliefCanvas(cache.get(key)?.isDataTexture ? paintTexture(key) : getTexture(key, anisotropy).image, { glazed: isGlazed(key) }));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  reliefs.set(key, tex);
  return tex;
}

/** Ny teksturskarphet (grafikkinnstillingen, core/graphics.js) for alle teksturene som er laget. */
export function setAnisotropy(anisotropy) {
  for (const tex of [...cache.values(), ...reliefs.values()]) {
    if (tex.anisotropy === anisotropy) continue;
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
  }
}

export function textureKeys() {
  return Object.keys(PAINTERS);
}

export function disposeTextures() {
  for (const tex of [...cache.values(), ...reliefs.values()]) tex.dispose();
  cache.clear();
  reliefs.clear();
}
