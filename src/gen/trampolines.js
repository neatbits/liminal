// Trampolineparken i lekerommet (planløsningen `trampolines`, gen/layouts.js): en høy hall med et felt av trampoliner side om side,
// lange baner som ender i en binge, noen store og en rekke små – som i en trampolinepark. Trampolinene er gjenstander
// (core/object-catalog-built.js); planløsningen legger dem i level.plan, og møbleringen setter dem inn (gen/furnish-rooms.js).
// Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { OBJECTS } from '../core/object-catalog.js';
import { randInt } from '../core/rng.js';
import { frame, carve, raise, flood, note } from './floorplan.js';

export const PARK = {
  MIN: [26, 16],
  HEIGHT: [6.2, 7.4], // m: man spretter over tre meter
  COURT: [9, 7], BIG: [3, 3], SMALL: [5, 6], // høyst så mange bortover og nedover i feltet, av de store og av de små
  TRACKS: 8,
  PIT: 220, // ruter med baller i bingen banene ender i
};

/**
 * Et felt av like trampoliner med `pitch` ruter mellom, høyst max[0] × max[1], midt i området u0–u1 × v0–v1 (store haller får et
 * felt i midten, ikke et gulv dekket av trampoliner). size: ruter hver dekker fra sin egen og utover.
 */
function grid(add, id, [u0, u1], [v0, v1], pitch, [maxU, maxV], size = 2) {
  const count = (a, b, max) => Math.max(0, Math.min(max, Math.floor((b - a + 1 - size) / pitch) + 1));
  const [nu, nv] = [count(u0, u1, maxU), count(v0, v1, maxV)];
  const start = (a, b, n) => a + Math.floor((b - a + 1 - ((n - 1) * pitch + size)) / 2);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) add(id, start(u0, u1, nu) + i * pitch, start(v0, v1, nv) + j * pitch);
}

/** Bygger hallen og bestemmer hvor trampolinene skal stå (items i planen). */
export function trampolines(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  carve(ctx, rect);
  raise(ctx, rect, PARK.HEIGHT[0] + (randInt(rand, 0, 10) / 10) * (PARK.HEIGHT[1] - PARK.HEIGHT[0]));
  const along = f.at(1, 0)[0] !== f.at(0, 0)[0] ? 1 : 0; // rot for en lang bane langs U
  const items = [];
  const add = (id, u, v, rot = 0) => {
    const [x, z] = f.at(u, v);
    items.push({ id, x, z, rot });
  };
  // Bingen midt i hallen, banene inn mot den fra den ene siden.
  const pitW = Math.max(4, Math.min(8, Math.floor(U * 0.14)));
  const pit0 = Math.floor(U * 0.52);
  const pitV = Math.min(V - 7, Math.floor(PARK.PIT / pitW));
  const pv0 = Math.floor((V - pitV) / 2);
  flood(ctx, f.box(pit0, pv0, pit0 + pitW - 1, pv0 + pitV - 1));
  for (let v = pv0, n = 0; v + 1 < pv0 + pitV && n < PARK.TRACKS; v += 3, n++) add('trampolinelong', pit0 - 3, v, along);
  // Feltet: trampoliner på to ganger to meter tett i tett, midt mellom veggen og banene.
  grid(add, 'trampoline', [2, pit0 - 7], [2, V - 3], 2, PARK.COURT);
  // Bak bingen: store trampoliner, og en rekke små innerst.
  const far = pit0 + pitW + 2;
  const split = far + Math.floor((U - 3 - far) * 0.6);
  grid(add, 'trampolinebig', [far + 1, split], [3, V - 4], 4, PARK.BIG);
  grid(add, 'trampolinesmall', [split + 2, U - 3], [2, V - 3], 2, PARK.SMALL, 1);
  note(ctx, 'trampolines', rect, { items });
}

/** Rutene en trampoline dekker er gulv (dører, ganger og sammenføyninger kan ha endret noe etter at parken ble tegnet). */
function fits(level, o) {
  const [w, , d] = OBJECTS[o.id].size;
  const [sx, sz] = o.rot & 1 ? [d, w] : [w, d];
  for (let z = Math.floor(o.z + 0.5 - sz / 2); z <= Math.ceil(o.z + 0.5 + sz / 2) - 1; z++) {
    for (let x = Math.floor(o.x + 0.5 - sx / 2); x <= Math.ceil(o.x + 0.5 + sx / 2) - 1; x++) if (getTile(level, x, z) !== TILE.FLOOR) return false;
  }
  return true;
}

/** Møbleringen av parken: trampolinene der planen sa, om gulvet fortsatt er der. */
export const PLAY_ROOMS = {
  trampolines(level, rand, r) {
    level.objects = [...level.objects, ...(r.items ?? []).filter((o) => fits(level, o)).map((o) => ({ ...o }))];
  },
};
