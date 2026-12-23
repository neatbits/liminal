// Skiller ut skyvedørbladene i en modell før optimalisering (scripts/models.mjs: model.json `slideDoors`), slik at bare de
// faktiske dørblad-materialene flytter seg og karmen/terskelen rundt står helt stille (ingen revne trekanter i døråpningen).
// Bladene legges på egne navngitte noder (`SlideDoor_L_*` / `SlideDoor_R_*`), og alle andre noder tømmes for navn så
// `gltf-transform optimize --join-named false` fremdeles slår sammen resten av modellen, mens bladene holdes for seg.
import { compactPrimitive } from '@gltf-transform/functions';

function bounds(doc) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) {
        const v = pos.getElement(i, [0, 0, 0]);
        for (let r = 0; r < 3; r++) {
          const c = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r];
          if (c < min[r]) min[r] = c;
          if (c > max[r]) max[r] = c;
        }
      }
    }
  }
  return [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
}

function makeIndex(doc, arr, pos) {
  const typed = pos.getCount() > 65535 ? new Uint32Array(arr) : new Uint16Array(arr);
  return doc.createAccessor().setType('SCALAR').setArray(typed).setBuffer(pos.getBuffer());
}

/** Skiller ut dørblad-trekantene fra valgte materialer til navngitte noder. @returns antall trekanter skilt ut */
export function splitSlideDoors(doc, cfg) {
  const [cx, cy, cz] = bounds(doc);
  const mats = new Set(cfg.materials);
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  let moved = 0, seq = 0;
  // Tøm navn på øvrige noder/mesher så `--join-named false` bare holder dørbladene atskilt og slår sammen resten.
  for (const node of root.listNodes()) node.setName('');
  for (const mesh of root.listMeshes()) mesh.setName('');

  for (const node of [...root.listNodes()]) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const world = (pos, i) => {
      const v = pos.getElement(i, [0, 0, 0]);
      return [
        m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] - cx,
        m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] - cy,
        m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] - cz,
      ];
    };
    for (const prim of [...mesh.listPrimitives()]) {
      if (!mats.has(prim.getMaterial()?.getName())) continue;
      const pos = prim.getAttribute('POSITION');
      const index = prim.getIndices();
      const count = index ? index.getCount() : pos.getCount();
      const at = (k) => (index ? index.getScalar(k) : k);
      const groups = { [-1]: [], 0: [], 1: [] };
      for (let k = 0; k < count; k += 3) {
        const [a, b, c] = [at(k), at(k + 1), at(k + 2)];
        const [pa, pb, pc] = [world(pos, a), world(pos, b), world(pos, c)];
        const mx = (pa[0] + pb[0] + pc[0]) / 3;
        const my = (pa[1] + pb[1] + pc[1]) / 3;
        const mz = (pa[2] + pb[2] + pc[2]) / 3;
        let side = 0;
        if (my >= cfg.from && my <= cfg.to && mz >= cfg.zMin && mz <= cfg.zMax) {
          for (const d of cfg.at) {
            if (Math.abs(mx - d) >= cfg.half) continue;
            if (Math.abs(mx - d) > 0.05) side = mx < d ? -1 : 1;
            else {
              // Endeflaten midt mellom bladene (x = d): normal mot +x tilhører venstre blad, mot -x høyre blad.
              const nx = (pb[1] - pa[1]) * (pc[2] - pa[2]) - (pb[2] - pa[2]) * (pc[1] - pa[1]);
              side = nx >= 0 ? -1 : 1;
            }
            break;
          }
        }
        groups[side].push(a, b, c);
      }
      if (!groups[-1].length && !groups[1].length) continue;
      moved += (groups[-1].length + groups[1].length) / 3;
      // Kopier dørbladene først (før originalen komprimeres/fjernes, ellers forsvinner hjørnene deres).
      for (const s of [-1, 1]) {
        if (!groups[s].length) continue;
        const tag = s < 0 ? `SlideDoor_L_${++seq}` : `SlideDoor_R_${++seq}`;
        const copy = prim.clone();
        copy.setIndices(makeIndex(doc, groups[s], pos));
        compactPrimitive(copy);
        const dm = doc.createMesh(tag).addPrimitive(copy);
        const dn = doc.createNode(tag).setMesh(dm)
          .setTranslation(node.getTranslation())
          .setRotation(node.getRotation())
          .setScale(node.getScale());
        const parent = node.getParentNode();
        if (parent) parent.addChild(dn);
        else scene?.addChild(dn);
      }
      if (groups[0].length) {
        prim.setIndices(makeIndex(doc, groups[0], pos));
        if (index && index.listParents().length <= 1) index.dispose();
        compactPrimitive(prim);
      } else prim.dispose();
    }
  }
  return moved;
}
