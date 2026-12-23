// Byttet av område i Noclip (view3d/zones.js _cross): alt flyttes, så området man går inn i står i origo – områdene, gåeren,
// kameraet og lommelykten – uten at noe synes.

/** Flytter områdene i list og gåeren (dx, dy, dz) tilbake. */
export function shiftZones(v, list, [dx, dy, dz]) {
  for (const zone of list) {
    if (!zone?.offset) continue; // også de som ikke er bygget: kartet tegner dem der de ligger
    zone.offset = [zone.offset[0] - dx, zone.offset[1] - dz];
    zone.y = (zone.y ?? 0) - dy;
    if (zone.world) zone.world.group.position.set(zone.offset[0], zone.y, zone.offset[1]);
  }
  const w = v.walk.walker;
  w.x -= dx;
  w.z -= dz;
  w.floorY -= dy;
  // Kameraet ble satt etter gåeren tidligere i bildet (walkmode): flyttes med, ellers viste ett bilde et sted dx unna (blinket).
  const p = v.camera.position;
  p.set(p.x - dx, p.y - dy, p.z - dz);
  v.walk.flashlight?.update(0, v.camera); // lommelykten følger kameraet
  v.zoneProbe?.invalidate(); // starter tidsdelt 6-rammers fangst etter selve overgangen
}
