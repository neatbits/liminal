// Lagring og visning av feltfotografier tatt i Noclip (gen/photo-finds.js):
// når spilleren tar bilde (P / Fotomodus) på et av de 8 motivene, lagres et lite polaroidbilde
// som henges fysisk opp på korktavlen inne i Home & Home (world/store-photoboard.js).
import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { PHOTO_FINDS, matchPhotoFind } from '../gen/photo-finds.js';
import { store } from '../core/store-backend.js';
import { noteAchievements } from './achievements.js';
import { t } from '../core/i18n.js';

const KEY = 'liminal.photoboard.v1';

export function loadPhotoBoard() {
  try {
    const raw = store()?.getItem(KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}

export function savePhotoBoard(board) {
  try { store()?.setItem(KEY, JSON.stringify(board)); return true; } catch { return false; }
}

/** Tar et 480×320 JPEG-utsnitt fra aktivt WebGL-lerret for korktavlen. */
function smallThumb(viewer) {
  try {
    viewer.postfx.render(viewer.time ?? 0);
    const src = viewer.renderer.domElement;
    const [W, H] = [480, 320];
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const g = c.getContext('2d');
    const s = Math.max(W / src.width, H / src.height);
    const [sw, sh] = [W / s, H / s];
    g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, W, H);
    return c.toDataURL('image/jpeg', 0.8);
  } catch { return null; }
}

/** Kalles automatisk når spilleren tar et bilde i gåmodus: sjekker om det matcher et av de 8 feltmotivene. */
export function recordPhotoFind(viewer) {
  const noclip = viewer?.explorer?.noclip;
  if (!noclip?.active || noclip.run?.test) return null;
  const depth = noclip.zones.active ? (noclip.zones.c ?? 0) + 1 : 0;
  const theme = viewer.walk.level?.theme ?? '';
  const board = loadPhotoBoard();
  const find = matchPhotoFind({ depth, theme }, new Set(Object.keys(board)));
  if (!find) return null;
  const dataUrl = smallThumb(viewer);
  if (!dataUrl) return null;
  const isNew = !board[find.id];
  board[find.id] = { dataUrl, title: find.title, subtitle: find.subtitle, depth, date: new Date().toISOString().slice(0, 10) };
  savePhotoBoard(board);
  noteAchievements(viewer, { photoFind: find.id }, noclip._live());
  viewer.world?.photoBoard?.refresh?.();
  const count = Object.keys(board).length;
  viewer.hud.flash(
    isNew ? `📷 Pinned to the Home & Home corkboard: ${find.title} (${count}/${PHOTO_FINDS.length})` : `📷 Updated corkboard photo: ${find.title}`,
    4800,
  );
  return find;
}

/** Åpner en stor, oversiktlig visning av hele polaroid-korktavlen i Home & Home (trykk E ved tavlen). */
export function openPhotoBoardDialog({ onClose } = {}) {
  const board = loadPhotoBoard();
  const count = Object.keys(board).length;
  const lightbox = h('div', { class: 'photoboard-lightbox', onclick: () => lightbox.classList.remove('open') });
  const showLarge = (f, shot) => {
    lightbox.replaceChildren(
      h('div', { class: 'photoboard-zoom', onclick: (e) => e.stopPropagation() },
        h('img', { class: 'photoboard-zoom-img', src: shot.dataUrl, alt: f.title }),
        h('div', { class: 'photoboard-zoom-meta' },
          h('strong', { text: f.title }),
          h('span', { text: `${f.subtitle}${shot.date ? ` · ${shot.date}` : ''}` })),
        h('button', { type: 'button', class: 'btn photoboard-zoom-close', text: t('Close'), onclick: () => lightbox.classList.remove('open') })));
    lightbox.classList.add('open');
  };
  const cards = PHOTO_FINDS.map((f, idx) => {
    const shot = board[f.id];
    const tilt = ((idx % 4) - 1.5) * 0.75;
    if (shot?.dataUrl) {
      return h('button', {
        type: 'button',
        class: 'photoboard-card',
        style: `--tilt:${tilt.toFixed(2)}deg`,
        onclick: () => showLarge(f, shot),
      },
        h('img', { class: 'photoboard-img', src: shot.dataUrl, alt: f.title }),
        h('div', { class: 'photoboard-title', text: f.title }),
        h('div', { class: 'photoboard-sub', text: `${f.subtitle}${shot.date ? ` · ${shot.date}` : ''}` }));
    }
    return h('div', { class: 'photoboard-card missing' },
      h('div', { class: 'photoboard-slot', text: `#${idx + 1}` }),
      h('div', { class: 'photoboard-title', text: `??? · ${f.title}` }),
      h('div', { class: 'photoboard-sub', text: f.hint }));
  });
  const body = h('div', { class: 'photoboard-wrap' },
    h('div', { class: 'photoboard-head' },
      h('div', {},
        h('p', { class: 'start-kicker', text: 'HOME & HOME · FIELD PHOTOGRAPHY' }),
        h('h3', { class: 'photoboard-heading', text: t('Corkboard ({got} / {total})', { got: count, total: PHOTO_FINDS.length }) })),
      h('p', { class: 'photoboard-lead', text: t('Take photos (P or Photo Mode) at key places in Noclip to pin Polaroids to this board.') })),
    h('div', { class: 'photoboard-surface' }, h('div', { class: 'photoboard-grid' }, ...cards)),
    lightbox);

  return openModal({
    title: t('Home & Home Corkboard'),
    body,
    className: 'archive-modal photoboard-modal',
    onClose,
    actions: [{ label: t('Close'), primary: true }],
  });
}
