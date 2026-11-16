// Innstillinger (View → Settings): grafikk – format i fullskjerm, oppløsning, effekter, kantutjevning, teksturskarphet,
// bildefrekvens, lysstråler, struktur, fargebehandling, slitasje og vann – og kontroller/lyd. Endringer brukes med en
// gang og lagres.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { range } from './fields.js';
import { waveStrength, WATER_QUALITY, waterQuality, waterPatch } from '../core/water.js';
import { LEVEL_SIZES } from '../gen/sizes.js';
import { ANTIALIAS, TEXTURE_FILTER, LIGHTING, GRAIN } from '../core/graphics.js';

const ON_OFF = [[true, 'On'], [false, 'Off']];

const GRAPHICS = [
  { key: 'fullscreenAspect', label: 'Fullscreen format', hint: 'A narrower format draws the picture in the middle with black bars – far fewer pixels on wide screens.', options: [['screen', 'Screen (default)'], ['16:9', '16:9'], ['21:9', '21:9'], ['16:10', '16:10']] },
  { key: 'renderScale', label: 'Resolution', options: [[1, '100 %'], [0.75, '75 %'], [0.5, '50 % (fastest)']] },
  { key: 'effects', label: 'Effects', options: [['full', 'Full – glow and smoothing'], ['reduced', 'Reduced – no glow, no smoothing']] },
  { key: 'antialiasing', label: 'Smoothing', options: ANTIALIAS, hint: 'SMAA also smooths shimmering tile lines and shine, at some cost.' },
  { key: 'textureFilter', label: 'Texture sharpness', options: TEXTURE_FILTER },
  { key: 'lighting', label: 'Lighting detail', options: LIGHTING, hint: 'Detailed lighting gives crisp shadows and pools of light. It is worked out a little at a time after a room appears.' },
  { key: 'fpsCap', label: 'Frame rate', options: [[0, 'Unlimited'], [60, '60 per second'], [30, '30 per second']] },
  { key: 'lightShafts', label: 'Light shafts', options: ON_OFF, hint: 'Sunlight through the windows, visible in the air.' },
  { key: 'surfaceDetail', label: 'Surface detail', options: ON_OFF, hint: 'Depth in tiles, carpet and ceiling panels. Off with reduced effects.' },
  { key: 'colorGrading', label: 'Colour grading', options: ON_OFF, hint: 'A colour tone of its own for each kind of place and mood.' },
  { key: 'wear', label: 'Wear and dirt', options: ON_OFF, hint: 'Stains and grime that grow with the mood. Normal always stays clean.' },
  { key: 'grain', label: 'Film grain', options: GRAIN, hint: 'The fine noise over the picture while you walk.' },
];

const HEAD_BOB_CHOICES = [['full', 'Full'], ['reduced', 'Reduced'], ['off', 'Off']];

function select(options, value, onChange) {
  return h(
    'select',
    { class: 'field', onchange: (e) => onChange(options.find(([v]) => String(v) === e.target.value)[0]) },
    options.map(([v, text]) => h('option', { value: String(v), text, selected: String(v) === String(value) })),
  );
}

/**
 * @param apply (patch) → lagrer og bruker endringene
 * @param onBack fra hovedmenyen: en side i hele vinduet (som spillsidene, så editoren ikke er innom), og
 *               Done og Esc går tilbake dit
 */
export function settingsDialog(settings, apply, onBack = null) {
  const rows = GRAPHICS.map((g) => [
    h('div', { class: 'row' }, h('label', { text: g.label }), select(g.options, settings[g.key], (v) => apply({ [g.key]: v }))),
    g.hint ? h('p', { class: 'side-hint', text: g.hint }) : null,
  ]);
  const water = select(WATER_QUALITY, waterQuality(settings), (v) => apply(waterPatch(v)));
  const waveText = (v) => v === 0 ? 'Still' : `${Math.round(v * 100)} %${v === 1 ? ' (default)' : ''}`;
  const waves = range('Water waves', 0, 2, 0.05, (v) => {
    waves.out.textContent = waveText(v);
    waves.input.setAttribute('aria-valuetext', waveText(v));
    apply({ waterWaves: v });
  });
  waves.input.setAttribute('aria-label', 'Water waves');
  waves.input.setAttribute('aria-describedby', 'water-waves-hint');
  waves.input.value = waveStrength(settings.waterWaves);
  waves.out.textContent = waveText(+waves.input.value);
  waves.input.setAttribute('aria-valuetext', waves.out.textContent);
  const sens = range('Mouse sensitivity', 0.3, 3, 0.05, (v) => {
    sens.out.textContent = `${v.toFixed(2)}×`;
    apply({ sensitivity: v });
  });
  const fov = range('Field of view', 60, 100, 1, (v) => {
    fov.out.textContent = `${v}°`;
    apply({ fov: v });
  });
  const vol = range('Volume', 0, 1, 0.05, (v) => {
    vol.out.textContent = `${Math.round(v * 100)} %`;
    apply({ volume: v });
  });
  for (const [r, v, text] of [[sens, settings.sensitivity, `${settings.sensitivity.toFixed(2)}×`], [fov, settings.fov, `${settings.fov}°`], [vol, settings.volume, `${Math.round(settings.volume * 100)} %`]]) {
    r.input.value = v;
    r.out.textContent = text;
  }
  const body = h(
    'div',
    { class: 'settings' },
    onBack ? h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }) : null,
    onBack ? h('h1', { class: 'start-title', text: 'Settings' }) : null,
    h('div', { class: 'side-label', text: 'Graphics' }),
    ...rows.flat(),
    h('div', { class: 'row' }, h('label', { text: 'Water' }), water),
    h('p', { class: 'side-hint', text: 'Realistic: waves that never repeat, a pool floor that bends with the depth, light streaks with colour fringes, and a glint from your flashlight.' }),
    waves.row,
    h('p', { id: 'water-waves-hint', class: 'side-hint', text: 'Controls background waves. Jumping and moving through water still create ripples, even at 0 %. 100 % keeps the room’s usual waves.' }),
    h('p', { class: 'side-hint', text: 'On a slow computer: try 75 % resolution, reduced effects and simple water first.' }),
    h('div', { class: 'side-label', text: 'Exploring' }),
    // Størrelsen på de uendelige nivåene, fra neste nivå (gen/sizes.js).
    h('div', { class: 'row' }, h('label', { text: 'New levels' }), select(Object.entries(LEVEL_SIZES).map(([id, s]) => [id, s.label]), settings.levelSize, (v) => apply({ levelSize: v }))),
    h('p', { class: 'side-hint', text: 'Size of the new levels you reach through doors to nowhere.' }),
    h('div', { class: 'side-label', text: 'Controls & sound' }),
    sens.row,
    fov.row,
    h('div', { class: 'row' }, h('label', { text: 'Head bob' }), select(HEAD_BOB_CHOICES, settings.headBob ?? 'full', (v) => apply({ headBob: v }))),
    h('p', { class: 'side-hint', text: 'How much your view sways while you walk. Less or none helps if moving around makes you feel unwell.' }),
    vol.row,
    h('div', { class: 'row' }, h('label', { text: 'Music' }), select([[true, 'On'], [false, 'Off']], !!settings.music, (v) => apply({ music: v }))),
  );
  const page = onBack ? { className: 'start-screen start-page', persistent: true, onClose: onBack } : {};
  openModal({ title: 'Settings', body, actions: [{ label: 'Done', primary: true }], ...page });
}
