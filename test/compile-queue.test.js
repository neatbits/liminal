import { describe, it, expect } from 'vitest';
import { CompileQueue } from '../src/view3d/compile-queue.js';

const tick = () => new Promise((r) => setTimeout(r, 0));

/** Jobber som er ferdige når testen sier det. */
function jobs(n) {
  return Array.from({ length: n }, () => {
    const job = { started: false };
    job.start = () => { job.started = true; return new Promise((yes, no) => Object.assign(job, { yes, no })); };
    return job;
  });
}

describe('køen av skyggeleggere (view3d/compile-queue.js)', () => {
  it('har bare noen få i gang, og tar den neste når en er ferdig – også når en feiler', async () => {
    const queue = new CompileQueue({ limit: 2, now: () => 0 }), list = jobs(4);
    const results = list.map((j) => queue.add(j.start).catch((e) => e.message));
    expect(list.map((j) => j.started)).toEqual([true, true, false, false]);
    list[0].yes('a');
    await tick();
    expect(list.map((j) => j.started)).toEqual([true, true, true, false]);
    list[1].no(new Error('nei'));
    await tick();
    expect(list[3].started).toBe(true);
    list[2].yes('c');
    list[3].yes('d');
    expect(await Promise.all(results)).toEqual(['a', 'nei', 'c', 'd']);
  });

  it('ber om alt med en gang når det haster (flush) eller skjermen er svart', () => {
    const queue = new CompileQueue({ limit: 1, now: () => 0 }), list = jobs(3);
    list.forEach((j) => queue.add(j.start));
    expect(list.filter((j) => j.started)).toHaveLength(1);
    queue.flush();
    expect(list.every((j) => j.started)).toBe(true);

    const dark = new CompileQueue({ limit: 1, unlimited: () => true }), more = jobs(3);
    more.forEach((j) => dark.add(j.start));
    expect(more.every((j) => j.started)).toBe(true);
  });

  it('hopper over det som ikke trengs lenger, og løser løftet', async () => {
    const queue = new CompileQueue({ limit: 1, now: () => 0 }), [a, b, c] = jobs(3);
    let alive = true;
    queue.add(a.start);
    const dropped = queue.add(b.start, () => alive);
    queue.add(c.start);
    alive = false;
    a.yes();
    await dropped;
    await tick();
    expect([b.started, c.started]).toEqual([false, true]);
  });

  it('gir fra seg bildet når det tar for lang tid å be om dem', () => {
    let time = 0;
    const frames = [];
    const queue = new CompileQueue({ limit: 9, now: () => time, frame: (fn) => frames.push(fn) });
    let started = 0;
    const slow = () => { started++; time += 2; return new Promise(() => {}); };
    queue.waiting.push(...Array.from({ length: 4 }, () => ({ start: slow, alive: () => true })));
    queue._pump();
    expect([started, frames.length]).toEqual([2, 1]);
    frames[0]();
    expect(started).toBe(4);
  });
});
