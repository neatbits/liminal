// Byen rundt et område i Noclip, laget i bakgrunnen (world/city-worker.js) før området settes sammen (view3d/zones.js).
let worker; // undefined: ikke laget, null: virker ikke
const waiting = new Map(); // id → done
let ids = 0;

function start() {
  if (typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./city-worker.js', import.meta.url), { type: 'module' });
    const settle = (id, made) => {
      waiting.get(id)?.(made);
      waiting.delete(id);
    };
    w.onmessage = ({ data }) => settle(data.id, data.made ?? null);
    w.onerror = () => {
      worker = null;
      for (const id of [...waiting.keys()]) settle(id, null);
    };
    return w;
  } catch {
    return null;
  }
}

/** Oppsettet og verteksene for spec (world/city-around.js): { key, city, arrays, index }, eller null når de må lages her. */
export async function cityRemote(spec, size) {
  if (!spec) return null;
  if (worker === undefined) worker = start();
  if (!worker) return null;
  const id = ++ids;
  const made = await new Promise((done) => {
    waiting.set(id, done);
    worker.postMessage({ id, spec, size });
  });
  return made && { key: cityKey(spec), ...made };
}

/** Er det laget for akkurat denne byen? Naboene kan ha kommet til imens. */
export const cityKey = (spec) => JSON.stringify(spec);
