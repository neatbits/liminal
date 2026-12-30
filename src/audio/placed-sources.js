// Physical sound emitters inferred from the room; pure data and spatial mixing.
import { fountainJets } from '../core/fountain-jets.js';
import { escalatorRuns } from '../core/escalators.js';
import { poser } from '../core/objects.js';
import { cellHeights, lineOfSight } from '../world/lighting.js';
import { closedDoorFaces } from '../core/doors.js';
import { POOL_SOUNDS } from './pool-buffers.js';

export const PLACED_SOUNDS = {
  fountain: { range: 18, gain: 0.28, cutoff: 4200 },
  escalator: { range: 12, gain: 0.16, cutoff: 1700 },
  arcade: { range: 11, gain: 0.1, cutoff: 3200 },
  radio: { range: 26, gain: 0.2, cutoff: 3000 }, // radioen i Noclip (gen/noclip-events.js, audio/radio.js); høres gjennom vegger
  breath: { range: 10, gain: 0.3, cutoff: 1800 }, // risten som puster inn på nivå 65 (gen/story-more.js): bare nær
  fire: { range: 12, gain: 0.24, cutoff: 5200 }, // peisen i Pool Day (vedovnen med fire, gen/pool-day.js): knitrer når den er tent
  lantern: { range: 5, gain: 0.12, cutoff: 6000 }, // gasslykta i leiren i Noclip: suser når den er tent
  projector: { range: 26, gain: 0.16, cutoff: 2600 }, // 35mm-filmfremviser i kinosalen (projectorbooth)
  freezer: { range: 10, gain: 0.14, cutoff: 1400 }, // kjøledisk-kompressor i supermarkedet (freezer)
  train: { range: 20, gain: 0.18, cutoff: 1100 }, // lav transformatorsumming fra parkert T-banevogn (subwaycar)
  rain: { range: 36, gain: 0.24, cutoff: 3400 }, // regn mot ruter/glasstak (gen/noclip-soundscapes.js)
  mallmuzak: { range: 34, gain: 0.15, cutoff: 1900 }, // fjern heismusikk fra høyttalere i taket
  machinery: { range: 32, gain: 0.2, cutoff: 950 }, // dyp kjeller- og maskinromsdur
  hallwind: { range: 40, gain: 0.22, cutoff: 1600 }, // svak vind gjennom store, høye haller
  ...POOL_SOUNDS, // vannet, boblene, strålene, båndet og vinden i Pool Day (level.soundSpots, audio/pool-buffers.js)
};

export function placedKinds(level) {
  if (!level) return [];
  const kinds = new Set();
  if (fountainJets(level).length) kinds.add('fountain');
  if (escalatorRuns(level).length) kinds.add('escalator');
  for (const o of level.objects ?? []) {
    if (o.id === 'arcade' || o.id === 'arcade2' || o.id === 'clawmachine') kinds.add('arcade');
    else if (o.id === 'fountain') kinds.add('fountain');
    else if (o.id === 'projectorbooth') kinds.add('projector');
    else if (o.id === 'freezer') kinds.add('freezer');
    else if (o.id === 'subwaycar' || o.id === 'oldmetrocar') kinds.add('train');
    else if (o.id === 'radio') kinds.add('radio');
    else if (o.fire && (o.id === 'woodstove' || o.id === 'fireplace')) kinds.add('fire');
    else if (o.id === 'camplight' && o.camp) kinds.add('lantern');
    else if (o.breath) kinds.add('breath');
  }
  for (const s of level.soundSpots ?? []) kinds.add(s.kind);
  return [...kinds];
}

export function placedSources(level) {
  const sources = fountainJets(level).map(j => ({ kind: 'fountain', x: j.x, y: 0.5, z: j.z }));
  for (const r of escalatorRuns(level))
    sources.push({
      kind: 'escalator',
      x: r.origin[0] + r.dir[0] * r.length * 0.5 + (r.dir[0] ? 0 : r.width * 0.5),
      z: r.origin[1] + r.dir[1] * r.length * 0.5 + (r.dir[1] ? 0 : r.width * 0.5),
      y: r.low + r.rise * 0.5 + 0.2,
    });
  const pose = poser(level);
  for (const o of level.objects ?? [])
    if (o.id === 'arcade' || o.id === 'arcade2' || o.id === 'clawmachine') {
      const p = pose(o);
      sources.push({ kind: 'arcade', x: p.x, y: p.y + 1.2, z: p.z });
    } else if (o.id === 'fountain') {
      const p = pose(o);
      sources.push({ kind: 'fountain', x: p.x, y: p.y + 0.8, z: p.z });
    } else if (o.id === 'projectorbooth') {
      const p = pose(o);
      sources.push({ kind: 'projector', x: p.x, y: p.y + 0.45, z: p.z, object: o }); // object.off: avslått til spaken dras (nivå 28)
    } else if (o.id === 'freezer') {
      const p = pose(o);
      sources.push({ kind: 'freezer', x: p.x, y: p.y + 0.5, z: p.z });
    } else if (o.id === 'subwaycar' || o.id === 'oldmetrocar') {
      const p = pose(o);
      sources.push({ kind: 'train', x: p.x, y: p.y + 1.2, z: p.z });
    } else if (o.id === 'radio') {
      const p = pose(o);
      sources.push({ kind: 'radio', x: p.x, y: p.y + 0.1, z: p.z, object: o }); // object.off: slått av (E, view3d/noclip-events.js)
    } else if (o.fire && (o.id === 'woodstove' || o.id === 'fireplace')) {
      const p = pose(o);
      sources.push({ kind: 'fire', x: p.x, y: p.y + 0.35, z: p.z, object: o }); // object.off: slukket (view3d/pool-controls.js)
    } else if (o.id === 'camplight' && o.camp) {
      const p = pose(o);
      sources.push({ kind: 'lantern', x: p.x, y: p.y + 0.3, z: p.z, object: o }); // object.off: slukket, object.level: hvor høyt (view3d/noclip-camp.js)
    } else if (o.breath) {
      const p = pose(o);
      sources.push({ kind: 'breath', x: p.x, y: p.y, z: p.z });
    }
  // Steder med lyd som ikke er en gjenstand (Pool Day: gen/pool-day.js): { kind, x, y, z, off, level } – off og level (0–1) settes underveis.
  for (const s of level.soundSpots ?? []) sources.push({ kind: s.kind, x: s.x, y: s.y, z: s.z, object: s });
  return sources;
}

export function sourceMix(source, listener, occluded = false, quiet = 1) {
  const def = PLACED_SOUNDS[source.kind],
    dx = source.x - listener.x,
    dz = source.z - listener.z;
  const distance = Math.hypot(dx, dz, source.y - (listener.y + 1.4));
  const fade = Math.max(0, 1 - distance / def.range);
  const gain =
    ((def.gain * fade * fade) / (1 + distance * 0.12)) *
    (occluded ? 0.18 : 1) *
    quiet *
    (listener.power ?? 1) *
    (source.object?.level ?? 1);
  const pan = (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / (Math.hypot(dx, dz) || 1);
  return { gain, pan: Math.max(-1, Math.min(1, pan * 0.85)), cutoff: occluded ? 450 : def.cutoff };
}

export class PlacedSourceMap {
  constructor(level) {
    this.level = level;
    this.sources = placedSources(level);
    this.heights = cellHeights(level);
  }
  mix(listener, quiet) {
    this.heights.faces = closedDoorFaces(this.level);
    return Object.keys(PLACED_SOUNDS).map(kind => {
      // Only raycast the two nearest audible candidates of each type, at 4 Hz.
      const candidates = this.sources
        .filter(s => s.kind === kind && !s.object?.off)
        .map(s => ({ s, m: sourceMix(s, listener, false, quiet) }))
        .filter(c => c.m.gain > 0.00001)
        .sort((a, b) => b.m.gain - a.m.gain)
        .slice(0, 2);
      let best = { gain: 0, pan: 0, cutoff: 450 };
      for (const { s } of candidates) {
        const blocked = !lineOfSight(
          this.level,
          listener.x,
          listener.z,
          s.x,
          s.z,
          this.heights,
          listener.y + 1.4,
          s.y,
        );
        const m = sourceMix(s, listener, blocked, quiet);
        if (m.gain > best.gain) best = m;
      }
      return { kind, ...best };
    });
  }
}
