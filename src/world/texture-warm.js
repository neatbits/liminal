// Teksturene for et rom, malt og lastet opp på forhånd (Noclip, view3d/zones.js): å male et tema første gang (canvas,
// textures/) og laste det opp til grafikkortet skjer ellers midt i byggingen og i første bilde – et hakk. Her tas én
// tekstur om gangen, hver i sin egen oppgave, så bildene kommer imellom.
import { getTheme } from '../core/themes.js';
import { surfacesOf } from '../core/looks.js';
import { getTexture, getRelief, hasTexture, adoptTexture } from '../textures/index.js';
import { paintRemote } from '../textures/remote.js';
import { SHOP_INTERIORS } from '../core/shop-interiors.js';
import { SIGN_TEXTURES } from './wayfinding.js';
import { DEFAULT_DOOR } from './world-meshes.js';
import { FINISHES } from '../core/finishes.js';
import { uploadInStrips } from './texture-strips.js';

const DEFAULT_TILES = ['tileFloorGrey', 'tileWallWhite']; // flislagte rom (build.js DEFAULT_TILES)
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Flatene bare noen rom har (world/world-materials.js): navnet på flaten → teksturene. */
function extras(s) {
  const of = (def) => [def?.tex, def?.map2?.tex];
  return {
    fountainStone: ['fountainStone'], shopSigns: ['shopSigns'], shopFascia: ['mallFascia'], mallBanners: ['mallBanners'],
    lift: ['liftSteel'], escalatorMetal: ['liftSteel'], liftFloor: ['liftFloor'],
    houseFloor: of(s.house?.floor), houseWall: of(s.house?.wall), houseCeiling: of(s.house?.ceiling), roof: of(s.roof),
    ...Object.fromEntries(SHOP_INTERIORS.flatMap((def, k) => [[`shopFloor_${k}`, of(def.floor)], [`shopWall_${k}`, of(def.wall)], [`shopCeiling_${k}`, of(def.ceiling)]])),
  };
}

/**
 * Teksturnøklene flatene i rommet bruker: tapet, gulv, tak, bassengbunn, fliser, dørblad og skilt. meshes: flatene som er laget
 * (world/world-meshes.js) – da også butikkene, fontenene, heisene og husene som faktisk er der.
 */
export function textureKeys(level, meshes = null) {
  const theme = getTheme(level.theme);
  const s = surfacesOf(level, theme);
  const door = { ...DEFAULT_DOOR, ...theme.door };
  const keys = [s.wall, s.wall2, s.floor, s.ceiling, s.basin, theme.tiles?.floor, theme.tiles?.wall].map((d) => d?.tex);
  keys.push(...(theme.tiles ? [] : DEFAULT_TILES), door.leaf, door.closet, SIGN_TEXTURES[theme.id]);
  for (const f of FINISHES) if (f.floor && level.finish?.includes(f.value)) keys.push(f.floor.tex); // belegg med eget gulv (idrettsgulv, gress)
  if (meshes) for (const [name, tex] of Object.entries(extras(s))) if (meshes[name]?.vertexCount) keys.push(...tex);
  return [...new Set(keys.filter(Boolean))];
}

/** Maler og laster opp teksturene, én om gangen, de store i striper (world/texture-strips.js). renderer: three.js-rendereren. */
export async function warmTextures(level, renderer, anisotropy = 4, meshes = null) {
  const keys = textureKeys(level, meshes);
  const painted = new Map(keys.filter((key) => !hasTexture(key)).map((key) => [key, paintRemote(key)])); // i bakgrunnen (textures/remote.js)
  for (const key of keys) {
    await pause();
    const made = await painted.get(key);
    if (made) adoptTexture(key, made, anisotropy);
    const texture = getTexture(key, anisotropy);
    await pause();
    if (renderer?.initTexture) await uploadInStrips(renderer, texture);
    await pause();
    const relief = getRelief(key, anisotropy); // høydekartet for strukturen (textures/relief.js)
    if (relief) {
      await pause();
      if (renderer?.initTexture) await uploadInStrips(renderer, relief);
    }
  }
}
