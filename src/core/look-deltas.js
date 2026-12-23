// Live Look-kalibrering (ren logikk): delta-parametere som legges oppå et temas utseende i sanntid
// uten å mutere temaet. Brukes av view3d/look-tuner.js (F8 i gåmodus) og view3d/look-ease.js.

export const LOOK_PARAMS = Object.freeze([
  { id: 'exposure', label: 'Exposure', kind: 'mul', min: 0.4, max: 2.2, step: 0.05, neutral: 1 },
  { id: 'fog', label: 'Fog density', kind: 'mul', min: 0, max: 3, step: 0.05, neutral: 1 },
  { id: 'bloom', label: 'Bloom', kind: 'mul', min: 0, max: 2.5, step: 0.05, neutral: 1 },
  { id: 'contrast', label: 'Contrast', kind: 'add', min: -0.3, max: 0.4, step: 0.02, neutral: 0 },
  { id: 'sat', label: 'Saturation', kind: 'mul', min: 0, max: 2, step: 0.05, neutral: 1 },
  { id: 'temp', label: 'Warmth', kind: 'add', min: -0.25, max: 0.25, step: 0.01, neutral: 0 },
  { id: 'tint', label: 'Tint', kind: 'add', min: -0.2, max: 0.2, step: 0.01, neutral: 0 },
  { id: 'vignette', label: 'Vignette', kind: 'mul', min: 0, max: 2, step: 0.05, neutral: 1 },
  { id: 'grain', label: 'Film grain', kind: 'mul', min: 0, max: 2.5, step: 0.05, neutral: 1 },
]);

export const LOOK_PRESETS = Object.freeze([
  ['default', 'Default (as built)', Object.freeze({})],
  ['warm', 'Warm & luminous', Object.freeze({ exposure: 1.08, temp: 0.08, bloom: 1.2, sat: 1.08 })],
  ['quiet', 'Quiet & neutral', Object.freeze({ bloom: 0.65, sat: 0.9, contrast: 0.04, fog: 0.85 })],
  ['dreamy', 'Dreamy & atmospheric', Object.freeze({ fog: 1.35, bloom: 1.45, temp: 0.04, vignette: 1.15, grain: 1.2 })],
  ['cinematic', 'High contrast', Object.freeze({ contrast: 0.14, vignette: 1.25, sat: 0.95, exposure: 0.96 })],
]);

export const LOOK_PRESET_CHOICES = Object.freeze([...LOOK_PRESETS.map(([id, label]) => [id, label]), ['custom', 'Custom']]);

/** Finner hvilket forhåndsvalg delta-verdiene matcher, eller 'custom'. */
export function lookPresetOf(deltas) {
  const cur = sanitizeDeltas(deltas);
  for (const [id, , patch] of LOOK_PRESETS) {
    const target = sanitizeDeltas(patch);
    if (LOOK_PARAMS.every((p) => Math.abs(cur[p.id] - target[p.id]) < 1e-3)) return id;
  }
  return 'custom';
}

/** Returnerer delta-verdier for et forhåndsvalg (null for default). */
export function lookPresetValues(id) {
  const hit = LOOK_PRESETS.find(([k]) => k === id);
  if (!hit || id === 'default') return null;
  return sanitizeDeltas(hit[2]);
}

/** Returnerer et nøytralt delta-objekt (ingen endring). */
export function neutralDeltas() {
  const out = {};
  for (const p of LOOK_PARAMS) out[p.id] = p.neutral;
  return out;
}

/** Sant hvis alle verdier er nøytrale (innenfor avrundingsfeil). */
export function isNeutral(deltas) {
  if (!deltas) return true;
  return LOOK_PARAMS.every((p) => Math.abs((deltas[p.id] ?? p.neutral) - p.neutral) < 1e-4);
}

/** Validerer og klemmer rå delta-verdier til lovlige grenser. */
export function sanitizeDeltas(raw) {
  const out = neutralDeltas();
  if (!raw || typeof raw !== 'object') return out;
  for (const p of LOOK_PARAMS) {
    const v = Number(raw[p.id]);
    if (Number.isFinite(v)) out[p.id] = Math.max(p.min, Math.min(p.max, v));
  }
  return out;
}

/** Returnerer bare parameterne som avviker fra nøytral (for ryddig JSON-eksport). */
export function changedDeltas(deltas) {
  const out = {};
  if (!deltas) return out;
  for (const p of LOOK_PARAMS) {
    const v = deltas[p.id] ?? p.neutral;
    if (Math.abs(v - p.neutral) >= 1e-4) out[p.id] = Number(v.toFixed(3));
  }
  return out;
}

/** Legger delta-verdiene oppå et look-objekt fra LookEase, uten å endre originalen. */
export function applyLookDeltas(look, deltas) {
  if (!look || isNeutral(deltas)) return look;
  const d = deltas;
  const g = look.grade ?? { lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, contrast: 1 };
  const temp = d.temp ?? 0;
  const tint = d.tint ?? 0;
  return {
    ...look,
    exposure: look.exposure * (d.exposure ?? 1),
    fog: look.fog * (d.fog ?? 1),
    bloom: look.bloom * (d.bloom ?? 1),
    vignette: (look.vignette ?? 0) * (d.vignette ?? 1),
    grain: (look.grain ?? 0) * (d.grain ?? 1),
    grade: {
      lift: [...g.lift],
      gain: [
        Math.max(0.2, g.gain[0] * (1 + temp)),
        Math.max(0.2, g.gain[1] * (1 + tint)),
        Math.max(0.2, g.gain[2] * (1 - temp)),
      ],
      sat: Math.max(0, g.sat * (d.sat ?? 1)),
      contrast: Math.max(0.4, g.contrast + (d.contrast ?? 0)),
    },
  };
}
