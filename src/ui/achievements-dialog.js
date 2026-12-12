// Prestasjonene (core/achievements.js) som en side fra Noclip-siden: tjente med dato, de andre med hva som skal til – og de
// hemmelige skjult til de er tjent, så de ikke avslører historien.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { t } from '../core/i18n.js';

/** @param o { earned ({ id: dato }, loadRuns().achievements), onBack (tilbake til Noclip-siden) } */
export function achievementsDialog({ earned = {}, onBack }) {
  const count = ACHIEVEMENTS.filter((a) => earned[a.id]).length;
  const rows = ACHIEVEMENTS.map((a) => {
    const got = earned[a.id];
    const hidden = a.secret && !got;
    return h('li', { class: got ? 'achievement got' : 'achievement' },
      h('span', { class: 'achievement-icon', 'aria-hidden': 'true', text: got ? '🏆' : hidden ? '?' : '·' }),
      h('span', { class: 'achievement-text' },
        h('b', { text: hidden ? t('Hidden') : t(a.label) }),
        h('span', { text: hidden ? t('Keep reading.') : got ? `${t(a.hint)} · ${got}` : t(a.hint) })));
  });
  const body = h('div', { class: 'daily start-body' },
    h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }),
    h('h1', { class: 'start-title', text: t('Achievements') }),
    h('p', { text: t('{got} of {total}', { got: count, total: ACHIEVEMENTS.length }) }),
    h('ul', { class: 'achievement-list' }, rows));
  openModal({ title: t('Achievements'), body, className: 'start-screen start-page', persistent: true, onClose: () => onBack?.(), actions: [{ label: t('Back'), primary: true }] });
}
