// Startmenyen i programmet (Electron, desktop/): vises ved oppstart i stedet for «New room», og når
// man trykker på logoen. På nettsiden er forsiden startmenyen. Play er Noclip (hovedspillet), så Pool Day, de andre
// modusene og det å lage rom på egne sider, foran et Level 0 i 3D (app/menu-backdrop.js). Esc går en side tilbake og lukker til slutt.
import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { newRoom, openExamples, openMine, playGame, playRun, playPoolDay } from './actions.js';
import { openSettings } from './view-settings.js';
import { bindMenuBackdrop } from './menu-backdrop.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { loadRuns, saveSettings } from '../core/storage.js';
import { achievementsDialog } from '../ui/achievements-dialog.js';
import { helpDialog } from '../ui/dialogs.js';
import { applyAppLanguage } from '../ui/translate-dom.js';
import { LANGUAGES, getLanguage, setLanguage, t } from '../core/i18n.js';

const BACK = '← Back';

/** Kjører i programmet? (desktop/preload.cjs) */
export const desktop = () => typeof window !== 'undefined' && !!window.liminalDesktop;

/**
 * Sidene: { label, sub, to (en annen side) | run }. Play er hovedspillet (Noclip: butikken, brevene og slutten); Pool Day står
 * ved siden av, og de andre modusene er samlet under More ways to play.
 */
function pages(app) {
  const home = { back: () => startMenu(app) }; // Back, Esc og Exit kommer hit igjen
  const more = { back: () => startMenu(app, 'more') };
  const earned = loadRuns().achievements ?? {};
  const got = ACHIEVEMENTS.filter((a) => earned[a.id]).length;
  return {
    main: [
      { label: t('Play'), sub: t('An ordinary store. A wall in the back that isn’t'), run: () => playRun(app, 'noclip', home) },
      { label: t('Pool Day'), sub: t('A warm pool hall in the mountains. Snow outside. Nobody else'), run: () => playPoolDay(app, home) },
      { label: t('More ways to play'), sub: t('Tape hunt, The Descent, Spot the wrong, Lights out, Night Shift'), to: 'more' },
      { label: t('Create'), sub: t('Build your own – continue “{name}”, or draw something new', { name: app.level.name }), to: 'create' },
      { label: t('Achievements'), sub: t('{got} of {total} unlocked – Noclip and Pool Day', { got, total: ACHIEVEMENTS.length }), run: () => achievementsDialog({ earned: loadRuns().achievements ?? {}, onBack: home.back }) },
      { label: t('Settings'), sub: t('Graphics, controls, sound, language'), run: () => openSettings(app, home) },
      { label: t('About & credits'), sub: t('Who made what'), run: () => (location.href = '../about/') },
      { label: t('Quit'), sub: t('The lights stay on without you'), run: () => window.liminalDesktop.quit() },
    ],
    more: [
      { label: t('Tape hunt'), sub: t('Endless levels – find every tape to open the door'), run: () => playGame(app, 'tapes', more) },
      { label: t('The Descent'), sub: t('One life, one battery, ever deeper'), run: () => playRun(app, 'descent', more) },
      { label: t('Spot the wrong'), sub: t('The same corridor. Is anything different?'), run: () => playRun(app, 'spot', more) },
      { label: t('Lights out'), sub: t('The power is gone – find the fuse boxes'), run: () => playGame(app, 'lights', more) },
      { label: t('Night Shift'), sub: t('Watch the cameras. Keep it away from the door'), run: () => playRun(app, 'shift', more) },
      { label: t(BACK), to: 'main' },
    ],
    // Første gang man går inn i editoren herfra, tilbys opplæringen (ui/tutorial.js).
    create: [
      { label: t('Continue'), sub: `“${app.level.name}”`, run: () => app.tutorial.offer() },
      { label: t('Tutorial'), sub: t('Build your first room, step by step – about three minutes'), run: () => app.tutorial.start() },
      { label: t('New room …'), sub: t('Draw your own'), run: () => (newRoom(app), app.tutorial.offer()) },
      { label: t('Examples …'), sub: t('Pools, malls, endless corridors'), run: () => (openExamples(app), app.tutorial.offer()) },
      { label: t('My rooms …'), sub: t('Saved on this computer'), run: () => (openMine(app), app.tutorial.offer()) },
      { label: t(BACK), to: 'main' },
    ],
  };
}

export function startMenu(app, first = 'main') {
  const all = pages(app);
  const hint = h('p', { class: 'start-hint', 'aria-live': 'polite' });
  const nav = h('nav', { class: 'start-items', 'aria-label': 'Main menu' });
  let page = first;
  let modal;

  const show = (id, focus = null) => {
    page = id;
    app.menuBackdrop?.setPage(id);
    nav.replaceChildren(...all[id].map((entry, i) => {
      const button = h(
        'button',
        {
          type: 'button',
          class: 'start-item',
          // Mus og tastatur har samme markør: det man peker på, er det som er valgt.
          onmouseenter: (e) => e.currentTarget.focus(),
          onfocus: () => (hint.textContent = entry.sub ?? ''),
          // Hvert valg lukker menyen først, så neste dialog gir fokus tilbake til siden og ikke til menyen.
          onclick: () => (entry.to ? show(entry.to, id === 'main' ? null : labelOf(id)) : (modal.close(), entry.run())),
        },
        h('span', { class: 'start-label', text: entry.label }),
      );
      button.style.setProperty('--i', i);
      return button;
    }));
    const items = [...nav.children];
    (items.find((b) => b.textContent === focus) ?? items[0]).focus();
  };
  const labelOf = (id) => all.main.find((e) => e.to === id)?.label;
  const back = () => page !== 'main' && (show('main', labelOf(page)), true);

  nav.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'ArrowLeft') back();
    if (!step) return;
    e.preventDefault();
    const items = [...nav.children];
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  });

  const pickLang = (code) => {
    app.settings.language = code;
    setLanguage(code);
    saveSettings(app.settings);
    applyAppLanguage();
    app.rebuildMenus?.();
    app.viewer.hud.refreshLanguage?.(app.settings);
    modal.close();
    startMenu(app, page);
  };
  const langBar = h(
    'div',
    { class: 'start-util', 'aria-label': t('Language') },
    ...LANGUAGES.map(([code, label]) =>
      h('button', {
        type: 'button',
        class: `start-util-btn${getLanguage() === code ? ' active' : ''}`,
        title: label,
        text: code === 'pt-BR' ? 'PT' : code.toUpperCase(),
        onclick: () => pickLang(code),
      }),
    ),
    h('span', { class: 'start-util-sep', text: '·' }),
    h('button', {
      type: 'button',
      class: 'start-util-btn',
      text: t('Controls'),
      onclick: () => { modal.close(); helpDialog({ onBack: () => startMenu(app, page), startPage: true }); },
    }),
  );

  const body = h(
    'div',
    { class: 'start-body' },
    h('p', { class: 'start-kicker' }, h('span', { class: 'start-rec', text: '●' }), ' REC 03:14 AM'),
    h('h1', { class: 'start-title', text: 'Liminal Simulator' }),
    nav,
    hint,
    langBar,
  );
  app.menuBackdrop?.showNow?.();
  modal = openModal({ title: t('Main menu'), body, className: 'start-screen start-home', persistent: true, onEscape: back });
  show(first);
  return modal;
}

/** Logoen øverst åpner startmenyen i programmet (på nettsiden: forsiden). */
export function bindStartMenu(app) {
  app.menuBackdrop = bindMenuBackdrop(app);
  const brand = document.querySelector('header .brand');
  if (!brand) return;
  brand.title = 'Main menu';
  brand.addEventListener('click', (e) => {
    e.preventDefault();
    startMenu(app);
  });
}
