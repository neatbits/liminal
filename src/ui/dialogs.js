// Konkrete dialoger: nytt rom, eksempler, mine rom, deling og hurtigtaster.
import { THEMES, THEME_IDS } from '../core/themes.js';
import { MAX_STOREYS } from '../core/storeys.js';
import { TEMPLATES, PRESETS } from '../gen/index.js';
import { floorLimit } from '../gen/new-building.js';
import { TOOLS, SHAPES } from '../editor/tools.js';
import { h, formatDate } from './dom.js';
import { openModal } from './modal.js';
import { t } from '../core/i18n.js';

const SIZES = [16, 24, 32, 48, 64, 96, 128];

function themeSelect(value) {
  return h(
    'select',
    { class: 'field' },
    THEME_IDS.map((id) => h('option', { value: id, text: t(THEMES[id].label), selected: id === value })),
  );
}

function sizeSelect(value) {
  return h('select', { class: 'field' }, SIZES.map((s) => h('option', { value: s, text: `${s} m`, selected: s === value })));
}

/**
 * Nytt rom. startup: ved oppstart, med rommet bak dialogen; draft: navnet på utkastet man holdt på med
 * (da er «Continue» hovedvalget), onExamples/onMine: åpne de dialogene i stedet.
 */
export function newRoomDialog({ theme, onCreate, startup = false, draft = null, onExamples, onMine }) {
  const themeEl = themeSelect(theme);
  const wEl = sizeSelect(48);
  const hEl = sizeSelect(48);
  let template = 'hall';
  // Frø for «Randomly generated» (tomt = tilfeldig); vises bare for den malen.
  const seedEl = h('input', { class: 'field', type: 'number', min: 0, step: 1, placeholder: t('Random') });
  const seedRow = h('div', { class: 'row', style: { display: 'none' } }, h('label', { text: t('Seed') }), seedEl);
  const mixEl = h('input', { type: 'checkbox', class: 'switch', checked: true });
  const mixRow = h('div', { class: 'row-toggle', style: { display: 'none' } }, h('label', { text: t('A different theme on each floor') }), mixEl);
  const showOptions = () => {
    const limit = floorLimit(template, +wEl.value, +hEl.value);
    for (const option of floorsEl.options) option.disabled = +option.value > limit;
    if (+floorsEl.value > limit) floorsEl.value = limit;
    seedRow.style.display = template === 'random' ? '' : 'none';
    mixRow.style.display = template === 'random' && +floorsEl.value > 1 ? '' : 'none';
  };
  const floorsEl = h(
    'select',
    { class: 'field', onchange: showOptions },
    Array.from({ length: MAX_STOREYS }, (_, k) => h('option', { value: k + 1, text: k ? t('{n} floors', { n: k + 1 }) : t('1 floor') })),
  );
  wEl.onchange = hEl.onchange = showOptions;
  const cards = TEMPLATES.map((tpl) =>
    h(
      'button',
      {
        type: 'button',
        class: tpl.id === template ? 'card selected' : 'card',
        onclick: (e) => {
          template = tpl.id;
          for (const c of list.children) c.classList.toggle('selected', c === e.currentTarget);
          showOptions();
        },
      },
      h('div', { class: 'card-main' }, h('div', { class: 'card-title', text: t(tpl.label) }), h('div', { class: 'card-sub', text: t(tpl.hint) })),
    ),
  );
  const list = h('div', { class: 'card-list' }, cards);
  const body = h(
    'div',
    {},
    startup ? h('p', { text: t(draft ? 'Pick up where you left off, or create a new room.' : 'Create a new room, or continue the room behind this dialog.') }) : null,
    h('div', { class: 'row' }, h('label', { text: t('Theme') }), themeEl),
    h('div', { class: 'row-2' }, h('div', {}, h('label', { text: t('Width') }), wEl), h('div', {}, h('label', { text: t('Depth') }), hEl)),
    h('div', { class: 'row' }, h('label', { text: t('Floors') }), floorsEl),
    h('div', { class: 'side-label', text: t('Start from') }),
    list,
    mixRow,
    seedRow,
    startup && (onExamples || onMine)
      ? h('div', { class: 'start-links' }, h('span', { text: t('Or open') }),
          h('button', { type: 'button', class: 'btn', text: t('Examples …'), onclick: () => onExamples() }),
          h('button', { type: 'button', class: 'btn', text: t('My rooms …'), onclick: () => onMine() }))
      : null,
  );
  const create = { label: t('Create room'), onClick: () => onCreate({ theme: themeEl.value, w: +wEl.value, h: +hEl.value, floors: +floorsEl.value, mix: mixEl.checked, template, seed: seedEl.value }) };
  const short = draft && draft.length > 28 ? `${draft.slice(0, 27)}…` : draft;
  openModal({
    title: t('New room'),
    body,
    // Med et utkast er det å fortsette hovedvalget (Enter); ellers å lage rommet.
    actions: draft && startup
      ? [create, { label: t('Continue “{name}”', { name: short }), primary: true }]
      : [{ label: t(startup ? 'Continue current room' : 'Cancel') }, { ...create, primary: true }],
  });
}

export function examplesDialog({ onPick }) {
  const body = h(
    'div',
    { class: 'card-list' },
    PRESETS.map((p) => {
      const make = p.make;
      return h(
        'button',
        { type: 'button', class: 'card', onclick: () => (onPick(make()), modal.close()) },
        h('div', { class: 'card-main' }, h('div', { class: 'card-title', text: p.name }), h('div', { class: 'card-sub', text: p.hint })),
      );
    }),
  );
  const modal = openModal({ title: t('Examples'), body, actions: [{ label: t('Close') }] });
}

export function myRoomsDialog({ rooms, onOpen, onDelete, onImport, onExport }) {
  const render = (list) =>
    list.length
      ? list.map((r) =>
          h(
            'div',
            { class: 'card' },
            h('span', { class: 'card-thumb', style: { background: THEMES[r.theme]?.plan.floor ?? '#ddd' } }),
            h(
              'div',
              { class: 'card-main' },
              h('div', { class: 'card-title', text: r.name }),
              h('div', { class: 'card-sub', text: `${t(THEMES[r.theme]?.label ?? r.theme)} · ${r.w} × ${r.h} m · ${formatDate(r.updated)}` }),
            ),
            h('button', { type: 'button', class: 'chip', text: t('Open'), onclick: () => (onOpen(r.id), modal.close()) }),
            h('button', {
              type: 'button',
              class: 'chip',
              text: t('Delete'),
              onclick: (e) => {
                if (!confirm(t('Delete “{name}”?', { name: r.name }))) return;
                if (onDelete(r.id) === false) return;
                e.currentTarget.closest('.card').remove();
              },
            }),
          ),
        )
      : [h('p', { class: 'empty-note', text: t('No saved rooms yet. Press “Save” (Ctrl+S) to save the room you are working on.') })];
  const body = h('div', { class: 'card-list' }, render(rooms));
  const modal = openModal({
    title: t('My rooms'),
    body,
    actions: [
      { label: t('Import file …'), onClick: () => onImport() },
      { label: t('Export this room'), onClick: () => (onExport(), false) },
      { label: t('Close'), primary: true },
    ],
  });
}

/** Første gang et rom lagres: navnet (forslaget er markert, Enter lagrer). Gir navnet, eller null når man avbryter. */
export function nameDialog(name) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      done = true;
      resolve(value);
    };
    const input = h('input', { class: 'field', value: name, maxlength: 80, autofocus: true, 'aria-label': t('Room name') });
    const modal = openModal({
      title: t('Save room'),
      body: h('div', {}, h('p', { text: t('Give your room a name – it shows under My rooms.') }), input),
      actions: [
        { label: t('Cancel'), onClick: () => finish(null) },
        { label: t('Save'), primary: true, onClick: () => finish(input.value.trim() || name) },
      ],
      onClose: () => !done && resolve(null),
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      finish(input.value.trim() || name);
      modal.close();
    });
    input.select();
  });
}

export function shareDialog({ url, onCopy }) {
  const input = h('input', { class: 'field share-link', value: url, readonly: true, onfocus: (e) => e.target.select() });
  const hint = globalThis.window?.liminalDesktop
    ? t('The whole room lives inside the link – nothing is uploaded. Send it to someone and have them paste it into File → Open shared link to walk the room and build on their own copy.')
    : t('The whole room lives inside the link – nothing is uploaded. Anyone who opens it can walk the room and build on their own copy.');
  openModal({
    title: t('Share room'),
    body: h(
      'div',
      {},
      h('p', { text: hint }),
      input,
      h('p', { class: 'side-hint', text: t('{n} characters', { n: url.length }) }),
    ),
    actions: [
      { label: t('Close') },
      { label: t('Copy link'), primary: true, onClick: () => (onCopy(url), false) },
    ],
  });
}

export function helpDialog({ onBack = null, startPage = false } = {}) {
  const walkRows = [
    ['W A S D / arrows', 'Walk'],
    ['Shift', 'Run'],
    ['Space', 'Jump (higher from a diving board)'],
    ['C', 'Crawl'],
    ['E', 'Use: doors, ladders, elevators, arcades and things you find'],
    ['F', 'Flashlight'],
    ['Right-click / Wheel', 'Binoculars (click or hold to look, scroll to zoom)'],
    ['R (hold)', 'Chalk: draw on the wall in front of you'],
    ['T', 'Camp / tent (Noclip)'],
    ['L', "Open Ellis's letters (Noclip)"],
    ['M / Tab', 'Sound on/off (in Noclip: big map)'],
    ['P / Shift+P', 'Take a photo / open Photo mode'],
    ['H', 'Hide HUD'],
    ['V', 'VHS filter (in the plane: switch camera)'],
    ['N', 'Music on/off'],
    ['G', 'Dream walk on/off'],
    ['X', 'Next mood (Normal … Nightmare; fixed in Noclip)'],
    ['1–8', 'Pick a floor inside an elevator'],
    ['Esc', 'Pause / resume (or leave boat / arcade)'],
    ...(globalThis.window?.liminalDesktop ? [['F11', 'Fullscreen'], ['Ctrl+Q', 'Quit']] : []),
  ];
  const padRows = [
    ['Left / right stick', 'Walk and look around (menus: D-pad or left stick)'],
    ['L3 / LT', 'Run (L3 toggles, LT holds)'],
    ['A', 'Jump (menus: select · Night Shift: monitor)'],
    ['X', 'Use, open, pick up (Night Shift: play sound)'],
    ['B', 'Crawl (menus: back · toy boat: let go)'],
    ['Y', 'Flashlight'],
    ['RT (hold)', 'Chalk / draw in fogged glass'],
    ['LB / RB', 'Map or Drift / Photo (Night Shift: cameras)'],
    ['Start', 'Pause / resume'],
  ];
  const editorRows = [
    ...TOOLS.map((tool) => [tool.key, tool.label]),
    ...SHAPES.map((s) => [s.key, s.label]),
    ['[ ]', 'Brush size'],
    ['Shift + drag', 'Straight horizontal/vertical brush line'],
    ['Ctrl+C / Ctrl+V', 'Copy / paste selection (R rotate, H/V flip, Del clear)'],
    ['Ctrl+Enter', 'Walk from 3D camera view'],
    ['Right-click / Alt', 'Erase with the current tool'],
    ['Space + drag', 'Pan the plan (or middle mouse button)'],
    ['Wheel', 'Zoom'],
    ['0', 'Fit the plan'],
    ['Page Up / Page Down', 'Floor above / below'],
    ['Ctrl+Z / Ctrl+Y', 'Undo / redo'],
    ['Ctrl+S', 'Save to My rooms'],
  ];
  const list = (rows) => h('div', { class: 'shortcut-list' }, rows.flatMap(([k, v]) => [h('kbd', { text: k }), h('span', { text: t(v) })]));
  const body = h(
    'div',
    { class: startPage ? 'start-body' : '' },
    startPage ? h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }) : null,
    startPage ? h('h1', { class: 'start-title', text: t('Keyboard & controller') }) : null,
    h('p', { class: 'side-label', text: t('Walking') }),
    list(walkRows),
    h('p', { class: 'side-label', text: t('Controller (Xbox / PlayStation / Steam Deck)') }),
    list(padRows),
    h('p', { class: 'side-label', text: t('Editor') }),
    list(editorRows),
  );
  const page = startPage ? { className: 'start-screen start-page', persistent: true } : {};
  openModal({
    title: t('Keyboard & controller'),
    body,
    actions: [{ label: t(onBack ? 'Back' : 'Close'), primary: true }],
    onClose: onBack ?? undefined,
    ...page,
  });
}
