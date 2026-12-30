// Stille forhåndslasting av delte og kommende GLB-modeller (world/model-load.js):
// hentes parallelt og dekodes én per animasjonsbilde (parsePaced), slik at de ligger klare i cachen før man krysser
// skjøten til neste nivå i Noclip – uten å gi et eneste hakk mens man går.
import { OBJECTS } from '../core/objects.js';
import { loadModel } from './model-load.js';

// De tyngste og mest brukte GLB-modellene på tvers av Noclip-nivåene (eksplisitte katalog-ID-er i core/objects.js).
const COMMON_IDS = [
  'woodenchair', 'foldingchair', 'officechair', 'plasticchair', 'mallbench', 'indoorbench',
  'table', 'desk2', 'moderndesk', 'bookshelf', 'librarybookcase', 'librarychair', 'librarytable', 'librarylamp',
  'pottedplant', 'palmplant', 'pottedtree', 'desklamp', 'trashcan', 'radio', 'boombox', 'hifi',
  'arcade2', 'soda', 'cardmachine', 'toilet', 'sink', 'tvbench', 'sofa', 'double_bed', 'hospitalbed',
  'streetlamp', 'fountain', 'carwashportal', 'traincar', 'oldmetrocar', 'icecream', 'smallcar',
  'boat', 'lighthouse', 'cablecab', 'plane',
];

const started = new Set(); // file:turn som allerede er igangsatt

/** Forhåndslaster alle unike GLB-modeller brukt i `level`, én etter én i den tempo-styrte køen. */
export async function warmLevelModels(level, { stop = () => false } = {}) {
  const specs = [];
  const seen = new Set();
  for (const o of level?.objects ?? []) {
    const def = OBJECTS[o.id];
    if (!def?.file || def.build || def.hidden || def.animate) continue;
    const key = `${def.file}:${def.turn ?? 0}`;
    if (seen.has(key) || started.has(key)) continue;
    seen.add(key);
    specs.push([def.file, def.turn ?? 0, key]);
  }
  for (const [file, turn, key] of specs) {
    if (stop()) return;
    started.add(key);
    await loadModel(file, turn).catch(() => {});
  }
}

let commonStarted = false;

/** Forhåndslaster vanlige Noclip-modeller stille i bakgrunnen (f.eks. mens spilleren går i Home & Home). */
export async function warmCommonModels({ stop = () => false } = {}) {
  if (commonStarted) return;
  commonStarted = true;
  for (const id of COMMON_IDS) {
    if (stop()) { commonStarted = false; return; }
    const def = OBJECTS[id];
    if (!def?.file || def.build) continue;
    const key = `${def.file}:${def.turn ?? 0}`;
    if (started.has(key)) continue;
    started.add(key);
    await loadModel(def.file, def.turn ?? 0).catch(() => {});
  }
}
