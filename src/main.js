// Oppstart: laster stilark, lager appen og åpner riktig rom
// (delt lenke → eksempel fra forsiden (#example=…) → utkast fra forrige økt → «Level 0»).
// #play (Game mode fra forsiden): rommet fra forrige økt bak, og stemningsvalget før Level 1.
// I programmet (Electron) åpner vanlig oppstart startmenyen i stedet for «New room».
import './styles/base.css';
import '@fontsource/vt323/latin-400.css'; // VHS-fonten pakkes med (OFL), ingen henting fra Google
import '@fontsource/vt323/latin-ext-400.css'; // spesialtegn for tysk, fransk, spansk og portugisisk
import './styles/layout.css';
import './styles/sidebar.css';
import './styles/tools.css';
import './styles/panes.css';
import './styles/hud.css';
import './styles/hud-fx.css';
import './styles/binoculars.css';
import './styles/hud-letter.css';
import './styles/hud-battery.css';
import './styles/shift.css';
import './styles/letters-reader.css';
import './styles/hud-pause.css';
import './styles/warning.css';
import './styles/overlays.css';
import './styles/start-screen.css';
import './styles/start-menu.css';
import './styles/settings.css';
import './styles/tutorial.css';
import './styles/limen.css';
import './styles/limen-manual.css';
import './styles/archive.css';
import { decodeLevel } from './core/serialize.js';
import { loadDraft, loadRuns, saveRuns, loadSettings, migrateLegacyStorage } from './core/storage.js';
import { CITY_ARCHIVE } from './gen/city-archive.js';
import { setLanguage } from './core/i18n.js';
import { applyAppLanguage } from './ui/translate-dom.js';
import { presetById } from './gen/index.js';
import { App } from './app/app.js';
import { phoneLayout } from './core/phone.js';
import { toast } from './ui/toast.js';
import { newRoom, playGame, playRun, playPoolDay, playArchive } from './app/actions.js';
import { desktop, startMenu, bindStartMenu } from './app/start-menu.js';
import { bindFeedback } from './ui/feedback.js';
import { photosensitivityWarning } from './ui/photosensitivity.js';
import { startGamepad } from './view3d/gamepad-loop.js';

// #room=… (nå) og #rom=… (lenker fra første, norske versjon).
const SHARE_HASH = /^#(?:room|rom)=(.+)$/;

async function levelFromHash() {
  const m = SHARE_HASH.exec(location.hash);
  if (!m) return null;
  try {
    return await decodeLevel(m[1]);
  } catch (e) {
    toast(e.message, { error: true, ms: 5000 });
    return null;
  } finally {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

/** #example=pools osv. – lenkene fra forsiden. */
function presetFromHash() {
  const m = /^#example=([\w-]+)$/.exec(location.hash);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  return presetById(m[1])?.make() ?? null;
}

/** Spillkortene på forsiden: #play (Game mode), #lights (Lights out) og de andre modusene. Ellers false (#daily, Daily level, er tatt ut: vanlig oppstart). */
function gameFromHash() {
  const game = { '#play': 'play', '#lights': 'lights', '#spot': 'spot', '#descent': 'descent', '#noclip': 'noclip', '#shift': 'shift', '#poolday': 'poolday', '#archive': 'archive' }[location.hash] ?? false;
  if (game) history.replaceState(null, '', location.pathname + location.search);
  return game;
}

/** For testing: #noclip=57 starter Noclip på nivå 57 (1–100) som en testtur som ikke lagrer noe (view3d/noclip.js). Ellers null. */
function noclipJump() {
  const m = /^#noclip=(\d{1,3})$/.exec(location.hash);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  return Math.max(1, Math.min(100, Number(m[1])));
}

async function start() {
  if (desktop()) {
    window.addEventListener('error', (e) => window.liminalDesktop?.logError?.(e.error?.stack ?? `${e.message} @ ${e.filename}:${e.lineno}`));
    window.addEventListener('unhandledrejection', (e) => window.liminalDesktop?.logError?.(e.reason?.stack ?? String(e.reason)));
  }
  migrateLegacyStorage();
  setLanguage(loadSettings().language);
  applyAppLanguage();
  const jump = noclipJump();
  const game = jump ? 'noclip' : gameFromHash();
  const shared = await levelFromHash();
  const preset = shared ? null : presetFromHash();
  const phone = !desktop() && phoneLayout({ coarse: matchMedia('(pointer: coarse)').matches,
    width: document.documentElement.clientWidth, height: innerHeight });
  const app = phone
    ? await Promise.all([import('./app/mobile-player.js'), import('./styles/mobile-player.css')])
      .then(([{ MobilePlayer }]) => new MobilePlayer({ initial: shared ?? preset ?? loadDraft(), game }))
    : new App();
  window.liminal = app; // nyttig for feilsøking i konsollen
  // Testbrytere for Byens arkiv: sett 0 (låst), 1, 6, 12 eller en egen liste ID-er.
  app.setCityArchive = (n = 12) => {
    const ids = Array.isArray(n) ? n : CITY_ARCHIVE.slice(0, Math.max(0, Math.min(CITY_ARCHIVE.length, Number(n) || 0))).map((r) => r.id);
    const runs = loadRuns();
    saveRuns({ ...runs, facts: { ...(runs.facts ?? {}), cityArchive: ids } });
    toast(ids.length ? `City Archive set to ${ids.length}/${CITY_ARCHIVE.length}` : 'City Archive reset to 0/12 (locked)', { ms: 4000 });
    return ids.length;
  };
  app.unlockCityArchive = () => app.setCityArchive(CITY_ARCHIVE.length);
  startGamepad(() => app.viewer);
  bindFeedback({ endpoint: '../api/feedback.php', page: 'simulator' });
  if(phone)return;
  const draft = shared || preset ? null : loadDraft();
  app.setLevel(shared ?? preset ?? draft ?? presetById('level0').make());
  if (shared) toast(`Shared room: “${shared.name}”. Press “Walk the room” to explore.`, { ms: 5000 });
  if (desktop()) bindStartMenu(app); // programmet: logoen åpner startmenyen
  if (game === 'poolday') playPoolDay(app);
  else if (game === 'archive') playArchive(app);
  else if (game === 'spot' || game === 'descent' || game === 'noclip' || game === 'shift') playRun(app, game, { jump });
  else if (game) playGame(app, game === 'lights' ? 'lights' : 'tapes');
  // Programmet: advarselen om blinkende lys ved hver oppstart (ui/photosensitivity.js), så hovedmenyen.
  else if (!shared && !preset) desktop() ? photosensitivityWarning({ startup: true, onClose: () => startMenu(app) }) : newRoom(app, { startup: true, draft: !!draft });
}

start();
