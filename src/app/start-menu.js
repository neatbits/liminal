// Startmenyen i programmet (Electron, desktop/): vises ved oppstart i stedet for «New room», og når
// man trykker på logoen. På nettsiden er forsiden startmenyen. Play er Noclip (hovedspillet), så Pool Day, de andre
// modusene og det å lage rom på egne sider, foran et Level 0 i 3D (app/menu-backdrop.js). Esc går en side tilbake og lukker til slutt.
import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { newRoom, openExamples, openMine, playGame, playRun, playPoolDay, playArchive } from './actions.js';
import { openSettings } from './view-settings.js';
import { bindMenuBackdrop } from './menu-backdrop.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { CITY_ARCHIVE } from '../gen/city-archive.js';
import { loadRuns, saveRuns, saveSettings } from '../core/storage.js';
import { toast } from '../ui/toast.js';
import { achievementsDialog } from '../ui/achievements-dialog.js';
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
  const archGot = (loadRuns().facts?.cityArchive ?? []).length;
  return {
    main: [
      { label: t('Play'), sub: t('An ordinary store. A wall in the back that isn’t'), run: () => playRun(app, 'noclip', home) },
      { label: t('Pool Day'), sub: t('A warm pool hall in the mountains. Snow outside. Nobody else'), run: () => playPoolDay(app, home) },
      {
        label: t('City Archive'),
        locked: archGot === 0,
        sub: archGot === 0
          ? t('Locked — find the first municipal record in Noclip to open the archive')
          : t('{got} of {total} municipal records recovered · Sector 0', { got: archGot, total: CITY_ARCHIVE.length }),
        run: () => playArchive(app, home),
      },
      { label: t('More ways to play'), sub: t('Night Shift, Spot the wrong, The Descent, Endless'), to: 'more' },
      { label: t('Create'), sub: t('Build your own – continue “{name}”, or draw something new', { name: app.level.name }), to: 'create' },
      { label: t('Achievements'), sub: t('{got} of {total} unlocked', { got, total: ACHIEVEMENTS.length }), run: () => achievementsDialog({ earned: loadRuns().achievements ?? {}, onBack: home.back }) },
      { label: t('Settings'), sub: t('Graphics, controls, sound, language'), run: () => openSettings(app, home) },
      { label: t('About & credits'), sub: t('Who made what'), run: () => (location.href = '../about/') },
      { label: t('Quit'), sub: t('The lights stay on without you'), run: () => window.liminalDesktop.quit() },
    ],
    more: [
      { label: t('Night Shift'), sub: t('Watch the cameras. Keep it away from the door'), run: () => playRun(app, 'shift', more) },
      { label: t('Spot the wrong'), sub: t('The same corridor. Is anything different?'), run: () => playRun(app, 'spot', more) },
      { label: t('The Descent'), sub: t('One life, one battery, ever deeper'), run: () => playRun(app, 'descent', more) },
      { label: t('Endless'), sub: t('Random levels – hunt tapes, restore power, or just walk'), run: () => playGame(app, 'tapes', more) },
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
          class: `start-item${entry.locked ? ' is-locked' : ''}`,
          ...(entry.locked ? { 'aria-disabled': 'true', title: entry.sub } : {}),
          // Mus og tastatur har samme markør: det man peker på, er det som er valgt.
          onmouseenter: (e) => e.currentTarget.focus(),
          onfocus: () => (hint.textContent = entry.sub ?? ''),
          // Låst City Archive åpner ikke før spilleren finner første del i Noclip (viser bare hintet).
          onclick: () => {
            if (entry.locked) { hint.textContent = entry.sub ?? ''; return; }
            if (entry.to) show(entry.to, id === 'main' ? null : labelOf(id));
            else { modal.close(); entry.run(); }
          },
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
    if (app.refreshLanguage) app.refreshLanguage();
    else { applyAppLanguage(); app.rebuildMenus?.(); app.viewer.hud.refreshLanguage?.(app.settings); }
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
  // Testsnarvei i hovedmenyen (Ctrl+Shift+A): veksler City Archive mellom 0 (låst), 1, 6 og 12/12!
  const onMenuKey = (e) => {
    if (!(e.ctrlKey && e.shiftKey && e.code === 'KeyA')) return;
    e.preventDefault();
    const cur = (loadRuns().facts?.cityArchive ?? []).length;
    const next = [0, 1, 6, 12].find((n) => n > cur) ?? 0;
    const runs = loadRuns();
    saveRuns({ ...runs, facts: { ...(runs.facts ?? {}), cityArchive: CITY_ARCHIVE.slice(0, next).map((r) => r.id) } });
    toast(next === 0 ? 'Test: City Archive locked (0/12)' : `Test: City Archive unlocked (${next}/12)`, { ms: 2600 });
    window.removeEventListener('keydown', onMenuKey);
    modal.close();
    startMenu(app, page);
  };
  window.addEventListener('keydown', onMenuKey);

  app.menuBackdrop?.showNow?.();
  modal = openModal({
    title: t('Main menu'), body, className: 'start-screen start-home', persistent: true, onEscape: back,
    onClose: () => window.removeEventListener('keydown', onMenuKey),
  });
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
