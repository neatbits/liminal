// Storefronts use existing v3 metadata: bit 1 = shop, bits 2–5 = identity (up to 16 profiles).
// WALL remains solid for movement; FLOOR remains an unobstructed entrance.
import { TILE, getTile } from './level.js';
import { isShopFinish } from './finishes.js';

export const SHOPFRONT = 2;
export const SHOP_PROFILES = [
  { kind: 'shelves', names: ['PALISADE', 'THE GALLERY'], subtitle: 'DEPARTMENT STORE', color: '#ceaaa9', ink: '#46384b' },
  { kind: 'tv', names: ['VISION & SOUND', 'HI-FI CENTRE'], subtitle: 'HOME ELECTRONICS', color: '#688e91', ink: '#f4ece0' },
  { kind: 'arcade', names: ['ORBIT ARCADE', 'STAR ZONE'], subtitle: 'GAMES • VIDEO • FUN', color: '#6d648e', ink: '#f3d5e5' },
  { kind: 'cafe', names: ['ROSE CAFÉ', 'PALM COURT'], subtitle: 'COFFEE & REFRESHMENTS', color: '#98a37e', ink: '#fff0db' },
  { kind: 'perfume', names: ['BELLE FLEUR', 'ROSEWATER'], subtitle: 'PERFUMERY', color: '#f0c3cd', ink: '#6b2f42' },
  { kind: 'toys', names: ['TIN & TEDDY', 'THE TOY ROOM'], subtitle: 'TOYS & GAMES', color: '#76a8d4', ink: '#fff3c9' },
  { kind: 'menswear', names: ['ASHWORTH & SON', 'THE FITTING ROOM'], subtitle: 'MENSWEAR • ALTERATIONS', color: '#54745f', ink: '#f3e2b4' },
  { kind: 'sweets', names: ['SUGAR LANE', 'PEPPERMINT'], subtitle: 'CONFECTIONERY', color: '#bfe5d8', ink: '#b8384a' },
  { kind: 'records', names: ['WAX & GROOVE', 'RECORD ROOM'], subtitle: 'RECORDS • TAPES • VINYL', color: '#d89b44', ink: '#261b18' },
  { kind: 'jewel', names: ['AURELIA', 'THE GILDED HOUR'], subtitle: 'WATCHES • JEWELLERY • CLOCKS', color: '#26395e', ink: '#f2d894' },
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
