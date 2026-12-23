import { describe, it, expect } from 'vitest';
import { CAMP, fatigue, readCamp, freshCamp, campFlicker, lanternFlicker, nextBlink, wokeAwake, SKY_CYCLE, nextSky } from '../src/core/camp.js';

describe('trøttheten i Noclip (core/camp.js)', () => {
  it('kommer etter 20 minutter, med de første tegnene litt før', () => {
    expect(CAMP.TIRED).toBe(1200);
    expect(fatigue(0).stage).toBe('fresh');
    expect(fatigue(CAMP.TIRED * CAMP.HEAVY - 1).stage).toBe('fresh');
    expect(fatigue(CAMP.TIRED * CAMP.HEAVY + 1).stage).toBe('heavy');
    expect(fatigue(CAMP.TIRED).stage).toBe('tired');
    expect(fatigue(CAMP.TIRED * CAMP.WORN).stage).toBe('worn');
  });

  it('en natt i leiren gjør en uthvilt, en natt på gulvet bare til man er trøtt igjen etter åtte minutter', () => {
    expect(wokeAwake(false)).toBe(0);
    expect(fatigue(wokeAwake(true)).stage).toBe('fresh');
    expect(fatigue(wokeAwake(true) + 8 * 60).stage).toBe('tired');
    expect(fatigue(wokeAwake(true) + 8 * 60 - 1).stage).not.toBe('tired');
  });

  it('blunker oftere, lenger og går saktere jo trøttere man er', () => {
    const [heavy, tired, worn] = [0.9, 1.1, 1.5].map((k) => fatigue(k * CAMP.TIRED));
    expect(fatigue(0).blink).toBeNull();
    expect(heavy.blink[0]).toBeGreaterThan(tired.blink[0]);
    expect(tired.blink[0]).toBeGreaterThan(worn.blink[0]);
    expect(worn.shut).toBeGreaterThan(tired.shut);
    expect(heavy.speed).toBe(1);
    expect(worn.speed).toBeLessThan(tired.speed);
    expect(tired.speed).toBeLessThan(1);
  });

  it('neste blunk ligger mellom grensene, og aldri når man er uthvilt', () => {
    const f = fatigue(CAMP.TIRED);
    expect(nextBlink(f, 0)).toBe(f.blink[0]);
    expect(nextBlink(f, 1)).toBe(f.blink[1]);
    expect(nextBlink(fatigue(0), 0.5)).toBe(Infinity);
  });

  it('leser det som er lagret, og forkaster det som er ødelagt', () => {
    expect(readCamp(null)).toEqual(freshCamp());
    expect(readCamp({ has: true, awake: 300, site: { zone: 4, x: 20, z: 11, rot: 3 } })).toEqual({ has: true, awake: 300, site: { zone: 4, x: 20, z: 11, rot: 3 } });
    expect(readCamp({ has: 'yes', awake: -5, site: { zone: 4, x: 1.5, z: 2, rot: 0 } })).toEqual({ has: false, awake: 0, site: null });
    expect(readCamp({ has: true, awake: 1e9 }).awake).toBe(CAMP.TIRED * 3);
    expect(readCamp({ site: { zone: 1, x: 2, z: 3, rot: 4 } }).site).toBeNull();
  });

  it('styrer bare leirens to kanaler: lampene i rommet og lykta', () => {
    const out = campFlicker([0.9, 0.8, 0.7, 0.6], { lamps: 0.1, fire: 0.95 });
    expect(out[CAMP.DIM]).toBe(0.1);
    expect(out[CAMP.FIRE]).toBe(0.95);
    const rest = [0, 1, 2, 3].filter((g) => g !== CAMP.DIM && g !== CAMP.FIRE);
    for (const g of rest) expect(out[g]).toBe([0.9, 0.8, 0.7, 0.6][g]);
    expect(CAMP.DIM).not.toBe(CAMP.FIRE);
  });

  it('lykta lyser nesten jevnt (et svakt dirr), og er mørk når den er slukket; da er lampene i rommet helt av', () => {
    const values = Array.from({ length: 400 }, (_, k) => lanternFlicker(k * 0.037, 1));
    expect(Math.min(...values)).toBeGreaterThan(0.9);
    expect(Math.max(...values)).toBeLessThan(1.05);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.01);
    expect(lanternFlicker(3, 0)).toBe(0);
    expect(CAMP.LOW).toBe(0);
  });

  it('flytter døgnet frem ett steg per søvn og tar vare på tid og klokkeforskyvning', () => {
    expect(nextSky('day')).toBe('golden');
    expect(nextSky('golden')).toBe('dusk');
    expect(nextSky('dusk')).toBe('night');
    expect(nextSky('night')).toBe('day');
    expect(SKY_CYCLE).toContain(nextSky(undefined));
    expect(readCamp({ has: true, awake: 0, sky: 'dusk', clockMs: 21600000 })).toEqual({ has: true, awake: 0, site: null, sky: 'dusk', clockMs: 21600000 });
  });
});
