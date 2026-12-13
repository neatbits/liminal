// Nivå 14 i Noclip, den varme stolen (brev 14: «An office with every chair pushed in except one. That one was warm.»): et stort,
// helt ordnet kontorlandskap i dagslys. Rader av like, tomme pulter med stolene skjøvet inn mot pulten, ganger mellom radene og
// en bred gang på tvers midt i. Én stol står dratt ut og snudd, som om noen nettopp reiste seg – den er nivåets sperreting
// (gen/gate-items.js). Ingenting annet er galt. Ren logikk.
import { hall, lightGrid, windowRow, put } from './scene-kit.js';

export const WARM_CHAIR = {
  SIZE: [60, 34], // ruter, med gangene i hver ende
  HEIGHT: 2.8, // m under taket
  FREE: 4, // ruter fri langs endeveggene (inngangen og utgangen)
  STEP: 3, // ruter mellom pultene langs x (pulten er 2 m bred)
  TUCK: 0.14, // m stolene er skjøvet inn mot pulten (helt inntil kanten)
  PULLED: 0.45, // m den varme stolen er dratt ut
};

/** Radene: pult i rad z, stolen i z + 1, gang i z + 2. */
function rows(z0, z1) {
  const out = [];
  for (let z = z0 + 3; z + 1 <= z1 - 3; z += 3) out.push(z);
  return out;
}

export function warmChairLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, FREE, STEP, TUCK, PULLED } = WARM_CHAIR;
  const { level, x0, x1, z0, z1 } = hall('office', SIZE, HEIGHT, name, margin);
  // Vinduer langs begge langveggene: dagslys over hele landskapet (himmelen fra døgnet, gen/noclip-sky.js).
  windowRow(level, 0, x0, x1);
  windowRow(level, level.h - 1, x0, x1);
  const desks = [];
  for (let x = x0 + FREE + 1; x + 1 <= x1 - FREE; x += STEP) desks.push(x);
  const cross = desks[Math.floor(desks.length / 2)]; // gangen på tvers midt i
  const lines = rows(z0, z1);
  const chairs = [];
  for (const z of lines) {
    for (const x of desks) {
      if (x === cross) continue;
      put(level, 'desk', x, z, 0); // forsiden mot +z, der stolen står
      // Vendt mot pulten, skjøvet inn, og står fast: orden er poenget, og 98 løse stoler ble 98 egne nett og legemer.
      chairs.push(put(level, 'officechair', x, z + 1, 2, { off: [0, -TUCK], fixed: true }));
    }
  }
  // Den varme stolen: i en rad nær midten, ikke ved endene – dratt ut i gangen bak og snudd en kvart omgang.
  const mid = lines[Math.floor(lines.length / 2)];
  const row = chairs.filter((c) => c.z === mid + 1 && Math.abs(c.x - cross) > STEP && c.x > desks[1] && c.x < desks[desks.length - 2]);
  const warm = row[Math.floor(rand() * row.length)];
  Object.assign(warm, { rot: rand() < 0.5 ? 1 : 3, off: [0, PULLED], gateSpot: true });
  // Lysene over gangene mellom radene (rad z0 + 2 og hver tredje), hver fjerde rute.
  lightGrid(level, [x0, z0, x1, z1], [4, 3], [2, 2]);
  // To store planter ved inngangen, som i et kontor som er pyntet for besøk.
  put(level, 'pottedplant', x0 + 1, z0 + 1, 0);
  put(level, 'pottedplant', x0 + 1, z1 - 1, 2);
  return level;
}
