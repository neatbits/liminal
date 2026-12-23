// Fossen i badelandet på Noclip 26 (gen/scene-waterpark.js): en sammenhengende, lagdelt grotteklippe i
// sandstein med mørk våt fjellvegg bak vannfallet, uthogd utløpsrenne øverst, sideavsats og moseputer.
// Selve det animerte vannet, skummet, ringene og yr/dis tegnes av world/waterfall-fx.js.
// Forsiden mot +z. Alt er overhang, så klippen står slik den er bygget: y = 0 er bassengbunnen, y = 1,2 er vannflaten.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

export const WATERFALL_BASE = 1.2; // m fra bunnen av klippen opp til vannflaten (catalog: sink)
export const WATERFALL_LIP = 4.12; // høyden på steinleppa vannet fosser over

/**
 * Lagdelt grotte-sandstein uten flat bunn (slik at blokkene griper dypt inn i hverandre uten glipper).
 * clampY >= 0 planter basen flatt på bassengbunnen. Triplanar-vennlig UV så sandsteinsteksturen ikke klypes i polene.
 */
function rockMass(r, sx, sy, sz, x, y, z, seed, clampY = -Infinity) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const m = mergeVertices(g);
  g.dispose();
  const p = m.attributes.position;
  const uvs = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
    const low = Math.sin(px * 2.1 + seed * 1.7) * Math.cos(pz * 1.8 - seed * 1.1) * 0.45
      + Math.sin(py * 2.7 + px * 1.4 + seed * 0.9) * 0.32;
    const strata = Math.sin(py * 9.5 + px * 1.6 + seed * 2.1) * 0.055; // horisontale sedimentlag
    const crag = (0.5 - Math.abs(Math.sin(px * 3.9 + pz * 3.3 + seed * 2.7))) * 0.14;
    const k = r * (1 + 0.14 * low + strata + crag);
    const wx = px * k * sx + x;
    const wy = Math.max(clampY, py * k * sy + y);
    const wz = pz * k * sz + z;
    p.setXYZ(i, wx, wy, wz);
    uvs[i * 2] = (wx + wz * 0.7) * 0.42;
    uvs[i * 2 + 1] = wy * 0.42;
  }
  m.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  m.computeVertexNormals();
  return m;
}

/** Fossen: sammenhengende tørr grotteklippe, mørk våt bakvegg/utløpsrenne/sideavsats og fuktige moseputer. */
export function waterfall() {
  // Tørr, varm grottesandstein: bred, tung grunnmur fra bassengbunnen, flankerende søyler og toppkrone rundt renna.
  const dry = [
    // Bred grunnmur plantet i bassengbunnen (y = 0)
    rockMass(1.45, 1.15, 1.05, 0.95, -1.55, 0.95, -0.25, 2, 0),
    rockMass(1.5, 1.25, 1.0, 0.95, 0.0, 0.85, -0.55, 4, 0),
    rockMass(1.45, 1.15, 1.05, 0.95, 1.55, 0.95, -0.25, 6, 0),
    // Framskutte vinger ved vannkanten som rammer inn kulpen
    rockMass(0.85, 1.15, 0.75, 1.05, -2.05, 1.25, 0.42, 9, 0),
    rockMass(0.82, 1.1, 0.72, 1.0, 2.05, 1.2, 0.35, 11, 0),
    // Midtre flanker som vokser sømløst opp fra basen
    rockMass(1.22, 1.05, 1.25, 0.9, -1.35, 2.35, -0.35, 13),
    rockMass(1.18, 1.05, 1.2, 0.9, 1.45, 2.3, -0.35, 15),
    // Øvre skuldre og toppkrone som rammer inn vannutløpet (x ∈ [-0.68, 0.68])
    rockMass(1.05, 1.0, 1.1, 0.9, -1.15, 3.75, -0.38, 17),
    rockMass(1.02, 1.0, 1.05, 0.9, 1.18, 3.72, -0.38, 19),
    rockMass(0.88, 1.35, 0.72, 0.85, 0.0, 4.48, -0.82, 21), // bakrygg bak toppkilden
    rockMass(0.62, 1.1, 0.68, 0.85, -1.02, 4.52, -0.25, 23),
    rockMass(0.6, 1.05, 0.65, 0.85, 1.05, 4.45, -0.25, 25),
  ];

  // Mørk, våt stein direkte bak vannfallet, i utløpsrenna øverst, på sideavsatsen og i sprutsonen.
  const wet = [
    // Mørk, innhul grottevegg rett bak vannfallet (gir dybde og kontrast bak det lyse vannet)
    rockMass(1.18, 1.1, 1.45, 0.65, 0.0, 2.35, -0.58, 31),
    rockMass(1.05, 1.05, 1.15, 0.62, -0.55, 2.15, -0.45, 33),
    rockMass(1.05, 1.05, 1.15, 0.62, 0.55, 2.15, -0.45, 35),
    // Utløpsrenne og glatt, våt steinleppe øverst (y ≈ 4,05, z ≈ 0,32) som vannet fosser over
    rockMass(0.88, 1.15, 0.42, 0.95, 0.0, WATERFALL_LIP - 0.34, -0.05, 37),
    rockMass(0.55, 1.35, 0.24, 0.78, 0.0, WATERFALL_LIP - 0.18, 0.18, 39),
    // Sekundær våt avsats på høyre side (y ≈ 2,55) som sidefossen faller fra
    rockMass(0.68, 1.05, 0.58, 0.85, 0.95, 2.25, 0.16, 41),
    rockMass(0.45, 1.1, 0.32, 0.72, 0.92, 2.52, 0.36, 43),
    // Våte skvulpe-/sprutsteiner i vannlinjen ved foten av klippen
    rockMass(0.56, 1.25, 0.42, 0.95, -1.32, WATERFALL_BASE + 0.02, 0.62, 45, 0),
    rockMass(0.52, 1.2, 0.38, 0.92, 1.42, WATERFALL_BASE + 0.0, 0.58, 47, 0),
    rockMass(0.38, 1.2, 0.32, 0.9, -1.78, WATERFALL_BASE - 0.05, 0.95, 49, 0),
  ];

  // Fuktige moseputer på øvre hyller og steinsprekker.
  const moss = [
    rockMass(0.42, 1.25, 0.24, 0.95, -1.48, 3.05, 0.02, 51),
    rockMass(0.38, 1.2, 0.22, 0.9, 1.56, 2.98, 0.04, 53),
    rockMass(0.4, 1.25, 0.22, 0.9, -1.12, 4.78, -0.22, 55),
    rockMass(0.36, 1.2, 0.2, 0.88, 1.1, 4.72, -0.2, 57),
    rockMass(0.34, 1.3, 0.18, 0.85, -1.85, 1.62, 0.48, 59),
  ];

  const tex = propTextures();
  return parts([
    { color: '#917f6d', map: tex.sandstone, geoms: dry, overhang: true },
    { color: '#534a41', map: tex.sandstone, geoms: wet, overhang: true },
    { color: '#475f3e', map: tex.sandstone, geoms: moss, overhang: true },
  ]);
}
