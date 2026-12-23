// Et helt lyskart (world/lightmap.js) fra firkantene til ferdige bilder og teksturkoordinater, litt om gangen: i en bakgrunnstråd
// (world/bake-worker.js) eller i tidsbudsjettet per bilde (world/lightmapper.js). Ren logikk.
import { corners, planAtlas, rectUv, bakeQuad } from './lightmap.js';

/**
 * pos: hjørnene i alle firkantene etter hverandre (12 tall per firkant). run(ms) → ferdig? out: { width, height, density, A, B, uv }
 * (uv: 8 tall per firkant), eller null når det ikke er noe å regne, eller atlaset ble for stort.
 */
export function lightmapBaker(pos, field) {
  let quads = null, plan = null, k = 0;
  const baker = {
    out: null,
    run(ms) {
      const end = performance.now() + ms;
      if (!quads) {
        quads = Array.from({ length: pos.length / 12 }, (_, q) => corners(pos, q));
        plan = planAtlas(quads);
        if (!plan) return true;
        const { width, height, density } = plan;
        const uv = new Float32Array(quads.length * 8);
        quads.forEach((_, q) => uv.set(rectUv(plan.rects[q], plan.sizes[q], width, height).flat(), q * 8));
        baker.out = { width, height, density, A: new Uint8Array(width * height * 4), B: new Uint8Array(width * height * 4), uv };
        return false;
      }
      if (!plan) return true;
      const { A, B } = baker.out;
      while (k < quads.length && performance.now() < end) {
        bakeQuad(A, B, plan.width, plan.rects[k], plan.sizes[k], quads[k], field.sampleFresh);
        k++;
      }
      return k >= quads.length;
    },
  };
  return baker;
}
