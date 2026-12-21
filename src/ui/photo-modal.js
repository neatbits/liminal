// Photo Mode over 3D-bildet (Pause → Photo, Shift+P i gåmodus, eller Photo-knappen i editoren):
// monteres i viewer.hud.root slik at den synes i fullskjerm, skjuler pausemenyen midlertidig,
// viser live forhåndsvisning av filteret (Clean / VHS 1997 / CCTV / Polaroid) og lar deg zoome (FOV 40°–105°).
import { h } from './dom.js';
import { PHOTO_STYLES, shootPhoto, vhsStamp } from '../view3d/photo.js';
import { t } from '../core/i18n.js';

let activeBar = null;

function previewOverlay(name) {
  const stamp = vhsStamp();
  const label = (name || 'Liminal Simulator').toUpperCase();
  return h(
    'div',
    { class: 'photo-preview', 'aria-hidden': 'true' },
    h('span', { class: 'pp-tl', text: 'PLAY ▶' }),
    h('span', { class: 'pp-cctv-tl', text: '● REC  CAM-04' }),
    h('span', { class: 'pp-bl', text: label }),
    h('span', { class: 'pp-br', text: stamp }),
    h('div', { class: 'pp-polaroid-foot' }, h('span', { class: 'pp-pol-name', text: name || 'Liminal Simulator' }), h('span', { class: 'pp-pol-date', text: stamp.slice(0, 12) })),
  );
}

export function openPhotoBar(viewer) {
  if (activeBar) return void activeBar.close();
  if (!viewer?.world) return;
  if (document.pointerLockElement) document.exitPointerLock?.();
  const baseFov = viewer.camera.fov;
  let style = viewer.photoStyle ?? (viewer.settings.vhs ? 'vhs' : 'clean');

  const preview = previewOverlay(viewer.level?.name);
  preview.dataset.style = style;

  const setFov = (deg) => {
    viewer.camera.fov = deg;
    viewer.camera.updateProjectionMatrix();
    fovOut.textContent = `${Math.round(deg)}°`;
  };
  const setBlur = (pct) => {
    blurOut.textContent = pct <= 0 ? t('Off') : `${Math.round(pct)} %`;
    viewer.postfx.setDof((pct / 100) * 0.015, 0);
  };
  const fovOut = h('span', { class: 'photo-fov-out', text: `${Math.round(baseFov)}°` });
  const fovRange = h('input', {
    type: 'range', min: '40', max: '105', step: '1', value: String(Math.round(baseFov)),
    'aria-label': t('Camera zoom (FOV)'),
    oninput: (e) => setFov(Number(e.target.value)),
  });
  const blurOut = h('span', { class: 'photo-fov-out', text: '35 %' });
  const blurRange = h('input', {
    type: 'range', min: '0', max: '100', step: '5', value: '35',
    'aria-label': t('Depth of field'),
    oninput: (e) => setBlur(Number(e.target.value)),
  });
  const btns = PHOTO_STYLES.map(([id, label]) =>
    h('button', {
      type: 'button',
      class: id === style ? 'photo-btn active' : 'photo-btn',
      text: t(label),
      onclick: () => {
        style = id;
        viewer.photoStyle = id;
        preview.dataset.style = id;
        btns.forEach((x, k) => x.classList.toggle('active', PHOTO_STYLES[k][0] === id));
      },
    }),
  );

  const close = () => {
    setFov(baseFov);
    viewer.postfx.setDof(0);
    bar.remove();
    preview.remove();
    viewer._photoOpen = false;
    viewer.closePhotoMode = null;
    viewer.hud.root.classList.remove('photo-open');
    window.removeEventListener('keydown', onKey, true);
    activeBar = null;
  };
  const onKey = (e) => {
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    else if (e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); shootPhoto(viewer, style); }
  };

  const bar = h(
    'div',
    { class: 'photo-bar', role: 'toolbar', 'aria-label': t('Photo mode'), onclick: (e) => e.stopPropagation() },
    h('strong', { class: 'photo-title', text: t('Photo mode') }),
    h('div', { class: 'photo-styles' }, ...btns),
    h('label', { class: 'photo-fov' }, h('span', { text: t('FOV') }), fovRange, fovOut),
    h('label', { class: 'photo-fov' }, h('span', { text: t('Focus blur') }), blurRange, blurOut),
    h('div', { class: 'photo-actions' },
      h('button', { type: 'button', class: 'photo-btn photo-shoot', text: t('Take photo'), onclick: () => shootPhoto(viewer, style) }),
      h('button', { type: 'button', class: 'photo-btn', text: t('Close'), onclick: close }),
    ),
  );

  viewer._photoOpen = true;
  setBlur(35);
  viewer.closePhotoMode = close;
  viewer.hud.root.classList.add('photo-open');
  viewer.hud.root.append(preview, bar);
  window.addEventListener('keydown', onKey, true);
  activeBar = { close };
}
