// Sykehussalen (gen/furnish-institutions.js nightingale, gen/scene-end.js nivå 89): sengen med panelet over og dryppet ved siden, og
// forhengene på skinner mellom sengene. Ren logikk.
import { FACING, objectFits } from '../core/objects.js';

function add(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return null;
  level.objects = next;
  return o;
}

/**
 * Det rundt en seng som står med hodet mot veggen bak (x, z), forsiden mot rot.
 * @param opts number: tallet på panelet, curtain: forhenget (0 for, 1 halvveis til side, null: ikke), drip: dryppstativet
 */
export function bedside(level, x, z, rot, { number = 1, curtain = 0, drip = false } = {}) {
  const [fx, fz] = FACING[rot], [sx, sz] = [Math.abs(fz), Math.abs(fx)]; // langs veggen
  add(level, { id: 'bedpanel', x, z, rot, v: number });
  if (curtain !== null) {
    // Midt mellom to senger (tre ruter fra hverandre), på linje med sengen.
    add(level, { id: 'bedcurtain', x: x + sx + fx, z: z + sz + fz, rot: fx ? 0 : 1, v: curtain, off: [sx * 0.5 - fx * 0.3, sz * 0.5 - fz * 0.3] });
  }
  if (drip) add(level, { id: 'ivstand', x: x - sx, z: z - sz, rot, off: [-sx * 0.15, -sz * 0.15] }); // klar av sengen
}
