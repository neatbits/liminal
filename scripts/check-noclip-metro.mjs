// Nettlesersjekk av T-banen på nivå 3 (gen/city-metro.js, view3d/metro-ride.js), kalt fra check-noclip-cablecar.mjs på testturen dit:
// vogna venter med dørene åpne (dørbladene glidd til siden) så lenge man står på perrongen, man går inn (W) og den går; den bærer en
// (gulvet i vogna, gjerdet i midtgangen) gjennom tunnelen og mørket (det sorte skallet, lysene) til stasjonen ute i byen, og der går
// man ut og videre bortover perrongen. Tiden drives i bolker (SwiftShader tegner sakte). Bilder: node_modules/.cache/noclip-city-level-3-*.jpg.
import assert from 'node:assert/strict';

export async function checkMetro(browser, shoot) {
  const { evaluate } = browser;
  const walk = "const key = (code, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));"
    + 'const go = (s) => { key("KeyW"); for (let i = 0; i < s * 30; i++) { v.walk.update(1 / 30, v.camera, [0, 0, 0, 0], []); ex.update(1 / 30); } key("KeyW", "keyup"); };';
  const here = 'const v = liminal.viewer, ex = v.explorer, zone = ex.noclip.zones.zone, w = v.walk.walker, l = zone.level, spec = l.metro, m = ex.noclip.rides.metro;'
    + 'const car = () => zone.world.objects.items.find((it) => it?.userData.object?.metro === "car");';
  const lane = await evaluate('liminal.viewer.explorer.noclip.zones.zone.level.metro.lane[1]');
  const wait = await evaluate(`(() => { ${here}
    [w.x, w.z, w.vx, w.vz] = [spec.docks[0], spec.lane[1] - 1, 0, 0];
    for (let i = 0; i < 60; i++) ex.update(0.1);
    const leaves = car().children.filter((c) => c.userData.slide).map((c) => +(c.position.x * c.parent.scale.x).toFixed(2));
    return { phase: m.st.phase, open: m.st.open, leaves }; })()`);
  assert.equal(wait.phase, 'dock', 'the carriage waits while one stands on the platform');
  assert.ok(wait.open === 1 && wait.leaves.length >= 2 && wait.leaves.every((x) => Math.abs(x) > 0.5), `its doors stand open, the leaves slid aside (${JSON.stringify(wait)})`);
  // Inn gjennom den midterste døra med W, som en spiller.
  const inside = await evaluate(`(() => { ${here} ${walk}
    window.__car = car().position.x;
    [w.x, w.z, w.vx, w.vz, w.yaw] = [spec.docks[0] + spec.doors[1], spec.lane[1] - 1, 0, 0, Math.PI];
    go(1.6);
    return { z: w.z, y: +w.ground(l).y.toFixed(2), phase: m.st.phase }; })()`);
  assert.ok(inside.z > lane + 0.3 && inside.y > 1.9, `in through the open door (${JSON.stringify(inside)})`);
  const ride = { floor: [], off: 0, stages: new Set() };
  for (let k = 0; k < 14; k++) {
    const step = await evaluate(`(() => { ${here}
      let off = 0, floor = 9;
      const stages = [];
      for (let i = 0; i < 45; i++) {
        ex.update(0.1);
        off = Math.max(off, Math.abs(w.x - m.st.x));
        floor = Math.min(floor, w.ground(l).y);
        stages.push(m.st.stage ?? m.st.phase);
      }
      return { off, floor: +floor.toFixed(2), stages: [...new Set(stages)], phase: m.st.phase, stage: m.st.stage }; })()`);
    ride.floor.push(step.floor);
    ride.off = Math.max(ride.off, step.off);
    step.stages.forEach((s) => ride.stages.add(s));
    if (step.stage === 'tunnel' && !ride.dark) {
      ride.dark = true;
      const sleeve = await evaluate(`(() => { ${here} const it = zone.world.objects.items.find((i) => i?.userData.object?.metro === 'sleeve'); return it && { visible: it.visible, off: +(it.position.x - car().position.x).toFixed(2) }; })()`);
      assert.ok(sleeve?.visible && Math.abs(sleeve.off) < 0.6, `in the tunnel the carriage is wrapped in the dark (${JSON.stringify(sleeve)})`);
      await evaluate('(() => { const w = liminal.viewer.walk.walker; [w.yaw, w.pitch] = [Math.PI, -0.05]; })()');
      await shoot(browser, '3-tunnel');
    }
    if (step.phase === 'dock' && k > 2) break;
  }
  const end = await evaluate(`(() => { ${here}
    const out = { x: m.st.x, car: car().position.x - window.__car, phase: m.st.phase };
    // Ut gjennom døra og videre bortover perrongen med W, som en spiller.
    ${walk}
    [w.x, w.z, w.vx, w.vz, w.yaw] = [m.st.x + spec.doors[0], spec.z - 0.4, 0, 0, 0];
    go(3);
    return { ...out, wz: w.z, ground: +w.ground(l).y.toFixed(2), docks: spec.docks }; })()`);
  assert.ok(['out', 'tunnel', 'in'].every((s) => ride.stages.has(s)), `out of the station, the dark, and in (${[...ride.stages]})`);
  assert.ok(ride.floor.every((y) => y > 1.9), `the carriage floor holds one up the whole way (${ride.floor})`);
  assert.ok(ride.off < 6, `one rides along inside the carriage (${ride.off.toFixed(2)} m from its middle at most)`);
  assert.equal(end.phase, 'dock');
  assert.ok(Math.abs(end.x - end.docks[1]) < 0.01 && Math.abs(end.car - (end.docks[1] - end.docks[0])) < 0.05, `the carriage is at the station in the city (${JSON.stringify(end)})`);
  assert.ok(end.wz < lane - 2 && end.ground > 1.9, `out onto the platform in the city, and on along it (${JSON.stringify(end)})`);
  await evaluate('(() => { const w = liminal.viewer.walk.walker; [w.yaw, w.pitch] = [Math.PI * 0.2, 0.5]; })()');
  await shoot(browser, '3-city');
}
