// Øyeblikkene i Pool Day: skjulte kombinasjoner av kontrollbordet, tiden på døgnet og hvor man er (view3d/pool-keep.js). Holder man en
// av dem noen sekunder, er den funnet og huskes; tavla viser hvor mange man har, og et hint om en man ikke har. Ren logikk.
//
// ctx: { desk: { waves, jets, flow, hall, pool, snow, time, fire } (indeksene i listene på kontrollbordet, view3d/pool-controls.js:
// waves Off/Gentle/Strong/Big, jets Off/Bubbles/Jets/Both, flow Belt off/Slow/Normal/Fast, hall Full/Dim/Low/Very low/Off,
// pool Off/White/Turquoise/Violet, snow None/Light/Heavy/Storm, time Running/Hold/…, fire Out/Embers/Burning),
// hour (0–24), night (0–1), where ('upper' | 'lower' | null: i hvilket basseng man er), boat (styrer lekebåten), ducks (hvor mange ender man har) }

const bubbles = (d) => d.jets === 1 || d.jets === 3;

export const MOMENTS = Object.freeze([
  { id: 'snowed-in', label: 'Snowed in', hint: 'A storm outside, a fire inside, the lights low.', test: ({ desk: d }) => d.snow === 3 && d.fire === 2 && d.hall >= 3 },
  { id: 'night-swim', label: 'Night swim', hint: 'After dark, lights off, the pool lit – and you in it.', test: ({ desk: d, night, where }) => night > 0.8 && d.hall === 4 && d.pool > 0 && where === 'lower' },
  { id: 'rush-hour', label: 'Rush hour', hint: 'Thirty ducks or more, and the current on fast.', test: ({ desk: d, ducks }) => ducks >= 30 && d.flow === 3 },
  { id: 'violet-hour', label: 'Violet hour', hint: 'Violet water at dusk.', test: ({ desk: d, hour }) => d.pool === 3 && hour >= 18 && hour < 20.5 },
  { id: 'still', label: 'Still', hint: 'Stop everything. Even the clock.', test: ({ desk: d }) => d.waves === 0 && d.jets === 0 && d.flow === 0 && d.time === 1 },
  { id: 'rough-seas', label: 'Rough seas', hint: 'Big waves and a blizzard.', test: ({ desk: d }) => d.waves === 3 && d.snow === 3 },
  { id: 'night-crossing', label: 'Night crossing', hint: 'Take the boat out after dark, with the pool lights on.', test: ({ desk: d, night, boat }) => boat && night > 0.8 && d.pool > 0 },
  { id: 'hot-tub', label: 'Hot tub', hint: 'Bubbles, falling snow, and the dark.', test: ({ desk: d, night, where }) => where === 'upper' && bubbles(d) && d.snow >= 1 && night > 0.5 },
]);

export const MOMENT_HOLD = 4; // sekunder man må holde det

export const momentById = (id) => MOMENTS.find((m) => m.id === id) ?? null;

/** Hintet på tavla: det første øyeblikket man ikke har funnet, eller null når man har alle. */
export function momentHint(found) {
  return MOMENTS.find((m) => !found.includes(m.id))?.hint ?? null;
}

/** Holder øye med øyeblikkene: update gir dem som nettopp ble funnet (holdt i MOMENT_HOLD sekunder, ikke funnet før). */
export class MomentWatch {
  constructor(found = []) {
    this.found = [...found];
    this.held = new Map();
  }

  update(dt, ctx) {
    const fresh = [];
    for (const m of MOMENTS) {
      if (this.found.includes(m.id) || !m.test(ctx)) {
        this.held.delete(m.id);
        continue;
      }
      const t = (this.held.get(m.id) ?? 0) + dt;
      this.held.set(m.id, t);
      if (t >= MOMENT_HOLD) {
        this.found.push(m.id);
        this.held.delete(m.id);
        fresh.push(m);
      }
    }
    return fresh;
  }
}
