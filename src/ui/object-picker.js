// Objektvelgeren i sidepanelet (objektverktøyet): søkefelt, nylig brukte, grupper med ikon, og en
// linje om den valgte gjenstanden (størrelse og hva den kan).
import { OBJECTS } from '../core/objects.js';
import { h } from './dom.js';
import { OBJECT_ICONS, objectGroups, objectInfo } from './object-info.js';
import { t } from '../core/i18n.js';

const RECENT_KEY = 'liminal.recent-objects';
const MAX_RECENT = 6;

function loadRecents() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((id) => OBJECTS[id]).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

export function objectPicker(pick) {
  const items = new Map();
  let recents = loadRecents();
  let selectedId = null;

  const recentList = h('div', { class: 'object-recent-grid' });
  const recentWrap = h('div', { class: 'object-recents', hidden: true }, h('p', { class: 'tool-group-label', text: t('Recent') }), recentList);

  const renderRecents = () => {
    recentWrap.hidden = recents.length === 0;
    recentList.replaceChildren(
      ...recents.map((id) =>
        h(
          'button',
          { type: 'button', class: id === selectedId ? 'object-chip active' : 'object-chip', title: OBJECTS[id].label, onclick: () => pick(id) },
          h('span', { class: 'object-icon', text: OBJECT_ICONS[id] ?? '📦' }),
          h('span', { class: 'object-label', text: OBJECTS[id].label }),
        ),
      ),
    );
  };

  const groups = objectGroups().map(([label, ids]) => {
    const translatedGroup = t(label);
    const buttons = ids.map((id) => {
      const b = h(
        'button',
        { type: 'button', class: 'object-item', title: OBJECTS[id].label, onclick: () => pick(id) },
        h('span', { class: 'object-icon', text: OBJECT_ICONS[id] ?? '📦' }),
        h('span', { class: 'object-label', text: OBJECTS[id].label }),
      );
      items.set(id, { button: b, text: `${OBJECTS[id].label} ${id} ${label} ${translatedGroup}`.toLowerCase() });
      return b;
    });
    const el = h('div', { class: 'object-group' }, h('p', { class: 'tool-group-label', text: translatedGroup }), h('div', { class: 'object-grid' }, buttons));
    return { el, ids };
  });
  const empty = h('p', { class: 'side-hint', text: t('No objects match.'), hidden: true });
  const info = h('p', { class: 'object-info' });

  // Søk: viser gjenstandene der navnet (eller gruppen) inneholder alle ordene.
  const search = h('input', {
    class: 'field object-search',
    type: 'search',
    placeholder: t('Search objects …'),
    oninput: () => {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      recentWrap.hidden = words.length > 0 || recents.length === 0;
      let shown = 0;
      for (const g of groups) {
        let any = false;
        for (const id of g.ids) {
          const { button, text } = items.get(id);
          button.hidden = !words.every((w) => text.includes(w));
          any ||= !button.hidden;
        }
        g.el.hidden = !any;
        shown += any ? 1 : 0;
      }
      empty.hidden = shown > 0;
    },
  });

  renderRecents();
  const row = h('div', { class: 'object-picker', hidden: true }, search, recentWrap, h('div', { class: 'object-list' }, ...groups.map((g) => g.el), empty), info);
  return {
    row,
    select(id) {
      selectedId = id;
      for (const [key, { button }] of items) button.classList.toggle('active', key === id);
      renderRecents();
      info.textContent = OBJECTS[id] ? `${OBJECTS[id].label}: ${objectInfo(id)}` : '';
    },
    remember(id) {
      if (!OBJECTS[id]) return;
      recents = [id, ...recents.filter((r) => r !== id)].slice(0, MAX_RECENT);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(recents)); } catch { /* ignore */ }
      renderRecents();
    },
  };
}
