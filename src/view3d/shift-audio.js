// Lydene i Night Shift (view3d/shift-run.js): fra et sted i verden (panorert etter hvor man ser, dempet og mørkere som langt unna) eller
// gjennom skjermens høyttaler. Bufferne kommer fra audio/gate.js (de skumle lydene og telefonen); ingen lyd når den er av eller på pause.
import { gateBuffer } from '../audio/gate.js';
import { playPhone } from '../audio/phone.js';

/** Lyden `name` fra (x, z) i verden, sett fra der man sitter: pan ganges med spread. */
export function soundFrom(viewer, name, [x, z], gain, lowpass, spread = 0.8) {
  const buffer = viewer.walk.sound && viewer.audio.ctx ? gateBuffer(viewer.audio, name) : null;
  if (!buffer) return;
  const w = viewer.walk.walker;
  const [dx, dz] = [x - w.x, z - w.z];
  const d = Math.hypot(dx, dz) || 1;
  playPhone(viewer.audio, buffer, ((dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw)) / d) * spread, gain, lowpass);
}

/** Lyden `name` midt i hodet: gjennom skjermens høyttaler, eller overalt (klokka 06:00). */
export function soundHere(viewer, name, gain, lowpass) {
  const buffer = viewer.walk.sound && viewer.audio.ctx ? gateBuffer(viewer.audio, name) : null;
  if (buffer) playPhone(viewer.audio, buffer, 0, gain, lowpass);
}
