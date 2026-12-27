// Innstillinger (View → Settings, pause og hovedmeny): fem faste kategorifaner (General / Graphics / Visual look / Controls / Audio)
// i fast dialogstørrelse så vinduet aldri hopper ved fanebytte. Endringer lagres straks.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { range } from './fields.js';
import { waveStrength, WATER_QUALITY, waterQuality, waterPatch } from '../core/water.js';
import { ANTIALIAS, TEXTURE_FILTER, LIGHTING, GRAIN, CROSSHAIR, PRESET_CHOICES, graphicsPreset, presetPatch } from '../core/graphics.js';
import { CURVES } from '../core/tone-curve.js';
import { LANGUAGES, t } from '../core/i18n.js';
import { visualLookCard } from './visual-look-card.js';
import { helpDialog } from './dialogs.js';

const ON_OFF = [[true, 'On'], [false, 'Off']];
const HEAD_BOB_CHOICES = [['full', 'Full'], ['reduced', 'Reduced'], ['off', 'Off']];

const GRAPHICS_GROUPS = [
  {
    title: 'Display & performance',
    items: [
      { key: 'fullscreenAspect', label: 'Fullscreen format', hint: 'A narrower format draws the picture in the middle with black bars – far fewer pixels on wide screens.', options: [['screen', 'Screen (default)'], ['16:9', '16:9'], ['21:9', '21:9'], ['16:10', '16:10']] },
      { key: 'renderScale', label: 'Resolution', options: [[1, '100 %'], [0.75, '75 %'], [0.5, '50 % (fastest)']] },
      { key: 'fpsCap', label: 'Frame rate', options: [[0, 'Unlimited'], [60, '60 per second'], [30, '30 per second']] },
    ],
  },
  {
    title: 'Lighting & detail',
    items: [
      { key: 'effects', label: 'Effects', options: [['full', 'Full – glow and smoothing'], ['reduced', 'Reduced – no glow, no smoothing']] },
      { key: 'antialiasing', label: 'Smoothing', options: ANTIALIAS, hint: 'SMAA also smooths shimmering tile lines and shine, at some cost.' },
      { key: 'textureFilter', label: 'Texture sharpness', options: TEXTURE_FILTER },
      { key: 'lighting', label: 'Lighting detail', options: LIGHTING, hint: 'Detailed lighting gives crisp shadows and pools of light. It is worked out a little at a time after a room appears.' },
      { key: 'lightShafts', label: 'Light shafts', options: ON_OFF, hint: 'Sunlight through the windows, visible in the air.' },
      { key: 'lampHalos', label: 'Lamp halos', options: ON_OFF, hint: 'Soft hazy glow cones beneath indoor ceiling lights. Off with reduced effects.' },
      { key: 'surfaceDetail', label: 'Surface detail', options: ON_OFF, hint: 'Depth in tiles, carpet and ceiling panels. Off with reduced effects.' },
      { key: 'ambientOcclusion', label: 'Contact shadows', options: ON_OFF, hint: 'Soft shade where things meet the floor and walls. Off with reduced effects.' },
      { key: 'zoneReflections', label: 'Zone reflections', options: ON_OFF, hint: 'Box-projected reflections on glossy tiles and metal railings. Off with reduced effects.' },
    ],
  },
  {
    title: 'Atmosphere',
    items: [
      { key: 'volumetricSun', label: 'Volumetric sunbeams', options: ON_OFF, hint: 'Soft sun shafts across open skies and city views. Off with reduced effects.' },
      { key: 'volumetricClouds', label: 'Volumetric clouds', options: ON_OFF, hint: 'Drifting 3D-baked cumulus clouds in outdoor skies. Turn off for a static sky.' },
      { key: 'autoExposure', label: 'Auto-exposure', options: ON_OFF, hint: 'Smooth camera iris adaptation when moving between dark corridors and bright spaces.' },
      { key: 'toneCurve', label: 'Tone curve', options: CURVES, hint: 'How light and dark are fitted to the screen. Film keeps the colour of dim rooms.' },
      { key: 'colorGrading', label: 'Colour grading', options: ON_OFF, hint: 'A colour tone of its own for each kind of place and mood.' },
      { key: 'wear', label: 'Wear and dirt', options: ON_OFF, hint: 'Stains and grime that grow with the mood. Normal always stays clean.' },
      { key: 'grain', label: 'Film grain', options: GRAIN, hint: 'The fine noise over the picture while you walk.' },
    ],
  },
];

const TABS = [
  ['general', 'General'],
  ['graphics', 'Graphics'],
  ['look', 'Visual look'],
  ['controls', 'Controls'],
  ['audio', 'Audio'],
];

function select(options, value, onChange, translate = true) {
  return h(
    'select',
    { class: 'field', onchange: (e) => onChange(options.find(([v]) => String(v) === e.target.value)[0]) },
    options.map(([v, text]) => h('option', { value: String(v), text: translate ? t(text) : text, selected: String(v) === String(value) })),
  );
}

/** Én ryddig rad: etikett + eventuell kort forklaring til venstre, kontrollen til høyre. */
function row(label, control, hint = '') {
  return h(
    'div',
    { class: 'row' },
    h('div', { class: 's-label' }, h('label', { text: t(label) }), hint ? h('span', { class: 's-hint', text: t(hint) }) : null),
    control,
  );
}

/** Pool Day: start på nytt (view3d/pool-keep.js startPoolDayOver). To klikk: det første spør, det andre gjør det. */
function poolDayBlock(startOver) {
  const button = h('button', { class: 'btn', type: 'button', text: t('Start Pool Day over …') });
  let armed = null;
  button.addEventListener('click', () => {
    if (!armed) {
      button.textContent = t('Click again to forget everything');
      armed = setTimeout(() => ((armed = null), (button.textContent = t('Start Pool Day over …'))), 5000);
      return;
    }
    clearTimeout(armed);
    startOver();
    button.textContent = t('Pool Day starts over');
    button.disabled = true;
  });
  return h(
    'div',
    { class: 'settings-danger' },
    h(
      'div',
      { class: 'settings-danger-row' },
      h('div', { class: 's-label' }, h('label', { text: t('Pool Day') }), h('span', { class: 's-hint', text: t('Forgets the clock, the ducks you have collected, the hidden ducks, the moments and the numbers on the board. Your achievements stay.') })),
      button,
    ),
  );
}

function card(cat, title, ...children) {
  return h('section', { class: 'settings-card', dataset: { cat } }, h('h3', { class: 'settings-head', text: t(title) }), ...children);
}

/**
 * @param apply (patch) → lagrer og bruker endringene
 * @param onBack fra hovedmenyen: en side i hele vinduet (som spillsidene, så editoren ikke er innom), og Done/Esc går tilbake dit
 */
export function settingsDialog(settings, apply, onBack = null, { startPoolDayOver = null, onLanguage = null, focusLang = false, initialTab = 'general' } = {}) {
  const controls = new Map();
  let preset;
  const syncPreset = () => {
    if (preset) preset.value = graphicsPreset(settings);
  };
  const langSelect = select(LANGUAGES, settings.language ?? 'en', (v) => {
    apply({ language: v });
    onLanguage?.(v);
  }, false);

  const water = select(WATER_QUALITY, waterQuality(settings), (v) => {
    apply(waterPatch(v));
    syncPreset();
  });
  preset = select(PRESET_CHOICES, graphicsPreset(settings), (id) => {
    const patch = presetPatch(id);
    if (!Object.keys(patch).length) return;
    apply(patch);
    for (const [k, el] of controls) if (k in patch) el.value = String(patch[k]);
    water.value = waterQuality(settings);
  });

  const waveText = (v) => (v === 0 ? t('Still') : `${Math.round(v * 100)} %`);
  const waves = range(t('Water waves'), 0, 2, 0.05, (v) => {
    waves.out.textContent = waveText(v);
    waves.input.setAttribute('aria-valuetext', waveText(v));
    apply({ waterWaves: v });
  });
  waves.input.setAttribute('aria-label', t('Water waves'));
  waves.input.setAttribute('aria-describedby', 'water-waves-hint');
  waves.input.value = waveStrength(settings.waterWaves);
  waves.out.textContent = waveText(+waves.input.value);
  waves.input.setAttribute('aria-valuetext', waves.out.textContent);
  waves.row.append(h('span', { id: 'water-waves-hint', class: 's-hint', text: t('Controls background waves. Jumping and moving through water still create ripples, even at 0 %. 100 % keeps the room’s usual waves.') }));

  const advanced = h(
    'details',
    { class: 'settings-more' },
    h('summary', { text: t('Fine-tune graphics') }),
    h(
      'div',
      { class: 'settings-more-body' },
      ...GRAPHICS_GROUPS.flatMap((group) => [
        h('div', { class: 'settings-sub', text: t(group.title) }),
        ...group.items.map((g) => {
          const el = select(g.options, settings[g.key], (v) => {
            apply({ [g.key]: v });
            syncPreset();
          });
          controls.set(g.key, el);
          return row(g.label, el, g.hint);
        }),
      ]),
    ),
  );

  const sens = range(t('Mouse sensitivity'), 0.3, 3, 0.05, (v) => {
    sens.out.textContent = `${v.toFixed(2)}×`;
    apply({ sensitivity: v });
  });
  const fov = range(t('Field of view'), 60, 100, 1, (v) => {
    fov.out.textContent = `${v}°`;
    apply({ fov: v });
  });
  const vol = range(t('Sound volume'), 0, 1, 0.05, (v) => {
    vol.out.textContent = `${Math.round(v * 100)} %`;
    apply({ volume: v });
  });
  const mvolVal = settings.musicVolume ?? settings.volume;
  const mvol = range(t('Music volume'), 0, 1, 0.05, (v) => {
    mvol.out.textContent = `${Math.round(v * 100)} %`;
    apply({ musicVolume: v });
  });
  for (const [r, v, text] of [
    [sens, settings.sensitivity, `${settings.sensitivity.toFixed(2)}×`],
    [fov, settings.fov, `${settings.fov}°`],
    [vol, settings.volume, `${Math.round(settings.volume * 100)} %`],
    [mvol, mvolVal, `${Math.round(mvolVal * 100)} %`],
  ]) {
    r.input.value = v;
    r.out.textContent = text;
  }

  let openingSub = false;
  const controlsBtn = h('button', {
    type: 'button',
    class: 'btn',
    text: t('View controls …'),
    onclick: () => {
      openingSub = true;
      helpDialog({
        startPage: !!onBack,
        onBack: () => settingsDialog(settings, apply, onBack, { startPoolDayOver, onLanguage, initialTab: 'controls' }),
      });
    },
  });

  const cards = [
    card(
      'general',
      'General',
      row('Language', langSelect, 'Menus, modes, settings, HUD, achievements and Ellis’s letters in Noclip.'),
      startPoolDayOver ? poolDayBlock(startPoolDayOver) : null,
    ),
    card(
      'graphics',
      'Graphics',
      row('Quality preset', preset, 'Sets resolution, effects, lighting and water together. You can still fine-tune any setting below.'),
      row('Water', water, 'Realistic: waves that never repeat, a pool floor that bends with the depth, light streaks with colour fringes, and a glint from your flashlight.'),
      waves.row,
      advanced,
    ),
    visualLookCard(settings, apply, { card, row, select }),
    card(
      'controls',
      'Controls',
      row('Keyboard & controller', controlsBtn, 'Full list of walking, controller and editor keys.'),
      sens.row,
      fov.row,
      row('Invert Y-axis', select(ON_OFF, !!settings.invertY, (v) => apply({ invertY: v }))),
      row('Toggle run', select(ON_OFF, !!settings.toggleRun, (v) => apply({ toggleRun: v })), 'Press Shift once to run, instead of holding it down.'),
      row('Head bob', select(HEAD_BOB_CHOICES, settings.headBob ?? 'full', (v) => apply({ headBob: v })), 'How much your view sways while you walk. Less or none helps if moving around makes you feel unwell.'),
      row('Crosshair dot', select(CROSSHAIR, settings.crosshair ?? 'auto', (v) => apply({ crosshair: v })), 'A subtle dot in the centre of the screen to help aim at small buttons and notes.'),
    ),
    card(
      'audio',
      'Audio',
      vol.row,
      row('Music', select(ON_OFF, !!settings.music, (v) => apply({ music: v })), 'Generative ambient music tuned to the room’s fluorescent hum.'),
      mvol.row,
    ),
  ];

  const tabButtons = [];
  const selectTab = (id) => {
    for (const b of tabButtons) b.setAttribute('aria-selected', String(b.dataset.tab === id));
    for (const c of cards) c.hidden = c.dataset.cat !== id;
    if (id === 'graphics') advanced.open = true;
  };
  const tabs = h(
    'div',
    { class: 'settings-tabs', role: 'tablist' },
    TABS.map(([id, label]) => {
      const b = h('button', {
        type: 'button',
        class: 'settings-tab',
        role: 'tab',
        dataset: { tab: id },
        'aria-selected': String(id === initialTab),
        text: t(label),
        onclick: () => selectTab(id),
      });
      tabButtons.push(b);
      return b;
    }),
  );
  selectTab(initialTab);

  const body = h(
    'div',
    { class: 'settings' },
    onBack ? h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }) : null,
    onBack ? h('h1', { class: 'start-title', text: t('Settings') }) : null,
    tabs,
    ...cards,
  );
  const page = onBack ? { className: 'start-screen start-page', persistent: true, onClose: () => !openingSub && onBack() } : {};
  const modal = openModal({ title: t('Settings'), body, actions: [{ label: t('Done'), primary: true }], ...page });
  if (focusLang) langSelect.focus();
  return modal;
}
