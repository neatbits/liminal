// Det som går i Pool Day utenom endene (world/ducks.js): vannet i det grunne bassenget på terrassen og skovlene på båndet, som går
// rundt i samme fart som endene kjøres opp (world/duck-loop.js DUCKS.BELT). Vannflaten i hallen ligger alltid i samme høyde
// (WATER_SURFACE), så det øvre bassenget får sin egen vannflate (world/water/water.js) med samme utseende: bølger, speiling og brytning
// (i sin egen høyde: speilet og brytningen følger flatens plass) og ringene der man går og der endene lander.
import * as THREE from 'three';
import { createWater } from './water/water.js';
import { along, DUCKS, cumulative, spillDepth, SPILL } from './duck-loop.js';
import { SLIDE } from '../core/slides.js';
import { frameAt } from './slides.js';
import { BELT_WIDTH } from './props-poolday.js';

const SUBDIVIDE = 2;

/**
 * Vanndata (som world/water/geometry.js buildWaterData) for rutene i det øvre bassenget og hakket, med lyset i vannhøyden – og
 * vannet som renner over kanten ned i sklien (spill: { samples, wet }, world/duck-loop.js spillDepth): et bånd langs rennen som synker
 * jevnt fra vannflaten til en hinne på bunnen, så smalt som rennen er i den høyden.
 */
export function upperWaterData(basin, field, spill = null) {
  const cells = new Set();
  for (let z = basin.z0; z <= basin.z1; z++) for (let x = basin.x0; x <= basin.x1; x++) cells.add(`${x},${z}`);
  if (basin.notch) cells.add(basin.notch.join(','));
  for (const [x, z] of basin.extra ?? []) cells.add(`${x},${z}`);
  const has = (x, z) => cells.has(`${Math.floor(x)},${Math.floor(z)}`);
  const out = { pos: [], light: [], flick: [], edge: [], depth: [], index: [], vertexCount: 0 };
  const column = basin.water - basin.floor;
  const vertex = (x, z) => {
    out.pos.push(x, -z, 0); // lokalt XY-plan (normal +Z), som hovedvannet; meshet løftes til vannhøyden
    const s = field ? field.sample(x, basin.water, z, 0, 1, 0) : [1, 1, 1, 0, 0, 0, 0];
    out.light.push(s[0], s[1], s[2]);
    out.flick.push(s[3], s[4], s[5], s[6]);
    out.edge.push([[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].every(([ox, oz]) => has(x + ox, z + oz)) ? 1 : 0);
    out.depth.push(column);
    return out.vertexCount++;
  };
  if (spill) spillRibbon(out, basin, field, spill, has);
  for (const key of cells) {
    const [cx, cz] = key.split(',').map(Number);
    for (let j = 0; j < SUBDIVIDE; j++) {
      for (let i = 0; i < SUBDIVIDE; i++) {
        const [x0, x1, z0, z1] = [cx + i / SUBDIVIDE, cx + (i + 1) / SUBDIVIDE, cz + j / SUBDIVIDE, cz + (j + 1) / SUBDIVIDE];
        const [a, b, c, d] = [vertex(x0, z0), vertex(x0, z1), vertex(x1, z1), vertex(x1, z0)];
        out.index.push(a, b, c, a, c, d);
      }
    }
  }
  return out;
}

/** Der rennen går ut av bassenget og hakket (has: rutene med flatt vann): s langs sklien, nøyaktig på kanten. */
function edgeOf(samples, lengths, line, has) {
  const i = samples.findIndex((p) => !has(p.x, p.z));
  if (i < 0) return lengths.at(-1);
  if (i === 0) return 0;
  let [a, b] = [lengths[i - 1], lengths[i]];
  for (let k = 0; k < 24; k++) {
    const m = (a + b) / 2, p = along(line, lengths, m);
    if (has(p.x, p.z)) a = m;
    else b = m;
  }
  return a;
}

const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const unit = (v) => v.map((x) => x / (Math.hypot(...v) || 1));

/** Tverrsnittet i sklien s meter ned (world/slides.js frameAt): side- og oppvektoren, krenget og vinkelrett på fallet som skallet. */
function frameAlong(samples, lengths, s) {
  let k = 1;
  while (k < samples.length - 1 && s > lengths[k]) k++;
  const [a, b] = [frameAt(samples[k - 1]), frameAt(samples[k])];
  const t = Math.min(1, Math.max(0, (s - lengths[k - 1]) / (lengths[k] - lengths[k - 1] || 1)));
  return { side: unit(lerp3(a.side, b.side, t)), up: unit(lerp3(a.up, b.up, t)) };
}

/**
 * Båndet i sklien fra kanten og ned (upperWaterData): hjørnene i lokale koordinater, med høyden over vannflaten i z. Det begynner
 * nøyaktig der det flate vannet i hakket slutter (ingen glipe), ligger i rennens tverrsnitt (krenget i svingen og vinkelrett på fallet,
 * som skallet, så hinnen ikke går gjennom plasten), og smalner av til ingenting i enden.
 */
function spillRibbon(out, basin, field, { samples, wet }, has) {
  const line = samples.map((p) => [p.x, p.y, p.z]);
  const lengths = samples.map((p) => p.s);
  const h0 = basin.water - along(line, lengths, wet).y;
  const R = SLIDE.RADIUS;
  const start = edgeOf(samples, lengths, line, has);
  const end = wet + SPILL.DROP + SPILL.TAIL;
  const rows = [];
  const count = Math.max(1, Math.ceil((end - start) / SPILL.STEP));
  for (let i = 0; i <= count; i++) {
    const s = start + ((end - start) * i) / count;
    const p = along(line, lengths, s);
    const tail = Math.min(1, Math.max(0, (end - s) / SPILL.TAIL)); // 1 → 0 det siste stykket
    const h = spillDepth(s - wet, h0) * Math.min(1, tail * 2);
    const half = Math.max(0, Math.sqrt(Math.max(0, R * R - (R - h) * (R - h))) - 0.01); // så bred som rennen i den høyden
    const { side, up } = frameAlong(samples, lengths, s);
    const c = [p.x + up[0] * h, p.y + up[1] * h, p.z + up[2] * h]; // p er bunnen av rennen
    rows.push([-1, 1].map((k) => {
      const [x, y, z] = [c[0] + side[0] * half * k, c[1] + side[1] * half * k, c[2] + side[2] * half * k];
      out.pos.push(x, -z, y - basin.water);
      const l = field ? field.sample(x, y, z, 0, 1, 0) : [1, 1, 1, 0, 0, 0, 0];
      out.light.push(l[0], l[1], l[2]);
      out.flick.push(l[3], l[4], l[5], l[6]);
      out.edge.push(0);
      out.depth.push(h);
      return out.vertexCount++;
    }));
  }
  const local = (i) => [out.pos[i * 3], out.pos[i * 3 + 1]];
  for (let k = 1; k < rows.length; k++) {
    const [a, b] = rows[k - 1], [d, c] = rows[k];
    // Mot klokken sett ovenfra (lokal +Z), som resten av vannet.
    const [[ax, ay], [bx, by], [cx, cy]] = [local(a), local(b), local(c)];
    const ccw = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0;
    out.index.push(...(ccw ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
}

/**
 * Vannet i det øvre bassenget: createWater med flaten løftet til basin.water. Samme metoder som hovedvannet (setSize, setRipples …).
 * spill: { samples, wet } – sklien og hvor den går ut av bassenget (vannet renner over kanten ned i den).
 */
export function createUpperWater(basin, field, theme, shared, options, spill = null) {
  const water = createWater(upperWaterData(basin, field, spill), theme, shared, options);
  water.mesh.position.y = basin.water;
  water.mesh.name = 'upperWater';
  return water;
}
/** Skovlene på båndet: små tverrlister langs linjen (level.poolDay.belt), som går oppover og kommer tilbake under. */
export function createPaddles(line, shared, light) {
  const lengths = cumulative(line);
  const total = lengths[lengths.length - 1];
  const gap = DUCKS.BELT.gap;
  const count = Math.floor(total / gap);
  const geometry = new THREE.BoxGeometry(0.035, 0.05, BELT_WIDTH - 0.04).translate(0, 0.025, 0);
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a3c40').multiply(new THREE.Color(...light)) });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = 'beltPaddles';
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), axis = new THREE.Vector3(0, 0, 1);
  return {
    mesh,
    update(time) {
      // Samme fart som endene, og like tett som de kan sitte.
      const shift = (time * DUCKS.BELT.speed) % gap;
      for (let k = 0; k < count; k++) {
        const a = along(line, lengths, Math.min(total, k * gap + shift));
        const b = along(line, lengths, Math.min(total, k * gap + shift + 0.05));
        q.setFromAxisAngle(axis, Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z) || 1e-3));
        mesh.setMatrixAt(k, m.compose(p.set(a.x, a.y - 0.01, a.z), q, s));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
