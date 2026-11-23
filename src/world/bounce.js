// Lys som spretter fra gulvet (temaets `bounce`, foreløpig Level 0): lampene i taket lyser ikke opp taket selv – i et ekte rom kommer
// lyset der fra gulvet og veggene. Under hver lampe legges en svak lyskilde i gulvet som bare lyser oppover, som en matt flate
// (Lambert: styrken følger hvor rett over den mottakeren er), farget av gulvet. Taket og veggene oppe får da lys nedenfra, mens
// gulvet ikke lyser opp seg selv. Den følger lampen: samme tilstand og blinkegruppe (dør, blinker og slukkes med den), og uten
// armatur (object). Ren logikk; brukes av world/lighting.js.
import { hexToLinear } from './color.js';

export const BOUNCE_LIFT = 0.05; // m over gulvet: så siktlinjen går over gulvet

/** Sprettlyset under en lampe: { …, y på gulvet, power, tint (lineær), up, object }. lampColor: lampens farge (lineær). */
export function bounceLight(lamp, floor, bounce, lampColor) {
  const albedo = hexToLinear(bounce.color);
  return {
    cx: lamp.cx, cz: lamp.cz, x: lamp.x, z: lamp.z,
    y: floor + BOUNCE_LIFT, ceil: floor + BOUNCE_LIFT,
    state: lamp.state, group: lamp.group,
    power: bounce.power,
    tint: albedo.map((v, c) => v * lampColor[c]),
    up: true, object: true,
  };
}

/** Hvor mye av sprettlyset som når et punkt: dy = lyset − punktet (negativ når punktet er over), d = avstanden. 0 under gulvet. */
export function bounceFactor(dy, d) {
  return Math.max(0, -dy / d);
}
