// Gålinjen (hud.js): utenom pause én rad (berøring), på pause et panel midt på skjermen (styles/hud-pause.css) med
// tittel og status, Resume, stemningen med forklaring, av/på for lyd, musikk og VHS, Photo og Drift, tastene og til
// slutt Exit for seg selv. Gruppene er `display: contents` utenom pause, så raden er som før.
import { MOODS } from '../gen/moods.js';
import { t } from '../core/i18n.js';

// Tastene i gåmodus (desktop), slik de står i panelet. [tast, beskrivelse, valgfri klasse]
const KEYS = [
  ['WASD', 'Walk'], ['Shift', 'Run'], ['Space', 'Jump'], ['C', 'Crawl'],
  ['F', 'Flashlight'], ['E', 'Use, open'], ['RMB', 'Binoculars'], ['T', 'Camp / tent', 'hud-noclip-only'],
  ['R', 'Chalk (hold)', 'hud-noclip-only'], ['L', 'Letters', 'hud-noclip-only'], ['B', 'Walkman', 'hud-noclip-only'],
  ['P / Shift+P', 'Photo / mode'], ['H', 'Hide HUD'], ['X', 'Mood', 'hud-key-mood'],
  ['M / Tab', 'Sound (map in Noclip)'], ['N', 'Music'], ['V', 'VHS'], ['G', 'Drift', 'hud-key-drift'],
];

/** Bygger pausepanelets HTML på aktivt språk (core/i18n.js). */
export function walkbarHtml() {
  const moods = Object.entries(MOODS)
    .map(([id, m]) => `<button type="button" data-pick="${id}" aria-pressed="false" title="${t(m.hint)}">${t(m.label)}</button>`).join('');
  return `
  <div class="hud-group hud-head"><b class="hud-paused-title">${t('Paused')}</b><span class="hud-badge">${t('Walking')}</span><span class="hud-stats"></span><span class="hud-extra"></span></div>
  <button type="button" data-act="resume" class="hud-resume" title="Keep walking (or click anywhere, or press Esc)">${t('▶ Resume')}</button>
  <div class="hud-group hud-sec hud-sec-mood"><h3>${t('Mood')}</h3>
    <button type="button" data-act="mood" class="hud-mood" title="Mood: Normal → Abandoned → Liminal → Uncanny → Nightmare (X)">${t('Liminal')}</button>
    <div class="hud-moods" role="group" aria-label="${t('Mood')} (X)">${moods}</div>
    <p class="hud-mood-hint"></p></div>
  <div class="hud-group hud-sec"><h3>${t('Sound and look')}</h3>
    <button type="button" data-act="sound" class="hud-toggle" aria-pressed="true" title="${t('Sound')} (M)">${t('Sound')}</button>
    <button type="button" data-act="music" class="hud-toggle" aria-pressed="false" title="${t('Music')} (N)">${t('Music')}</button>
    <button type="button" data-act="vhs" class="hud-toggle" aria-pressed="false" title="${t('VHS')} (V)">${t('VHS')}</button>
    <button type="button" data-act="settings" class="hud-settings" title="${t('Graphics, controls, sound')}">${t('⚙ Settings')}</button></div>
  <div class="hud-group hud-sec"><h3>${t('Extras')}</h3>
    <button type="button" data-act="photo" data-key="Shift+P" title="${t('Photo mode')} (Shift+P)">${t('📷 Photo')}</button>
    <button type="button" data-act="drift" data-key="G" title="${t('Dream walk (drift)')} (G)">${t('☾ Drift')}</button>
    <button type="button" data-act="letters" data-key="L" class="hud-noclip-only" title="${t("Ellis's letters")} (L)">${t('✉ Letters')}</button>
    <button type="button" data-act="walkman" data-key="B" class="hud-noclip-only" title="${t('Pocket Walkman')} (B)">${t('🎧 Walkman')}</button>
    <button type="button" data-act="places" class="hud-noclip-only" title="${t('Places & Surveyor tapes')}">${t('📼 Field log')}</button></div>
  <div class="hud-group hud-help"><h3>${t('Controls')}</h3>
    <dl>${KEYS.map(([k, what, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt><kbd>${k}</kbd></dt><dd>${t(what)}</dd></div>`).join('')}</dl></div>
  <button type="button" data-act="exit" class="hud-exit" title="${t('Quit')}">${t('✕ Exit')}</button>`;
}

export const WALKBAR_HTML = walkbarHtml();
