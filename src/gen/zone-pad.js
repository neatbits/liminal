// Kant rundt et område i Noclip (gen/zones.js): gangene inn og ut graver bort hele de ytterste SEAM.S kolonnene på hver side og
// gjør dem til vegg. Ligger det noe der man går – en rulletrapp opp til galleriet i kjøpesenteret, en trapp, et dekke – ble det
// kuttet (rulletrappen endte i veggen). Da legges det vegg rundt nivået først, så gangene graver i den i stedet. Ren logikk.
import { TILE, LAYERS } from '../core/level.js';

const MAX_W = 128;

/** Står det trapper eller dekker i kolonnene gangene graver bort (m ruter fra hver kant i x)? */
export function needsPad(level, m) {
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      if (x >= m && x < level.w - m) continue;
      const i = z * level.w + x;
      if (level.tiles[i] === TILE.STAIRS || level.decks[i]) return true;
    }
  }
  return false;
}

/** Nivået flyttet m ruter mot øst, med m kolonner vegg på hver side (alle lagene, gjenstandene, sklier og startpunktet). */
export function padLevel(level, m) {
  if (level.w + 2 * m > MAX_W) return level;
  const w = level.w + 2 * m;
  const out = { ...level, w, spawn: { ...level.spawn, x: level.spawn.x + m } };
  for (const key of LAYERS) {
    const layer = new Uint8Array(w * level.h); // 0: vegg, og 0 i alle de andre lagene
    for (let z = 0; z < level.h; z++) layer.set(level[key].subarray(z * level.w, (z + 1) * level.w), z * w + m);
    out[key] = layer;
  }
  out.objects = (level.objects ?? []).map((o) => ({ ...o, x: o.x + m }));
  out.slides = (level.slides ?? []).map((s) => ({ ...s, points: s.points.map(([x, z]) => [x + m, z]) }));
  return out;
}
