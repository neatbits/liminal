// Sjelden «nesten-tom»-hendelse i naboblokken rett overfor spilleren (world/flight-city-mesh.js):
// Når man ser ut mot en nærliggende fasade (12–72 m unna), kan ett enkelt vindu enten:
//  - lyse et drøyt sekund mens du ser på det og så plutselig slukkes (mode 'off'), eller
//  - flimre kaldt og ujevnt blåhvitt som en forlatt TV i et mørkt rom (mode 'tv').
// Lang nedkjøling (42–68 s), slik at byen fortsatt oppleves tom og stille.
import * as THREE from 'three';

const MIN_DIST = 12;
const MAX_DIST = 72;
const STEP = 2.5;
const PROBE_EVERY = 0.45; // s mellom hvert blikk-søk

/**
 * @param index cityIndex(city)
 * @param uniform THREE.Vector4 (uEventWin): xyz = punkt på fasaden, w > 0 kaldt TV-flimmer, w < 0 slukket
 */
export function createWindowEvent(index, uniform) {
  const dir = new THREE.Vector3();
  let nextTry = 16 + Math.random() * 14;
  let lastProbe = -1;
  let active = null; // { x, y, z, mode: 'off' | 'tv', start, end }

  function probe(cam, time) {
    cam.getWorldDirection(dir);
    if (Math.abs(dir.y) > 0.72) return null; // ser rett opp eller rett ned
    const ox = cam.position.x;
    const oy = cam.position.y;
    const oz = cam.position.z;
    for (let d = MIN_DIST; d <= MAX_DIST; d += STEP) {
      const x = ox + dir.x * d;
      const y = oy + dir.y * d;
      const z = oz + dir.z * d;
      if (y < index.ground + 6) continue;
      for (const b of index.at(x, z)) {
        if (b.length !== 7 || b[6] !== 0) continue; // bare vanlige bygg med vinduer
        if (x > b[0] && x < b[3] && y > b[1] + 5 && y < b[4] - 2 && z > b[2] && z < b[5]) {
          // Liten tilfeldig sideforskyvning (1–2 vindusruter) så det skjer i synsfeltet, ikke alltid dødt i senter.
          const jitter = (Math.random() - 0.5) * 5;
          const mode = Math.random() < 0.5 ? 'off' : 'tv';
          const dur = mode === 'off' ? 20 : 12 + Math.random() * 7;
          return {
            x: x - dir.x * STEP * 0.5 + (Math.abs(dir.z) > Math.abs(dir.x) ? jitter : 0),
            y: Math.max(b[1] + 6, Math.min(b[4] - 3, y + (Math.random() - 0.5) * 4)),
            z: z - dir.z * STEP * 0.5 + (Math.abs(dir.x) >= Math.abs(dir.z) ? jitter : 0),
            mode,
            start: time,
            end: time + dur,
          };
        }
      }
    }
    return null;
  }

  return {
    update(time, camera) {
      if (active) {
        if (time >= active.end) {
          active = null;
          uniform.set(0, -9999, 0, 0);
          nextTry = time + 42 + Math.random() * 26;
          return;
        }
        const age = time - active.start;
        if (active.mode === 'off') {
          // Lyser varmt i ~1,15 s mens du ser på det, og klikker så brått av.
          uniform.set(active.x, active.y, active.z, age < 1.15 ? 0.35 : -1.0);
        } else {
          // Kaldt, ujevnt TV-flimmer (2.0..3.0 i w-komponenten signaliserer kaldt lys til shaderen).
          const flick = 0.55 + 0.45 * Math.sin(time * 11.3) * Math.cos(time * 27.1 + 1.4);
          const pulse = Math.sin(time * 3.7) > -0.6 ? flick : 0.25;
          uniform.set(active.x, active.y, active.z, 2.0 + Math.max(0.15, pulse));
        }
        return;
      }
      if (!camera || time < nextTry || time - lastProbe < PROBE_EVERY) return;
      lastProbe = time;
      const hit = probe(camera, time);
      if (hit) active = hit;
    },
  };
}
