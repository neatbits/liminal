// Lydene fra arkadespillene (view3d/arcade-play.js): én firkanttone per hendelse, som i en gammel maskin – eller noen få etter hverandre.
// Navnene er de spillene legger i sfx (core/arcade/).
const TONES = { // [bølgeform, fra Hz, til Hz, varighet s, styrke] – flere: etter hverandre
  shoot: [['square', 880, 220, 0.09, 0.03]],
  hit: [['sawtooth', 320, 70, 0.14, 0.045]],
  point: [['square', 660, 660, 0.05, 0.035], ['square', 990, 990, 0.09, 0.035]],
  tick: [['square', 520, 520, 0.025, 0.02]],
  bounce: [['triangle', 300, 240, 0.05, 0.07]],
  jump: [['square', 240, 560, 0.12, 0.03]],
  thrust: [['sawtooth', 70, 55, 0.07, 0.035]],
  die: [['sawtooth', 420, 50, 0.45, 0.05]],
  level: [['square', 523, 523, 0.07, 0.035], ['square', 659, 659, 0.07, 0.035], ['square', 784, 784, 0.15, 0.035]],
  start: [['square', 392, 392, 0.07, 0.035], ['square', 784, 784, 0.12, 0.035]],
  over: [['square', 392, 392, 0.14, 0.035], ['square', 330, 330, 0.14, 0.035], ['square', 262, 262, 0.3, 0.035]],
};
export const BLIPS = Object.keys(TONES);

export function arcadeBlip(engine, name) {
  if (!engine?.enabled || !engine.playing || !engine.ctx || !engine.master || !TONES[name]) return;
  let at = engine.ctx.currentTime;
  for (const [type, from, to, len, gain] of TONES[name]) {
    const osc = engine.ctx.createOscillator(), g = engine.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(gain, at);
    g.gain.setValueAtTime(gain, at + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    osc.connect(g).connect(engine.master);
    osc.start(at);
    osc.stop(at + len + 0.01);
    at += len;
  }
}
