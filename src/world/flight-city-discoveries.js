// Oppdagelser utenpå blokkene og på nabotakene i betongbyen (world/flight-city-extras.js):
// 1) Spor på nabotakene: en enslig stol ved takkanten, en blafrende campinglykt, og åpne takluker med varmt trappelys.
// 2) Umulige grå metalldører midt på glatte betongfasader 22–58 m over gatene (uten balkong).
// 3) Halvdøde 80-/90-talls neonskilt og slitte blokknummer høyt oppe på utvalgte tårn, med enkelte døde bokstaver.
// Alt slås sammen til få BufferGeometrier (minimal GPU-kost) og tåkelegges med scenens tåke.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SIGNS = [
  { text: 'BLOCK 14', dead: [6], color: '#ff96c4', bg: '#262328' },
  { text: 'SECTOR 04', dead: [2, 8], color: '#6ee8de', bg: '#1e2729' },
  { text: 'HOTEL', dead: [3], color: '#ffd078', bg: '#28221e' },
  { text: 'ARCHIVE 7', dead: [4], color: '#7ce2d4', bg: '#20262a' },
  { text: 'FLOOR 0', dead: [1], color: '#ff8a6e', bg: '#292120' },
  { text: '03:14', dead: [], color: '#ff6648', bg: '#1c181a' },
  { text: 'WING B', dead: [2], color: '#ffe094', bg: '#252420' },
  { text: 'NORTH', dead: [4], color: '#8cd4ff', bg: '#1d242c' },
];

function hash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function boxAt(w, h, d, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

let cachedSignAtlas = null;

/** Delt 512 × 512 skiltatlas med 8 slitte, halvdøde neonskilt og blokknummer (males én gang og gjenbrukes). */
function makeSignAtlas() {
  if (cachedSignAtlas) return cachedSignAtlas;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  const rowH = 512 / SIGNS.length;
  SIGNS.forEach((s, row) => {
    const y0 = row * rowH;
    g.fillStyle = s.bg;
    g.fillRect(0, y0, 512, rowH);
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.lineWidth = 3;
    g.strokeRect(6, y0 + 5, 500, rowH - 10);
    g.font = 'bold 40px "Courier New", monospace';
    g.textBaseline = 'middle';
    const step = 440 / Math.max(1, s.text.length);
    const startX = 256 - (step * (s.text.length - 1)) / 2;
    g.textAlign = 'center';
    for (let k = 0; k < s.text.length; k++) {
      const ch = s.text[k];
      const dead = s.dead.includes(k);
      const x = startX + k * step;
      if (dead) {
        g.shadowBlur = 0;
        g.fillStyle = 'rgba(200,205,210,0.22)';
        g.fillText(ch, x, y0 + rowH / 2 + 2);
      } else {
        g.shadowColor = s.color;
        g.shadowBlur = 12;
        g.fillStyle = s.color;
        g.fillText(ch, x, y0 + rowH / 2 + 2);
        g.shadowBlur = 0;
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.fillText(ch, x, y0 + rowH / 2 + 2);
      }
    }
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return (cachedSignAtlas = map);
}

/** En enkel stol ved takkanten, vendt i retning ry. */
function addRoofChair(metal, x, y, z, ry) {
  const parts = [
    boxAt(0.46, 0.05, 0.44, 0, 0.45, 0),
    boxAt(0.46, 0.46, 0.05, 0, 0.70, -0.20),
    boxAt(0.04, 0.45, 0.04, -0.20, 0.225, -0.19),
    boxAt(0.04, 0.45, 0.04, 0.20, 0.225, -0.19),
    boxAt(0.04, 0.45, 0.04, -0.20, 0.225, 0.19),
    boxAt(0.04, 0.45, 0.04, 0.20, 0.225, 0.19),
  ];
  for (const g of parts) {
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    metal.push(g);
  }
}

/** En umulig grå metalldør i karm med håndtak midt på en loddrett betongfasade. */
function addImpossibleDoor(frame, metal, x, y, z, ry) {
  const fParts = [
    boxAt(1.06, 2.18, 0.09, 0, 1.09, 0.045), // karm
  ];
  const dParts = [
    boxAt(0.92, 2.08, 0.06, 0, 1.05, 0.075), // dørblad
    boxAt(0.14, 0.04, 0.09, 0.32, 1.02, 0.12), // dørhåndtak
  ];
  for (const g of fParts) { if (ry) g.rotateY(ry); g.translate(x, y, z); frame.push(g); }
  for (const g of dParts) { if (ry) g.rotateY(ry); g.translate(x, y, z); metal.push(g); }
}

/** Et slitt, opplyst neonskilt / blokknummer (row 0..SIGNS.length-1) på en fasade eller takkant. */
function addSignQuad(geos, frame, row, w, h, x, y, z, ry) {
  frame.push(boxAt(w + 0.24, h + 0.2, 0.24, x, y, z, ry));
  const q = new THREE.PlaneGeometry(w, h);
  const uv = q.attributes.uv;
  const v1 = 1 - row / SIGNS.length;
  const v0 = 1 - (row + 1) / SIGNS.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? v1 : v0);
  q.translate(0, 0, 0.13);
  if (ry) q.rotateY(ry);
  q.translate(x, y, z);
  geos.push(q);
}

/** Velger hvilken side av bygget b som vender mot sentrum (cx, cz): { x, z, ry, width }. */
function facingSide(b, cx, cz) {
  const bx = (b[0] + b[3]) / 2, bz = (b[2] + b[5]) / 2;
  const dx = cx - bx, dz = cz - bz;
  if (Math.abs(dx) > Math.abs(dz)) {
    const east = dx > 0;
    return { x: east ? b[3] : b[0], z: bz, ry: east ? Math.PI / 2 : -Math.PI / 2, width: b[5] - b[2], nx: east ? 1 : -1, nz: 0 };
  }
  const south = dz > 0;
  return { x: bx, z: south ? b[5] : b[2], ry: south ? 0 : Math.PI, width: b[3] - b[0], nx: 0, nz: south ? 1 : -1 };
}

/**
 * Bygger alle fasade- og takoppdagelsene i betongbyen.
 * @returns {{ group, update(time), dispose() }}
 */
export function createCityDiscoveries(city, glowMap) {
  const group = new THREE.Group();
  group.name = 'cityDiscoveries';
  const [cx, cz] = city.centre ?? [0, 0];
  const ground = city.ground ?? 0;
  const padSet = new Set((city.pads ?? []).map((p) => `${Math.round(p[0])},${Math.round(p[1])}`));
  const candidates = (city.boxes ?? [])
    .filter((b) => b[6] === 0 && !padSet.has(`${Math.round(b[0])},${Math.round(b[2])}`))
    .map((b, i) => ({ b, i, d: Math.hypot((b[0] + b[3]) / 2 - cx, (b[2] + b[5]) / 2 - cz) }))
    .filter(({ d }) => d > 16 && d < 165)
    .sort((a, b) => a.d - b.d);

  const frameGeos = [], metalGeos = [], glowGeos = [], signGeos = [], lanternPts = [];
  let chairs = 0, lanterns = 0, hatches = 0, doors = 0, signs = 0;

  for (const { b, i } of candidates) {
    const w = b[3] - b[0], d = b[5] - b[2], top = b[4], h = top - ground;
    const r = (s) => hash(i * 31 + s, Math.round(b[0] * 3 + b[2] * 7));
    const side = facingSide(b, cx, cz);
    // 1. Enslig stol nær takkanten vendt mot sentrum (4 stk).
    if (chairs < 4 && w > 8 && d > 8 && r(1) < 0.22) {
      const rx = side.x - side.nx * 1.4, rz = side.z - side.nz * 1.4;
      addRoofChair(metalGeos, rx, top, rz, side.ry);
      chairs++;
    }
    // 2. Varm blafrende campinglykt på et nabotak (3 stk).
    if (lanterns < 3 && w > 9 && d > 9 && r(2) < 0.16) {
      const lx = side.x - side.nx * 2.2 + side.nz * 1.6;
      const lz = side.z - side.nz * 2.2 - side.nx * 1.6;
      metalGeos.push(boxAt(0.24, 0.38, 0.24, lx, top + 0.19, lz));
      lanternPts.push([lx, top + 0.34, lz]);
      lanterns++;
    }
    // 3. Åpen takluke med varmt trappelys opp på taket (4 stk).
    if (hatches < 4 && w > 10 && d > 10 && r(3) < 0.2) {
      const hx = (b[0] + b[3]) / 2 + (r(4) - 0.5) * 3;
      const hz = (b[2] + b[5]) / 2 + (r(5) - 0.5) * 3;
      frameGeos.push(boxAt(1.6, 0.22, 1.6, hx, top + 0.11, hz));
      glowGeos.push(boxAt(1.26, 0.04, 1.26, hx, top + 0.23, hz)); // varmt lys opp fra trappehuset
      const lid = boxAt(1.5, 0.07, 1.5, 0, 0.72, 0.65);
      lid.rotateX(-1.15);
      lid.translate(hx, top + 0.22, hz);
      metalGeos.push(lid);
      hatches++;
    }
    // 4. Umulig grå metalldør midt på betongfasaden 22–56 m over bakken (6 stk).
    if (doors < 6 && h > 34 && side.width > 9 && r(6) < 0.22) {
      const dy = ground + 22 + Math.min(34, h - 28) * r(7);
      const off = (r(8) - 0.5) * Math.min(4, side.width - 5);
      addImpossibleDoor(frameGeos, metalGeos, side.x + side.nz * off, dy, side.z - side.nx * off, side.ry);
      doors++;
    }
    // 5. Halvdøde 80-/90-talls neonskilt / blokknummer øverst på utvalgte fasader (7 stk).
    if (signs < 7 && h > 32 && side.width > 10 && r(9) < 0.26) {
      const sw = Math.min(7.2, side.width * 0.62);
      const sh = sw * 0.22;
      const sy = top - sh * 0.5 - 1.2;
      addSignQuad(signGeos, frameGeos, signs % SIGNS.length, sw, sh, side.x, sy, side.z, side.ry);
      signs++;
    }
  }

  const owned = [];
  const addMesh = (geos, mat) => {
    if (!geos.length) return null;
    const g = mergeGeometries(geos);
    for (const part of geos) part.dispose();
    const m = new THREE.Mesh(g, mat);
    m.userData.noClip = true;
    group.add(m);
    owned.push(g, mat);
    return m;
  };
  addMesh(frameGeos, new THREE.MeshBasicMaterial({ color: '#2b2826', fog: true }));
  addMesh(metalGeos, new THREE.MeshBasicMaterial({ color: '#6b6d6e', fog: true }));
  addMesh(glowGeos, new THREE.MeshBasicMaterial({ color: '#ffcf7a', fog: true }));
  const signAtlas = signGeos.length ? makeSignAtlas() : null;
  const signMat = signAtlas ? new THREE.MeshBasicMaterial({ map: signAtlas, fog: true }) : null;
  if (signMat) {
    addMesh(signGeos, signMat);
  }
  let lanternPoints = null;
  if (lanternPts.length && glowMap) {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lanternPts.flat(), 3));
    const lm = new THREE.PointsMaterial({ map: glowMap, color: '#ffb852', size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, fog: true, blending: THREE.AdditiveBlending });
    lanternPoints = new THREE.Points(lg, lm);
    lanternPoints.frustumCulled = false;
    lanternPoints.userData.noClip = true;
    group.add(lanternPoints);
    owned.push(lg, lm);
  }

  return {
    group,
    update(time) {
      if (lanternPoints) {
        lanternPoints.material.opacity = 0.72 + 0.28 * Math.sin(time * 7.4) * Math.cos(time * 13.1 + 0.7);
      }
      if (signMat) {
        const flick = Math.sin(time * 19.3) > -0.82 ? 1.0 : 0.78;
        signMat.color.setScalar(0.92 * flick);
      }
    },
    dispose() {
      for (const r of owned) r.dispose();
    },
  };
}
