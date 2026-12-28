// Sidene før og etter Spot the wrong og The Descent, i samme stil som de andre spillsidene (ui/game-dialog.js).
import { h } from './dom.js';
import { startPage, moodCards, sizeCards } from './game-dialog.js';
import { formatTime } from '../core/format-time.js';
import { SPOT } from '../gen/spot.js';
import { noclipResume, NOCLIP_MOOD_CHOICES, NOCLIP_DEFAULT_MOOD } from '../gen/noclip.js';
import { LAST_LEVEL } from '../gen/noclip-levels.js';
import { openModal } from './modal.js';
import { pickedLetters } from '../gen/letters.js';
import { lettersDialog } from './letters-dialog.js';
import { endingText } from '../gen/noclip-ending.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { achievementsDialog } from './achievements-dialog.js';
import { placesDialog, NOCLIP_PLACES } from './places-dialog.js';
import { loadRuns } from '../core/storage.js';
import { t } from '../core/i18n.js';

const page = (title, ...rest) => h('div', { class: 'daily start-body' },
  h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }), h('h1', { class: 'start-title', text: t(title) }), ...rest);

// Stemningene i Noclip er et tak: turen begynner vanlig ved butikken og blir verre innover, men ikke verre enn valget
// (gen/noclip.js: NOCLIP_MOODS, noclipChanges, noclipBlackouts). Tekstene sier hva stemningen legger til – nivåene har sitt eget
// (døende lys, mørke rom, den høye ved brevene), uansett valg.
const NOCLIP_HINTS = {
  normal: 'Nothing added: no blackouts, no dark wings, the rooms stay as they are. Just the levels, and the letters.',
  liminal: 'From level 6 the rooms are subtly wrong, and further in some corners go dark – but the power never fails.',
  abandoned: 'As Liminal, and from level 13 many lights are dead. From level 21 the power goes out now and then.',
  uncanny: 'As Abandoned, and from level 21 the rooms go properly wrong, the power fails often, and something dark shows itself far away. It never comes for you.',
  nightmare: 'As Uncanny, with thicker fog and darker rooms – and from level 21 it comes for you. When the lights go out or the rooms go dark, run, or hide in a crawlway. If it catches you, you wake at the way into the level.',
};

/** @param o { records ({ wins, bestTime, bestStreak }), onStart, onBack } */
export function spotDialog({ records = {}, onStart, onBack }) {
  const { wins = 0, bestTime = null, bestStreak = 0 } = records;
  const body = page('Spot the wrong',
    h('p', { text: t('The same corridor, again and again. If everything is as it was, go on through the far door. If anything is wrong, turn around and leave through the door behind you.') }),
    h('p', { text: t('{goal} right in a row and you are out. One mistake, and you start from zero.', { goal: SPOT.GOAL }) }),
    bestStreak ? h('p', { class: 'daily-best', text: wins ? `Escaped ${wins} ${wins > 1 ? 'times' : 'time'} · best ${formatTime(bestTime)}` : `Your best: ${bestStreak} in a row` }) : null);
  startPage({ title: 'Spot the wrong', body, start: 'Start', onStart, onBack });
}

/** @param o { records ({ runs, bestDepth, tapes }), levelSize, onStart, onBack } */
export function descentDialog({ records = {}, levelSize, onStart, onBack }) {
  const sizes = sizeCards(levelSize);
  const body = page('The Descent',
    h('p', { text: t('One life. Find the tapes to open the door, and keep going down. Every level is darker than the last.') }),
    h('p', { text: t('Your flashlight (F) runs on a battery, so look for new ones. From level 4, something down there can end the run. Hide in the crawlways (C): it cannot follow you in. You carry chalk: hold R and draw on the walls, so you know where you have been.') }),
    records.bestDepth ? h('p', { class: 'daily-best', text: `Deepest so far: level ${records.bestDepth} · ${records.runs} ${records.runs > 1 ? 'runs' : 'run'}` }) : null,
    h('div', { class: 'side-label', text: t('Level size') }),
    sizes.list);
  startPage({ title: 'The Descent', body, start: 'Go down', onStart: () => onStart({ levelSize: sizes.value() }), onBack });
}

/**
 * Med en tur man kan fortsette (gen/noclip.js, noclipResume) er Continue hovedknappen, og New run starter i butikken.
 * onStart({ resume, mood }) eller onStart({ mood }). mood: den verste stemningen turen får (gen/noclip.js noclipMood), valgt her.
 * @param o { records ({ runs, bestDepth, bestDistance, resume }), mood (sist valgt), onStart, onBack }
 */
export function noclipDialog({ records = {}, mood = NOCLIP_DEFAULT_MOOD, onStart, onBack, jump = null }) {
  if (jump) return void noclipTestPage({ jump, mood, onStart, onBack });
  const resume = noclipResume(records);
  const moods = moodCards(NOCLIP_MOOD_CHOICES.includes(mood) ? mood : NOCLIP_DEFAULT_MOOD, NOCLIP_MOOD_CHOICES, NOCLIP_HINTS);
  const body = page('Noclip',
    h('p', { text: t('A furniture store on an ordinary afternoon. Look around. Somewhere in the storeroom, a square is drawn on the wall – walk right through it.') }),
    h('p', { text: t('Behind it the yellow rooms begin: a hundred levels, one after another, with no doors out – just further in. The further you go, the stranger it gets.') }),
    h('p', { text: t('Someone called Ellis went in before you, and pinned a letter at the way into every level. At the very end, there is a door.') }),
    h('p', { text: t('Take the chalk in the storeroom. Hold R to draw on the walls, so you know where you have been – what you draw is still there next time.') }),
    resume ? h('p', { class: 'daily-best', text: `You left off on level ${resume.zone + 1}, ${resume.distance} m in.` }) : null,
    records.bestDepth ? h('p', { class: 'daily-best', text: `Furthest so far: ${records.bestDistance ?? 0} m, level ${records.bestDepth} · ${records.runs} ${records.runs > 1 ? 'runs' : 'run'}` }) : null,
    records.finished ? h('p', { class: 'daily-best', text: 'You found the door back. The store is still Saturday.' }) : null,
    h('div', { class: 'side-label', text: t('Mood – it starts ordinary and gets stranger, up to the one you pick') }),
    moods.list);
  const store = () => onStart({ mood: moods.value() });
  // Brevene man har funnet, til å lese igjen (ui/letters-dialog.js); Back der går hit igjen.
  const picked = pickedLetters(records);
  const again = () => noclipDialog({ records, mood: moods.value(), onStart, onBack });
  // Ctrl+G: testturen til et valgfritt nivå (også i programmet, der man ikke kan skrive app/#noclip=57); Back kommer hit igjen.
  const hotkey = { code: 'KeyG', onClick: () => noclipTestPage({ jump: resume ? resume.zone + 1 : 1, mood: moods.value(), onStart, onBack: again }) };
  const allRuns = loadRuns();
  const earned = allRuns.achievements ?? {}; // prestasjonene (core/achievements.js, ui/achievements-dialog.js)
  const facts = allRuns.facts ?? {};
  const visitedCount = NOCLIP_PLACES.filter((id) => new Set((facts.seen ?? []).map((x) => x.split(':')[0])).has(id)).length;
  const links = [
    ...(picked.size ? [{ label: t('Letters ({n})', { n: picked.size }), onClick: () => lettersDialog({ picked, onBack: again }) }] : []),
    { label: t('Places ({got}/{total})', { got: visitedCount, total: NOCLIP_PLACES.length }), onClick: () => placesDialog({ facts, onBack: again, onVisit: (depth) => onStart({ resume: { zone: depth - 1, distance: 0 }, test: true, visit: true, mood: moods.value() }) }) },
    { label: t('Achievements ({got}/{total})', { got: ACHIEVEMENTS.filter((a) => earned[a.id]).length, total: ACHIEVEMENTS.length }), onClick: () => achievementsDialog({ earned, onBack: again }) },
  ];
  if (!resume) return void startPage({ title: 'Noclip', body, start: 'Go to the store', onStart: store, onBack, links, hotkey });
  startPage({ title: 'Noclip', body, start: t('Continue – level {n}', { n: resume.zone + 1 }), onStart: () => onStart({ resume, mood: moods.value() }), onBack, other: { label: t('New run'), onStart: store }, links, hotkey });
}

/**
 * For testing (app/#noclip=57, eller Ctrl+G på Noclip-siden): en tur rett til nivået i feltet, som ikke lagrer noe (view3d/noclip.js,
 * test). Enter i feltet starter.
 */
function noclipTestPage({ jump, mood, onStart, onBack }) {
  const level = () => Math.max(1, Math.min(LAST_LEVEL, Math.round(Number(field.value)) || 1));
  const button = () => field.closest('.modal')?.querySelector('.btn-accent');
  const field = h('input', { type: 'number', class: 'jump-level', min: '1', max: String(LAST_LEVEL), value: String(jump), autofocus: true, 'aria-label': 'Level',
    oninput: () => { if (button()) button().textContent = `Test – level ${level()}`; },
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); button()?.click(); } } });
  const body = page('Noclip', h('p', { text: 'Test run: straight to a level. Nothing is saved – no letters, records or achievements.' }),
    h('label', { class: 'jump-field' }, 'Level ', field, ` (1–${LAST_LEVEL})`),
    h('p', { class: 'daily-best', text: 'PageDown – next level · PageUp – previous level' }));
  startPage({ title: 'Noclip', body, start: `Test – level ${jump}`, onStart: () => onStart({ resume: { zone: level() - 1, distance: 0 }, test: true, mood }), onBack });
  field.select();
}

/**
 * Oppsummeringen når man går ut av en tur (view3d/run-summary.js): hvor dypt, hvor langt, hvor lenge, kassetter eller brev, og
 * rekorden. Én knapp; onBack: dit man skal etterpå (hovedmenyen), også med Esc.
 */
export function runSummaryDialog(s, { onBack } = {}) {
  if (s.mode === 'poolday') { // Pool Day (core/pool-keep.js poolDayLine): bare én setning og tallene, stille
    const body = page('Pool Day', h('p', { class: 'pool-day-line', text: s.line }), h('p', { text: s.facts }));
    return openModal({ title: t('Pool Day'), body, className: 'start-screen start-page', persistent: true, onClose: () => onBack?.(), actions: [{ label: t('Done'), primary: true }] });
  }
  const walked = s.walked >= 1000 ? `${(s.walked / 1000).toFixed(1)} km` : `${s.walked} m`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const facts = [`🚶 ${walked} walked`, `⏱ ${formatTime(s.time)}`,
    s.mode === 'tapes' ? `📼 ${plural(s.tapes, 'tape', 'tapes')}` : null,
    s.mode === 'noclip' && s.letters ? `✉ ${plural(s.letters, 'new letter', 'new letters')}` : null].filter(Boolean).join(' · ');
  const title = { noclip: 'Noclip', lights: 'Lights out' }[s.mode] ?? 'Your walk';
  const noclip = s.mode === 'noclip';
  const best = s.record ? (noclip ? 'Further in than ever before!' : 'Deeper than ever before!') : noclip ? `Your furthest: ${s.best} m` : `Your deepest: level ${s.best}`;
  const body = page(title,
    h('p', { class: 'daily-time', text: noclip ? `Level ${s.depth} · ${s.distance} m in` : `Level ${s.depth}` }),
    h('p', { text: facts }),
    h('p', { class: 'daily-best', text: best }));
  openModal({ title: `${t(title)} – how far you got`, body, className: 'start-screen start-page', persistent: true, onClose: () => onBack?.(), actions: [{ label: t('Done'), primary: true }] });
}

/**
 * Slutten på Noclip (view3d/noclip-ending.js): man har sagt til ekspeditøren at Ellis sier hei. info: { letters, runs,
 * bestDistance, finished }. onBack: dit man skal etterpå (hovedmenyen).
 */
export function noclipEndingDialog(info, { onBack } = {}) {
  const runs = info.runs === 1 ? '1 walk' : `${info.runs} walks`;
  const body = page('Ellis says hello',
    ...endingText().map((text) => h('p', { text })),
    h('p', { class: 'daily-best', text: `${info.letters} of 100 letters · ${runs} · furthest ${info.bestDistance} m${info.finished > 1 ? ` · finished ${info.finished} times` : ''}` }));
  openModal({ title: t('Ellis says hello'), body, className: 'start-screen start-page', persistent: true, onClose: () => onBack?.(), actions: [{ label: t('Done'), primary: true }] });
}

/** Resultatet (view3d/spot.js, view3d/descent.js). again: spill på nytt; onBack: Close. */
export function runResultDialog(r, { again, onBack }) {
  const unsaved = r.saved ? null : h('p', { class: 'side-hint', text: 'Your result could not be saved – storage is blocked or full.' });
  const body = r.mode === 'spot'
    ? page('You got out',
      h('p', { class: 'daily-time', text: formatTime(r.time) }),
      h('p', { text: `${SPOT.GOAL} in a row, in ${r.turns} walks.` }),
      r.bestTime < r.time ? h('p', { class: 'daily-best', text: `Your best: ${formatTime(r.bestTime)}` }) : h('p', { class: 'daily-best', text: 'A new best!' }),
      unsaved)
    : page('It got you',
      h('p', { class: 'daily-time', text: `Level ${r.depth}` }),
      h('p', { text: `📼 ${r.tapes} tapes · ⏱ ${formatTime(r.time)}` }),
      h('p', { class: 'daily-best', text: r.record ? 'Your deepest yet!' : `Your deepest: level ${r.bestDepth}` }),
      unsaved);
  startPage({ title: r.mode === 'spot' ? 'Spot the wrong complete' : 'The Descent is over', body, start: 'Play again', onStart: again, onBack, cancel: 'Close' });
}
