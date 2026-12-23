// Kontinuerlig toglyd i T-banevogna (view3d/metro-ride.js): jevn, dyp rulle- og tunnelrumling fra hvit støy gjennom lavpass- og
// båndpassfilter, en dempet, varm elektrisk motordur som følger akselerasjon og bremsing uten bølging eller hvin, samt et dempet
// dobbeltdunk fra boggiene over hver skinneskjøt (synkronisert med ristingen i world/metro-route.js). Henger i stepBus som
// plane-engine.js og lift.js, så volum, demping og opprydding følger rommets lydgraf.
import { make, decay, noise } from './buffers.js';

const TAU = Math.PI * 2;

/** Dempet dobbeltdunk fra fremre og bakre aksel i boggien over en skinneskjøt. */
function jointBuffer(ctx) {
  let lp = 0;
  return make(ctx, 0.32, (t) => {
    lp += 0.035 * (noise() - lp);
    const hit = (at, w) => (t >= at ? (Math.sin(TAU * 62 * (t - at)) * 0.45 + lp * 3.5) * decay(t - at, 0.028) * w : 0);
    return hit(0.005, 1) + hit(0.115, 0.82);
  }, 0.45);
}

/** Kontinuerlig kjørelyd: speed 0 (stille) – 1 (full marsjfart). Kalles med 0 ved stopp/pause. */
export function metroRideAudio(engine, speed) {
  const { ctx, graph } = engine ?? {};
  if (!ctx || !graph) return;
  const u = Math.max(0, Math.min(1, speed));
  let m = graph.metroAudio;
  if (!m && u < 0.01) return;
  if (!m) {
    // 1. Dyp, jevn tunnel- og skinnerumling (lavpass uten resonans-hvin)
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 70;
    low.Q.value = 0.85;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0;
    low.connect(lowGain).connect(graph.stepBus);

    // 2. Svakt bredbåndet rullesus fra hjul og luft i tunnelen
    const roll = ctx.createBiquadFilter();
    roll.type = 'bandpass';
    roll.frequency.value = 260;
    roll.Q.value = 0.55;
    const rollGain = ctx.createGain();
    rollGain.gain.value = 0;
    roll.connect(rollGain).connect(graph.stepBus);

    const src = engine._loop(engine.white, low);
    src.connect(roll);

    // 3. Varm, lav elektrisk trekkmotor (ren trekantbølge gjennom lavpass, ikke skarpt hvin)
    const motor = ctx.createOscillator();
    motor.type = 'triangle';
    motor.frequency.value = 52;
    const motorLp = ctx.createBiquadFilter();
    motorLp.type = 'lowpass';
    motorLp.frequency.value = 220;
    const motorGain = ctx.createGain();
    motorGain.gain.value = 0;
    motor.connect(motorLp).connect(motorGain).connect(graph.stepBus);
    motor.start();

    graph.nodes.push(low, lowGain, roll, rollGain, src, motor, motorLp, motorGain);
    m = graph.metroAudio = { low, lowGain, roll, rollGain, motor, motorGain };
  }
  const now = ctx.currentTime;
  const tau = u > 0.01 ? 0.35 : 0.25;
  const energy = u ** 0.85;
  m.low.frequency.setTargetAtTime(68 + u * 78, now, tau);
  m.lowGain.gain.setTargetAtTime(energy * 0.36, now, tau);
  m.roll.frequency.setTargetAtTime(220 + u * 210, now, tau);
  m.rollGain.gain.setTargetAtTime(energy * 0.075, now, tau);
  m.motor.frequency.setTargetAtTime(52 + u * 44, now, tau);
  m.motorGain.gain.setTargetAtTime(energy * 0.038, now, tau);
}

/** Ett dempet dobbeltdunk over en skinneskjøt. */
export function metroJoint(engine, speed) {
  if (!engine?.ctx || !engine.graph) return;
  const u = Math.max(0, Math.min(1, speed));
  if (u < 0.12) return;
  engine.metro_joint ??= jointBuffer(engine.ctx);
  engine._oneShot(engine.metro_joint, 0.14 + u * 0.16, 0.92 + u * 0.14 + (Math.random() - 0.5) * 0.04);
}
