// Ballbinger (tema med `pit: 'balls'`): bassengene fylles med plastballer som har ekte
// posisjonsbasert 3D-fysikk (core/ball-pit-sim.js) med soving og 3D-nabonett — så tusenvis
// av baller kan dyttes, stables, rulle over kanten og sprette på gulvet uten merkbar CPU-kost.
import * as THREE from 'three';
import { ballLayout, BALL_RADIUS, Wake, WAKE_POINTS, WAKE_PUSH } from './ball-layout.js';
import { BallPitSim } from '../core/ball-pit-sim.js';
import { spatialBuckets, BALL_CHUNK } from './chunks.js';
import { VERT, FRAG, IMPOSTOR_VERT, IMPOSTOR_FRAG } from './ball-shaders.js';

// Detaljnivå: grupper lenger unna enn dette (fra kanten av gruppen) tegnes som impostorer,
// 2 i stedet for 180 trekanter per ball – og rundere enn kulegeometrien på den avstanden.
export const BALL_LOD_DISTANCE = 6;

/** mesh er en Group med instansgrupper; vertices teller alle ballinstansene. */
export function createBalls(level, field, shared, colors) {
  const balls = ballLayout(level, field, colors.length);
  if (!balls.length) return null;
  const geometry = new THREE.IcosahedronGeometry(BALL_RADIUS, 2);
  const quad = new THREE.PlaneGeometry(BALL_RADIUS * 2, BALL_RADIUS * 2);
  const wake = new Wake();
  const wakeValues = new Float32Array(WAKE_POINTS * 4);
  const uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), {
    uBoost: shared.uBoost,
    uTint: shared.uTint,
    uFlashPos: shared.uFlashPos,
    uFlashDir: shared.uFlashDir,
    uWake: { value: Array.from({ length: WAKE_POINTS }, () => new THREE.Vector4()) },
    uRadius: { value: BALL_RADIUS },
  });
  // Begge materialene deler uniforms, så kjølvann og lys følger med når en gruppe bytter.
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, fog: true });
  const impostor = new THREE.ShaderMaterial({ uniforms, vertexShader: IMPOSTOR_VERT, fragmentShader: IMPOSTOR_FRAG, fog: true });
  const mesh = new THREE.Group();
  mesh.name = 'balls';
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const base = colors.map((hex) => new THREE.Color(hex));
  const buckets = spatialBuckets(balls, BALL_CHUNK);
  const flat = [];
  const chunkOffsets = [];

  buckets.forEach((bucket, chunkIdx) => {
    const part = new THREE.InstancedMesh(geometry, material, bucket.length);
    part.name = 'ball-chunk';
    chunkOffsets.push({ start: flat.length, count: bucket.length });
    bucket.forEach((b, i) => {
      flat.push({ x: b.x, y: b.y, z: b.z, chunk: chunkIdx, slot: i });
      m.makeTranslation(b.x, b.y, b.z);
      part.setMatrixAt(i, m);
      c.copy(base[b.color]);
      part.setColorAt(i, c.setRGB(c.r * b.light[0], c.g * b.light[1], c.b * b.light[2]));
    });
    part.instanceMatrix.needsUpdate = true;
    part.instanceColor.needsUpdate = true;
    part.computeBoundingSphere();
    part.userData.lodSphere = part.boundingSphere.clone(); // uten kjølvannsmarginen
    // Shaderen kan flytte baller utenfor den opprinnelige instansens bounds.
    part.boundingSphere.radius += Math.hypot(WAKE_POINTS * 1.5 * WAKE_PUSH.XZ, WAKE_POINTS * 1.5 * WAKE_PUSH.Y);
    mesh.add(part);
  });
  // Impostoren byttes inn først på avstand (update): en usynlig instans av den bærer den, så klippingen (world/clip.js) og
  // forhåndskompileringen (compileAsync går gjennom også det usynlige) får den med. Ellers ble den kompilert midt i et bilde.
  const spare = new THREE.InstancedMesh(quad, impostor, 1);
  spare.setColorAt(0, c.set(0xffffff));
  spare.visible = false;
  spare.name = 'ball-impostor';
  const parts = [...mesh.children];
  mesh.add(spare);

  const sim = new BallPitSim(flat, level, BALL_RADIUS, buckets.length);
  const tmpV = new THREE.Vector3();

  return {
    mesh,
    /** Instansgruppene (uten den usynlige impostoren som bare er med for kompileringen). */
    parts,
    sim,
    vertices: geometry.attributes.position.count * balls.length,
    touch(x, z, strength = 1) {
      wake.touch(x, z, strength);
      if (strength > 1.05) sim.splash(x, z, strength);
    },
    pushPlayer(x, y, z, vx, vy, vz, r) {
      sim.pushPlayer(x, y, z, vx, vy, vz, r);
    },
    reset() {
      sim.reset();
    },
    /** @param camera kameraet bildet tegnes fra; uten kamera beholdes full detalj. */
    update(dt, camera) {
      wake.step(dt);
      wake.values(wakeValues);
      uniforms.uWake.value.forEach((v, k) => v.fromArray(wakeValues, k * 4));
      const clatter = sim.step(dt);
      // Oppdater bare instans-matrisene for grupper der baller faktisk flyttet seg.
      for (let ci = 0; ci < buckets.length; ci++) {
        if (!sim.dirtyChunks[ci]) continue;
        sim.dirtyChunks[ci] = 0;
        const part = parts[ci];
        const { start, count } = chunkOffsets[ci];
        const arr = part.instanceMatrix.array;
        const center = part.boundingSphere.center;
        let maxR = part.boundingSphere.radius;
        for (let i = 0; i < count; i++) {
          const bi = start + i;
          const bx = sim.x[bi], by = sim.y[bi], bz = sim.z[bi];
          const off = i * 16;
          arr[off + 12] = bx;
          arr[off + 13] = by;
          arr[off + 14] = bz;
          const dist = tmpV.set(bx, by, bz).distanceTo(center) + BALL_RADIUS * 2;
          if (dist > maxR) maxR = dist;
        }
        part.boundingSphere.radius = maxR;
        part.instanceMatrix.needsUpdate = true;
      }
      if (!camera) return clatter;
      const eye = mesh.worldToLocal(tmpV.copy(camera.position)); // gruppen kan være flyttet: naboene i Noclip, etasjene
      for (const part of parts) {
        const d = part.userData.lodSphere.distanceToPoint(eye);
        const wasFar = part.material === impostor;
        // Hysterese (±0,6 m) hindrer at en ballgruppe vipper frem og tilbake mellom 3D og impostor ved hodebevegelse.
        const far = wasFar ? d > BALL_LOD_DISTANCE - 0.6 : d > BALL_LOD_DISTANCE + 0.6;
        part.geometry = far ? quad : geometry;
        part.material = far ? impostor : material;
      }
      return clatter;
    },
    dispose() {
      for (const part of mesh.children) part.dispose(); // frigjør rendererens instansattributter
      geometry.dispose();
      quad.dispose();
      material.dispose();
      impostor.dispose();
    },
  };
}
