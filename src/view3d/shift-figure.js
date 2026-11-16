// Skyggen i Night Shift (view3d/shift-run.js): den svevende, sorte skikkelsen fra Uncanny og Nightmare (view3d/monster.js,
// docs/figure.md) – ikke den høye fra Noclip, som der er en stille vokter. En flate med kroppen og røyken i en shader, som alltid
// vender mot den som ser (kameraet som ser punktet), og som svever litt over gulvet. Flyttes mellom punktene av ShiftRun.
import { Monster3D } from './monster.js';

export const SHADOW = { HOVER: 0.18, BOB: 0.06, RATE: 1.3 }; // m over gulvet, m opp og ned, rad/s

export function shadowFigure() {
  const body = new Monster3D();
  body.group.name = 'shiftFigure';
  const ai = { visible: false, fast: false, x: 0, y: 0, z: 0 };
  const look = { x: 0, z: 0 };
  let [floor, t] = [0, 0];
  return {
    group: body.group,
    ready: body.ready,
    /** Shaderen kompileres før den viser seg første gang (ellers hakket det i det bildet). */
    warm(renderer, camera, scene) {
      body.warm(renderer, camera, scene);
    },
    /** Står (svever) i (x, y, z) i verden og vender mot (lx, lz). */
    place(x, y, z, lx, lz) {
      Object.assign(ai, { visible: true, x, z });
      [floor, look.x, look.z] = [y, lx, lz];
    },
    hide() {
      ai.visible = false;
      body.update(0, ai, look, 1);
    },
    /** Hver ramme: svevet og røyken. */
    update(dt) {
      t += dt;
      ai.y = floor + SHADOW.HOVER + Math.sin(t * SHADOW.RATE) * SHADOW.BOB;
      body.update(dt, ai, look, 1);
    },
    dispose() {
      body.group.removeFromParent();
      body.dispose();
    },
  };
}
