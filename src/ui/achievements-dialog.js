// Prestasjonene (core/achievements.js) som en side fra Noclip-siden: tjente med dato, de andre med hva som skal til – og de
// hemmelige skjult til de er tjent, så de ikke avslører historien.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { ACHIEVEMENTS } from '../core/achievements.js';

/** @param o { earned ({ id: dato }, loadRuns().achievements), onBack (tilbake til Noclip-siden) } */
export function achievementsDialog({ earned = {}, onBack }) {
  const count = ACHIEVEMENTS.filter((a) => earned[a.id]).length;
  const rows = ACHIEVEMENTS.map((a) => {
    const got = earned[a.id];
    const hidden = a.secret && !got;
    return h('li', { class: got ? 'achievement got' : 'achievement' },
      h('span', { class: 'achievement-icon', 'aria-hidden': 'true', text: got ? '🏆' : hidden ? '?' : '·' }),
      h('span', { class: 'achievement-text' },
        h('b', { text: hidden ? 'Hidden' : a.label }),
        h('span', { text: hidden ? 'Keep reading.' : got ? `${a.hint} · ${got}` : a.hint })));
  });
  const body = h('div', { class: 'daily start-body' },
    h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }),
    h('h1', { class: 'start-title', text: 'Achievements' }),
    h('p', { text: `${count} of ${ACHIEVEMENTS.length}` }),
    h('ul', { class: 'achievement-list' }, rows));
  openModal({ title: 'Achievements', body, className: 'start-screen start-page', persistent: true, onClose: () => onBack?.(), actions: [{ label: 'Back', primary: true }] });
}
