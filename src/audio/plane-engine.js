// Motoren i mikroflyet (view3d/microlight.js): en liten totakter som summer bak setet – to litt forstemte svingninger gjennom et lavpass,
// høyere og lysere med gassen – og vinden som øker med farten (slideRush, audio/effects.js). Lyden henger i rommets lydgraf (stepBus),
// så den følger volum, demping og pause som alt annet; uten gass og fart er den stille. crash: et dumpt smell (støy gjennom et lavpass).

/** Hver ramme i flyet: throttle 0–1, speed m/s. Kalles med (0, 0) når man går ut, så den stilner. */
export function planeEngine(engine, throttle, speed) {
  const { ctx, graph } = engine;
  if (!ctx || !graph) return;
  let e = graph.planeEngine;
  if (!e) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2.2;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    lp.connect(gain).connect(graph.stepBus);
    const oscs = [['sawtooth', 0], ['square', 7]].map(([type, detune]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.detune.value = detune;
      o.connect(lp);
      o.start();
      return o;
    });
    graph.nodes.push(lp, gain, ...oscs);
    e = graph.planeEngine = { lp, gain, oscs };
  }
  const now = ctx.currentTime;
  const running = throttle > 0.01 || speed > 0.5;
  const hz = 38 + throttle * 46 + speed * 1.4;
  e.oscs[0].frequency.setTargetAtTime(hz, now, 0.15);
  e.oscs[1].frequency.setTargetAtTime(hz * 2.01, now, 0.15);
  e.lp.frequency.setTargetAtTime(260 + throttle * 900, now, 0.2);
  e.gain.gain.setTargetAtTime(running ? 0.05 + throttle * 0.11 : 0, now, running ? 0.2 : 0.4);
  engine.slide(speed * 0.55); // vinden
}

/** Smellet når det går galt. */
export function planeCrash(engine) {
  const { ctx, graph } = engine;
  if (!ctx || !graph) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.9, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
  lp.connect(gain).connect(graph.stepBus);
  const src = ctx.createBufferSource();
  src.buffer = engine.white;
  src.loop = true;
  src.connect(lp);
  src.start(now);
  src.stop(now + 1.5);
  src.onended = () => {
    lp.disconnect();
    gain.disconnect();
  };
  planeEngine(engine, 0, 0);
}
