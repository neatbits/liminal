// Stencil-portaler mellom Noclip-områdene (view3d/zone-portal.js): hver skjøt på alle 100 nivåer har et gyldig
// portalrektangel i selve åpningen, vendt inn mot gjeldende nivå, og kun bakfra avvises utenfor åpningen.
import { describe, expect, it } from 'vitest';
import { makeZone, seamWest, seamEast } from '../src/gen/zones.js';
import { FLIGHT } from '../src/gen/flight.js';
import { seamPortal, frontOfPortal, inPortalThroat } from '../src/view3d/zone-portal.js';

describe('stencil-portaler mellom Noclip-nivåene (zone-portal.js)', () => {
  it('finner et gyldig portalrektangel i hver dør-/gangåpning på nivå 1, 3, 19 og 39', () => {
    for (const depth of [1, 3, 19, FLIGHT.DEPTH]) {
      const zone = makeZone({ index: depth - 1, letter: null });
      const east = seamPortal(zone, true);
      expect(east, `nivå ${depth} øst`).toBeTruthy();
      expect(east.x).toBe(seamEast(zone.level));
      expect(east.normalX).toBe(-1);
      expect(east.y1).toBeGreaterThan(east.y0 + 1);
      expect(east.z1).toBeGreaterThan(east.z0 + 1);

      const west = seamPortal(zone, false);
      if (depth === 1) expect(west).toBeNull();
      else {
        expect(west, `nivå ${depth} vest`).toBeTruthy();
        expect(west.x).toBe(seamWest());
        expect(west.normalX).toBe(1);
        expect(west.y1).toBeGreaterThan(west.y0 + 1);
      }
    }
  });

  it('avviser portaler bakfra og åpner bare nærplan-unntak helt inne i selve døråpningen', () => {
    const zone = makeZone({ index: FLIGHT.DEPTH - 1, letter: null });
    const east = seamPortal(zone, true);
    const midY = (east.y0 + east.y1) / 2;
    const midZ = (east.z0 + east.z1) / 2;

    // Inne i østhallen mot utgangsdøra: på forsiden, utenfor dørhalsen.
    expect(frontOfPortal(east, { x: east.x - 5, y: midY, z: midZ })).toBe(true);
    expect(inPortalThroat(east, { x: east.x - 5, y: midY, z: midZ })).toBe(false);

    // Flyr utenfor øst for hallen: på baksiden → avvises helt.
    expect(frontOfPortal(east, { x: east.x + 15, y: midY + 8, z: midZ })).toBe(false);
    expect(inPortalThroat(east, { x: east.x + 15, y: midY + 8, z: midZ })).toBe(false);

    // Ute på rullebanen / i lufta over byen: utenfor dørhalsen (stencil-maskert).
    expect(inPortalThroat(east, { x: east.x - 0.3, y: midY, z: 160 })).toBe(false);
    expect(inPortalThroat(east, { x: east.x - 0.3, y: midY + 12, z: midZ })).toBe(false);

    // Helt inne i selve døråpningen (siste 75 cm): slipper forbi nærplan-klipping.
    expect(inPortalThroat(east, { x: east.x - 0.3, y: midY, z: midZ })).toBe(true);
  });
});
