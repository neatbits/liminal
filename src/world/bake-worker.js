// Bakgrunnstråden som regner lys (world/bake-remote.js): lyset i hjørnene på gjenstandene og lyskartene. Hver verden sendes hit én
// gang og får sitt eget lysfelt, det samme som på hovedtråden (world/lighting.js).
import { createLightField } from './lighting.js';
import { getTheme } from '../core/themes.js';
import { vertexBaker } from './vertex-bake.js';
import { lightmapBaker } from './lightmap-bake.js';

const SLICE = 30; // ms mellom hver gang meldingene leses (avbrutte jobber, kastede verdener)
const worlds = new Map(); // id → { level, field (laget ved første jobb), geometries }
const queue = [];
let running = false;

const buffers = (out) => Object.values(out).filter(ArrayBuffer.isView).map((v) => v.buffer);

function start({ world, kind, job }) {
  const w = worlds.get(world);
  w.field ??= createLightField(w.level, getTheme(w.level.theme));
  if (kind === 'lightmap') return lightmapBaker(job.pos, w.field);
  if (job.pos) w.geometries.set(job.geometry, { pos: job.pos, nor: job.nor });
  return vertexBaker({ ...job, ...w.geometries.get(job.geometry) }, w.field);
}

function pump() {
  const task = queue[0];
  if (!task) return void (running = false);
  try {
    if (!worlds.has(task.world)) queue.shift(); // kastet: ingen venter på svaret
    else {
      task.baker ??= start(task);
      if (task.baker.run(SLICE)) {
        queue.shift();
        const { out } = task.baker;
        self.postMessage({ id: task.id, out }, out ? buffers(out) : []);
      }
    }
  } catch (error) {
    queue.shift();
    self.postMessage({ id: task.id, error: String(error?.message ?? error) });
  }
  setTimeout(pump);
}

self.onmessage = ({ data }) => {
  if (data.level) worlds.set(data.world, { level: data.level, field: null, geometries: new Map() });
  else if (data.drop) worlds.delete(data.world);
  else if (data.samplesDone) worlds.get(data.world)?.field?.releaseObjectSamples();
  else if (data.cancel) {
    const i = queue.findIndex((t) => t.id === data.cancel);
    if (i >= 0) queue.splice(i, 1);
  } else {
    queue.push(data);
    if (!running) { running = true; pump(); }
  }
};
