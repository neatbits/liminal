// Hurtigtaster i gåmodus: VHS, lyd (kartet i Noclip; der også Tab), musikk, foto, stemning, drømmegange og Esc (pause/ut).
import { nextMood } from '../gen/moods.js';

export function walkKey(v, e) {
  if (v.mode !== 'walk' || e.target?.tagName === 'INPUT' || e.target?.closest?.('.modal') || e.ctrlKey || e.metaKey) return; // ikke i Settings
  if (e.code === 'KeyV') { if (!v.walk.plane?.toggleView()) v.toggle('vhs'); } // i mikroflyet: setet eller bak flyet (view3d/microlight.js)
  else if (e.code === 'KeyM') { if (!v.explorer?.noclip.map.toggle()) v.toggle('sound'); } // i Noclip: det store kartet
  else if (e.code === 'Tab' && v.explorer?.noclip.map.toggle()) e.preventDefault(); // også Tab, som i mange spill
  else if (e.code === 'KeyN') v.toggle('music');
  else if (e.code === 'KeyP') (e.shiftKey ? v.photoMode() : v.photo());
  else if (e.code === 'KeyL' && v.explorer?.noclip.active) v.openLetters?.();
  else if (e.code === 'KeyX') v.setMood(nextMood(v.settings.mood));
  else if (e.code === 'KeyG') v.walk.drift.toggle();
  else if (e.code === 'KeyH') v.hud.toggleClean();
  else if (e.code === 'Escape') v._escape();
}
