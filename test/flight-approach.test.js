// Innflygingen og landingen i flyturen (world/flight-approach.js, world/microlight.js): lysene ved terskelen viser høyden, hjelpen
// trekker mot midtlinjen bare i trakten, luftputen tar en bratt innflyging ned på banen, og hjulene tar kanten om man kommer litt lavt.
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { FLIGHT } from '../src/gen/flight.js';
import { MICROLIGHT, newPlane, flyPlane } from '../src/world/microlight.js';
import { flightSpace } from '../src/world/flight-space.js';
import { runwayOf, approachState, papiLights, steerAssist, APPROACH } from '../src/world/flight-approach.js';

const { level } = makeZone({ index: FLIGHT.DEPTH - 1, letter: FLIGHT.DEPTH - 1 });
const space = flightSpace(level);
const rw = runwayOf(level.flight);
const W = MICROLIGHT.WHEEL;

/** Et fly i lufta d m før terskelen, off m til siden, h m over banen (hjulene), mot nord. */
const inAir = (d, off = 0, h = d * rw.glide, v = 9) => ({ ...newPlane({ x: rw.x + off, z: rw.start + d, yaw: 0 }, rw.y + h), ground: false, v });

/** Flyr til det lander, smeller eller tiden går ut: aim gir styringen. */
function land(p, aim, n = 60 * 60) {
  for (let k = 0; k < n; k++) {
    const out = flyPlane(p, aim(p), 1 / 60, space);
    if (out?.crash) return out.crash;
    if (out?.touchdown) return 'landed';
  }
  return null;
}

describe('innflygingen til rullebanen i flyturen', () => {
  it('banen og trakten: midtlinjen, terskelen, og trakten bare bak terskelen og nokså rett mot banen', () => {
    expect(rw.x).toBe((FLIGHT.RUNWAY[0] + FLIGHT.RUNWAY[2] + 1) / 2);
    expect(rw.start).toBe(FLIGHT.RUNWAY[3] + 1);
    expect(approachState(inAir(120), rw).funnel).toBe(true);
    expect(approachState(inAir(120, 50), rw).funnel).toBe(false);
    expect(approachState({ ...inAir(120), yaw: Math.PI / 2 }, rw).funnel).toBe(false);
    expect(approachState(inAir(APPROACH.REACH + 20), rw).funnel).toBe(false);
  });

  it('lysene ved terskelen: to hvite og to røde på glidebanen, alle hvite for høyt, alle røde for lavt', () => {
    expect(papiLights(approachState(inAir(150), rw).angle)).toEqual([true, true, false, false]);
    expect(papiLights(approachState(inAir(150, 0, 30), rw).angle)).toEqual([true, true, true, true]);
    expect(papiLights(approachState(inAir(150, 0, 3), rw).angle)).toEqual([false, false, false, false]);
  });

  it('hjelpen trekker siktet mot midtlinjen i trakten, mer jo nærmere, men ikke utenfor', () => {
    const near = { aimYaw: 0 };
    steerAssist(inAir(40, 10), near, rw);
    const far = { aimYaw: 0 };
    steerAssist(inAir(250, 10), far, rw);
    expect(near.aimYaw).toBeGreaterThan(0); // flyet er øst for midtlinjen: mot vest er positiv yaw (fram = (−sin, −cos))
    expect(Math.abs(near.aimYaw)).toBeGreaterThan(Math.abs(far.aimYaw));
    const outside = { aimYaw: 1.2 };
    steerAssist({ ...inAir(120), yaw: 1.2 }, outside, rw);
    expect(outside.aimYaw).toBe(1.2);
  });

  it('en innflyging som er 14 m til siden og for bratt (man sikter rett fram og på banen) ender likevel på banen med hjelpen og luftputen', () => {
    const p = inAir(160, 14, 26, 11);
    const out = land(p, (q) => {
      const s = approachState(q, rw);
      const ctl = { aimYaw: 0, aimPitch: -Math.atan2(s.h, Math.max(4, s.d + 12)), throttle: -1 };
      steerAssist(q, ctl, rw);
      return ctl;
    });
    expect(out).toBe('landed');
    expect(Math.abs(p.x - rw.x)).toBeLessThan(rw.half);
  });

  it('litt for lavt inn mot kanten: hjulene tar kanten, flyet står på banen', () => {
    const p = inAir(3, 0, -0.45, 9);
    p.pitch = 0;
    const out = land(p, () => ({ aimYaw: 0, aimPitch: 0, throttle: 0 }), 120);
    expect(out).toBe('landed');
    expect(p.y - W).toBeCloseTo(rw.y, 1);
  });

  it('godt under kanten smeller det fortsatt', () => {
    const p = inAir(3, 0, -2, 9);
    p.pitch = 0;
    expect(land(p, () => ({ aimYaw: 0, aimPitch: 0, throttle: 0 }), 120)).toBe('hit');
  });
});
