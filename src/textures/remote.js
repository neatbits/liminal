// Teksturene malt i bakgrunnen (textures/paint-worker.js), til world/texture-warm.js: 20–140 ms per tekstur og høydekart, som ellers
// ble hakk mens man gikk mot et nivå med et nytt tema. Skilt med skrift males på hovedtråden, der fontene er.
let worker; // undefined: ikke laget, null: virker ikke
const waiting = new Map(); // nøkkel → { promise, done }

const hasText = (key) => key !== 'shopSigns' && /signs|lockers/i.test(key); // shopSigns bruker bare standard systemfonter og males i workeren

function start() {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
  try {
    const w = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' });
    const settle = (key, out) => {
      waiting.get(key)?.done(out);
      waiting.delete(key);
    };
    w.onmessage = ({ data }) => settle(data.key, data.error ? null : data);
    w.onerror = () => {
      worker = null;
      for (const key of [...waiting.keys()]) settle(key, null);
    };
    return w;
  } catch {
    return null;
  }
}

/** { w, h, color, relief } for teksturen (RGBA, nederste rad først), eller null når den må males her. */
export function paintRemote(key) {
  if (hasText(key)) return Promise.resolve(null);
  if (worker === undefined) worker = start();
  if (!worker) return Promise.resolve(null);
  if (!waiting.has(key)) {
    let done;
    const promise = new Promise((resolve) => (done = resolve));
    waiting.set(key, { promise, done });
    worker.postMessage({ key });
  }
  return waiting.get(key).promise;
}
