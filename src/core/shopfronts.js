// Storefronts use existing v3 metadata: bit 1 = shop, bits 2–5 = identity (up to 16 profiles).
// WALL remains solid for movement; FLOOR remains an unobstructed entrance.
import { TILE, getTile } from './level.js';
import { isShopFinish } from './finishes.js';

export const SHOPFRONT = 2;
export const SHOP_PROFILES = [
  { kind: 'shelves', names: ['PALISADE', 'THE GALLERY'], subtitle: 'DEPARTMENT STORE', color: '#d89ab4', ink: '#fff6ee', accent: '#62e0d4' },
  { kind: 'tv', names: ['VISION & SOUND', 'HI-FI CENTRE'], subtitle: 'HOME ELECTRONICS • VIDEO', color: '#2b6f78', ink: '#f7f2e4', accent: '#ff96cc' },
  { kind: 'arcade', names: ['ORBIT ARCADE', 'STAR ZONE'], subtitle: 'GAMES • VIDEO • FUN', color: '#3b2d68', ink: '#ff9ce0', accent: '#66f0e6' },
  { kind: 'cafe', names: ['ROSE CAFÉ', 'PALM COURT'], subtitle: 'COFFEE • PASTRIES • REFRESHMENTS', color: '#5d948b', ink: '#fff4e0', accent: '#f6a8c6' },
  { kind: 'perfume', names: ['BELLE FLEUR', 'ROSEWATER'], subtitle: 'PERFUMERY • COSMETICS', color: '#e6a8bc', ink: '#4c2238', accent: '#f7df9e' },
  { kind: 'toys', names: ['TIN & TEDDY', 'THE TOY ROOM'], subtitle: 'TOYS • GAMES • HOBBIES', color: '#4d8ec4', ink: '#fff4c2', accent: '#ff9cb4' },
  { kind: 'menswear', names: ['ASHWORTH & SON', 'THE FITTING ROOM'], subtitle: 'MENSWEAR • TAILORING', color: '#2f5c54', ink: '#f5e1a8', accent: '#e0b86c' },
  { kind: 'sweets', names: ['SUGAR LANE', 'PEPPERMINT'], subtitle: 'CONFECTIONERY • ICE CREAM', color: '#8ad8c8', ink: '#8e2242', accent: '#ff8cb8' },
  { kind: 'records', names: ['WAX & GROOVE', 'RECORD ROOM'], subtitle: 'RECORDS • TAPES • COMPACT DISCS', color: '#c46478', ink: '#fff0d0', accent: '#66e4dc' },
  { kind: 'jewel', names: ['AURELIA', 'THE GILDED HOUR'], subtitle: 'WATCHES • JEWELLERY • CLOCKS', color: '#203258', ink: '#f6db8f', accent: '#80e4dc' },
];

/** Rows in the sign atlas (textures/shop-signs.js): every profile on both storeys. */
export const SIGN_ROWS = SHOP_PROFILES.length * 2;

export function isShopfront(level, x, z) {
  const t = getTile(level, x, z);
  return (t === TILE.WALL || t === TILE.FLOOR) && !!(level.meta[z * level.w + x] & SHOPFRONT);
}

/** Facing the gallery, with a tiled/carpeted shop behind it. Stale markers are ignored. */
export function shopfrontNormal(level, x, z) {
  for (const n of [-1, 1]) {
    if (getTile(level, x, z - n) === TILE.FLOOR && isShopFinish(level.finish[(z - n) * level.w + x])
      && getTile(level, x, z + n) === TILE.FLOOR && !level.finish[(z + n) * level.w + x]) return n;
  }
  return 0;
}

/** Contiguous facade runs, including a closed shop's single door. */
export function shopfronts(level) {
  const out = [];
  for (let z = 1; z < level.h - 1; z++) for (let x = 1; x < level.w - 1; x++) {
    if (!isShopfront(level, x, z) || !shopfrontNormal(level, x, z)) continue;
    const x0 = x, n = shopfrontNormal(level, x, z), style = level.meta[z * level.w + x] >> 2;
    while (x + 1 < level.w - 1 && shopfrontNormal(level, x + 1, z) === n
      && (isShopfront(level, x + 1, z) && level.meta[z * level.w + x + 1] >> 2 === style
        || getTile(level, x + 1, z) === TILE.DOOR && isShopfront(level, x + 2, z))) x++;
    out.push({ x0, x1: x, z, n, style });
  }
  return out;
}
