// Innspilte replikker (speech/*.mp3, som musikken: følger bygget og virker uten nett). Lastes og dekodes første gang de trengs,
// og spilles fra en side gjennom fottrinnbussen, så romklangen der man står kommer med (som telefonen, audio/phone.js).
const URLS = Object.fromEntries(Object.entries(import.meta.glob('../../speech/*.mp3', { query: '?url', import: 'default', eager: true }))
  .map(([path, url]) => [path.split('/').pop().replace(/\.mp3$/, ''), url]));

const byCtx = new WeakMap(); // AudioContext → Map<navn, Promise<AudioBuffer | null>>

/** Om det finnes en innspilt replikk med dette navnet (filnavnet uten .mp3). */
export function hasSpeech(name) {
  return Boolean(URLS[name]);
}

/** Replikken `name` (filnavnet uten .mp3) som AudioBuffer, eller null når den ikke finnes eller ikke kan leses. */
export function speechBuffer(ctx, name) {
  if (!ctx || !URLS[name]) return Promise.resolve(null);
  let loading = byCtx.get(ctx);
  if (!loading) {
    loading = new Map();
    byCtx.set(ctx, loading);
  }
  if (!loading.has(name)) {
    loading.set(name, fetch(URLS[name])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => ctx.decodeAudioData(data))
      .catch((err) => {
        console.warn(`speech ${name}:`, err);
        loading.delete(name);
        return null;
      }));
  }
  return loading.get(name);
}

/** Forhåndsdekoder en liste med innspilte replikker i bakgrunnen (uten å blokkere). */
export function warmSpeech(ctx, names) {
  if (!ctx) return;
  for (const name of names) {
    if (URLS[name]) speechBuffer(ctx, name);
  }
}

/** Spiller replikken fra pan (−1 … 1) – bare når lyden er på og man går (som AudioEngine._oneShot). */
export function playSpeech(engine, buffer, pan, gain = 1) {
  const { ctx, graph } = engine;
  if (!buffer || !ctx || !graph || !engine.enabled || !engine.playing) return false;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  g.gain.value = gain;
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
  const out = src.connect(g);
  (p ? out.connect(p) : out).connect(graph.stepBus);
  src.onended = () => src.disconnect();
  src.start();
  return true;
}
