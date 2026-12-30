// Hurtigtaster i gåmodus: VHS, lyd (kartet i Noclip; der også Tab), musikk, foto, stemning, drømmegange og Esc (pause/ut).
import { nextMood } from '../gen/moods.js';
import { hasUvFilter } from './city-archive.js';
import { pauseWalkman } from './pause-settings.js';

export function walkKey(v, e) {
  if (v.mode !== 'walk' || e.target?.tagName === 'INPUT' || e.target?.closest?.('.modal') || e.ctrlKey || e.metaKey) return; // ikke i Settings
  if (e.code === 'KeyV') { if (!v.walk.plane?.toggleView()) v.toggle('vhs'); } // i mikroflyet: setet eller bak flyet (view3d/microlight.js)
  else if (e.code === 'KeyM') { if (!v.explorer?.noclip.map.toggle()) v.toggle('sound'); } // i Noclip: det store kartet
  else if (e.code === 'Tab' && v.explorer?.noclip.map.toggle()) e.preventDefault(); // også Tab, som i mange spill
  else if (e.code === 'KeyN') v.toggle('music');
  else if (e.code === 'KeyP') (e.shiftKey ? v.photoMode() : v.photo());
  else if (e.code === 'KeyL' && v.explorer?.noclip.active) v.openLetters?.();
  else if (e.code === 'KeyB' && v.explorer?.noclip.active) pauseWalkman(v, { previewAll: e.shiftKey });
  else if (e.code === 'KeyX') v.setMood(nextMood(v.settings.mood));
  else if (e.code === 'KeyG') v.walk.drift.toggle();
  else if (e.code === 'KeyU') {
    if (hasUvFilter()) {
      const on = v.walk.flashlight.toggleUv(v.walk.sound ? v.audio : null);
      v.hud.flash(on ? 'UV Architect Filter ON — hidden markings now glow' : 'UV Architect Filter OFF', 2800);
    } else if (v.explorer?.noclip.active) {
      v.hud.flash('UV Architect Filter locked — recover all 12 Municipal Archive records in the concrete city.', 3800);
    }
  }
  else if (e.code === 'KeyH') v.hud.toggleClean();
  else if (e.code === 'F7') { e.preventDefault(); v.walk.cinematic.toggle(); }
  else if ((e.code === 'Minus' || e.code === 'NumpadSubtract') && v.walk.cinematic.nudgeSpeed(-0.15)) e.preventDefault();
  else if ((e.code === 'Equal' || e.code === 'NumpadAdd') && v.walk.cinematic.nudgeSpeed(0.15)) e.preventDefault();
  else if (e.code === 'Escape') v._escape();
}
