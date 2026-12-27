// Ting som kan flytte seg, men nesten alltid står i ro – løse gjenstander (view3d/softplay.js) og dører (world/swing-doors.js) – tegnes
// samlet som de faste (world/object-batches.js) så lenge de står der de sto. Flyttes en av dem, tas bare den ut av den samlede meshen
// (indeksene dens nulles, så trekantene blir borte) og tegnes for seg; kommer den tilbake på plass, settes den inn igjen.
import { groupMeshes, joinMeshes } from './object-batches.js';

const MOVED = 1e-5; // m² (3 mm): fysikken setter seg litt når rommet begynner, og det synes ikke
const TURNED = 1e-6; // 1 − |cos(halve vinkelen)| (0,16°): en dør på vei opp skal byttes før det synes

export class RestBatches {
  /** @param parent gruppen de samlede meshene legges i */
  constructor(parent) {
    this.parent = parent;
    this.held = new Map(); // gruppen som flyttes → { p, q (der den sto), parts, out }
  }

  /**
   * Sammenslåinger som kan gjøres én om gangen (hver gir den samlede meshen).
   * @param entries [{ holder, meshes }]: gruppen som flyttes, og det som tegnes (skyggen kan ligge utenfor gruppen)
   */
  jobs(entries, options) {
    const owner = new Map(entries.flatMap(({ holder, meshes }) => meshes.map((mesh) => [mesh, holder])));
    for (const { holder } of entries) this.held.set(holder, { p: holder.position.clone(), q: holder.quaternion.clone(), parts: [], out: false });
    return groupMeshes([...owner.keys()], this.parent, options).map((list) => () => {
      const { batch, ranges } = joinMeshes(list, this.parent);
      const { index } = batch.geometry;
      list.forEach(({ mesh }, k) => {
        const [, , start, count] = ranges[k];
        const at = this.held.get(owner.get(mesh));
        const part = { mesh, index, start, own: index.array.slice(start, start + count) };
        at.parts.push(part);
        show(part, at.out);
      });
      for (const { mesh } of list) this.follow(owner.get(mesh)); // flyttet mens de andre ble slått sammen
      return batch;
    });
  }

  /** Gruppen kan ha flyttet seg (kalles når noe setter position eller quaternion). */
  follow(holder) {
    const at = this.held.get(holder);
    if (!at) return;
    const out = holder.position.distanceToSquared(at.p) > MOVED || 1 - Math.abs(holder.quaternion.dot(at.q)) > TURNED;
    if (out === at.out) return;
    at.out = out;
    for (const part of at.parts) show(part, out);
  }
}

/** alone: delen tegnes for seg, ellers i den samlede meshen. */
function show({ mesh, index, start, own }, alone) {
  mesh.visible = alone;
  mesh.userData.replaced = !alone;
  if (alone) index.array.fill(0, start, start + own.length);
  else index.array.set(own, start);
  index.addUpdateRange(start, own.length);
  index.needsUpdate = true;
}
