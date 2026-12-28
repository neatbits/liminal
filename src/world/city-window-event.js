// Levende, sjeldne vindushendelser i naboblokkene (world/flight-city-mesh.js, world/city-windows-glsl.js):
// Når spilleren ser mot en fasade (spesielt med kikkerten, opp til 180 m unna), kan ett enkelt vindu få:
//   1 (off)        – varmt lys som slukkes brått mens du ser på det
//   2 (tv)         – kaldt, ujevnt blåhvitt TV-flimmer i et mørkt rom
//   3 (flashlight) – en lommelykt-kjegle som sveiper over vegger og møbler inne i et mørkt rom
//   4 (shadow)     – en menneskelig skygge som glir sakte forbi i et opplyst rom / bak gardinen
//   5 (blind)      – en persienne som trekkes brått ned etter et drøyt sekund
//   6 (morse)      – en bordlampe som blinker S-O-S (... --- ...) i rytme i mørket
import * as THREE from 'three';

const MIN_DIST = 12;
const MAX_DIST = 82;
const MAX_DIST_ZOOM = 185; // med kikkert aktiv (lav FOV) fanger man opp hendelser også på fjerne blokker
const STEP = 2.5;
const PROBE_EVERY = 0.4;

// S-O-S morsesekvens (tidsenhet = 0,22 s): 3 korte, pause, 3 lange, pause, 3 korte, lang pause.
const SOS = [1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0];
const MODES = [
  { id: 1, dur: [16, 22] }, // off
  { id: 2, dur: [12, 18] }, // tv
  { id: 3, dur: [10, 15] }, // flashlight
  { id: 4, dur: [7, 10] },  // shadow
  { id: 5, dur: [14, 20] }, // blind
  { id: 6, dur: [14, 20] }, // morse
];

/**
 * @param index cityIndex(city)
 * @param posUniform  THREE.Vector4 (uEventWin): xyz = punkt på fasaden, w = radius (0 = av)
 * @param dataUniform THREE.Vector4 (uEventData): x = mode (1..6), y = phase (0..1), z = aux, w = retning (-1|+1)
 */
export function createWindowEvent(index, posUniform, dataUniform) {
  const dir = new THREE.Vector3();
  let nextTry = 10 + Math.random() * 10;
  let lastProbe = -1;
  let lastMode = 0;
  let active = null; // { x, y, z, mode, start, dur, sign }

  function pickMode() {
    let pick = MODES[Math.floor(Math.random() * MODES.length)];
    if (pick.id === lastMode) pick = MODES[(MODES.indexOf(pick) + 1 + Math.floor(Math.random() * (MODES.length - 1))) % MODES.length];
    lastMode = pick.id;
    return pick;
  }

  function probe(cam, time) {
    cam.getWorldDirection(dir);
    if (Math.abs(dir.y) > 0.72) return null;
    const zoomed = (cam.fov ?? 65) < 32;
    const maxD = zoomed ? MAX_DIST_ZOOM : MAX_DIST;
    const ox = cam.position.x, oy = cam.position.y, oz = cam.position.z;
    for (let d = MIN_DIST; d <= maxD; d += STEP) {
      const x = ox + dir.x * d;
      const y = oy + dir.y * d;
      const z = oz + dir.z * d;
      if (y < index.ground + 6) continue;
      for (const b of index.at(x, z)) {
        if (b.length !== 7 || b[6] !== 0) continue;
        if (x > b[0] && x < b[3] && y > b[1] + 5 && y < b[4] - 2 && z > b[2] && z < b[5]) {
          // Med kikkert plasseres hendelsen tettere på siktepunktet så den faktisk skjer i kikkertfeltet.
          const spread = zoomed ? 3.2 : 5.5;
          const jitter = (Math.random() - 0.5) * spread;
          const pick = pickMode();
          const dur = pick.dur[0] + Math.random() * (pick.dur[1] - pick.dur[0]);
          return {
            x: x - dir.x * STEP * 0.5 + (Math.abs(dir.z) > Math.abs(dir.x) ? jitter : 0),
            y: Math.max(b[1] + 6, Math.min(b[4] - 3, y + (Math.random() - 0.5) * (zoomed ? 2.4 : 4))),
            z: z - dir.z * STEP * 0.5 + (Math.abs(dir.x) >= Math.abs(dir.z) ? jitter : 0),
            mode: pick.id,
            start: time,
            dur,
            sign: Math.random() < 0.5 ? 1 : -1,
          };
        }
      }
    }
    return null;
  }

  return {
    update(time, camera) {
      const zoomed = (camera?.fov ?? 65) < 32;
      if (active) {
        const age = time - active.start;
        if (age >= active.dur) {
          active = null;
          posUniform.set(0, -9999, 0, 0);
          dataUniform.set(0, 0, 0, 0);
          // Kortere ventetid når man aktivt kikker rundt med kikkerten.
          nextTry = time + (zoomed ? 9 + Math.random() * 9 : 28 + Math.random() * 22);
          return;
        }
        const phase = Math.max(0, Math.min(1, age / active.dur));
        let aux = 0;
        if (active.mode === 2) {
          const flick = 0.55 + 0.45 * Math.sin(time * 11.3) * Math.cos(time * 27.1 + 1.4);
          aux = Math.sin(time * 3.7) > -0.6 ? Math.max(0.18, flick) : 0.22;
        } else if (active.mode === 6) {
          aux = SOS[Math.floor(age / 0.22) % SOS.length];
        }
        posUniform.set(active.x, active.y, active.z, 2.2);
        dataUniform.set(active.mode, phase, aux, active.sign);
        return;
      }
      if (!camera) return;
      // Zoomer man inn med kikkert mens nedkjølingen er lang, trekk neste hendelse litt nærmere.
      if (zoomed && nextTry - time > 11) nextTry = time + 5 + Math.random() * 6;
      if (time < nextTry || time - lastProbe < PROBE_EVERY) return;
      lastProbe = time;
      const hit = probe(camera, time);
      if (hit) active = hit;
    },
  };
}
