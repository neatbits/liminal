// Oversikt over besøkte steder/biomer i Noclip og funne Surveyor-kassetter (lenke fra Noclip-siden, ui/run-dialogs.js).
// Oppdagede steder har en «Visit»-knapp som lar deg gjenbesøke stedet i en fri utforskningstur uten å røre hovedturen.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { getTheme } from '../core/themes.js';
import { NOCLIP_LEVELS } from '../gen/noclip-levels.js';
import { noclipName } from '../gen/noclip-names.js';
import { SURVEYOR_TAPES } from '../gen/surveyor-tapes.js';
import { CITY_ARCHIVE } from '../gen/city-archive.js';
import { PHOTO_FINDS } from '../gen/photo-finds.js';
import { cityArchiveDialog } from './archive-dialog.js';
import { openWalkmanDialog } from './walkman-dialog.js';
import { loadPhotoBoard, openPhotoBoardDialog } from '../view3d/photo-finds.js';
import { t } from '../core/i18n.js';

/** Alle unike temaer/steder i Noclip-reisen, i rekkefølgen de først dukker opp. */
export const NOCLIP_PLACES = [...new Set(NOCLIP_LEVELS.map((l) => l.theme))];

/** @param o { facts (loadRuns().facts), audio, onBack, onVisit(depth), closeLabel } */
export function placesDialog({ facts = {}, audio = null, onBack, onVisit = null, closeLabel = 'Back' }) {
  const visited = new Set((facts.seen ?? []).map((x) => x.split(':')[0]));
  const tapes = new Set(facts.tapes ?? []);
  const archiveIds = facts.cityArchive ?? [];
  const photoCount = Object.keys(loadPhotoBoard()).length;
  const placeCount = NOCLIP_PLACES.filter((id) => visited.has(id)).length;
  let visiting = false;
  let modal = null;

  const openSub = (fn) => {
    visiting = true;
    modal?.close();
    fn(() => placesDialog({ facts, audio, onBack, onVisit, closeLabel }));
  };

  const visit = (depth) => {
    visiting = true;
    modal?.close();
    onVisit?.(depth);
  };

  const placeRows = NOCLIP_PLACES.map((id) => {
    const got = visited.has(id);
    const label = getTheme(id)?.name ?? id;
    const first = NOCLIP_LEVELS.find((l) => l.theme === id)?.depth;
    const landmark = first ? noclipName(first) : null;
    const sub = got
      ? (landmark ? `${landmark} · ${t('Level {n}', { n: first })}` : t('First seen around level {n}', { n: first }))
      : t('Undiscovered place');
    return h('li', { class: got ? 'achievement got' : 'achievement' },
      h('span', { class: 'achievement-icon', 'aria-hidden': 'true', text: got ? '✓' : '?' }),
      h('span', { class: 'achievement-text' },
        h('b', { text: got ? label : '???' }),
        h('span', { text: sub })),
      got && onVisit && first
        ? h('button', { type: 'button', class: 'btn', style: 'margin-left:auto;flex:none', text: t('Visit'), onclick: () => visit(first) })
        : null);
  });

  const tapeRows = SURVEYOR_TAPES.map((tape) => {
    const got = tapes.has(tape.depth);
    return h('li', { class: got ? 'achievement got' : 'achievement' },
      h('span', { class: 'achievement-icon', 'aria-hidden': 'true', text: got ? '📼' : '·' }),
      h('span', { class: 'achievement-text' },
        h('b', { text: got ? `${tape.code} · ${tape.title}` : `${tape.code} · ${t('Unheard tape')}` }),
        h('span', { text: got ? tape.text : t('Hidden off the main path on level {n}', { n: tape.depth }) })),
      got
        ? h('button', {
          type: 'button', class: 'btn', style: 'margin-left:auto;flex:none', text: `▶ ${t('Play')}`,
          onclick: () => openSub((back) => openWalkmanDialog({ audio, foundDepths: facts.tapes ?? [], initialDepth: tape.depth, onClose: back, closeLabel: 'Back' })),
        })
        : null);
  });

  const body = h('div', { class: 'daily start-body' },
    h('p', { class: 'start-kicker', text: 'FIELD LOG · NOCLIP' }),
    h('h1', { class: 'start-title', text: t('Places & Surveyor tapes') }),
    h('p', { text: `${t('Places visited')}: ${placeCount}/${NOCLIP_PLACES.length} · ${t('Surveyor tapes')}: ${tapes.size}/${SURVEYOR_TAPES.length} · ${t('Municipal Archive')}: ${archiveIds.length}/${CITY_ARCHIVE.length}` }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.85rem' },
      h('button', { type: 'button', class: 'btn btn-accent', text: `🎧 ${t('Walkman')} (${tapes.size}/${SURVEYOR_TAPES.length})`, onclick: () => openSub((back) => openWalkmanDialog({ audio, foundDepths: facts.tapes ?? [], onClose: back, closeLabel: 'Back' })) }),
      h('button', { type: 'button', class: 'btn', text: `📐 ${t('Municipal Archive')} (${archiveIds.length}/${CITY_ARCHIVE.length})`, onclick: () => openSub((back) => cityArchiveDialog({ foundIds: archiveIds, onBack: back, closeLabel: 'Back' })) }),
      h('button', { type: 'button', class: 'btn', text: `📷 ${t('Photo Corkboard')} (${photoCount}/${PHOTO_FINDS.length})`, onclick: () => openSub((back) => openPhotoBoardDialog({ onClose: back })) })),
    h('div', { class: 'side-label', text: t('Surveyor tapes') }),
    h('ul', { class: 'achievement-list' }, tapeRows),
    h('div', { class: 'side-label', text: t('Places visited') }),
    h('ul', { class: 'achievement-list' }, placeRows));

  modal = openModal({
    title: t('Places & Surveyor tapes'),
    body,
    className: 'start-screen start-page',
    persistent: true,
    onClose: () => !visiting && onBack?.(),
    actions: [{ label: t(closeLabel), primary: true }],
  });
}
