// Lydene til tingene i Noclip (audio/gate-sounds.js, audio/handling.js): en resepsjonsklokke plinger (ikke en skoleklokke), og
// tingene og brevene har lyder som passer det man gjør (gen/gate-items.js).
import { EERIE_SOUNDS } from '../src/audio/eerie.js';
import { describe, expect, it } from 'vitest';
import { dingBuffer, tillBuffer, typewriterBuffer, riffleBuffer, clunkBuffer, blipBuffer, knockBuffer } from '../src/audio/gate-sounds.js';
import { paperBuffer } from '../src/audio/handling.js';
import { GATE_SOUNDS } from '../src/audio/gate.js';
import { GATES, HINTS, gateItem } from '../src/gen/gate-items.js';

const ctx = {
  sampleRate: 22050,
  createBuffer(channels, length) {
    const data = new Float32Array(length);
    return { length, getChannelData: () => data };
  },
};
const peak = (b, a = 0, z = b.length) => {
  const d = b.getChannelData(0);
  let m = 0;
  for (let i = a; i < z; i++) m = Math.max(m, Math.abs(d[i]));
  return m;
};
const at = (s) => Math.floor(s * ctx.sampleRate);

describe('lydene til tingene i Noclip', () => {
  it('bygges, er hørbare og ikke for lange', () => {
    for (const make of [dingBuffer, tillBuffer, typewriterBuffer, riffleBuffer, clunkBuffer, blipBuffer, knockBuffer, (c) => paperBuffer(c, true), (c) => paperBuffer(c, false)]) {
      const b = make(ctx);
      expect(peak(b)).toBeGreaterThan(0.2);
      expect(b.length / ctx.sampleRate).toBeLessThan(4);
    }
  });

  it('resepsjonsklokken: ett pling som klinger ut, to når man ringer to ganger, og svakere når man trykker forsiktig', () => {
    const one = dingBuffer(ctx);
    expect(peak(one, at(0.6), at(0.7))).toBeGreaterThan(0.05); // klinger fortsatt
    expect(peak(one, at(0.6), at(0.7))).toBeLessThan(peak(one, 0, at(0.05)));
    const two = dingBuffer(ctx, { times: 2 });
    expect(peak(two, at(0.32), at(0.36))).toBeGreaterThan(peak(two, at(0.28), at(0.31)) * 1.2); // et nytt slag
    expect(peak(dingBuffer(ctx, { soft: true }))).toBeLessThan(peak(one));
  });

  it('tingene bruker lyder som passer: plinget for klokken, kassen for kassen, og ingen skoleklokke eller pasientmonitor', () => {
    expect(GATE_SOUNDS).toEqual(expect.arrayContaining(['ding', 'ding2', 'dingsoft', 'till', 'typewriter', 'riffle', 'clunk', 'blip', 'knock']));
    for (const [k, g] of GATES.entries()) {
      const { hint } = gateItem(k + 1);
      if (g.id === 'deskbell') expect([g.sound ?? 'ding', hint]).not.toContain('bell');
      if (g.id === 'register' && g.sound && g.sound !== 'liftding') expect(g.sound).toBe('till');
      if (g.id === 'alarmclock' && hint !== 'tick') expect(hint).toBe('bell'); // en vekkerklokke ringer med en bjelle, ikke som en telefon
    }
    for (const g of GATES) if (g.strike) expect([...GATE_SOUNDS, ...EERIE_SOUNDS], g.strike).toContain(g.strike);
    expect(GATES.filter((g) => g.id === 'deskbell' && g.does === 'event').every((g) => g.strike)).toBe(true); // man hører sin egen klokke
    expect([HINTS.deskbell, HINTS.register, HINTS.tv, HINTS.rolodex, HINTS.gamepad]).toEqual(['ding', 'till', 'static', 'riffle', 'blip']);
  });
});
