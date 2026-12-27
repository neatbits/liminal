// Glidet i fysikken (world/soft-glide.js): en stol på hjul triller bort oppreist i stedet for å velte (de fysiske hendelsene i Noclip).
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { SoftPhysics } from '../src/world/softphysics.js';

const upright = (body) => 1 - 2 * (body.quaternion.x ** 2 + body.quaternion.z ** 2) > 0.95;

describe('glidet i fysikken (world/soft-glide.js)', () => {
  // Nivåene med stoler som glir (chairSlide i gen/noclip-kinetic.js KINETIC_PLAN): kontorstolene i 14, klappstolene i 43.
  it('kontorstolen og klappstolen glir 1–1,5 m og står oppreist etterpå; med et like hardt støt veltet de', { timeout: 30000 }, () => {
    for (const [depth, id] of [[14, 'officechair'], [43, 'foldingchair']]) {
      const { level } = makeZone({ index: depth - 1, letter: depth - 1 });
      const i = level.objects.findIndex((o) => o.kinetic && o.id === id);
      expect(i, `nivå ${depth}: ${id} lagt ut til hendelsen`).toBeGreaterThanOrEqual(0);
      const run = (push) => {
        const phys = new SoftPhysics(level);
        const { body } = phys.blocks.find((b) => b.i === i);
        const start = body.position.clone();
        push(phys);
        for (let f = 0; f < 150; f++) phys.step(1 / 60, null);
        return { moved: Math.hypot(body.position.x - start.x, body.position.z - start.z), upright: upright(body), fixed: body.fixedRotation };
      };
      const glid = run((phys) => phys.glide(i, 2, 0.4, 1.3, 1.3));
      expect(glid.moved, `nivå ${depth} ${id}`).toBeGreaterThan(1);
      expect(glid.moved).toBeLessThan(1.6);
      expect(glid).toMatchObject({ upright: true, fixed: false }); // fri igjen etterpå: kan veltes som før
      expect(run((phys) => phys.kick(i, 3.4, 0.4, 0.8, 0.8, 3.8, 0.8)).upright, `nivå ${depth} ${id}: støtet`).toBe(false);
    }
  });
});
