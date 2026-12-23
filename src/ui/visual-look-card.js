// Egen «Visual look»-fane i Settings (ui/settings-dialog.js): forhåndsvalg, sanntids-slidere
// for eksponering, tåke, bloom, kontrast, metning, varme, tone, vignett og filmkorn, samt Reset.
import { h } from './dom.js';
import { range } from './fields.js';
import { t } from '../core/i18n.js';
import {
  LOOK_PARAMS,
  LOOK_PRESET_CHOICES,
  isNeutral,
  lookPresetOf,
  lookPresetValues,
  neutralDeltas,
  sanitizeDeltas,
} from '../core/look-deltas.js';

function formatLook(p, v) {
  if (p.kind === 'mul') return `${Math.round(v * 100)} %`;
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
}

/**
 * Bygger Visual look-kortet for settings-dialog.js.
 * @param settings nåværende innstillinger
 * @param apply (patch) => void
 * @param helpers { card, row, select } fra settings-dialog.js
 */
export function visualLookCard(settings, apply, { card, row, select }) {
  let state = sanitizeDeltas(settings.visualLook);
  const sliders = new Map();

  const commit = () => {
    apply({ visualLook: isNeutral(state) ? null : { ...state } });
  };

  const syncSliders = () => {
    for (const p of LOOK_PARAMS) {
      const r = sliders.get(p.id);
      if (!r) continue;
      r.input.value = state[p.id];
      r.out.textContent = formatLook(p, state[p.id]);
    }
  };

  const preset = select(LOOK_PRESET_CHOICES, lookPresetOf(state), (id) => {
    if (id === 'custom') return;
    state = sanitizeDeltas(lookPresetValues(id));
    syncSliders();
    commit();
  });

  const rows = LOOK_PARAMS.map((p) => {
    const r = range(t(p.label), p.min, p.max, p.step, (v) => {
      state[p.id] = v;
      r.out.textContent = formatLook(p, v);
      preset.value = lookPresetOf(state);
      commit();
    });
    r.input.value = state[p.id];
    r.out.textContent = formatLook(p, state[p.id]);
    sliders.set(p.id, r);
    return r.row;
  });

  const resetBtn = h('button', {
    class: 'btn',
    type: 'button',
    text: t('Reset visual look'),
    onclick: () => {
      state = neutralDeltas();
      preset.value = 'default';
      syncSliders();
      commit();
    },
  });

  return card(
    'look',
    'Visual look',
    row('Look preset', preset, 'Adjusts exposure, warmth, fog, bloom and contrast on top of every theme. Changes apply live.'),
    ...rows,
    row('Reset', resetBtn, 'Returns all visual look sliders to the game’s default look.'),
  );
}
