// Dytt på løse ting i fysikken (world/softphysics.js), for de fysiske hendelsene i Noclip (view3d/noclip-kinetic.js): et støt
// (kick: fart og spinn, så den kan velte eller hoppe) og et styrt glid (glide: en kontorstol på hjul eller en tralle som triller
// et stykke bort av seg selv). Med friksjonen alene sto en stol nesten stille etter et dytt, eller veltet den – den hadde ingen
// fart der den gled. Under glidet holdes tingen oppreist (fixedRotation, dreid bare om den loddrette aksen) og farten bortover
// avtar jevnt til null; den støter fortsatt i det som står i veien. Ren logikk.
import * as CANNON from 'cannon-es';
import { OBJECTS } from '../core/objects.js';

const UP = new CANNON.Vec3(0, 1, 0);

export class Pushes {
  /** @param phys SoftPhysics: world, blocks og level leses derfra; farten i glidet settes før hvert fysikksteg (preStep). */
  constructor(phys) {
    this.phys = phys;
    this.glides = []; // { body, vx, vz, spin, time, left }
    phys.world.addEventListener('preStep', () => this._step(phys.world.dt > 0 ? phys.world.dt : 1 / 60));
  }

  _block(index) {
    return this.phys.blocks.find((e) => e.i === index) ?? null;
  }

  /** Der tingen er nå, og lyden den lager (audio/effects.js bump). */
  _hit(b, index) {
    const def = OBJECTS[this.phys.level.objects?.[index]?.id];
    const material = def?.soft ? 'rubber' : b.radius ? 'ball' : (def?.loose?.sound ?? 'plastic');
    return { x: b.body.position.x, y: b.body.position.y, z: b.body.position.z, material };
  }

  /** Vekker tingen og gir den et plutselig støt (m/s) og spinn (rad/s). Returnerer { x, y, z, material } eller null. */
  kick(index, vx, vy, vz, ax = 0, ay = 0, az = 0) {
    const b = this._block(index);
    if (!b) return null;
    b.body.wakeUp();
    b.body.velocity.set(b.body.velocity.x + vx, b.body.velocity.y + vy, b.body.velocity.z + vz);
    b.body.angularVelocity.set(b.body.angularVelocity.x + ax, b.body.angularVelocity.y + ay, b.body.angularVelocity.z + az);
    return this._hit(b, index);
  }

  /** Lar tingen gli oppreist med farten (vx, vz) m/s, som avtar til null over time s, og dreie spin rad/s om den loddrette aksen. */
  glide(index, vx, vz, spin = 0, time = 1.2) {
    const b = this._block(index);
    if (!b) return null;
    const { body } = b;
    this.glides = this.glides.filter((g) => g.body !== body);
    body.wakeUp();
    body.fixedRotation = true;
    body.updateMassProperties();
    body.angularVelocity.set(0, 0, 0);
    this.glides.push({ body, vx, vz, spin, time, left: time });
    return this._hit(b, index);
  }

  _step(dt) {
    if (!this.glides.length) return;
    this.glides = this.glides.filter((g) => {
      g.left -= dt;
      const { body } = g;
      if (g.left <= 0) {
        body.fixedRotation = false;
        body.updateMassProperties();
        return false;
      }
      const k = g.left / g.time;
      body.velocity.x = g.vx * k;
      body.velocity.z = g.vz * k;
      if (g.spin) {
        const turn = new CANNON.Quaternion();
        turn.setFromAxisAngle(UP, g.spin * k * dt);
        turn.mult(body.quaternion, body.quaternion);
      }
      return true;
    });
  }
}
