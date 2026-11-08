// Bytte stemning i visningen (Normal … Nightmare, gen/moods.js): lagres med innstillingene, gir en
// kort forklaring i gåmodus og oppdaterer tåke, lys og lyd med en gang. Strømbrudd og monster følger
// med (view3d/explore.js); ødelagte lys og «Make it wrong» gjelder fra neste rom.
import { getMood, MOODS } from '../gen/moods.js';
import { setQuietMood, setChosenMood } from '../core/storage.js';

/** Stemningen for en spillmodus: spilleren ser ingen melding, og valget i innstillingene røres ikke. */
export function quietMood(viewer, id) {
  if (!MOODS[id]) return;
  setQuietMood(viewer.settings, id); // lagres ikke (core/storage.js)
  viewer.walk.mood = getMood(id);
  viewer._applyLook();
}

export function setMood(viewer, id) {
  if (!MOODS[id]) return;
  const m = getMood(id);
  setChosenMood(viewer.settings, id);
  viewer.walk.mood = m;
  if (viewer.mode === 'walk') viewer.hud.flash(`${m.label}: ${m.hint}`, 4500);
  viewer.hud.setToggles(viewer.settings);
  viewer._applyLook();
  viewer.options.onSettingsChange?.(viewer.settings);
  viewer.options.onMoodChange?.(id);
}
