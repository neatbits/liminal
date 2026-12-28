// Det kontrollbordet i Pool Day slår av og på i vannet (view3d/pool-controls.js): boblene fra dysene i bunnen av det øvre bassenget,
// vannkanonene på vestkanten av det store bassenget (svanehalser i stål fra flisene, ut over vannet) og strålene som faller i bue fra
// tuten ned i vannet, og lampene i bassengveggene (lyset under vann).
// Boblene og dråpene er små instanser som går i ring; der de kommer opp eller lander, blir det ringer i vannet, og endene skyves unna
// (pushers, world/duck-loop.js).
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';

// Svanehalsen: røret fra flisene (x = −0,5 fra kanten) opp og ut over vannet til tuten (x, y over flisene); tuten peker ut og litt ned.
const NECK_PATH = [[-0.5, 0], [-0.5, 0.7], [-0.47, 0.92], [-0.33, 1.03], [-0.15, 1.02], [0, 0.97], [0.08, 0.93]];
const DECK = 0.12; // flisene over vannflaten
const GRAVITY = 9.8;
/** Strålen kommer ut av tuten i samme retning som den peker (de to siste punktene), med fart SPEED, og faller i bue ned i vannet. */
function stream(speed) {
  const [[px, py], [tx, ty]] = NECK_PATH.slice(-2);
  const len = Math.hypot(tx - px, ty - py);
  const [vx, vy] = [(speed * (tx - px)) / len, (speed * (ty - py)) / len];
  const from = DECK + ty; // tuten over vannflaten
  return { vx, vy, from, life: (vy + Math.sqrt(vy * vy + 2 * GRAVITY * from)) / GRAVITY }; // life: sekunder til den treffer vannet
}

export const JETS = Object.freeze({
  BUBBLES: { per: 16, speed: 0.35, radius: [0.012, 0.03], spread: 0.18, push: 0.55 },
  STREAM: { per: 64, push: 0.7, ...stream(3) }, // dråper per stråle, hvor langt den skyver endene; fart (m/s) ut og opp, tuten over vannet, sekunder i lufta
  NECK: { path: NECK_PATH, radius: 0.035 },
  LAMPS: { every: 3, depth: 0.55, radius: 0.13 }, // lampene i bassengveggene: avstand, under vannflaten, størrelse
  GRAVITY,
});

/** Dråpen i strålen etter t sekunder: [ut fra kanten, høyde over vannflaten]. Den kommer fra tuten på svanehalsen. */
export function streamAt(t) {
  const { vx, vy, from } = JETS.STREAM;
  const tip = JETS.NECK.path[JETS.NECK.path.length - 1][0];
  return [tip + vx * t, from + vy * t - (JETS.GRAVITY / 2) * t * t];
}

/**
 * Lampene i veggene i et basseng { x0, z0, x1, z1, notch? } (ruter): [x, z, nx, nz] – midt på veggstykkene, normalen inn i vannet.
 * Ingen lampe der veggen er åpen mot hakket (notch: ruten der sklien går ut av det øvre bassenget).
 */
export function poolLamps({ x0, z0, x1, z1, notch }) {
  const out = [];
  const { every } = JETS.LAMPS;
  for (let x = x0 + 1.5; x < x1 + 1; x += every) out.push([x, z0, 0, 1], [x, z1 + 1, 0, -1]);
  for (let z = z0 + 1.5; z < z1 + 1; z += every) out.push([x0, z, 1, 0], [x1 + 1, z, -1, 0]);
  const open = ([x, z, nx, nz]) => notch && Math.floor(x - nx * 0.5) === notch[0] && Math.floor(z - nz * 0.5) === notch[1];
  return out.filter((l) => !open(l));
}

const droplet = (r) => new THREE.SphereGeometry(r, 6, 4);

/**
 * Boblene, strålene og lampene: { group, update(dt, time, { bubbles, jets }) → { pushers, upper: [[x, z, s]], lower: [[x, z, s]] },
 * setLamps(rgb), dispose() }. pd: level.poolDay.
 */
export function createPoolJets(pd) {
  const group = new THREE.Group();
  group.name = 'poolJets';
  const water = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.9, 0.95), transparent: true, opacity: 0.55, depthWrite: false });
  const { BUBBLES, STREAM, LAMPS } = JETS;
  const bubbles = new THREE.InstancedMesh(droplet(1), water, pd.bubbles.length * BUBBLES.per);
  const drops = new THREE.InstancedMesh(droplet(0.042), water, pd.jets.length * STREAM.per); // tett nok til at strålen henger sammen
  for (const m of [bubbles, drops]) {
    m.frustumCulled = false;
    m.visible = false;
    group.add(m);
  }
  // Vannkanonene: svanehalser i stål fra flisene ved kanten, med en fot, ut over vannet (strålen kommer fra tuten).
  const { NECK } = JETS;
  const steel = new THREE.MeshBasicMaterial({ color: '#a3abb0' });
  const curve = new THREE.CatmullRomCurve3(NECK.path.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const neck = new THREE.TubeGeometry(curve, 40, NECK.radius, 10);
  const foot = new THREE.CylinderGeometry(0.075, 0.085, 0.03, 16).translate(NECK.path[0][0], 0.015, 0);
  const deck = WATER_SURFACE + STREAM.from - NECK.path[NECK.path.length - 1][1]; // flisene (tuten står STREAM.from over vannet)
  for (const [x, z] of pd.jets) {
    for (const g of [neck, foot]) {
      const m = new THREE.Mesh(g, steel);
      m.position.set(x, deck, z);
      group.add(m);
    }
  }
  // Lampene i bassengveggene: runde glass som lyser i fargen (setLamps), litt ut fra veggen.
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const disc = new THREE.CircleGeometry(LAMPS.radius, 16);
  const lower = { ...pd.lower, y: WATER_SURFACE - LAMPS.depth };
  const upper = { ...pd.basin, y: pd.basin.water - 0.18 };
  const pools = [lower, upper];
  if (pd.outdoor) pools.push({ ...pd.outdoor, y: pd.outdoor.water - 0.55 });
  for (const pool of pools) {
    for (const [x, z, nx, nz] of poolLamps(pool)) {
      if (pool === pools[2] && nx === 1 && z >= 6 && z <= 8) continue; // ingen lampe i svømmekanal-åpningen
      const lamp = new THREE.Mesh(disc, lampMat);
      lamp.position.set(x + nx * 0.01, pool.y, z + nz * 0.01);
      lamp.rotation.y = Math.atan2(nx, nz);
      lamp.scale.setScalar(pool === upper ? 0.6 : 1);
      group.add(lamp);
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const hash = (k) => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const marks = { upper: new Map(), lower: new Map() }; // når hver dyse sist laget en ring
  return {
    group,
    update(dt, time, { bubbles: onB, jets: onJ }) {
      const out = { pushers: [], upper: [], lower: [] };
      bubbles.visible = onB;
      drops.visible = onJ;
      const ring = (pool, key, x, z, every, strength) => {
        if (time - (marks[pool].get(key) ?? -1e9) < every) return;
        marks[pool].set(key, time);
        out[pool].push([x, z, strength]);
      };
      if (onB) {
        const rise = pd.basin.water - pd.basin.floor;
        pd.bubbles.forEach(([bx, bz], j) => {
          for (let k = 0; k < BUBBLES.per; k++) {
            const i = j * BUBBLES.per + k;
            const f = (time * BUBBLES.speed / rise + hash(i)) % 1; // hvor langt opp
            const a = hash(i + 0.5) * Math.PI * 2, r = BUBBLES.spread * (0.3 + f) * hash(i + 0.25);
            p.set(bx + Math.cos(a) * r, pd.basin.floor + 0.02 + f * rise, bz + Math.sin(a) * r);
            s.setScalar(BUBBLES.radius[0] + (BUBBLES.radius[1] - BUBBLES.radius[0]) * hash(i + 0.75) * (0.6 + f));
            bubbles.setMatrixAt(i, m.compose(p, q, s));
          }
          ring('upper', j, bx, bz, 0.45, 0.35);
          out.pushers.push({ x: bx, y: pd.basin.water, z: bz, r: BUBBLES.push });
        });
        bubbles.instanceMatrix.needsUpdate = true;
      }
      if (onJ) {
        pd.jets.forEach(([jx, jz], j) => {
          for (let k = 0; k < STREAM.per; k++) {
            const i = j * STREAM.per + k;
            const t = ((time + (k / STREAM.per) * STREAM.life) % STREAM.life);
            const [dx, dy] = streamAt(t);
            p.set(jx + dx, WATER_SURFACE + dy, jz + (hash(i) - 0.5) * 0.04);
            s.set(1, 1, 1);
            drops.setMatrixAt(i, m.compose(p, q, s));
          }
          const [lx] = streamAt(STREAM.life);
          ring('lower', j, jx + lx, jz, 0.3, 0.6);
          out.pushers.push({ x: jx + lx, y: WATER_SURFACE, z: jz, r: STREAM.push });
        });
        drops.instanceMatrix.needsUpdate = true;
      }
      return out;
    },
    /** Lampene i veggene: [r, g, b] lineært (0 = av). */
    setLamps(rgb) {
      lampMat.color.setRGB(rgb[0] * 2.2, rgb[1] * 2.2, rgb[2] * 2.2);
    },
    dispose() {
      group.removeFromParent();
      for (const g of [bubbles.geometry, drops.geometry, neck, foot, disc]) g.dispose();
      for (const mat of [water, lampMat, steel]) mat.dispose();
    },
  };
}
