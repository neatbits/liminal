// Contextual Selection bar, placed Object Inspector and Symmetry toggles for the Tools tab.
import { OBJECTS } from '../core/objects.js';
import { scaleOf } from '../core/object-scale.js';
import { TIP } from '../core/object-tip.js';
import { OBJECT_ICONS } from './object-info.js';
import { h } from './dom.js';
import { t } from '../core/i18n.js';

const SCALES = [[0.5, '0.5×'], [0.75, '0.75×'], [1, '1×'], [1.5, '1.5×'], [2, '2×']];
const TIPS = [[TIP.UP, 'Upright'], [TIP.BACK, 'Back'], [TIP.SIDE, 'Side']];

function seg(options, pick) {
  const btns = options.map(([val, text]) => [val, h('button', { type: 'button', text: t(text), onclick: () => pick(val) })]);
  const row = h('div', { class: 'segmented inspector-seg' }, btns.map(([, b]) => b));
  return { row, select: (v) => btns.forEach(([val, b]) => b.classList.toggle('active', Math.abs(val - v) < 0.02)) };
}

/** Compact symmetry toggle row (Mirror X / Mirror Z) shown under brush/rect tools. */
export function createSymmetryBar(a) {
  const bx = h('button', { type: 'button', class: 'chip', text: `↔ ${t('Mirror X')}`, title: t('Mirror edits across the vertical centre line'), onclick: () => a.toggleMirror('x') });
  const bz = h('button', { type: 'button', class: 'chip', text: `↕ ${t('Mirror Z')}`, title: t('Mirror edits across the horizontal centre line'), onclick: () => a.toggleMirror('z') });
  const row = h('div', { class: 'symmetry-row' }, h('span', { text: t('Symmetry') }), h('div', { class: 'symmetry-btns' }, bx, bz));
  return {
    row,
    sync(ed) {
      bx.classList.toggle('active', !!ed.mirrorX);
      bz.classList.toggle('active', !!ed.mirrorZ);
      row.hidden = ['select', 'eyedropper', 'spawn', 'stairs', 'slide', 'bridge', 'ladder', 'elevator'].includes(ed.tool.kind);
    },
  };
}

/** Selection actions (Copy/Paste/Rotate/Flip/Clear) + placed Object Inspector. */
export function createSelectionPanel(a) {
  const status = h('p', { class: 'inspector-title' });
  const btn = (text, title, onclick) => h('button', { type: 'button', class: 'btn', text, title, onclick });
  const bCopy = btn(t('Copy'), t('Copy selection (Ctrl+C)'), () => a.copySelection());
  const bPaste = btn(t('Paste'), t('Paste clipboard (Ctrl+V)'), () => a.startPaste());
  const bRot = btn(`↻ ${t('Rotate')}`, t('Rotate clipboard 90° (R while pasting)'), () => a.rotateClipboard());
  const bFlipX = btn(`↔ ${t('Flip X')}`, t('Flip clipboard horizontally (H while pasting)'), () => a.flipClipboard('x'));
  const bFlipZ = btn(`↕ ${t('Flip Z')}`, t('Flip clipboard vertically (V while pasting)'), () => a.flipClipboard('z'));
  const bDel = btn(t('Clear'), t('Clear selected cells and objects (Delete)'), () => a.deleteSelection());
  const selRow = h('div', { class: 'inspector-box', hidden: true }, status, h('div', { class: 'inspector-grid' }, bCopy, bPaste, bRot, bFlipX, bFlipZ, bDel));

  const objTitle = h('p', { class: 'inspector-title' });
  const scaleSeg = seg(SCALES, (scale) => a.updateObject({ scale }));
  const tipSeg = seg(TIPS, (tip) => a.updateObject({ tip }));
  const objRow = h(
    'div',
    { class: 'inspector-box', hidden: true },
    objTitle,
    h('div', { class: 'inspector-actions' },
      btn(`↻ ${t('Rotate 90°')}`, t('Turn object a quarter turn'), () => a.rotateObject()),
      btn(t('Delete'), t('Remove this object (Delete)'), () => a.updateObject({ delete: true })),
    ),
    h('div', { class: 'inspector-field' }, h('span', { text: t('Scale') }), scaleSeg.row),
    h('div', { class: 'inspector-field' }, h('span', { text: t('Pose') }), tipSeg.row),
  );

  return {
    selRow,
    objRow,
    sync(ed) {
      const obj = ed.selectedObject >= 0 ? ed.level?.objects?.[ed.selectedObject] : null;
      const showObj = ed.tool.kind === 'select' && !!obj && !!OBJECTS[obj.id];
      const showSel = ed.tool.kind === 'select' && !showObj;
      objRow.hidden = !showObj;
      selRow.hidden = !showSel;
      if (showObj) {
        objTitle.textContent = `${OBJECT_ICONS[obj.id] ?? '📦'} ${OBJECTS[obj.id].label} · (${obj.x}, ${obj.z})`;
        scaleSeg.select(scaleOf(obj));
        tipSeg.select(obj.tip ?? TIP.UP);
      } else if (showSel) {
        const s = ed.selection;
        const c = ed.clipboard;
        if (ed.pasting && c) status.textContent = t('Pasting {w} × {h} m — click to stamp', { w: c.w, h: c.h });
        else if (s) status.textContent = t('Selected {w} × {h} m', { w: s.x1 - s.x0 + 1, h: s.z1 - s.z0 + 1 });
        else if (c) status.textContent = t('Clipboard {w} × {h} m ready', { w: c.w, h: c.h });
        else status.textContent = t('Drag to select an area, or click an object.');
        bCopy.disabled = !s;
        bDel.disabled = !s;
        bPaste.disabled = bRot.disabled = bFlipX.disabled = bFlipZ.disabled = !c;
        bPaste.classList.toggle('active', !!ed.pasting);
      }
    },
  };
}
