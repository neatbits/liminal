// Lysbakingen i bakgrunnstråder (world/bake-worker.js): én for gjenstandene, som haster (et nytt område i Noclip), og én for lyskartene,
// som kan ta mange sekunder. Før gikk alt på hovedtråden, opptil 6 ms i hvert bilde, i lang tid etter hvert nytt nivå. Regningen er den
// samme. Uten Worker (testene i Node), eller når noe går galt, svarer alt null, og den som spurte, regner selv
// (world/frame-budget.js).
const LANES = ['vertices', 'lightmap'];
const lanes = {}; // sort → { worker, waiting: Map(id → { done, world }) }, null når den ikke virker
const remotes = new WeakMap(); // lysfelt → { id, sent: { sort → true }, geometries: WeakMap }
let ids = 0;

function lane(kind) {
  if (lanes[kind] !== undefined) return lanes[kind];
  if (typeof Worker === 'undefined') return (lanes[kind] = null);
  try {
    const worker = new Worker(new URL('./bake-worker.js', import.meta.url), { type: 'module' });
    const waiting = new Map();
    const settle = (id, out) => {
      const task = waiting.get(id);
      waiting.delete(id);
      task?.done(out);
    };
    worker.onmessage = ({ data }) => {
      if (data.error) console.warn('Light baking failed in the background', data.error);
      settle(data.id, data.error ? null : { out: data.out });
    };
    worker.onerror = () => {
      lanes[kind] = null;
      for (const id of [...waiting.keys()]) settle(id, null);
    };
    return (lanes[kind] = { worker, waiting });
  } catch {
    return (lanes[kind] = null);
  }
}

/** Sender jobben; løses med { out }, eller null når den må regnes her (eller verdenen er kastet). */
function ask(field, kind, make, transfer = []) {
  if (!field?.level) return Promise.resolve(null);
  const at = lane(kind);
  if (!at) return Promise.resolve(null);
  if (!remotes.has(field)) remotes.set(field, { id: ++ids, sent: {}, geometries: new WeakMap(), geometryIds: 0 });
  const remote = remotes.get(field);
  if (remote.dropped) return Promise.resolve(null);
  const id = ++ids;
  try {
    if (!remote.sent[kind]) at.worker.postMessage({ world: remote.id, level: field.level });
    remote.sent[kind] = true;
    at.worker.postMessage({ id, world: remote.id, kind, job: make(remote) }, transfer);
  } catch (error) { // noe i nivået kan ikke sendes
    console.warn('Light baking stays on the main thread', error);
    return Promise.resolve(null);
  }
  const promise = new Promise((done) => at.waiting.set(id, { done, world: remote.id }));
  promise.cancel = () => {
    if (!at.waiting.has(id)) return;
    at.worker.postMessage({ cancel: id });
    at.waiting.get(id).done(null);
    at.waiting.delete(id);
  };
  return promise;
}

/** Punktene i en geometri som flyttall (modellene kan ha dem pakket som heltall). */
function triples(attribute) {
  const out = new Float32Array(attribute.count * 3);
  for (let i = 0; i < attribute.count; i++) {
    out[i * 3] = attribute.getX(i);
    out[i * 3 + 1] = attribute.getY(i);
    out[i * 3 + 2] = attribute.getZ(i);
  }
  return out;
}

/** Jobben for vertexBaker (world/vertex-bake.js) uten punktene: plasseringen og normalmatrisen. */
export const vertexJob = (geometry, matrix, normals, doubleSided) => ({
  pos: triples(geometry.attributes.position), nor: triples(geometry.attributes.normal), matrix: [...matrix.elements], normals: [...normals.elements], doubleSided,
});

/** Lyset i hjørnene i bakgrunnen: { out } eller null. Punktene sendes én gang per geometri og verden (mange like gjenstander). */
export function bakeVerticesRemote(field, geometry, matrix, normals, doubleSided) {
  return ask(field, 'vertices', (remote) => {
    const known = remote.geometries.get(geometry);
    if (known) return { geometry: known, matrix: [...matrix.elements], normals: [...normals.elements], doubleSided };
    remote.geometries.set(geometry, ++remote.geometryIds);
    return { geometry: remote.geometryIds, ...vertexJob(geometry, matrix, normals, doubleSided) };
  });
}

/** Et helt lyskart i bakgrunnen (world/lightmap-bake.js): { out } eller null; cancel() avbryter. */
export const bakeLightmapRemote = (field, pos) => ask(field, 'lightmap', () => ({ pos }));

/** Alle gjenstandene er bakt: lysprøvene deres trengs ikke lenger. */
export function objectsBaked(field) {
  field?.releaseObjectSamples?.();
  const remote = remotes.get(field);
  if (remote?.sent.vertices) lanes.vertices?.worker.postMessage({ world: remote.id, samplesDone: true });
}

/** Verdenen kastes: jobbene som venter, svarer null med en gang, og tråden glemmer nivået. */
export function dropBaking(field) {
  const remote = remotes.get(field);
  if (!remote) return;
  remote.dropped = true;
  for (const kind of LANES) {
    const at = lanes[kind];
    if (!at || !remote.sent[kind]) continue;
    at.worker.postMessage({ world: remote.id, drop: true });
    for (const [id, task] of at.waiting) if (task.world === remote.id) { at.waiting.delete(id); task.done(null); }
  }
}
