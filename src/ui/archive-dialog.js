// Arkiv-modaler for Byens arkiv («Meridian Prototype IV · Sector 0»): viser enten ett funnet dokument
// (blåkopi, messingplakett eller kikkert-logg) eller hele 12-delsoversikten fra pausemenyen / Field log.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { CITY_ARCHIVE } from '../gen/city-archive.js';
import { t } from '../core/i18n.js';

const KIND_LABEL = {
  plaque: 'MUNICIPAL PLAQUE',
  blueprint: 'ARCHITECTURAL BLUEPRINT',
  terminal: 'MERIDIAN OS TERMINAL LOG',
  beacon: 'OPTICAL BEACON TELEMETRY',
};

/** Viser ett enkelt by-dokument i skreddersydd blåkopi-/plakett-stil. */
export function openArchiveEntry(rec, { foundCount = 1, total = CITY_ARCHIVE.length, onClose } = {}) {
  const cls = `archive-sheet archive-${rec.kind}`;
  const body = h('div', { class: cls },
    h('div', { class: 'archive-meta' },
      h('span', { class: 'archive-code', text: `${rec.code} · ${t(KIND_LABEL[rec.kind] ?? 'RECORD')}` }),
      h('span', { class: 'archive-date', text: rec.date })),
    h('h2', { class: 'archive-title', text: rec.title }),
    h('div', { class: 'archive-sector', text: `${rec.sector} · ${t('Level {n}', { n: rec.depth })}` }),
    h('p', { class: 'archive-body', text: rec.body }),
    h('p', { class: 'archive-note', text: rec.note }),
    h('div', { class: 'archive-foot', text: `${t('MERIDIAN ARCHIVE · {got} / {total} RECOVERED', { got: foundCount, total })}${foundCount >= total ? ` · ${t('UV FILTER UNLOCKED (U)')}` : ''}` }));

  return openModal({
    title: `${rec.code} · ${rec.title}`,
    body,
    className: 'archive-modal',
    onClose,
    actions: [{ label: t('Close'), primary: true }],
  });
}

/** Viser hele 12-delsoversikten over Byens arkiv; funne dokumenter kan åpnes og leses på nytt. */
export function cityArchiveDialog({ foundIds = [], onBack, closeLabel = 'Close' } = {}) {
  const have = new Set(foundIds);
  const done = have.size >= CITY_ARCHIVE.length;
  let reopen = false;
  let modal = null;

  const rows = CITY_ARCHIVE.map((rec) => {
    const got = have.has(rec.id);
    const icon = rec.kind === 'beacon' ? '📡' : rec.kind === 'terminal' ? '🖥' : rec.kind === 'blueprint' ? '📐' : '🏛';
    return h('li', { class: got ? 'achievement got' : 'achievement' },
      h('span', { class: 'achievement-icon', 'aria-hidden': 'true', text: got ? icon : '·' }),
      h('span', { class: 'achievement-text' },
        h('b', { text: got ? `${rec.code} · ${rec.title}` : `${rec.code} · ${t('Unrecovered')} (${t(KIND_LABEL[rec.kind]).toLowerCase()})` }),
        h('span', { text: got ? `${rec.sector} (${rec.date})` : `Sector 0 · ${t('Level {n}', { n: rec.depth })}` })),
      got
        ? h('button', {
            type: 'button', class: 'btn', style: 'margin-left:auto;flex:none', text: t('Read'),
            onclick: () => {
              reopen = true;
              modal?.close();
              openArchiveEntry(rec, { foundCount: have.size, total: CITY_ARCHIVE.length, onClose: () => cityArchiveDialog({ foundIds, onBack, closeLabel }) });
            },
          })
        : null);
  });

  const body = h('div', { class: 'daily start-body' },
    h('p', { class: 'start-kicker', text: 'SECTOR 0 · MERIDIAN PROTOTYPE IV' }),
    h('h1', { class: 'start-title', text: t('The Municipal Archive') }),
    h('p', { text: done
      ? t('Recovered: {got} / {total}. UV Architect Filter unlocked — press U in walk mode to reveal hidden Architect markings.', { got: have.size, total: CITY_ARCHIVE.length })
      : t('Recovered: {got} / {total}. Recover all 12 records across the concrete city levels (municipal plaques, rolled blueprints, and CRT terminals) to unlock the UV Architect Filter.', { got: have.size, total: CITY_ARCHIVE.length }) }),
    h('ul', { class: 'achievement-list' }, rows));

  modal = openModal({
    title: t('The Municipal Archive'),
    body,
    className: 'start-screen start-page',
    persistent: true,
    onClose: () => !reopen && onBack?.(),
    actions: [{ label: t(closeLabel), primary: true }],
  });
  return modal;
}
