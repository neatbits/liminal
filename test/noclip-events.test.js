import { describe, expect, it } from 'vitest';
import { EVENTS, EVENT_PLAN, DISTANT_SOUNDS, noclipEvent } from '../src/gen/noclip-events.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { noclipLevel, LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { PHONE_LEVELS } from '../src/gen/noclip-things.js';
import { noclipMood } from '../src/gen/noclip.js';
import { getTheme } from '../src/core/themes.js';
import { objectFits } from '../src/core/objects.js';
import { reachableCells } from '../src/gen/tapes.js';
import { EERIE_SOUNDS } from '../src/audio/eerie.js';
import { placedSources } from '../src/audio/placed-sources.js';
import { radioBuffer, RADIO_SECONDS } from '../src/audio/radio.js';

const plan = Object.entries(EVENT_PLAN).map(([depth, e]) => ({ depth: Number(depth), ...e }));
const of = (kind) => plan.filter((e) => e.kind === kind);

describe('hendelsene i nivåene i Noclip (gen/noclip-events.js)', () => {
  it('er faste og spredt: alle slagene mange ganger, aldri det samme to ganger etter hverandre, ikke ved start, slutten eller ute', () => {
    expect(plan.length).toBeGreaterThan(35);
    for (const kind of Object.keys(EVENTS)) expect(of(kind).length, kind).toBeGreaterThanOrEqual(6);
    plan.forEach((e, i) => {
      expect(e.depth, e.kind).toBeGreaterThanOrEqual(EVENTS[e.kind].from);
      expect(e.depth).toBeLessThan(LAST_LEVEL);
      expect(getTheme(noclipLevel(e.depth).theme).outdoor, `${e.depth}`).toBeFalsy();
      if (i) expect(e.kind, `${e.depth}`).not.toBe(plan[i - 1].kind);
    });
    for (const e of of('radio')) expect(PHONE_LEVELS, `${e.depth}`).not.toContain(e.depth); // telefonen ringer der
    for (const e of of('distant')) expect(EERIE_SOUNDS, e.sound).toContain(e.sound);
    expect(new Set(of('distant').map((e) => e.sound))).toEqual(new Set(DISTANT_SOUNDS));
  });

  it('de dystre bare når stemningen nivået får, passer: ingen ekko eller dupping med Normal valgt', () => {
    for (const e of plan) {
      expect(noclipEvent(e.depth, noclipMood(e.depth, 'normal'))?.kind ?? null, `${e.depth}`).toBe(EVENTS[e.kind].moods ? null : e.kind);
      expect(noclipEvent(e.depth, noclipMood(e.depth))?.kind, `${e.depth}`).toBe(e.kind); // standard (Uncanny): alle
    }
    expect(noclipEvent(1)).toBeNull();
  });

  it('radioen står der man når den, og lyden langt borte kommer fra et sted man når; det skjer inne i nivået', () => {
    for (const e of [...of('radio'), ...of('duck').slice(0, 3), ...of('distant').slice(0, 4), ...of('muffled').slice(0, 3), ...of('close').slice(0, 3), ...of('brownout').slice(0, 2), ...of('wave').slice(0, 2)]) {
      const zone = makeZone({ index: e.depth - 1 });
      const { level } = zone;
      expect(level.event?.kind, `${e.depth}`).toBe(e.kind);
      const reach = reachableCells(level, 1.5, zone.entry + 1.5);
      if (e.kind === 'radio') {
        const radio = level.objects.filter((o) => o.id === 'radio');
        expect(radio.length, `${e.depth}`).toBe(1);
        expect(objectFits(level, radio[0]), `${e.depth}`).toBe(true);
        expect(reach[radio[0].z * level.w + radio[0].x], `${e.depth}`).toBeTruthy();
        expect(placedSources(level).filter((s) => s.kind === 'radio').length).toBe(1); // lyden (audio/placed-sources.js)
      }
      if (e.kind === 'duck') {
        const duck = level.objects.filter((o) => o.wrongDuck);
        expect(duck.length, `${e.depth}`).toBe(1);
        expect(objectFits(level, duck[0]), `${e.depth}`).toBe(true);
        expect(reach[duck[0].z * level.w + duck[0].x], `${e.depth}`).toBeTruthy();
      }
      if (e.kind === 'distant' || e.kind === 'muffled') expect(reach[Math.floor(level.event.at[1]) * level.w + Math.floor(level.event.at[0])], `${e.depth}`).toBeTruthy();
      if (level.event.x !== undefined) {
        expect(level.event.x).toBeGreaterThan(SEAM.S);
        expect(level.event.x).toBeLessThan(level.w - SEAM.S);
      }
    }
  }, 120000);
});

describe('radioen (audio/radio.js)', () => {
  it('spiller 16 s som går i loop uten skjøt, uten å klippe', () => {
    const ctx = { createBuffer: (c, n, rate) => ({ sampleRate: rate, data: new Float32Array(n), getChannelData() { return this.data; } }) };
    const b = radioBuffer(ctx);
    const d = b.getChannelData(0);
    expect(d.length / b.sampleRate).toBe(RADIO_SECONDS);
    let peak = 0;
    let step = 0;
    for (let i = 1; i < d.length; i++) {
      peak = Math.max(peak, Math.abs(d[i]));
      step = Math.max(step, Math.abs(d[i] - d[i - 1]));
    }
    expect(peak).toBeGreaterThan(0.05);
    expect(peak).toBeLessThan(1);
    expect(Math.abs(d[0] - d[d.length - 1])).toBeLessThanOrEqual(step); // skjøten er ikke større enn et vanlig sprang
  });
});
