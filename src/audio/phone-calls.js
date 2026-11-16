// Samtalene når man svarer telefonen i Noclip (view3d/noclip-things.js): hva det står på skjermen, og hva man hører i røret – det
// samme. Lydene er telefonens egne (audio/phone-voice.js: en stemme, pust, summetone) og de skumle lydene, smalt som i et telefonrør
// (lavpass), etter hverandre (delay). Teksten er engelsk (brukergrensesnittet).
import { staticBuffer, playPhone } from './phone.js';
import { breathBuffer, dialToneBuffer, juneBuffer, murmurBuffer, countingBuffer } from './phone-voice.js';
import { gateBuffer } from './gate.js';

const RECEIVER = 3200; // Hz: det et telefonrør slipper gjennom

/** Hver samtale: teksten, og lydene i røret: [lyd, sekunder etter at man svarte, styrke]. */
export const CALLS = [
  { text: 'Static. Then, very faintly, a trolley wheel, and the chime before an announcement.', sounds: [['static', 0, 0.4], ['trolley', 0.8, 0.25], ['chime', 3, 0.3]] },
  { text: 'Someone breathing, patiently, as if they have been waiting a long time. Then the line goes dead.', sounds: [['breath', 0, 0.55]] },
  { text: 'A dial tone. You never heard it ring off.', sounds: [['dialtone', 0, 0.35]] },
  { text: 'Footsteps on the other end of the line. Yours, a second late.', sounds: [['static', 0, 0.2], ['footsteps', 1, 0.5]] },
  { text: '"…June?" Far away, under the static. Then nothing.', sounds: [['static', 0, 0.35], ['june', 1.3, 0.5]] },
  { text: 'A voice, a long way off, talking to someone else. It stops in the middle of a word, as if it heard you.', sounds: [['static', 0, 0.2], ['murmur', 0.6, 0.55]] },
  { text: 'Someone counting, slowly, very close to the mouthpiece. They lose count, and start again.', sounds: [['counting', 0.3, 0.6]] },
];

const OWN = { static: staticBuffer, breath: breathBuffer, dialtone: dialToneBuffer, june: juneBuffer, murmur: murmurBuffer, counting: countingBuffer };

/** Lydene i røret som navn (de egne her, ellers de skumle via audio/gate.js). */
export const CALL_SOUNDS = Object.keys(OWN);

/** Spiller samtale nr. k i røret (midt i hodet, man holder det til øret). */
export function playCall(engine, k) {
  if (!engine.ctx) return;
  const cache = (engine.callBuffers ??= new Map());
  for (const [name, delay, gain] of CALLS[k % CALLS.length].sounds) {
    let buffer = cache.get(name);
    if (!buffer) {
      buffer = OWN[name] ? OWN[name](engine.ctx) : gateBuffer(engine, name);
      if (buffer) cache.set(name, buffer);
    }
    if (buffer) playPhone(engine, buffer, 0, gain, RECEIVER, delay);
  }
}
